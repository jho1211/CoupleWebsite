import { Router } from "express";
import mongoose from "mongoose";
import { Game } from "../models/Game.js";
import * as gameLogic from "../services/gameLogic.js";

export const big2GamesRouter = Router();

const DISPLAY_RANK_ORDER = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const DISPLAY_SUIT_ORDER = { D: 0, C: 1, H: 2, S: 3 };

function sortCardsForDisplay(cards) {
  return [...cards].sort((a, b) => {
    const rankDiff = DISPLAY_RANK_ORDER.indexOf(a.rank) - DISPLAY_RANK_ORDER.indexOf(b.rank);
    if (rankDiff !== 0) return rankDiff;
    return (DISPLAY_SUIT_ORDER[a.suit] ?? -1) - (DISPLAY_SUIT_ORDER[b.suit] ?? -1);
  });
}

function getOpeningCandidate(hand) {
  const sortedForRules = gameLogic.sortCards(hand);
  return sortedForRules[0] || null;
}

function isValidCombo(cards) {
  if (!cards || cards.length === 0) return false;
  if (cards.length === 1) return gameLogic.isSingle(cards);
  if (cards.length === 2) return gameLogic.isPair(cards);
  if (cards.length === 3) return gameLogic.isTriple(cards);
  if (cards.length === 5) return gameLogic.classify5CardHand(cards) !== null;
  return false;
}

/**
 * Middleware to ensure user is authenticated
 */
function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  next();
}

big2GamesRouter.use(requireAuth);

/**
 * POST /api/big2/games
 * Create a new game or join existing waiting game
 */
big2GamesRouter.post("/", async (req, res) => {
  try {
    const userId = req.session.userId;

    // Reuse any open game for this fixed two-player setup.
    const openGame = await Game.findOne({
      status: { $in: ["waiting", "active"] }
    })
      .sort({ updatedAt: -1 })
      .lean();

    if (openGame) {
      if (openGame.status === "waiting") {
        const gameToUpdate = await Game.findById(openGame._id);
        gameToUpdate.status = "active";
        gameToUpdate.updatedAt = new Date();
        await gameToUpdate.save();
        return res.status(200).json(gameToUpdate.toJSON());
      }

      return res.status(200).json(openGame);
    }

    // Check if user already has an active game
    const existingGame = await Game.findOne({
      status: { $in: ["waiting", "active"] },
      "players.id": userId
    }).lean();

    if (existingGame) {
      return res.status(200).json(existingGame);
    }

    // Create new game with both players
    const deck = gameLogic.createDeck();
    const { player1, player2 } = gameLogic.dealCards(deck);

    // Determine hand assignment and store in display order.
    const jeffHand = sortCardsForDisplay(player1);
    const helenHand = sortCardsForDisplay(player2);

    // Determine starter from Big 2 ordering: lowest available opening card starts.
    const jeffOpening = getOpeningCandidate(player1);
    const helenOpening = getOpeningCandidate(player2);

    let startingPlayerId = "jeff";
    let startingCard = jeffOpening;

    if (
      jeffOpening &&
      helenOpening &&
      gameLogic.compareCards(helenOpening, jeffOpening) < 0
    ) {
      startingPlayerId = "helen";
      startingCard = helenOpening;
    }

    const game = new Game({
      status: "active",
      players: [
        {
          id: "jeff",
          name: "Jeff",
          hand: jeffHand,
          hasPlayed: false
        },
        {
          id: "helen",
          name: "Helen",
          hand: helenHand,
          hasPlayed: false
        }
      ],
      currentPlayer: startingPlayerId,
      deck: [],
      discardPile: [],
      playHistory: [],
      startingPlayer: startingPlayerId,
      firstPlayCard: startingCard,
      passCount: 0,
      cardsOnTable: 0
    });

    await game.save();
    res.status(201).json(JSON.parse(JSON.stringify(game)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/big2/games/:gameId
 * Get game state
 */
big2GamesRouter.get("/:gameId", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.gameId)) {
      return res.status(400).json({ error: "Invalid gameId" });
    }

    const game = await Game.findById(req.params.gameId);
    if (!game) {
      return res.status(404).json({ error: "Game not found" });
    }

    // Check if current user is in this game
    const isPlayer = game.players.some((p) => p.id === req.session.userId);
    if (!isPlayer) {
      return res.status(403).json({ error: "Not a player in this game" });
    }

    // Build response with hidden opponent hand
    const response = {
      _id: game._id,
      status: game.status,
      currentPlayer: game.currentPlayer,
      players: game.players.map((p) => ({
        id: p.id,
        name: p.name,
        handCount: p.hand.length,
        hand: p.id === req.session.userId ? sortCardsForDisplay(p.hand) : null // Only show own hand
      })),
      discardPile: game.discardPile,
      winner: game.winner,
      playHistory: game.playHistory,
      myId: req.session.userId,
      firstPlayCard: game.firstPlayCard,
      cardsOnTable: game.cardsOnTable
    };

    res.json(response);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/big2/games/:gameId/join
 * Second player joins game
 */
big2GamesRouter.post("/:gameId/join", async (req, res) => {
  try {
    const game = await Game.findById(req.params.gameId);
    if (!game) {
      return res.status(404).json({ error: "Game not found" });
    }

    if (game.status !== "waiting") {
      return res.status(400).json({ error: "Game is not accepting players" });
    }

    const userId = req.session.userId;
    const isAlreadyPlayer = game.players.some((p) => p.id === userId);
    if (isAlreadyPlayer) {
      return res.status(400).json({ error: "You are already in this game" });
    }

    // Game is ready to start
    game.status = "active";
    game.updatedAt = new Date();
    await game.save();

    res.json(game);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/big2/games/:gameId/move
 * Submit a move (play cards or pass)
 */
big2GamesRouter.post("/:gameId/move", async (req, res) => {
  try {
    const { action, cards } = req.body;
    const userId = req.session.userId;

    if (!action || !["play", "pass"].includes(action)) {
      return res.status(400).json({ error: "Invalid action" });
    }

    const game = await Game.findById(req.params.gameId);
    if (!game) {
      return res.status(404).json({ error: "Game not found" });
    }

    if (game.status !== "active") {
      return res.status(400).json({ error: "Game is not active" });
    }

    if (game.currentPlayer !== userId) {
      return res.status(400).json({ error: "Not your turn" });
    }

    const playerIndex = game.players.findIndex((p) => p.id === userId);
    const player = game.players[playerIndex];

    if (action === "pass") {
      if (game.discardPile.length === 0) {
        return res.status(400).json({ error: "Cannot pass on a fresh trick" });
      }

      const lastPlay = [...game.playHistory]
        .reverse()
        .find((entry) => entry.action === "play");

      if (!lastPlay) {
        return res.status(400).json({ error: "Invalid game state: no previous play to pass against" });
      }

      // In 2-player mode, one pass ends the trick immediately.
      game.passCount = 0;
      game.discardPile = [];
      game.cardsOnTable = 0;
      game.currentPlayer = lastPlay.playerId;

      game.playHistory.push({
        playerId: userId,
        cards: [],
        action: "pass",
        timestamp: new Date()
      });
    } else if (action === "play") {
      if (!cards || cards.length === 0) {
        return res.status(400).json({ error: "Must provide cards to play" });
      }

      // Validate cards are in player's hand
      for (const card of cards) {
        const cardExists = player.hand.some(
          (c) => c.rank === card.rank && c.suit === card.suit
        );
        if (!cardExists) {
          return res.status(400).json({ error: "Card not in your hand" });
        }
      }

      // Validate play against previous play
      if (game.discardPile.length > 0) {
        const validation = gameLogic.validatePlay(cards, game.discardPile);
        if (!validation.valid) {
          return res.status(400).json({ error: validation.error });
        }
      } else {
        if (!isValidCombo(cards)) {
          return res.status(400).json({ error: "Invalid card combination" });
        }

        if (game.playHistory.length === 0) {
          // First play: must include first play card
          const hasFirstCard = cards.some(
            (c) =>
              c.rank === game.firstPlayCard.rank &&
              c.suit === game.firstPlayCard.suit
          );
          if (!hasFirstCard) {
            return res.status(400).json({
              error: `First play must include ${game.firstPlayCard.rank}${game.firstPlayCard.suit}`
            });
          }
        }
      }

      // Remove cards from hand
      for (const card of cards) {
        player.hand = player.hand.filter(
          (c) => !(c.rank === card.rank && c.suit === card.suit)
        );
      }

      // Keep remaining hand sorted after each move.
      player.hand = sortCardsForDisplay(player.hand);

      // Update game state
      game.discardPile = cards;
      game.cardsOnTable = cards.length;
      game.passCount = 0;
      game.playHistory.push({
        playerId: userId,
        cards,
        action: "play",
        timestamp: new Date()
      });

      // Check for winner
      if (gameLogic.checkWinner(player.hand)) {
        game.status = "finished";
        game.winner = userId;
      }

      // Switch turn
      game.currentPlayer = game.currentPlayer === "jeff" ? "helen" : "jeff";
    }

    game.updatedAt = new Date();
    await game.save();

    // Return updated game state (same as GET)
    const response = {
      _id: game._id,
      status: game.status,
      currentPlayer: game.currentPlayer,
      players: game.players.map((p) => ({
        id: p.id,
        name: p.name,
        handCount: p.hand.length,
        hand: p.id === userId ? sortCardsForDisplay(p.hand) : null
      })),
      discardPile: game.discardPile,
      winner: game.winner,
      playHistory: game.playHistory,
      myId: userId,
      firstPlayCard: game.firstPlayCard,
      cardsOnTable: game.cardsOnTable
    };

    res.json(response);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
