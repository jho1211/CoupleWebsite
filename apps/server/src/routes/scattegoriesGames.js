import { Router } from "express";
import mongoose from "mongoose";
import { ScattegoriesGame } from "../models/ScattegoriesGame.js";
import scService from "../services/scattegoriesService.js";

export const scattegoriesGamesRouter = Router();

function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: "Authentication required" });
  next();
}

scattegoriesGamesRouter.use(requireAuth);

function normalizeSubmittedAnswers(rawAnswers) {
  return (rawAnswers || [])
    .filter((value) => typeof value === "string")
    .map((value) => value.trim())
    .filter(Boolean);
}

// POST /api/scattegories/games - create or reuse waiting game
scattegoriesGamesRouter.post("/", async (req, res) => {
  try {
    const userId = req.session.userId;

    // Check for existing game for this user
    const existing = await ScattegoriesGame.findOne({
      status: { $in: ["waiting", "active"] },
      "players.id": userId
    }).lean();
    if (existing) return res.status(200).json(existing);

    // Try to reuse a waiting game
    const waiting = await ScattegoriesGame.findOne({ status: "waiting" }).sort({ updatedAt: -1 }).lean();
    if (waiting) {
      // mark active
      const g = await ScattegoriesGame.findById(waiting._id);
      g.status = "active";
      g.updatedAt = new Date();
      await g.save();
      return res.json(g.toJSON());
    }

    // Create a new game with random category/letter
    const { category, letter, key } = scService.getRandomCategoryLetter();
    const players = [
      { id: "jeff", name: "Jeff", answers: [], timeLeftMs: 120000 },
      { id: "helen", name: "Helen", answers: [], timeLeftMs: 120000 }
    ];

    const game = new ScattegoriesGame({ status: "active", category, letter, pregeneratedKey: key, players });
    await game.save();
    res.status(201).json(JSON.parse(JSON.stringify(game)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET game state
scattegoriesGamesRouter.get("/:gameId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.gameId)) return res.status(400).json({ error: "Invalid gameId" });
    const game = await ScattegoriesGame.findById(req.params.gameId);
    if (!game) return res.status(404).json({ error: "Game not found" });

    const isPlayer = game.players.some((p) => p.id === req.session.userId);
    if (!isPlayer) return res.status(403).json({ error: "Not a player in this game" });

    // Return sanitized state: only include requester's answers/timeLeft
    const response = {
      _id: game._id,
      status: game.status,
      category: game.category,
      letter: game.letter,
      players: game.players.map((p) => ({
        id: p.id,
        name: p.name,
        answers: p.id === req.session.userId ? p.answers.map(a => a.word) : null,
        timeLeftMs: p.id === req.session.userId ? p.timeLeftMs : undefined,
        finished: p.finished
      })),
      result: game.result || null,
      myId: req.session.userId
    };

    res.json(response);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST save - autosave partial answers and timeLeftMs
scattegoriesGamesRouter.post("/:gameId/save", async (req, res) => {
  try {
    const { answers, timeLeftMs } = req.body;
    const userId = req.session.userId;
    if (!mongoose.isValidObjectId(req.params.gameId)) return res.status(400).json({ error: "Invalid gameId" });
    const game = await ScattegoriesGame.findById(req.params.gameId);
    if (!game) return res.status(404).json({ error: "Game not found" });
    const player = game.players.find((p) => p.id === userId);
    if (!player) return res.status(403).json({ error: "Not a player in this game" });

    const normalizedAnswers = normalizeSubmittedAnswers(answers);
    player.answers = normalizedAnswers.map((w) => ({ word: w, savedAt: new Date() }));
    player.timeLeftMs = typeof timeLeftMs === "number" ? timeLeftMs : player.timeLeftMs;
    player.lastSavedAt = new Date();
    game.updatedAt = new Date();
    await game.save();

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST submit - final submit of answers
scattegoriesGamesRouter.post("/:gameId/submit", async (req, res) => {
  try {
    const { answers } = req.body;
    const userId = req.session.userId;
    if (!mongoose.isValidObjectId(req.params.gameId)) return res.status(400).json({ error: "Invalid gameId" });
    const game = await ScattegoriesGame.findById(req.params.gameId);
    if (!game) return res.status(404).json({ error: "Game not found" });
    const player = game.players.find((p) => p.id === userId);
    if (!player) return res.status(403).json({ error: "Not a player in this game" });

    // Check remaining time using lastSavedAt
    const now = Date.now();
    let effectiveLeft = player.timeLeftMs;
    if (player.lastSavedAt) {
      effectiveLeft = Math.max(0, player.timeLeftMs - (now - player.lastSavedAt.getTime()));
    }
    if (effectiveLeft <= 0 && !player.finished) {
      player.finished = true;
      player.finishedAt = new Date();
      await game.save();
      return res.status(400).json({ error: "Time expired" });
    }

    // Accept submission
    const normalizedAnswers = normalizeSubmittedAnswers(answers);
    player.answers = normalizedAnswers.map((w) => ({ word: w, savedAt: new Date() }));
    player.finished = true;
    player.finishedAt = new Date();
    game.updatedAt = new Date();
    await game.save();

    // Fetch fresh copy to avoid race conditions and ensure both players' finished states are current
    const freshGame = await ScattegoriesGame.findById(req.params.gameId);
    
    // If both finished or both timed out, finalize scoring
    if (freshGame && freshGame.players.every((p) => p.finished) && freshGame.status !== "finished") {
      // Score each player
      const [p1, p2] = freshGame.players;
      const p1Words = p1.answers.map((a) => a.word);
      const p2Words = p2.answers.map((a) => a.word);
      const p1Score = scService.scoreAnswers(freshGame.category, freshGame.letter, p1Words, p2Words);
      const p2Score = scService.scoreAnswers(freshGame.category, freshGame.letter, p2Words, p1Words);
      freshGame.result = {
        players: {
          [p1.id]: p1Score,
          [p2.id]: p2Score
        }
      };
      freshGame.status = "finished";
      // Determine winner by score (simple)
      freshGame.result.winner = p1Score.score >= p2Score.score ? p1.id : p2.id;
      await freshGame.save();
    }

    res.json({ ok: true, result: (freshGame?.result) || null });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST verify - verify one answer against current game's category and letter
scattegoriesGamesRouter.post("/:gameId/verify", async (req, res) => {
  try {
    const { answer } = req.body;
    const userId = req.session.userId;

    if (!mongoose.isValidObjectId(req.params.gameId)) {
      return res.status(400).json({ error: "Invalid gameId" });
    }

    if (typeof answer !== "string" || !answer.trim()) {
      return res.status(400).json({ error: "Answer is required" });
    }

    const game = await ScattegoriesGame.findById(req.params.gameId);
    if (!game) return res.status(404).json({ error: "Game not found" });

    const isPlayer = game.players.some((p) => p.id === userId);
    if (!isPlayer) return res.status(403).json({ error: "Not a player in this game" });

    const trimmedAnswer = answer.trim();
    const isValid = scService.isValidWord(game.category, game.letter, trimmedAnswer);

    res.json({ answer: trimmedAnswer, isValid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST reset - resets the game for both players
scattegoriesGamesRouter.post("/:gameId/reset", async (req, res) => {
  try {
    const userId = req.session.userId;
    if (!mongoose.isValidObjectId(req.params.gameId)) return res.status(400).json({ error: "Invalid gameId" });
    const game = await ScattegoriesGame.findById(req.params.gameId);
    if (!game) return res.status(404).json({ error: "Game not found" });
    const isPlayer = game.players.some((p) => p.id === userId);
    if (!isPlayer) return res.status(403).json({ error: "Not a player in this game" });

    // Reset answers and timers, pick a new category/letter
    const { category, letter, key } = scService.getRandomCategoryLetter();
    game.category = category;
    game.letter = letter;
    game.pregeneratedKey = key;
    game.players.forEach((p) => {
      p.answers = [];
      p.timeLeftMs = 120000;
      p.lastSavedAt = null;
      p.finished = false;
      p.finishedAt = null;
    });
    game.result = null;
    game.status = "active";
    await game.save();
    res.json({ ok: true, game: game.toJSON() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
