const API_BASE = import.meta.env.PUBLIC_API_BASE_URL || "http://localhost:8787";

export async function fetchRestaurants() {
  const response = await fetch(`${API_BASE}/api/restaurants`);
  if (!response.ok) throw new Error("Failed to load restaurants");
  return response.json();
}

export async function addRestaurant(payload) {
  const response = await fetch(`${API_BASE}/api/restaurants`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to add restaurant");
  return data;
}

export async function updateRestaurant(id, payload) {
  const response = await fetch(`${API_BASE}/api/restaurants/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to update restaurant");
  return data;
}

export async function deleteRestaurant(id) {
  const response = await fetch(`${API_BASE}/api/restaurants/${id}`, {
    method: "DELETE"
  });
  if (!response.ok) throw new Error("Failed to delete restaurant");
}

export async function searchRestaurantByName(name) {
  const params = new URLSearchParams({ name });
  const response = await fetch(`${API_BASE}/api/address-lookup?${params}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Lookup failed");
  return data;
}

// Big 2 Game API endpoints

export async function loginBig2(passcode) {
  const response = await fetch(`${API_BASE}/api/big2/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ passcode }),
    credentials: "include" // Include cookies
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Login failed");
  return data;
}

export async function logoutBig2() {
  const response = await fetch(`${API_BASE}/api/big2/auth/logout`, {
    method: "POST",
    credentials: "include"
  });
  if (!response.ok) throw new Error("Logout failed");
}

export async function createGame() {
  const response = await fetch(`${API_BASE}/api/big2/games`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to create game");
  return data;
}

export async function fetchGame(gameId) {
  if (!gameId || gameId === "null" || gameId === "undefined") {
    throw new Error("Invalid gameId");
  }

  const response = await fetch(`${API_BASE}/api/big2/games/${gameId}`, {
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to load game");
  return data;
}

export async function submitMove(gameId, payload) {
  const response = await fetch(`${API_BASE}/api/big2/games/${gameId}/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to submit move");
  return data;
}

export async function joinGame(gameId) {
  const response = await fetch(`${API_BASE}/api/big2/games/${gameId}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to join game");
  return data;
}

// Scattegories API wrappers
export async function createScattegoriesGame() {
  const response = await fetch(`${API_BASE}/api/scattegories/games`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to create scattegories game");
  return data;
}

export async function fetchScattegoriesGame(gameId) {
  const response = await fetch(`${API_BASE}/api/scattegories/games/${gameId}`, {
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to load scattegories game");
  return data;
}

export async function saveScattegoriesGame(gameId, payload) {
  const response = await fetch(`${API_BASE}/api/scattegories/games/${gameId}/save`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to save game");
  return data;
}

export async function submitScattegoriesAnswers(gameId, payload) {
  const response = await fetch(`${API_BASE}/api/scattegories/games/${gameId}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to submit answers");
  return data;
}

export async function resetScattegoriesGame(gameId) {
  const response = await fetch(`${API_BASE}/api/scattegories/games/${gameId}/reset`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to reset game");
  return data;
}

export async function verifyScattegoriesAnswer(gameId, answer) {
  const response = await fetch(`${API_BASE}/api/scattegories/games/${gameId}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answer }),
    credentials: "include"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Failed to verify answer");
  return data;
}
