// Big 2 Game Logic Service

// Card rank order
const RANK_ORDER = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"];
const SUIT_ORDER = { D: 0, C: 1, H: 2, S: 3 };

/**
 * Get rank index (higher = stronger)
 */
export function getRankIndex(rank) {
  return RANK_ORDER.indexOf(rank);
}

/**
 * Get suit index (higher = stronger)
 */
export function getSuitIndex(suit) {
  return SUIT_ORDER[suit] || -1;
}

/**
 * Compare two cards: returns 1 if card1 > card2, -1 if card1 < card2, 0 if equal
 */
export function compareCards(card1, card2) {
  const rank1 = getRankIndex(card1.rank);
  const rank2 = getRankIndex(card2.rank);

  if (rank1 !== rank2) return rank1 > rank2 ? 1 : -1;

  const suit1 = getSuitIndex(card1.suit);
  const suit2 = getSuitIndex(card2.suit);

  return suit1 > suit2 ? 1 : suit1 < suit2 ? -1 : 0;
}

/**
 * Sort cards by rank then suit
 */
export function sortCards(cards) {
  return [...cards].sort((a, b) => {
    const rankDiff = getRankIndex(a.rank) - getRankIndex(b.rank);
    if (rankDiff !== 0) return rankDiff;
    return getSuitIndex(a.suit) - getSuitIndex(b.suit);
  });
}

/**
 * Create and shuffle a 52-card deck
 */
export function createDeck() {
  const suits = ["D", "C", "H", "S"];
  const ranks = ["3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A", "2"];
  const deck = [];

  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ rank, suit });
    }
  }

  return shuffleDeck(deck);
}

/**
 * Shuffle deck (Fisher-Yates)
 */
export function shuffleDeck(deck) {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Deal 13 cards to each player
 */
export function dealCards(deck) {
  return {
    player1: deck.slice(0, 13),
    player2: deck.slice(13, 26)
  };
}

/**
 * Find card closest to 3D
 */
export function findStartingCard(hand) {
  const threeIndex = RANK_ORDER.indexOf("3");

  // Find closest by rank (prefer 3 of any suit, then 4, etc.)
  for (let i = threeIndex; i < RANK_ORDER.length; i++) {
    const rank = RANK_ORDER[i];
    const card = hand.find((c) => c.rank === rank);
    if (card) return card;
  }

  return hand[0]; // Fallback to first card
}

/**
 * Check if cards form a valid single
 */
export function isSingle(cards) {
  return cards.length === 1;
}

/**
 * Check if cards form a valid pair
 */
export function isPair(cards) {
  return (
    cards.length === 2 &&
    cards[0].rank === cards[1].rank
  );
}

/**
 * Check if cards form a valid triple
 */
export function isTriple(cards) {
  return (
    cards.length === 3 &&
    cards[0].rank === cards[1].rank &&
    cards[1].rank === cards[2].rank
  );
}

/**
 * Check if cards form a valid straight (5 consecutive ranks)
 * Note: 2 is NOT allowed in straights
 * 10-J-Q-K-A is the only special case wraparound
 */
export function isStraight(cards) {
  if (cards.length !== 5) return false;

  const sorted = sortCards(cards);
  const ranks = sorted.map((c) => getRankIndex(c.rank));

  // Check for regular consecutive ranks (excluding 2 which is index 12)
  // Valid straights are: 3-4-5-6-7, 4-5-6-7-8, ... 9-10-J-Q-K, 10-J-Q-K-A
  
  // Check for 10-J-Q-K-A (indices 7, 8, 9, 10, 11)
  if (JSON.stringify(ranks.sort((a, b) => a - b)) === JSON.stringify([7, 8, 9, 10, 11])) {
    return true;
  }

  // Check for consecutive sequence (must not include 2 or start before 3)
  const isConsecutive =
    ranks.every((rank, i) => i === 0 || rank === ranks[i - 1] + 1) &&
    ranks[0] >= 0 && // 3 or higher
    ranks[0] <= 7 && // Up to 10
    ranks[4] <= 11; // A (not 2)

  return isConsecutive;
}

/**
 * Check if cards form a valid flush (all same suit)
 */
export function isFlush(cards) {
  if (cards.length !== 5) return false;
  return cards.every((c) => c.suit === cards[0].suit);
}

/**
 * Check if cards form a valid full house (triple + pair)
 */
export function isFullHouse(cards) {
  if (cards.length !== 5) return false;

  const sorted = sortCards(cards);
  const ranks = sorted.map((c) => c.rank);

  return (
    (ranks[0] === ranks[1] &&
      ranks[1] === ranks[2] &&
      ranks[3] === ranks[4]) ||
    (ranks[0] === ranks[1] &&
      ranks[2] === ranks[3] &&
      ranks[3] === ranks[4])
  );
}

/**
 * Check if cards form four of a kind + 1 kicker
 */
export function isFourOfAKind(cards) {
  if (cards.length !== 5) return false;

  const sorted = sortCards(cards);
  const ranks = sorted.map((c) => c.rank);

  return (
    (ranks[0] === ranks[1] &&
      ranks[1] === ranks[2] &&
      ranks[2] === ranks[3]) ||
    (ranks[1] === ranks[2] &&
      ranks[2] === ranks[3] &&
      ranks[3] === ranks[4])
  );
}

/**
 * Check if cards form a valid straight flush
 */
export function isStraightFlush(cards) {
  return isStraight(cards) && isFlush(cards);
}

/**
 * Classify a 5-card hand
 */
export function classify5CardHand(cards) {
  if (isStraightFlush(cards)) return 5; // Highest
  if (isFourOfAKind(cards)) return 4;
  if (isFullHouse(cards)) return 3;
  if (isFlush(cards)) return 2;
  if (isStraight(cards)) return 1; // Lowest
  return null; // Not a valid 5-card combo
}

/**
 * Compare single cards: returns 1 if card1 > card2
 */
export function compareSingles(card1, card2) {
  return compareCards(card1, card2);
}

/**
 * Compare pairs: returns 1 if pair1 > pair2
 */
export function comparePairs(pair1, pair2) {
  const rankDiff = getRankIndex(pair1[0].rank) - getRankIndex(pair2[0].rank);
  if (rankDiff !== 0) return rankDiff > 0 ? 1 : -1;

  // Same rank, compare suits
  const suit1 = Math.max(getSuitIndex(pair1[0].suit), getSuitIndex(pair1[1].suit));
  const suit2 = Math.max(getSuitIndex(pair2[0].suit), getSuitIndex(pair2[1].suit));

  return suit1 > suit2 ? 1 : suit1 < suit2 ? -1 : 0;
}

/**
 * Compare triples: returns 1 if triple1 > triple2
 */
export function compareTriples(triple1, triple2) {
  const rankDiff = getRankIndex(triple1[0].rank) - getRankIndex(triple2[0].rank);
  return rankDiff > 0 ? 1 : rankDiff < 0 ? -1 : 0;
}

/**
 * Get highest card in a hand (for 5-card comparison)
 */
export function getHighestCard(cards) {
  return cards.reduce((max, card) =>
    compareCards(max, card) >= 0 ? max : card
  );
}

/**
 * Compare two 5-card hands: returns 1 if hand1 > hand2
 */
export function compare5CardHands(hand1, hand2) {
  const class1 = classify5CardHand(hand1);
  const class2 = classify5CardHand(hand2);

  if (class1 !== class2) return class1 > class2 ? 1 : -1;

  // Same category, compare by highest card in hand
  // For flush, suit ranking applies
  if (isFlush(hand1) && isFlush(hand2)) {
    const suit1 = getSuitIndex(hand1[0].suit);
    const suit2 = getSuitIndex(hand2[0].suit);
    if (suit1 !== suit2) return suit1 > suit2 ? 1 : -1;

    // Same suit, compare highest card
    const high1 = getHighestCard(hand1);
    const high2 = getHighestCard(hand2);
    return compareCards(high1, high2);
  }

  // For other combos, just compare highest card
  const high1 = getHighestCard(hand1);
  const high2 = getHighestCard(hand2);
  return compareCards(high1, high2);
}

/**
 * Validate a play against previous play
 * Returns { valid: boolean, error?: string }
 */
export function validatePlay(cards, previousPlay) {
  if (cards.length === 0 || !previousPlay || previousPlay.length === 0) {
    return { valid: false, error: "Invalid play" };
  }

  // Must have same number of cards
  if (cards.length !== previousPlay.length) {
    return { valid: false, error: "Must play same number of cards" };
  }

  const cardCount = cards.length;

  if (cardCount === 1) {
    return compareSingles(cards[0], previousPlay[0]) > 0
      ? { valid: true }
      : { valid: false, error: "Must play a higher card" };
  }

  if (cardCount === 2) {
    if (!isPair(cards) || !isPair(previousPlay)) {
      return { valid: false, error: "Must play a pair" };
    }
    return comparePairs(cards, previousPlay) > 0
      ? { valid: true }
      : { valid: false, error: "Must play a higher pair" };
  }

  if (cardCount === 3) {
    if (!isTriple(cards) || !isTriple(previousPlay)) {
      return { valid: false, error: "Must play a triple" };
    }
    return compareTriples(cards, previousPlay) > 0
      ? { valid: true }
      : { valid: false, error: "Must play a higher triple" };
  }

  if (cardCount === 5) {
    const class1 = classify5CardHand(cards);
    const class2 = classify5CardHand(previousPlay);

    if (class1 === null) {
      return { valid: false, error: "Invalid 5-card combination" };
    }

    return compare5CardHands(cards, previousPlay) > 0
      ? { valid: true }
      : { valid: false, error: "Must play a higher 5-card hand" };
  }

  return { valid: false, error: "Invalid number of cards" };
}

/**
 * Check if player has won
 */
export function checkWinner(hand) {
  return hand.length === 0;
}
