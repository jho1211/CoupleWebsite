import { Router } from "express";
import { env } from "../config/env.js";

export const big2AuthRouter = Router();

/**
 * POST /api/big2/auth/login
 * Login with passcode and create session
 */
big2AuthRouter.post("/login", (req, res) => {
  const { passcode } = req.body;

  if (!passcode) {
    return res.status(400).json({ error: "Passcode required" });
  }

  let userId = null;
  let userName = null;

  if (passcode === env.big2Users.jeff) {
    userId = "jeff";
    userName = "Jeff";
  } else if (passcode === env.big2Users.helen) {
    userId = "helen";
    userName = "Helen";
  } else {
    return res.status(401).json({ error: "Invalid passcode" });
  }

  // Store in session
  req.session.userId = userId;
  req.session.userName = userName;
  req.session.save((err) => {
    if (err) {
      return res.status(500).json({ error: "Failed to save session" });
    }
    res.json({ userId, userName });
  });
});

/**
 * POST /api/big2/auth/logout
 * Clear session
 */
big2AuthRouter.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: "Failed to logout" });
    }
    res.clearCookie("connect.sid");
    res.json({ success: true });
  });
});

/**
 * GET /api/big2/auth/me
 * Get current user info
 */
big2AuthRouter.get("/me", (req, res) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Not authenticated" });
  }

  res.json({
    userId: req.session.userId,
    userName: req.session.userName
  });
});
