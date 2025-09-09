const { stTerminal, stCLI } = require("../utilities/stackstationTerminal");

const { OPENBTS_2G, OPENBTS_3G, SRSRAN_4G, SRSRAN_5G, ENB_CONF_PATH, GNB_CONF_PATH, SRSRAN_5G_DOCKER_COMPOSE_PATH, OPEN5GS, OPENBTS_3G_LOGS, OPEN5GS_LOGS } = require("../constants");

/*
  ********************************
  * Stackstation Parametrization *
  ********************************
*/

const parametersValid = (params) => {
  let failedParam = "";
  const acceptedNames = ["mcc", "mnc", "arfcn", "tx_gain", "rx_gain"];
  for (const [name, val] of Object.entries(params)) {
    if (val === "" || !acceptedNames.includes(name)) continue;
    switch (name) {
      case "mcc":
        if (typeof val !== "string" || val.length !== 3 || !/^\d+$/.test(val)) {
          failedParam = name;
        }
        break;

      case "mnc":
        if (typeof val !== "string" || val.length < 2 || val.length > 3 || !/^\d+$/.test(val)) {
          failedParam = name;
        }
        break;

      case "arfcn": // dl_arfcn in srsRAN configs
        {
          const n = Number(val);
          if (!Number.isInteger(n) || n <= 0 || n > 3279165) { // 3GPP max NR-ARFCN
            failedParam = name;
          }
        }
        break;

      case "tx_gain":
        {
          const n = Number(val);
          if (isNaN(n) || n < 0 || n > 100) {
            failedParam = name;
          }
        }
        break;

      case "rx_gain":
        {
          const n = Number(val);
          if (isNaN(n) || n < 0 || n > 100) {
            failedParam = name;
          }
        }
        break;

      default:
        break;
    }

    if (failedParam) break; // stop at the first invalid param
  }

  return failedParam === "" ? true : failedParam;
};

exports.setParameters = async (req, res) => {
  let out;
  const params = req.body;
  const containerName = params.containerId;

  const valid = parametersValid(params);
  if (valid != true) {
    return res.status(400).json({ error: `Parameter  ${valid} is not valid` })
  }

  try {
    switch (containerName) {
      case OPENBTS_2G:
        out = await setOpenbts2GParams(params);
        break;
      case OPENBTS_3G:
        out = await setOpenbts3GParams(params);
        break;
      case SRSRAN_4G:
        out = await setSrsran4GParams(params);
        break;
      case SRSRAN_5G:
        out = await setSrsran5GParams(params);
        break;
      default:
        return res.status(400).json({ error: "Invalid containerName" });
    }

    res.status(200).json({ message: out });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
};

const setOpenbts2GParams = async (params) => {
  const containerName = params.containerId;
  let template;
  template = "/OpenBTS/OpenBTSCLI -c config";
  const commands = [];

  if (params.mcc) {
    commands.push(`${template} GSM.Identity.MCC ${params.mcc}`);
  }
  if (params.mnc) {
    commands.push(`${template} GSM.Identity.MNC ${params.mnc}`);
  }
  if (params.arfcn) {
    commands.push(`${template} GSM.Radio.C0 ${params.arfcn}`);
  }

  for (const command of commands) {
    try {
      const cmdOut = await stTerminal.exec(containerName, command);
      const rCode = await stTerminal.exec(containerName, "echo $?");
      if (rCode != 0) {
        throw new Error("Command failed");
      }
      console.log(`Executed: ${command}, Output: ${cmdOut}`);
      // Optionally check output or handle errors
    } catch (error) {
      console.error(`Error executing command: ${command}`, error);
      throw new Error(`Failed to update parameter with command: ${command}`);
    }
  }

  return "Successfully updated OpenBTS parameters";
};

const setOpenbts3GParams = async (params) => {
  const containerName = params.containerId;
  const template = "config";
  const commands = [];
  if (params.mcc) {
    commands.push(`${template} UMTS.Identity.MCC ${params.mcc}`);
  }
  if (params.mnc) {
    commands.push(`${template} UMTS.Identity.MNC ${params.mnc}`);
  }
  if (params.arfcn) {
    /* WHICH ONE ?
      UMTS.Radio.ARFCNs 1     [default]
      UMTS.Radio.C0 3050     [default]
     *
     */
    commands.push(`${template} UMTS.Radio.C0 ${params.arfcn}`);
  }

  for (const command of commands) {
    try {
      const cmdOut = await stCLI.sendCommand(containerName, command);
      console.log(`Executed: ${command}, Output: ${cmdOut}`);
      // Optionally check output or handle errors
      if (cmdOut.includes("change failed.")) {
        throw new Error("Invalid value");
      }
    } catch (error) {
      console.error(`Error executing command: ${command}`, error);
      throw new Error(`Failed to update parameter with command: ${command}`);
    }
  }

  return "Successfully updated OpenBTS-3G parameters";
};


const setSrsran4GParams = async (params) => {
  const containerName = params.containerId;
  const confPath = ENB_CONF_PATH;
  const commands = [];

  try {
    // container has to be launched to modify the config file inside
    if (!await stTerminal.isContainerRunning(containerName))
      await stTerminal.execHost(`docker start ${containerName}`);
  } catch (err) {
    throw new Error(`Failed to start container ${containerName}: ${err.message}`);
  }


  const buildSedCommand = (key, value) =>
    `sed -i 's/^\\(${key}\\s*=\\s*\\).*/\\1${value}/' ${confPath}`;

  if (params.tx_gain) {
    commands.push(buildSedCommand("tx_gain", params.tx_gain));
  }
  if (params.rx_gain) {
    commands.push(buildSedCommand("rx_gain", params.rx_gain));
  }
  if (params.mcc) {
    commands.push(buildSedCommand("mcc", params.mcc));
  }
  if (params.mnc) {
    commands.push(buildSedCommand("mnc", params.mnc));
  }
  if (params.arfcn) {
    commands.push(buildSedCommand("dl_earfcn", params.arfcn));
  }

  for (const command of commands) {
    try {
      const cmdOut = await stTerminal.exec(containerName, command);
      const rCode = await stTerminal.exec(containerName, "echo $?");
      if (rCode != 0) {
        throw new Error("Command failed");
      }
      console.log(`Executed: ${command}, Output: ${cmdOut}`);
      // Optionally check output or handle errors
    } catch (error) {
      console.error(`Error executing command: ${command}`, error);
      throw new Error(`Failed to update parameter with command: ${command}`);
    }
  }

  try {
    if (await stTerminal.isContainerRunning(containerName)) {
      await stTerminal.stopContainer(containerName);
    }
  } catch (err) {
    throw new Error(`Failed to stop container ${containerName}: ${err.message}`);
  }

  return "Successfully updated SrsRAN-4G parameters";
};

const setSrsran5GParams = async (params) => {
  const confPath = GNB_CONF_PATH;
  const commands = [];

  // Correct escaping: double backslashes so JS prints single ones for sed
  const buildSedCommand = (key, value) =>
    `sed -i 's/^\\(\\s*${key}:\\s*\\).*/\\1${value}/' ${confPath}`;

  if (params.tx_gain) {
    commands.push(buildSedCommand("tx_gain", params.tx_gain));
  }

  if (params.rx_gain) {
    commands.push(buildSedCommand("rx_gain", params.rx_gain));
  }

  // plmn (only first occurrence in cell_cfg)
  if (params.mcc || params.mnc) {
    let mcc = "000";
    let mnc = "00";
    if (params.mcc && params.mcc.length == 3) mcc = params.mcc;
    if (params.mnc && (params.mnc.length == 2 || params.mnc.length == 3)) mnc = params.mnc;

    const plmn = `"${mcc}${mnc}"`;

    commands.push(
      `sed -i '0,/^\\(\\s*plmn:\\s*\\).*$/s//\\1${plmn}/' ${confPath}`
    );
  }

  // use dl_arfcn instead of arfcn
  if (params.arfcn) {
    commands.push(buildSedCommand("dl_arfcn", params.arfcn));
  }

  for (const command of commands) {
    try {
      const cmdOut = await stTerminal.execHost(command);
      console.log(`Executed: ${command}, Output: ${cmdOut}`);
      // Optionally check output or handle errors
    } catch (error) {
      console.error(`Error executing command: ${command}`, error);
      throw new Error(`Failed to update parameter with command: ${command}`);
    }
  }

  return "Successfully updated SrsRAN-5G parameters";
};

exports.fetchContainerParameters = async (req, res) => {
  const out = {};

  try {
    switch (req.query.containerName) {
      case OPENBTS_2G:
        const cmd = "/OpenBTS/OpenBTSCLI -c config";
        const result = await stTerminal.exec(req.query.containerName, cmd);
        const cmdOut = result.split("\n");
        out["mcc"] = cmdOut.find((line) => line.startsWith("GSM.Identity.MCC")).split(" ")[1];
        out["mnc"] = cmdOut.find((line) => line.startsWith("GSM.Identity.MNC")).split(" ")[1];
        out["arfcn"] = cmdOut.find((line) => line.startsWith("GSM.Radio.C0")).split(" ")[1];
        break;
      case OPENBTS_3G:
        const _cmd = "config";
        const _result = await stCLI.sendCommand(req.query.containerName, _cmd);
        const _cmdOut = _result.split("\n");
        out["mcc"] = _cmdOut.find((line) => line.startsWith("UMTS.Identity.MCC")).split(" ")[1];
        out["mnc"] = _cmdOut.find((line) => line.startsWith("UMTS.Identity.MNC")).split(" ")[1];
        // or ARFCN is also here
        out["arfcn"] = _cmdOut.find((line) => line.startsWith("UMTS.Radio.C0")).split(" ")[1];
        break;
      case SRSRAN_4G:
        const enbConfContent = await stTerminal.exec(req.query.containerName, `cat ${ENB_CONF_PATH}`);

        const mccMatch = enbConfContent.match(/^\s*mcc\s*=\s*([0-9]+)/m);
        out["mcc"] = mccMatch ? mccMatch[1] : '';

        const mncMatch = enbConfContent.match(/^\s*mnc\s*=\s*([0-9]+)/m);
        out["mnc"] = mncMatch ? mncMatch[1] : '';

        // For ARFCN, try dl_earfcn first, then fallback to earfcn
        const dlEarfcnMatch = enbConfContent.match(/^\s*dl_earfcn\s*=\s*([0-9]+)/m);
        if (dlEarfcnMatch) {
          out["arfcn"] = dlEarfcnMatch[1];
        } else {
          const earfcnMatch = enbConfContent.match(/^\s*earfcn\s*=\s*([0-9]+)/m);
          out["arfcn"] = earfcnMatch ? earfcnMatch[1] : '';
        }

        const txGainMatch = enbConfContent.match(/^\s*tx_gain\s*=\s*([0-9]+)/m);
        out["tx_gain"] = txGainMatch ? txGainMatch[1] : '';

        const rxGainMatch = enbConfContent.match(/^\s*rx_gain\s*=\s*([0-9]+)/m);
        out["rx_gain"] = rxGainMatch ? rxGainMatch[1] : '';
        break;
      case SRSRAN_5G:
        const gnbConfContent = await stTerminal.execHost(`cat ${GNB_CONF_PATH}`);

        const plmnRegex = /plmn:\s*"?(\d+)"?/;
        const arfcnRegex = /dl_arfcn:\s*(\d+)/;
        //const bandRegex = /band:\s*(\d+)/;
        const txGainRegex = /tx_gain:\s*(\d+)/;
        const rxGainRegex = /rx_gain:\s*(\d+)/;

        const plmn = gnbConfContent.match(plmnRegex)?.[1] || null;
        if (plmn != null) {
          const mcc = plmn.substring(0, 3);
          const mnc = plmn.substring(3);
          out["mcc"] = mcc;
          out["mnc"] = mnc
        } else {
          out["mcc"] = '';
          out["mnc"] = '';
        }
        out["arfcn"] = gnbConfContent.match(arfcnRegex)?.[1] || '';
        //out["band"] = gnbConfContent.match(bandRegex)?.[1] || '';
        out["tx_gain"] = gnbConfContent.match(txGainRegex)?.[1] || '';
        out["rx_gain"] = gnbConfContent.match(rxGainRegex)?.[1] || '';
        break;
      default:
        return res.status(404).json({ error: `parameters not implemented yet for ${req.query.containerName}` });
    }

    return res.json({ parameters: out });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: `Failed to fetch parameters: ${err.message}` });
  }
};

/*
  ***********************************
  * Stackstation Service Management *
  ***********************************
*/

const processRunning = (containerName, processName, timeout = 10000, interval = 500, readyCheck = null) => {
  return new Promise((resolve, reject) => {
    const startTime = Date.now();

    const checkProcess = async () => {
      try {
        const cmd = `pgrep -x ${processName}`;
        const result = await stTerminal.exec(containerName, cmd);

        if (!result) {
          return reject(new Error(`Process '${processName}' not running in container '${containerName}'`));
        }

        // if verification function is given, use it
        if (typeof readyCheck === "function") {
          try {
            const ready = await readyCheck();
            if (ready) {
              return resolve(`Process '${processName}' is ready (PID(s): ${result.trim()})`);
            }
          } catch (err) {
            // readyCheck failed, we wait
          }
        } else {
          // no verification test function, just see if process exists
          return resolve(`Process '${processName}' is running (PID(s): ${result.trim()})`);
        }

        if (Date.now() - startTime >= timeout) {
          return reject(new Error(`Timeout: Process '${processName}' not ready in ${timeout}ms`));
        }

        setTimeout(checkProcess, interval);

      } catch (err) {
        console.log(err.message);
        reject(new Error(`Process '${processName}' not running in container '${containerName}'`));
      }
    };

    checkProcess();
  });
};

const killProcesses = async (containerName, processes) => {
  for (process of processes) {
    try {
      await stTerminal.exec(containerName, `pkill ${process}`);
    }
    catch { }
  }
}

exports.updateService = async (req, res) => {
  const params = req.body;
  const containerName = params.containerId;

  // On "start", check SDR first then start container
  if (params.status === "start") {
    try {
      await stTerminal.execHost("uhd_usrp_probe");
    } catch (err) {
      return res.status(404).json({ error: `No SDR detected: ${err.message}` });
    }

    try {
      // SRSRAN_5G launched with processes using docker-compose
      if (containerName != SRSRAN_5G && !await stTerminal.isContainerRunning(containerName))
        await stTerminal.execHost(`docker start ${containerName}`);
    } catch (err) {
      return res.status(500).json({ error: `Failed to start container ${containerName}: ${err.message}` });
    }
  }

  switch (containerName) {
    case OPENBTS_2G:
      if (params.status === "start") {
        try {
          await stTerminal.exec(containerName, "cd /OpenBTS && nohup ./OpenBTS", { detached: true });
          await processRunning(
            containerName,
            "OpenBTS",
            20000,
            1000,
            async () => {
              const cliOutput = await stTerminal.exec(containerName, "/OpenBTS/OpenBTSCLI -c 'version'");
              return cliOutput && !cliOutput.includes("connect stream socket: Connection refused");
            }
          );
          return res.status(200).json({ message: "OpenBTS started" });
        } catch (err) {
          return res.status(500).json({ error: err.message });
        }
      } else if (params.status === "stop") {
        try {
          await killProcesses(containerName, ["OpenBTS", "transceiver"]);
          /*
          await stTerminal.exec(containerName, "pkill OpenBTS");
          const rCode1 = await stTerminal.exec(containerName, "echo $?");
          await stTerminal.exec(containerName, "pkill transceiver");
          const rCode2 = await stTerminal.exec(containerName, "echo $?");
          if ((rCode1.trim() !== "0" && rCode1.trim() !== "1") ||
            (rCode2.trim() !== "0" && rCode2.trim() !== "1")) {
            throw new Error();
          }
          */
        } catch {
          return res.status(500).json({ error: "Failed to end process: OpenBTS" });
        }
        try {
          if (await stTerminal.isContainerRunning(containerName))
            await stTerminal.stopContainer(containerName);
        } catch (err) {
          return res.status(500).json({ error: `Failed to stop container ${containerName}: ${err.message}` });
        }
        return res.status(200).json({ message: "OpenBTS stopped" });
      } else {
        return res.status(404).json({ error: `${params.status} not implemented yet for ${containerName}` });
      }
      break;
    case OPENBTS_3G:
      // before launching:
      // /stackstation/OpenBTS-UMTS/TransceiverRAD1/clkit_61_44mhz.sh
      if (params.status === "start") {
        try {
          //clkit_57_6Mhz.sh
          //await stTerminal.exec(containerName, "/stackstation/OpenBTS-UMTS/TransceiverRAD1/clkit_57_6Mhz.sh");
          //await stTerminal.exec(containerName, "/stackstation/OpenBTS-UMTS/TransceiverRAD1/clkit_61_44mhz.sh");
          await stTerminal.exec(containerName, "uhd_usrp_probe");
          await stCLI.startCLI(containerName, "/OpenBTS", "./OpenBTS-UMTS", "OpenBTS>", "No UHD devices found");
          //console.log(await stCLI.sendCommand(containerName, "config UMTS.Timer.T3212 300"));
          //console.log(await stCLI.sendCommand(containerName, "config Log.Level WARNING"));
          //console.log(await stCLI.sendCommand(containerName, "config UMTS.Radio.C0 10564"));

          return res.status(200).json({ message: "OpenBTS-3G started" });
        } catch (err) {
          return res.status(500).json({ error: err.message });
        }
      } else if (params.status === "stop") {
        try {
          // remove corrupted unix sockets that keep spawning when launching OpenBTS-UMTS
          await stTerminal.exec(containerName, "find /OpenBTS/ -type s -print -delete");
          await stCLI.stopCLI(containerName, "shutdown", "exiting...");
          await killProcesses(containerName, ["OpenBTS-UMTS", "transceiver"]);
          /*
          await stTerminal.exec(containerName, "pkill OpenBTS-UMTS");
          const rCode1 = await stTerminal.exec(containerName, "echo $?");
          await stTerminal.exec(containerName, "pkill transceiver");
          const rCode2 = await stTerminal.exec(containerName, "echo $?");
          /*
          if ((rCode1.trim() !== "0" && rCode1.trim() !== "1") ||
            (rCode2.trim() !== "0" && rCode2.trim() !== "1")) {
            throw new Error();
          }
          */
        } catch (err) {
          return res.status(500).json({ error: `Failed to end process: OpenBTS: ${err.message}` });
        }
        try {
          if (await stTerminal.isContainerRunning(containerName))
            await stTerminal.stopContainer(containerName);
        } catch (err) {
          return res.status(500).json({ error: `Failed to stop container ${containerName}: ${err.message}` });
        }
        return res.status(200).json({ message: "OpenBTS-3G stopped" });
      } else {
        return res.status(404).json({ error: `${params.status} not implemented yet for ${containerName}` });
      }
      break;

    case SRSRAN_4G:
      if (params.status === "start") {
        try {
          await stTerminal.exec(containerName, "nohup srsepc > /var/log/srsepc.log 2>&1 &", { detached: true });
          await processRunning(containerName, "srsepc", 5000, 500);

          await stTerminal.exec(containerName, "nohup srsenb", { detached: true });
          await processRunning(containerName, "srsenb", 10000, 5000);

          return res.status(200).json({ message: "SrsRAN-4G started" });
        } catch (err) {
          return res.status(500).json({ error: err.message });
        }
      } else if (params.status === "stop") {
        try {
          await killProcesses(containerName, ["-15 srsenb", "-15 srsepc"]);
          /*
          const rCode1 = await stTerminal.exec(containerName, "pkill -15 srsenb; echo $?");
          const rCode2 = await stTerminal.exec(containerName, "pkill -15 srsepc; echo $?");

          if ((rCode1.trim() !== "0" && rCode1.trim() !== "1") ||
            (rCode2.trim() !== "0" && rCode2.trim() !== "1")) {
            throw new Error(`Failed to kill processes: srsenb(${rCode1}), srsepc(${rCode2})`);
          }
          */

          // Give processes time to exit gracefully
          await new Promise(resolve => setTimeout(resolve, 3000));

          if (await stTerminal.isContainerRunning(containerName)) {
            await stTerminal.stopContainer(containerName);
          }
          // Delete temp log file
          await stTerminal.exec(containerName, "rm /var/log/srsepc.log");
          return res.status(200).json({ message: "SrsRAN-4G stopped successfully" });
        } catch (err) {
          return res.status(500).json({ error: `Failed to stop SrsRAN-4G: ${err.message}` });
        }
      }
      return res.status(404).json({ error: `${params.status} not implemented yet for ${containerName}` });
      break;
    case SRSRAN_5G:
      if (params.status === "start") {
        try {
          await stTerminal.startComposeContainer(SRSRAN_5G_DOCKER_COMPOSE_PATH);
          await stTerminal.execHost(
            `docker logs -f --since "$(docker inspect --format='{{.State.StartedAt}}' ${OPEN5GS})" ${OPEN5GS} 2>&1 | sed $'s/\\x1b\\[[0-9;]*m//g' > ${OPEN5GS_LOGS} &`
          );
          await new Promise(resolve => setTimeout(resolve, 5000));
          return res.status(200).json({ message: "SrsRAN-5G started" });
        } catch (err) {
          return res.status(400).json({ error: `Failed to start SrsRAN - 5G: ${err.message}` });
        }
      } else if (params.status === "stop") {
        try {
          await stTerminal.stopComposeContainer(SRSRAN_5G_DOCKER_COMPOSE_PATH);
          await new Promise(resolve => setTimeout(resolve, 5000));
          await stTerminal.execHost(`rm ${OPEN5GS_LOGS}`);
          return res.status(200).json({ message: "SrsRAN-5G stopped successfully" });
        } catch (err) {
          return res.status(400).json({ error: `Failed to stop SrsRAN - 5G: ${err.message}` });
        }
      }
      return res.status(404).json({ error: `${params.status} not implemented yet for ${containerName}` });
      break;
    default:
      return res.status(404).json({ error: `Service not implemented for ${containerName}` });
  }
};

/*
  ***********************
  * Stackstation Logger *
  ***********************
*/

exports.getLogs = async (req, res) => {
  let result = {}
  switch (req.query.container) {
    case OPENBTS_2G:
      try {
        await processRunning(req.query.container, "OpenBTS", 16000, 4000)
      }
      catch {
        return res.status(404).json({ error: "Process is not running" });
      }

      let out;
      try {
        out = await stTerminal.exec(req.query.container, `/OpenBTS/OpenBTSCLI -c tmsis`);
      }
      catch (err) {
        return res.status(400).json({ error: `Failed to fetch logs: ${err.message} ` });
      }
      let lines = out.split(/\r?\n|\r|\n/g).filter(line => line.trim() !== '');
      const fields = lines[0].trim().split(/\s+/);

      for (const field of fields) {
        result[field] = [];
      }

      // Process each line after the header
      for (const line of lines.slice(1)) {
        const values = line.trim().split(/\s+/);
        for (let i = 0; i < fields.length; i++) {
          result[fields[i]].push(values[i] || null); // put null if value missing
        }
      }
      break;
    case OPENBTS_3G:
      try {
        await processRunning(req.query.container, "OpenBTS-UMTS", 16000, 4000)
      }
      catch {
        return res.status(404).json({ error: "Process is not running" });
      }
      try {
        result = await stTerminal.execHost(`cat ${OPENBTS_3G_LOGS} `);
      }
      catch { }
      break;
    case SRSRAN_4G:
      try {
        await processRunning(req.query.container, "srsenb", 16000, 4000)
        await processRunning(req.query.container, "srsepc", 16000, 4000)
      }
      catch {
        return res.status(404).json({ error: "Process is not running" });
      }

      try {
        result = await stTerminal.exec(SRSRAN_4G, "cat /var/log/srsepc.log");
      }
      catch { }
      break;
    case SRSRAN_5G:
      try {
        await processRunning(req.query.container, "gnb", 16000, 4000)
      }
      catch {
        return res.status(404).json({ error: "Process is not running" });
      }

      try {
        result = await stTerminal.execHost(`cat ${OPEN5GS_LOGS}`);
      }
      catch { }
      break;
  }
  return res.status(200).json({ log: result });
}

