import mongoose from "mongoose";

const cardSchema = new mongoose.Schema({
  rank: { type: String, required: true }, // A, 2-10, J, Q, K
  suit: { type: String, required: true } // D, C, H, S
});

const playerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true }, // "jeff" or "helen"
    name: { type: String, required: true },
    hand: [cardSchema],
    hasPlayed: { type: Boolean, default: false }
  },
  { _id: false }
);

const gameSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["waiting", "active", "finished"],
      default: "waiting"
    },
    players: [playerSchema],
    currentPlayer: { type: String, required: true }, // "jeff" or "helen"
    deck: [cardSchema],
    discardPile: [cardSchema],
    playHistory: [
      {
        playerId: String,
        cards: [cardSchema],
        action: { type: String, enum: ["play", "pass"] },
        timestamp: { type: Date, default: Date.now }
      }
    ],
    winner: String,
    startingPlayer: String,
    firstPlayCard: cardSchema, // Card closest to 3D that starts the game
    passCount: { type: Number, default: 0 }, // Track consecutive passes
    cardsOnTable: { type: Number, default: 0 }, // How many cards in the last play
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

// Index for quick lookups
gameSchema.index({ createdAt: -1 });
gameSchema.index({ status: 1 });

export const Game = mongoose.model("Game", gameSchema);
