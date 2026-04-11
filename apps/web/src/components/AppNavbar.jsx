import { AppBar, Button, Stack, Toolbar, Typography } from "@mui/material";

export default function AppNavbar() {
  return (
    <AppBar position="sticky" color="transparent" elevation={0} sx={{ backdropFilter: "blur(8px)" }}>
      <Toolbar sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 800 }}>
          Helen and Jeff
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button color="inherit" href="/" variant="text">
            Restaurants
          </Button>
          <Button color="inherit" href="/login" variant="text">
            Big 2
          </Button>
        </Stack>
      </Toolbar>
    </AppBar>
  );
}