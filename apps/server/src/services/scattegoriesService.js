import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, "../../data/scattegories");

function normalizeWord(word) {
  if (!word) return "";
  return word
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");
}

let cache = null;

function loadData() {
  if (cache) return cache;
  try {
    const samplePath = path.resolve(DATA_DIR, "data.json");
    if (fs.existsSync(samplePath)) {
      const raw = fs.readFileSync(samplePath, "utf8");
      cache = JSON.parse(raw);
      return cache;
    }
  } catch (err) {
    console.error("Failed to load scattegories data", err);
  }
  cache = {};
  return cache;
}

export function getRandomCategoryLetter() {
  const data = loadData();
  const categories = Object.keys(data);
  if (!categories.length) return { category: "Countries", letter: "H", key: "Countries_H" };
  const category = categories[Math.floor(Math.random() * categories.length)];
  const letters = Object.keys(data[category] || {});
  const letter = letters.length ? letters[Math.floor(Math.random() * letters.length)] : "A";
  return { category, letter, key: `${category}_${letter}` };
}

export function isValidWord(category, letter, word) {
  if (!word) return false;
  const data = loadData();
  const list = (data[category] && data[category][letter]) || [];
  const normalized = normalizeWord(word);
  return list.some((w) => normalizeWord(w) === normalized);
}

export function scoreAnswers(category, letter, playerAnswers = [], opponentAnswers = []) {
  // Scoring choice: both-correct = 1, unique correct = 1, invalid = 0
  const accepted = [];
  const invalid = [];
  const normalizedOpponent = new Set(opponentAnswers.map((w) => normalizeWord(w)));

  for (const a of playerAnswers) {
    if (isValidWord(category, letter, a)) {
      accepted.push(a);
    } else {
      invalid.push(a);
    }
  }

  return { accepted, invalid, score: accepted.length };
}

export default { loadData, getRandomCategoryLetter, isValidWord, scoreAnswers };
