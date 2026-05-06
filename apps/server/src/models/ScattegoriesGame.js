import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    word: { type: String },
    savedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const playerSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    answers: [answerSchema],
    timeLeftMs: { type: Number, default: 120000 },
    lastSavedAt: { type: Date },
    finishedAt: { type: Date },
    finished: { type: Boolean, default: false }
  },
  { _id: false }
);

const scattegoriesSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["waiting", "active", "finished"],
      default: "waiting"
    },
    category: { type: String, required: true },
    letter: { type: String, required: true },
    pregeneratedKey: { type: String },
    players: [playerSchema],
    result: {
      type: mongoose.Schema.Types.Mixed
    },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

scattegoriesSchema.index({ createdAt: -1 });

export const ScattegoriesGame = mongoose.model("ScattegoriesGame", scattegoriesSchema);
