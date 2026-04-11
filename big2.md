# Big 2 (Web Version) Design
I would like to create a web version of Big 2 where there are two players only. Each player takes turns

In order to implement this, we will also need to add a basic form of authentication where a user enters a unique password to identify who the current player is and whose turn it is in the game.

There will be two users that need to be added to the authentication:
- First user will be "Jeff: 121199"
- Second user will be "Helen: 120299"
- Users will only need to enter a passcode to enter the site
- If a user enters a wrong passcode, they will be rejected from the site
- If a user enters the correct passcode, they will be accepted to the site
- Their credentials will be saved as a cookie so that re-authentication is not required

We will be using our existing web server and add a new directory (apps/web/src/pages/big2.astro) to implement this.

There are existing images for all the cards stored in `apps/web/src/imgs/cards/[Number][Suit].png` where number is one-of {"A", 2-9, "J", "Q", "K"} and the suit is one-of {"D", "C", "H", "S"}.

When the cards are dealt, the user will see their own cards using existing images. The user will also see the other player's cards but only the back-side of the card depending on how many cards they have left. In this case, the `apps/web/src/imgs/cards/purple_back.png` will be used to show the cards.

We want this game to be mobile friendly so we should have overlap when displaying the cards to not take up too much space.

When playing the cards, the latest play is shown to the user so that they know what a valid move is.

---------------------

# Big 2 (Chinese Version) — Rule Specification

## 1. Players and Objective
- Players: typically 4 (3–4 possible).
- Deck: standard 52-card deck (no jokers).
- Goal: be the first player to play all cards from your hand.

---

# 2. Card Ordering

## Rank order (lowest → highest)
3 < 4 < 5 < 6 < 7 < 8 < 9 < 10 < J < Q < K < A < 2

- 2 is the highest rank.

## Suit order (lowest → highest)
♦ Diamonds < ♣ Clubs < ♥ Hearts < ♠ Spades

- Used as a tiebreaker when ranks are equal.

Example:
7♠ > 7♥ > 7♣ > 7♦

---

# 3. Setup
1. Shuffle a 52-card deck.
2. Deal 13 cards to each player.
3. The player holding 3♦ (three of diamonds) starts or the card closest to three of diamonds if no player has a three of diamonds
4. The first play must include the 3♦ (three of diamonds) or the card closest to three of diamonds if no player has a three of diamonds.

---

# 4. Valid Plays (Combinations)

## Basic combinations
- Single: 1 card
- Pair: 2 cards of the same rank
- Triple: 3 cards of the same rank

## Five-card combinations (ranked lowest → highest)
1. Straight (5 consecutive ranks)
2. Flush (all cards same suit)
3. Full House (triple + pair)
4. Four of a Kind + 1 extra card
5. Straight Flush

---

# 5. Turn Structure

Play proceeds clockwise.

On a player's turn they may:

1. Play a valid combination that:
   - Has the same number/type of cards as the previous play
   - Beats the previous play

OR

2. Pass.

Notes:
- Passing is always allowed.
- Players who pass may play again later in the same trick if play returns.

---

# 6. How Plays Beat Each Other

## Singles
- Higher rank wins.
- If ranks equal, higher suit wins.

## Pairs
- Higher rank pair wins.
- If equal rank, compare highest suit within the pair.

## Triples
- Higher rank triple wins.

## Five-card hands
Compare by category first:
Straight < Flush < Full House < Four of a Kind < Straight Flush

If categories match, compare highest card according to standard poker-style rules.

---

# 7. End of a Trick (Reset)

A trick ends when all other players pass after a play.

Then:
- The last player who played wins the trick.
- That player starts a new trick.
- The new trick can begin with any valid combination.

---

# 8. Winning the Game

The first player to play all cards from their hand wins the round.

Optional variants:
- Other players receive penalty points based on the number of cards remaining in their hands.

---

# 9. Simplified Gameplay Loop
deal 13 cards to each player
starting_player = player with 3♦

current_play = starting_player.play(includes 3♦)

while no player has empty hand:
    for player in clockwise order:
        if player can play higher same-type combination:
            choose play or pass
        else:
            pass

    if all other players pass:
        last_player resets trick
        last_player chooses any valid combination