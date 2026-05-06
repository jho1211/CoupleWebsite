import express from "express";
import cors from "cors";
import session from "express-session";
import path from "path";
import { existsSync } from "fs";
import { fileURLToPath } from "url";
import { env } from "./config/env.js";
import { connectMongo } from "./config/db.js";
import { restaurantsRouter } from "./routes/restaurants.js";
import { addressLookupRouter } from "./routes/addressLookup.js";
import { big2AuthRouter } from "./routes/big2Auth.js";
import { big2GamesRouter } from "./routes/big2Games.js";
import { scattegoriesGamesRouter } from "./routes/scattegoriesGames.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webDistPath = path.resolve(__dirname, "../../web/dist");

const app = express();

// Configure CORS to allow credentials
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://localhost:4321",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:4321"
    ],
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
  })
);
app.use(express.json());

// Session configuration for Big 2
app.use(
  session({
    secret: env.sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      httpOnly: true,
      sameSite: "lax", // Allow cross-site session cookies for same-scheme requests
      maxAge: env.sessionMaxAge
    }
  })
);

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/restaurants", restaurantsRouter);
app.use("/api/address-lookup", addressLookupRouter);
app.use("/api/big2/auth", big2AuthRouter);
app.use("/api/big2/games", big2GamesRouter);
app.use("/api/scattegories/auth", big2AuthRouter);
app.use("/api/scattegories/games", scattegoriesGamesRouter);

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
