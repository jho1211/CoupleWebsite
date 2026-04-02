import { env } from "../config/env.js";

function buildTextSearchUrl(name) {
  const baseUrl = "https://maps.googleapis.com/maps/api/place/textsearch/json";
  const params = new URLSearchParams({
    query: `${name} restaurant`,
    location: `${env.vancouverLat},${env.vancouverLng}`,
    radius: String(env.searchRadiusMeters),
    type: "restaurant",
    key: env.googlePlacesApiKey
  });

  return `${baseUrl}?${params.toString()}`;
}

export async function searchRestaurant(name) {
  if (!env.googlePlacesApiKey) {
    return {
      candidates: [
        {
          name,
          address: "Manual entry required (GOOGLE_PLACES_API_KEY not configured)",
          googleRating: 0,
          googleReviewCount: 0,
          placeId: "",
          coordinates: {
            lat: env.vancouverLat,
            lng: env.vancouverLng
          }
        }
      ]
    };
  }

  const response = await fetch(buildTextSearchUrl(name));
  if (!response.ok) {
    throw new Error("Google Places lookup failed");
  }

  const data = await response.json();
  if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
    throw new Error(`Google Places error: ${data.status}`);
  }

  const candidates = (data.results || []).slice(0, 5).map((item) => ({
    name: item.name || name,
    address: item.formatted_address || "",
    googleRating: item.rating || 0,
    googleReviewCount: item.user_ratings_total || 0,
    placeId: item.place_id || "",
    coordinates: {
      lat: item.geometry?.location?.lat ?? env.vancouverLat,
      lng: item.geometry?.location?.lng ?? env.vancouverLng
    }
  }));

  return { candidates };
}
