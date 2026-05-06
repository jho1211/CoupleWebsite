import React, { useState, useEffect, useRef } from "react";
import { Container, Stack, CircularProgress, Alert, Button, Box, Typography, Paper, TextField } from "@mui/material";
import { createScattegoriesGame, fetchScattegoriesGame, saveScattegoriesGame, submitScattegoriesAnswers, resetScattegoriesGame, verifyScattegoriesAnswer, logoutBig2 } from "../lib/api";
import AppNavbar from "./AppNavbar";

function normalizeWords(rawWords = []) {
  return (rawWords || [])
    .filter((entry) => typeof entry === "string")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

async function buildValidatedAnswers(gameId, words) {
  const normalized = normalizeWords(words);
  const validated = await Promise.all(
    normalized.map(async (word) => {
      const result = await verifyScattegoriesAnswer(gameId, word);
      return { word: result.answer || word, isCorrect: Boolean(result.isValid) };
    })
  );
  return validated;
}

export default function ScattegoriesApp({ gameId: propGameId, currentPlayer }) {
  const resolvedGameId = propGameId || (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("gameId") : null);
  const resolvedCurrentPlayer = currentPlayer || (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("playerId") : null);

  const [game, setGame] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentAnswer, setCurrentAnswer] = useState("");
  const [answers, setAnswers] = useState([]);
  const [isAddingAnswer, setIsAddingAnswer] = useState(false);
  const [timeLeftMs, setTimeLeftMs] = useState(120000);
  const pollRef = useRef(null);
  const autosaveRef = useRef(null);
  const answersRef = useRef([]);
  const timeLeftMsRef = useRef(120000);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setError("");
      try {
        if (!resolvedGameId) {
          const created = await createScattegoriesGame();
          window.history.replaceState({}, "", `?gameId=${created._id}&playerId=${resolvedCurrentPlayer || created.players[0].id}`);
          setGame(created);
        } else {
          const g = await fetchScattegoriesGame(resolvedGameId);
          setGame(g);
          const me = g.players.find((p) => p.id === (resolvedCurrentPlayer || g.myId));
          if (me && Array.isArray(me.answers)) {
            const validatedAnswers = await buildValidatedAnswers(resolvedGameId, me.answers);
            setAnswers(validatedAnswers);
          }
          if (me && typeof me.timeLeftMs === "number") {
            setTimeLeftMs(me.timeLeftMs);
          } else {
            setTimeLeftMs(120000);
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedGameId]);

  // Polling
  useEffect(() => {
    if (!resolvedGameId) return;
    pollRef.current = setInterval(async () => {
      try {
        const g = await fetchScattegoriesGame(resolvedGameId);
        setGame(g);
      } catch (err) {
        console.error("Poll error", err);
      }
    }, 2000);
    return () => clearInterval(pollRef.current);
  }, [resolvedGameId, resolvedCurrentPlayer]);

  // Autosave every 5s (answers and timer)
  useEffect(() => {
    if (!resolvedGameId) return;
    autosaveRef.current = setInterval(async () => {
      try {
        await saveScattegoriesGame(resolvedGameId, {
          answers: answersRef.current.map((entry) => entry.word),
          timeLeftMs: timeLeftMsRef.current
        });
      } catch (err) {
        console.error("Autosave failed", err);
      }
    }, 5000);
    return () => clearInterval(autosaveRef.current);
  }, [resolvedGameId]);

  // Keep refs in sync with state for autosave
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    timeLeftMsRef.current = timeLeftMs;
  }, [timeLeftMs]);

  // Simple countdown derived from server-provided timeLeftMs
  useEffect(() => {
    let t = null;
    if (game) {
      t = setInterval(() => {
        setTimeLeftMs((prev) => Math.max(0, prev - 1000));
      }, 1000);
    }
    return () => clearInterval(t);
  }, [game]);

  const handleAddAnswer = async () => {
    const word = currentAnswer.trim();
    if (!word || !resolvedGameId) return;

    setError("");
    setIsAddingAnswer(true);
    try {
      const result = await verifyScattegoriesAnswer(resolvedGameId, word);
      setAnswers((prev) => [...prev, { word: result.answer || word, isCorrect: Boolean(result.isValid) }]);
      setCurrentAnswer("");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsAddingAnswer(false);
    }
  };

  const handleAnswerKeyDown = async (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    await handleAddAnswer();
  };

  const handleSubmit = async () => {
    setError("");
    try {
      await submitScattegoriesAnswers(resolvedGameId, { answers: answers.map((entry) => entry.word) });
      const g = await fetchScattegoriesGame(resolvedGameId);
      setGame(g);
      setTimeLeftMs(0);
      const me = g.players.find((p) => p.id === (resolvedCurrentPlayer || g.myId));
      if (me && Array.isArray(me.answers)) {
        const validatedAnswers = await buildValidatedAnswers(resolvedGameId, me.answers);
        setAnswers(validatedAnswers);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReset = async () => {
    try {
      const r = await resetScattegoriesGame(resolvedGameId);
      setGame(r.game);
      setAnswers([]);
      setCurrentAnswer("");
      setTimeLeftMs(120000);
    } catch (err) {
      setError(err.message);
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
        <Container maxWidth="sm" sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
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

  const me = game.players.find((p) => p.id === (resolvedCurrentPlayer || game.myId));
  const opponent = game.players.find((p) => p.id !== (resolvedCurrentPlayer || game.myId));

  return (
    <Box sx={{ pb: 4 }}>
      <AppNavbar />
      <Container maxWidth="sm" sx={{ mt: 2, mb: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Stack spacing={2}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" align="center">
                Name all the {game.category} that start with "{game.letter}"
            </Typography>
            <Typography variant="h5" align="center" sx={{ color: "error.main", fontWeight: 700 }}>
              {Math.ceil(timeLeftMs / 1000)}
            </Typography>
          </Paper>

          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Your Answers</Typography>
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1}>
                <TextField
                  value={currentAnswer}
                  onChange={(e) => setCurrentAnswer(e.target.value)}
                  onKeyDown={handleAnswerKeyDown}
                  placeholder="Type an answer and press Enter"
                  disabled={me?.finished || isAddingAnswer}
                  fullWidth
                />
                <Button
                  variant="contained"
                  onClick={handleAddAnswer}
                  disabled={me?.finished || isAddingAnswer || !currentAnswer.trim()}
                >
                  Add
                </Button>
              </Stack>

              {answers.length === 0 && (
                <Typography variant="body2" color="text.secondary">
                  No answers added yet.
                </Typography>
              )}

              {answers.map((entry, index) => (
                <Paper
                  key={`${entry.word}-${index}`}
                  variant="outlined"
                  sx={{
                    px: 1.5,
                    py: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    borderColor: entry.isCorrect ? "success.main" : "error.main",
                    bgcolor: entry.isCorrect ? "rgba(46,125,50,0.08)" : "rgba(211,47,47,0.08)"
                  }}
                >
                  <Typography sx={{ color: entry.isCorrect ? "success.main" : "error.main", fontWeight: 600 }}>
                    {entry.word}
                  </Typography>
                  <Typography sx={{ color: entry.isCorrect ? "success.main" : "error.main", fontWeight: 700 }}>
                    {entry.isCorrect ? "\u2713" : "X"}
                  </Typography>
                </Paper>
              ))}
            </Stack>
          </Paper>

          <Stack direction="row" spacing={1}>
            <Button variant="contained" onClick={handleSubmit} fullWidth disabled={me?.finished}>
              Submit Answers
            </Button>
          </Stack>

          {me?.finished && opponent && !opponent.finished && (
            <Paper sx={{ p: 2, bgcolor: "rgba(25, 118, 210, 0.08)" }}>
              <Typography variant="body2" align="center" sx={{ fontWeight: 600, color: "primary.main" }}>
                Waiting for the other player to finish...
              </Typography>
            </Paper>
          )}

          {game.status === "finished" && game.result && (
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" sx={{ mb: 2, textAlign: "center" }}>Results</Typography>
              <Box sx={{ display: "flex", gap: 2 }}>
                {game.players.map((player) => {
                  const playerResult = game.result.players[player.id];
                  const isWinner = game.result.winner === player.id;
                  const allAnswers = [...(playerResult?.accepted || []), ...(playerResult?.invalid || [])];

                  return (
                    <Box key={player.id} sx={{ flex: 1, border: "1px solid #ccc", borderRadius: 1, p: 1.5 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                        {isWinner ? "👑 " : ""}{player.name}
                      </Typography>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, color: "primary.main", mb: 2 }}>
                        Score: {playerResult?.score || 0}
                      </Typography>
                      <Stack spacing={0.75}>
                        {allAnswers.length === 0 ? (
                          <Typography variant="body2" color="text.secondary">
                            No answers submitted
                          </Typography>
                        ) : (
                          allAnswers.map((answer, idx) => {
                            const isAccepted = playerResult?.accepted?.includes(answer);
                            return (
                              <Box
                                key={idx}
                                sx={{
                                  px: 1,
                                  py: 0.5,
                                  borderRadius: 0.5,
                                  bgcolor: isAccepted ? "rgba(46,125,50,0.08)" : "rgba(211,47,47,0.08)",
                                  display: "flex",
                                  justifyContent: "space-between",
                                  alignItems: "center"
                                }}
                              >
                                <Typography sx={{ color: isAccepted ? "success.main" : "error.main", fontWeight: 500 }}>
                                  {answer}
                                </Typography>
                                <Typography sx={{ color: isAccepted ? "success.main" : "error.main", fontWeight: 700, ml: 1 }}>
                                  {isAccepted ? "✓" : "✗"}
                                </Typography>
                              </Box>
                            );
                          })
                        )}
                      </Stack>
                    </Box>
                  );
                })}
              </Box>
              <Button variant="contained" onClick={handleReset} fullWidth sx={{ mt: 2 }}>
                Play Again
              </Button>
            </Paper>
          )}
        </Stack>
      </Container>
    </Box>
  );
}
