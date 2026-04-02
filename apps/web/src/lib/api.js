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
