import React, { useState, useEffect, useRef } from "react";
import {
  Container,
  Stack,
  CircularProgress,
  Alert,
  Button,
  Box,
  Typography,
  Paper,
} from "@mui/material";
import { fetchGame, submitMove, logoutBig2 } from "../lib/api";
import AppNavbar from "./AppNavbar";

const cardImageModules = import.meta.glob("../imgs/cards/*.png", {
  eager: true,
  import: "default"
});

const cardImages = Object.fromEntries(
  Object.entries(cardImageModules).map(([path, rawSrc]) => {
    const filename = path.split("/").pop().replace(".png", "");
    const normalizedSrc =
      typeof rawSrc === "string" ? rawSrc : rawSrc?.src || "";
    return [filename, normalizedSrc];
  })
);

const cardBackImage = cardImages.purple_back;

function getCardImageSrc(card) {
  if (!card) return cardBackImage;
  const key = `${card.rank}${card.suit}`;
  return cardImages[key] || cardBackImage;
}

export default function BigTwoApp({ gameId, currentPlayer }) {
  const resolvedGameId =
    gameId ||
    (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("gameId")
      : null);
  const resolvedCurrentPlayer =
    currentPlayer ||
    (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("playerId")
      : null);

  const [game, setGame] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [syncWarning, setSyncWarning] = useState(false);
  const [selectedCards, setSelectedCards] = useState([]);
  const pollIntervalRef = useRef(null);

  // Verify stale state and sync
  const syncGameState = async () => {
    if (!resolvedGameId || resolvedGameId === "null") return;

    try {
      const freshGame = await fetchGame(resolvedGameId);
      if (game && JSON.stringify(game) !== JSON.stringify(freshGame)) {
        setSyncWarning(true);
        setTimeout(() => setSyncWarning(false), 3000);
      }
      setGame(freshGame);
    } catch (err) {
      console.error("Sync error:", err);
    }
  };

  // Initial load
  useEffect(() => {
    const loadGame = async () => {
      if (!resolvedGameId || resolvedGameId === "null") {
        setError("Missing or invalid gameId in URL");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");
      try {
        const freshGame = await fetchGame(resolvedGameId);
        setGame(freshGame);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    loadGame();
  }, [resolvedGameId]);

  // 2-second polling loop
  useEffect(() => {
    pollIntervalRef.current = setInterval(syncGameState, 2000);
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [resolvedGameId]);

  const toggleCardSelection = (card) => {
    const cardId = `${card.rank}${card.suit}`;
    setSelectedCards((prev) => {
      if (prev.find((c) => `${c.rank}${c.suit}` === cardId)) {
        return prev.filter((c) => `${c.rank}${c.suit}` !== cardId);
      } else {
        return [...prev, card];
      }
    });
  };

  const handlePlayCards = async () => {
    if (selectedCards.length === 0) {
      setError("Select at least one card to play");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await submitMove(resolvedGameId, {
        action: "play",
        cards: selectedCards,
      });
      setSelectedCards([]);
      await syncGameState();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePass = async () => {
    setIsSubmitting(true);
    setError("");
    setSelectedCards([]);
    try {
      await submitMove(resolvedGameId, { action: "pass" });
      await syncGameState();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutBig2();
      window.location.href = "/login";
    } catch (err) {
      setError(err.message);
    }
  };

  if (isLoading) {
    return (
      <Box sx={{ pb: 4 }}>
        <AppNavbar />
        <Container
          maxWidth="sm"
          sx={{ display: "flex", justifyContent: "center", mt: 4 }}
        >
          <CircularProgress />
        </Container>
      </Box>
    );
  }

  if (error && !game) {
    return (
      <Box sx={{ pb: 4 }}>
        <AppNavbar />
        <Container maxWidth="sm" sx={{ mt: 2 }}>
          <Alert severity="error">{error}</Alert>
          <Button onClick={handleLogout} sx={{ mt: 2 }}>
            Back to Login
          </Button>
        </Container>
      </Box>
    );
  }

  if (!game) {
    return (
      <Box sx={{ pb: 4 }}>
        <AppNavbar />
        <Container maxWidth="sm" sx={{ mt: 2 }}>
          <Alert severity="warning">Game not found</Alert>
          <Button onClick={handleLogout} sx={{ mt: 2 }}>
            Back to Login
          </Button>
        </Container>
      </Box>
    );
  }

  // Show waiting screen if game hasn't started
  if (game.status === "waiting") {
    return (
      <Box sx={{ pb: 4 }}>
        <AppNavbar />
        <Container maxWidth="sm" sx={{ mt: 6 }}>
          <Paper
            sx={{
              p: 4,
              textAlign: "center",
              backgroundImage: "linear-gradient(135deg, #e6d7ff 0%, #e1c4ff 100%)"
            }}
          >
            <Stack spacing={3}>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                🎴 Game Created
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Waiting for opponent to join...
              </Typography>
              <CircularProgress sx={{ mx: "auto" }} />
              <Typography variant="caption" color="text.secondary">
                Game ID: {resolvedGameId}
              </Typography>
              <Button
                variant="outlined"
                onClick={handleLogout}
                fullWidth
              >
                Logout
              </Button>
            </Stack>
          </Paper>
        </Container>
      </Box>
    );
  }

  // Show winner screen if game is finished
  if (game.status === "finished") {
    return (
      <Box sx={{ pb: 4 }}>
        <AppNavbar />
        <Container maxWidth="sm" sx={{ mt: 6 }}>
          <Paper sx={{ p: 4, textAlign: "center" }}>
            <Stack spacing={3}>
              <Typography variant="h4" sx={{ fontWeight: 700 }}>
                🎉 Game Over!
              </Typography>
              <Typography variant="h6">
                {game.winner === resolvedCurrentPlayer ? "You Won! 🏆" : `${game.players.find(p => p.id === game.winner)?.name} Won`}
              </Typography>
              <Button
                variant="contained"
                onClick={handleLogout}
                fullWidth
              >
                Return to Login
              </Button>
            </Stack>
          </Paper>
        </Container>
      </Box>
    );
  }

  const isMyTurn = game.currentPlayer === resolvedCurrentPlayer;
  const opponent = game.players.find((p) => p.id !== resolvedCurrentPlayer);
  const myPlayer = game.players.find((p) => p.id === resolvedCurrentPlayer);

  return (
    <Box sx={{ pb: 4 }}>
      <AppNavbar />
      <Container maxWidth="sm" sx={{ mt: 2, mb: 4 }}>
        {syncWarning && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Game state synced from server.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Stack spacing={2}>
        {/* Game Header */}
        <Paper
          sx={{
            p: 2,
            textAlign: "center",
            backgroundImage:
              "linear-gradient(135deg, #e6d7ff 0%, #e1c4ff 100%)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center"
          }}
        >
          <Box>
            <Typography variant="h6">
              {isMyTurn ? "Your Turn" : `${opponent?.name}'s Turn`}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {myPlayer?.name} vs {opponent?.name}
            </Typography>
          </Box>
          <Button
            size="small"
            variant="text"
            onClick={handleLogout}
          >
            Logout
          </Button>
        </Paper>

        {/* Opponent Hand Display */}
        <Paper sx={{ p: 2, bgcolor: "#f5f5f5" }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            {opponent?.name}'s Hand ({opponent?.handCount || 0} cards)
          </Typography>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              overflowX: "auto",
              pb: 0.5
            }}
          >
            {Array(opponent?.handCount || 0)
              .fill(null)
              .map((_, i, arr) => (
                <Box
                  key={i}
                  component="img"
                  src={cardBackImage}
                  alt="Hidden opponent card"
                  sx={{
                    width: { xs: 48, sm: 56 },
                    height: { xs: 72, sm: 84 },
                    borderRadius: 0.5,
                    objectFit: "cover",
                    border: "1px solid rgba(0,0,0,0.15)",
                    ml: i === 0 ? 0 : { xs: -2.75, sm: -2.25 },
                    zIndex: i,
                    boxShadow: 1,
                    flexShrink: 0,
                    mr: i === arr.length - 1 ? 0.5 : 0
                  }}
                />
              ))}
          </Box>
        </Paper>

        {/* Discard Pile / Latest Play */}
        {game.discardPile && game.discardPile.length > 0 && (
          <Paper sx={{ p: 2, bgcolor: "#fff3e0" }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Last Play ({game.discardPile.length} card{game.discardPile.length !== 1 ? "s" : ""})
            </Typography>
            <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
              {game.discardPile.map((card, i) => (
                <Box
                  key={i}
                  component="img"
                  src={getCardImageSrc(card)}
                  alt={`${card.rank}${card.suit}`}
                  sx={{
                    width: 50,
                    height: 75,
                    border: "2px solid #ff9800",
                    borderRadius: 1,
                    objectFit: "cover"
                  }}
                />
              ))}
            </Stack>
          </Paper>
        )}

        {/* My Hand Display */}
        <Paper sx={{ p: 2, bgcolor: "#e8f5e9" }}>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Your Hand ({myPlayer?.handCount || 0} cards)
            {selectedCards.length > 0 && (
              <Typography
                component="span"
                sx={{ ml: 1, color: "#1976d2", fontWeight: "bold" }}
              >
                ({selectedCards.length} selected)
              </Typography>
            )}
          </Typography>
          <Box
            sx={{
              display: "flex",
              alignItems: "flex-end",
              overflowX: "auto",
              pb: 0.5
            }}
          >
            {myPlayer?.hand &&
              myPlayer.hand.map((card, i, arr) => {
                const isSelected = selectedCards.some(
                  (c) => c.rank === card.rank && c.suit === card.suit
                );
                return (
                  <Box
                    key={`${card.rank}${card.suit}`}
                    onClick={() => {
                      if (!isMyTurn) return;
                      toggleCardSelection(card);
                    }}
                    sx={{
                      width: { xs: 56, sm: 66 },
                      height: { xs: 84, sm: 98 },
                      background: isSelected
                        ? "linear-gradient(135deg, #1976d2 0%, #1565c0 100%)"
                        : "#fff",
                      border: isSelected
                        ? "2px solid #0d47a1"
                        : "1px solid #bbb",
                      borderRadius: 1,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      p: 0.35,
                      cursor: isMyTurn ? "pointer" : "default",
                      transition: "all 0.2s",
                      opacity: isMyTurn ? 1 : 0.6,
                      // Keep a slight fan effect while improving tap targets on mobile.
                      ml: i === 0 ? 0 : { xs: -1.5, sm: -2 },
                      zIndex: isSelected ? 100 + i : i,
                      mt: isSelected ? -1.5 : 0,
                      flexShrink: 0,
                      mr: i === arr.length - 1 ? 0.5 : 0,
                      touchAction: "manipulation",
                      "&:hover": isMyTurn
                        ? {
                            transform: "translateY(-4px)",
                            boxShadow: 2,
                          }
                        : {}
                    }}
                  >
                    <Box
                      component="img"
                      src={getCardImageSrc(card)}
                      alt={`${card.rank}${card.suit}`}
                      sx={{
                        width: "100%",
                        height: "100%",
                        borderRadius: 0.5,
                        objectFit: "cover"
                      }}
                    />
                  </Box>
                );
              })}
          </Box>
        </Paper>

        {/* Action Buttons */}
        {isMyTurn ? (
          <Stack direction="row" spacing={1}>
            <Button
              variant="contained"
              onClick={handlePlayCards}
              disabled={isSubmitting || selectedCards.length === 0}
              fullWidth
            >
              {isSubmitting ? (
                <CircularProgress size={20} sx={{ mr: 1 }} />
              ) : null}
              Play Cards
            </Button>
            <Button
              variant="outlined"
              onClick={handlePass}
              disabled={isSubmitting}
              fullWidth
            >
              Pass
            </Button>
          </Stack>
        ) : (
          <Alert severity="info">Waiting for {opponent?.name}'s turn...</Alert>
        )}
        </Stack>
      </Container>
    </Box>
  );
}
