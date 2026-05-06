import React, { useState } from "react";
import {
  Container,
  Stack,
  TextField,
  Button,
  Alert,
  Paper,
  Typography,
  CircularProgress,
  Box,
  ToggleButtonGroup,
  ToggleButton
} from "@mui/material";
import { loginBig2, createGame, createScattegoriesGame } from "../lib/api";
import AppNavbar from "./AppNavbar";

export default function GamesLogin() {
  const [passcode, setPasscode] = useState("");
  const [selectedGame, setSelectedGame] = useState("big2");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async () => {
    setError("");
    setIsLoading(true);

    try {
      console.log("Logging in with passcode...");
      const user = await loginBig2(passcode);
      console.log("Login response:", user);

      if (!user || !user.userId) {
        throw new Error("Invalid login response - missing userId");
      }

      console.log("Creating game...");
      const game =
        selectedGame === "scattegories"
          ? await createScattegoriesGame()
          : await createGame();
      console.log("Game response:", game);

      if (!game || !game._id) {
        throw new Error("Invalid game response - missing _id");
      }

      // Redirect to game with gameId and playerId
      const route = selectedGame === "scattegories" ? "scattegories" : "big2";
      const redirectUrl = `/${route}?gameId=${game._id}&playerId=${user.userId}`;
      console.log("Redirecting to:", redirectUrl);
      window.location.href = redirectUrl;
    } catch (err) {
      console.error("Login error:", err);
      setError(err.message);
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleLogin();
    }
  };

  return (
    <Box sx={{ pb: 4 }}>
      <AppNavbar />

      <Container maxWidth="sm" sx={{ mt: 6 }}>
        <Paper
          sx={{
            p: 4,
            backgroundImage: "linear-gradient(135deg, #e6d7ff 0%, #d2afff 100%)",
            borderRadius: 2
          }}
        >
          <Stack spacing={3}>
            <Box sx={{ textAlign: "center" }}>
              <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                {selectedGame === "scattegories" ? "📝 Scattegories" : "🎴 Big 2"}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Select a lobby and enter your passcode
              </Typography>
            </Box>

            <ToggleButtonGroup
              value={selectedGame}
              exclusive
              onChange={(_e, value) => {
                if (value) setSelectedGame(value);
              }}
              fullWidth
            >
              <ToggleButton value="big2">Big 2</ToggleButton>
              <ToggleButton value="scattegories">Scattegories</ToggleButton>
            </ToggleButtonGroup>

            {error && <Alert severity="error">{error}</Alert>}

            <TextField
              type="password"
              placeholder="Enter passcode"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={isLoading}
              fullWidth
              variant="outlined"
              size="small"
            />

            <Button
              variant="contained"
              onClick={handleLogin}
              disabled={isLoading || passcode.length === 0}
              fullWidth
              sx={{
                py: 1.5,
                fontSize: "1rem",
                textTransform: "none"
              }}
            >
              {isLoading ? (
                <>
                  <CircularProgress size={20} sx={{ mr: 1 }} />
                  Logging in...
                </>
              ) : (
                "Login"
              )}
            </Button>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
