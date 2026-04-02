import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 8787),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/couple-food",
  googlePlacesApiKey: process.env.GOOGLE_PLACES_API_KEY || "",
  vancouverLat: Number(process.env.VANCOUVER_LAT || 49.2827),
  vancouverLng: Number(process.env.VANCOUVER_LNG || -123.1207),
  searchRadiusMeters: Number(process.env.SEARCH_RADIUS_METERS || 40000)
};
