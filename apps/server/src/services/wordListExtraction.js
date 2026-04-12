import { mkdir, readFile, readdir, writeFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WORD_LIST_PATH = path.resolve(__dirname, "../config/word_list.txt");
const DATA_DIR_PATH = path.resolve(__dirname, "../data");

const TOTAL_LETTERS = 7;
const MIN_WORD_LENGTH = 3;
const MIN_VOWELS = 2;
const MAX_GENERATION_ATTEMPTS = 1000;
const ALPHABET = "abcdefghijklmnopqrstuvwxyz";
const VOWELS = new Set(["a", "e", "i", "o", "u"]);

// English letter frequencies (percent-style weights) to bias toward more likely words.
const LETTER_WEIGHTS = {
	a: 8.167,
	b: 1.492,
	c: 2.782,
	d: 4.253,
	e: 12.702,
	f: 2.228,
	g: 2.015,
	h: 6.094,
	i: 6.966,
	j: 0.153,
	k: 0.772,
	l: 4.025,
	m: 2.406,
	n: 6.749,
	o: 7.507,
	p: 1.929,
	q: 0.095,
	r: 5.987,
	s: 6.327,
	t: 9.056,
	u: 2.758,
	v: 0.978,
	w: 2.36,
	x: 0.15,
	y: 1.974,
	z: 0.074,
};

function buildLetterPool(chars) {
	return chars.map((letter) => ({
		letter,
		weight: LETTER_WEIGHTS[letter],
	}));
}

function sampleWeightedWithoutReplacement(pool, count) {
	if (count > pool.length) {
		throw new Error("Cannot sample more unique letters than available pool size.");
	}

	const workingPool = [...pool];
	const sampled = [];

	for (let i = 0; i < count; i += 1) {
		let totalWeight = 0;
		for (const entry of workingPool) {
			totalWeight += entry.weight;
		}

		let cursor = Math.random() * totalWeight;
		let chosenIndex = 0;

		for (let idx = 0; idx < workingPool.length; idx += 1) {
			cursor -= workingPool[idx].weight;
			if (cursor <= 0) {
				chosenIndex = idx;
				break;
			}
		}

		sampled.push(workingPool[chosenIndex].letter);
		workingPool.splice(chosenIndex, 1);
	}

	return sampled;
}

export function generateUniqueLetterSet() {
	const vowelPool = buildLetterPool([...VOWELS]);
	const consonants = [...ALPHABET].filter((ch) => !VOWELS.has(ch));
	const consonantPool = buildLetterPool(consonants);

	const sampledVowels = sampleWeightedWithoutReplacement(vowelPool, MIN_VOWELS);
	const remainingCount = TOTAL_LETTERS - MIN_VOWELS;

	const remainingPool = [
		...consonantPool,
		...vowelPool.filter((entry) => !sampledVowels.includes(entry.letter)),
	];
	const sampledRemaining = sampleWeightedWithoutReplacement(remainingPool, remainingCount);

	const letters = [...sampledVowels, ...sampledRemaining].sort();
	return letters;
}

export function lettersToKey(letters) {
	return [...letters].sort().join("");
}

function wordToBitmask(word) {
	let mask = 0;

	for (let i = 0; i < word.length; i += 1) {
		const code = word.charCodeAt(i);
		if (code < 97 || code > 122) {
			return -1;
		}

		mask |= 1 << (code - 97);
	}

	return mask;
}

function lettersToMask(letters) {
	let mask = 0;
	for (const letter of letters) {
		mask |= 1 << (letter.charCodeAt(0) - 97);
	}
	return mask;
}

export async function loadWordEntries() {
	const content = await readFile(WORD_LIST_PATH, "utf8");
	const lines = content.split(/\r?\n/);
	const entries = [];

	for (const rawLine of lines) {
		const word = rawLine.trim().toLowerCase();
		if (word.length < MIN_WORD_LENGTH) {
			continue;
		}

		const mask = wordToBitmask(word);
		if (mask === -1) {
			continue;
		}

		entries.push({ word, mask });
	}

	return entries;
}

async function ensureDataDir() {
	await mkdir(DATA_DIR_PATH, { recursive: true });
}

export async function loadExistingKeys() {
	await ensureDataDir();

	const files = await readdir(DATA_DIR_PATH);
	const keys = new Set();

	for (const filename of files) {
		if (!filename.endsWith(".json")) {
			continue;
		}

		keys.add(filename.slice(0, -5));
	}

	return keys;
}

export async function generateUniqueKey(existingKeys, maxAttempts = MAX_GENERATION_ATTEMPTS) {
	for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
		const letters = generateUniqueLetterSet();
		const key = lettersToKey(letters);

		if (!existingKeys.has(key)) {
			return { letters, key, attempts: attempt };
		}
	}

	throw new Error(
		`Unable to generate a new letter combination after ${maxAttempts} attempts.`
	);
}

export function filterWordsByLetters(wordEntries, letters) {
	const selectedMask = lettersToMask(letters);
	const words = [];

	for (const entry of wordEntries) {
		if ((entry.mask & ~selectedMask) === 0) {
			words.push(entry.word);
		}
	}

	return words;
}

export async function writeResultFile(key, payload) {
	await ensureDataDir();
	const outputPath = path.join(DATA_DIR_PATH, `${key}.json`);
	await writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
	return outputPath;
}

export async function generateAndPersistWordList() {
	const [existingKeys, wordEntries] = await Promise.all([loadExistingKeys(), loadWordEntries()]);
	const { letters, key, attempts } = await generateUniqueKey(existingKeys);

	const words = filterWordsByLetters(wordEntries, letters);
	const payload = { letters, words };
	const outputPath = await writeResultFile(key, payload);

	return {
		key,
		letters,
		words,
		outputPath,
		attempts,
	};
}

if (import.meta.url === `file://${process.argv[1]}`) {
	generateAndPersistWordList()
		.then((result) => {
			console.log(`letters_key=${result.key}`);
			console.log(`letters=${result.letters.join(",")}`);
			console.log(`words_count=${result.words.length}`);
			console.log(`output=${result.outputPath}`);
			console.log(`attempts=${result.attempts}`);
		})
		.catch((error) => {
			console.error(error.message);
			process.exit(1);
		});
}
