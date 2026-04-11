import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 8787),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/couple-food",
  googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY || "",
  vancouverLat: Number(process.env.VANCOUVER_LAT || 49.2827),
  vancouverLng: Number(process.env.VANCOUVER_LNG || -123.1207),
  searchRadiusMeters: Number(process.env.SEARCH_RADIUS_METERS || 40000),
  // Big 2 game config
  sessionSecret: process.env.SESSION_SECRET || "big2-dev-secret-change-in-prod",
  sessionMaxAge: Number(process.env.SESSION_MAX_AGE || 7 * 24 * 60 * 60 * 1000), // 7 days
  big2Users: {
    jeff: process.env.JEFF_PASSCODE || "121199",
    helen: process.env.HELEN_PASSCODE || "120299"
  },
  pollInterval: Number(process.env.POLL_INTERVAL || 2000) // 2 seconds
};
