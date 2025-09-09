const express = require("express");
const cors = require("cors");
const path = require("path");
const app = express();
const port = 3230;

// Allow configurable listen IP via env variable, default to localhost
const listenIP = process.env.LISTEN_IP || "127.0.0.1";

app.use(express.json());
const corsOptions = {
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps, curl)
    if (!origin) return callback(null, true);

    // Allow any local network IP (localhost, 127.*, 192.168.*, 172.*)
    const allowedPatterns = [
      /^http:\/\/localhost(:\d+)?$/,
      /^http:\/\/127\.\d+\.\d+\.\d+(:\d+)?$/,
      /^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/,
      /^http:\/\/172\.\d+\.\d+\.\d+(:\d+)?$/
    ];

    const allowed = allowedPatterns.some((pattern) => pattern.test(origin));
    if (allowed) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
};

app.use(cors(corsOptions));
app.use((req, res, next) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; " +
    "connect-src *;" +
    "img-src 'self' data:; " +
    "style-src 'self' 'unsafe-inline'; " +
    "script-src 'self' 'unsafe-inline';"
  );
  next();
});

// Only serve frontend if running locally
if (listenIP === "127.0.0.1" || listenIP === "localhost") {
  console.log("📦 Serving frontend for local use");
  app.use(express.static(path.join(__dirname, "web")));
} else {
  console.log("🚫 Skipping frontend, backend-only mode");
}

// Boot database
const db = require("./utilities/db");
db.boot();

const { DefaultController } = require("./controllers/DefaultController");
const { GenericCommandController } = require("./controllers/GenericCommandController");
const ContainerController = require("./controllers/ContainerController");
const ImageController = require("./controllers/ImageController");
const GroupController = require("./controllers/GroupController");
const CleanUpController = require("./controllers/CleanUpController");
const StackstationController = require("./controllers/StackstationController");

// Routes
app.get("/", DefaultController);
app.get("/api/generic", GenericCommandController);

app.get("/api/container/fetch", ContainerController.fetch);
app.get("/api/container/fetchById", ContainerController.fetchById);
app.get("/api/container/command", ContainerController.command);
app.get("/api/container/logs", ContainerController.logs);
app.get("/api/container/stats", ContainerController.stats);

app.get("/api/image/fetch", ImageController.fetch);
app.get("/api/image/command", ImageController.command);
app.get("/api/cleanup/command", CleanUpController.command);

app.post("/api/groups", GroupController.create);
app.get("/api/groups", GroupController.fetch);
app.delete("/api/groups", GroupController.delete);

app.post("/api/stackstation/service", StackstationController.updateService);
app.get("/api/stackstation/parameters", StackstationController.fetchContainerParameters);
app.post("/api/stackstation/parameters", StackstationController.setParameters);
app.get("/api/stackstation/logs", StackstationController.getLogs);
app.post("/api/stackstation/service", StackstationController.updateService);

// Start server
app.listen(port, listenIP, () => {
  console.log(`🚀 Server listening on http://${listenIP}:${port}`);
});
