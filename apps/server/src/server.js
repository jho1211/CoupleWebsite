import express from "express";
import cors from "cors";
import path from "path";
import { existsSync } from "fs";
import { fileURLToPath } from "url";
import { env } from "./config/env.js";
import { connectMongo } from "./config/db.js";
import { restaurantsRouter } from "./routes/restaurants.js";
import { addressLookupRouter } from "./routes/addressLookup.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webDistPath = path.resolve(__dirname, "../../web/dist");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/restaurants", restaurantsRouter);
app.use("/api/address-lookup", addressLookupRouter);

if (existsSync(webDistPath)) {
  app.use(express.static(webDistPath));

  // Serve the frontend app for non-API routes.
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path === "/health") {
      return next();
    }
    return res.sendFile(path.join(webDistPath, "index.html"));
  });
}

app.use((error, _req, res, _next) => {
  const status = error?.name === "ValidationError" ? 400 : 500;
  res.status(status).json({
    error: error.message || "Unknown server error"
  });
});

async function start() {
  await connectMongo();
  app.listen(env.port, () => {
    console.log(`Server listening on http://localhost:${env.port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
