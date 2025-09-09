const { OPENBTS_2G, OPENBTS_3G, SRSRAN_4G, SRSRAN_5G, OPEN5GS } = require("../constants");

const child_process = require("child_process");
const { execSync } = require("child_process");
const { spawn } = require("child_process");

const Terminal = (command) =>
  new Promise((resolve, reject) => {
    child_process.exec(
      command,
      { maxBuffer: 1500 * 1024 },
      function(error, stdout, stderr) {
        if (!!error) reject(error);
        else resolve(stdout || stderr);
      }
    );
  });


const fs = require("fs");
const path = require("path");

const cliSessions = {};

function startCLI(containerName, cliPath, cliCommand, promptMsg, sdrFailMsg) {
  return new Promise((resolve, reject) => {
    const cliProcess = spawn("docker", [
      "exec",
      "-i",
      containerName,
      "bash",
      "-c",
      `cd ${cliPath} && ${cliCommand}`
    ]);

    const logFile = path.join(__dirname, `${containerName}.log`);
    const logStream = fs.createWriteStream(logFile, { flags: "w" });

    cliSessions[containerName] = {
      process: cliProcess,
      logStream,
      prompt: promptMsg,
      sdrFail: sdrFailMsg,
      commandQueue: [],
      currentCommand: null,
      onData: null
    };

    const session = cliSessions[containerName];

    session.onData = (chunk) => {
      const str = chunk.toString();
      logStream.write(str);

      if (session.sdrFail && str.includes(session.sdrFail)) {
        cleanupCLI(containerName);
        return reject(new Error("No SDR devices found"));
      }

      if (session.currentCommand) {
        handleCommandOutput(session, str);
      } else {
        // First prompt seen → CLI ready
        if (str.includes(session.prompt)) {
          resolve(true);
        }
      }
    };

    cliProcess.stdout.on("data", session.onData);
    cliProcess.stderr.on("data", session.onData);

    cliProcess.on("error", (err) => reject(err));
    cliProcess.on("close", () => {
      session.logStream.end();
      delete cliSessions[containerName];
      if (session.currentCommand) {
        session.currentCommand.reject(
          new Error("CLI process closed unexpectedly")
        );
      }
    });
  });
}

function sendCommand(containerName, cmd, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const session = cliSessions[containerName];
    if (!session) return reject(new Error("CLI session not found"));

    const command = {
      cmd,
      resolve,
      reject,
      output: "",
      timer: null
    };

    session.commandQueue.push({ command, timeout });
    if (!session.currentCommand) {
      processQueue(session);
    }
  });
}

function processQueue(session) {
  if (session.commandQueue.length === 0 || session.currentCommand) return;

  const { command, timeout } = session.commandQueue.shift();
  session.currentCommand = command;

  command.timer = setTimeout(() => {
    if (session.currentCommand === command) {
      session.currentCommand = null;
      command.reject(new Error(`Timeout after command: ${command.cmd}`));
      processQueue(session);
    }
  }, timeout);

  session.process.stdin.write(command.cmd + "\n");
}

function handleCommandOutput(session, str) {
  const cmd = session.currentCommand;
  if (!cmd) return;

  // Split into lines to filter alerts
  const lines = str.split(/\r?\n/).filter((line) => {
    return line.trim() !== "" && !line.startsWith("ALERT");
  });

  cmd.output += lines.join("\n") + "\n";

  // Detect prompt at start of line
  const promptRegex = new RegExp(
    `(^|\\r?\\n)${escapeRegex(session.prompt)}\\s*$`
  );

  if (promptRegex.test(cmd.output)) {
    clearTimeout(cmd.timer);

    // Strip trailing prompt
    const cleaned = cmd.output.replace(promptRegex, "").trim();

    cmd.resolve(cleaned);
    session.currentCommand = null;
    processQueue(session);
  }
}

function stopCLI(containerName, stopCmd = "shutdown", stopMsg, timeout = 10000) {
  return new Promise((resolve) => {
    const session = cliSessions[containerName];
    if (!session) return resolve();

    const cliProcess = session.process;
    const logStream = session.logStream;

    let buffer = "";
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;

      cliProcess.stdout.off("data", session.onData);
      cliProcess.stderr.off("data", session.onData);

      logStream.end();
      delete cliSessions[containerName];
      resolve();
    };

    const onData = (chunk) => {
      const str = chunk.toString();
      logStream.write(str);
      buffer += str;

      if (stopMsg && buffer.includes(stopMsg)) {
        clearTimeout(timer);
        cliProcess.stdin.end();
        finish();
      }
    };

    cliProcess.stdout.on("data", onData);
    cliProcess.stderr.on("data", onData);
    cliProcess.on("close", finish);

    const timer = setTimeout(() => {
      logStream.write("Timeout reached, killing CLI process\n");
      cliProcess.kill();
      finish();
    }, timeout);

    cliProcess.stdin.write(stopCmd + "\n");
  });
}

function cleanupCLI(containerName) {
  const session = cliSessions[containerName];
  if (session && session.process) {
    session.process.kill();
    session.process.stdout?.off("data", session.onData);
    session.process.stderr?.off("data", session.onData);

    if (session.logStream) {
      session.logStream.write("WARNING: CLI process killed due to error\n");
      session.logStream.end();
    }
    delete cliSessions[containerName];
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

exports.stCLI = {
  startCLI,
  sendCommand,
  stopCLI,
  cleanupCLI
};

exports.stTerminal = {
  isContainerRunning: async (containerName) => {
    let output;
    try {
      output = await Terminal(`docker ps`);
    } catch (err) {
      throw new Error(`Failed to check if ${containerName} is running: ${err.message}`);
    }
    return output && output.includes(containerName)
  },
  exec: async (containerName, command, params = { detached: false }) => {
    if (![OPENBTS_2G, OPENBTS_3G, SRSRAN_4G, SRSRAN_5G, OPEN5GS].includes(containerName)) {
      throw new Error(`containerName ${containerName} is invalid`);
    }
    let cmd = "docker exec ";
    if (params.detached) {
      cmd += "-d ";
    }
    cmd += `${containerName} bash -c "${command}"`;
    return Terminal(`${cmd} `);
  },
  execHost: async (command) => {
    return Terminal(command);
  },
  stopContainer: async (containerName) => {
    new Promise((resolve, reject) => {
      const { spawn } = require("child_process");
      const proc = spawn("docker", ["stop", containerName], {
        detached: true,
        stdio: "ignore"
      });
      proc.on("error", reject);
      proc.unref(); // allow parent process to continue immediately
      resolve();
    });
  },
  startComposeContainer: async (filepath) => {
    return new Promise((resolve, reject) => {
      const { spawn } = require("child_process");
      const proc = spawn("docker", ["compose", "-f", filepath, "up", "-d"], {
        detached: true,
        stdio: "ignore"
      });
      proc.on("error", reject);
      proc.unref(); // allow it to keep running in background
      resolve("containers starting"); // respond immediately
    });
  },
  stopComposeContainer: async (filepath) => {
    return new Promise((resolve, reject) => {
      const { spawn } = require("child_process");
      const proc = spawn("docker", ["compose", "-f", filepath, "stop"], {
        detached: true,
        stdio: "ignore"
      });
      proc.on("error", reject);
      proc.unref(); // allow it to keep running in background
      resolve("containers starting"); // respond immediately
    });
  },

}

