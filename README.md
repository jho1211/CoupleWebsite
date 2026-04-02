# Couple Food Tracker

MVP implementation scaffold for a Couple Food Tracker app based on design.md.

## Stack
- Astro + React + MUI frontend
- Express + MongoDB backend
- Google Places lookup proxy on backend

## Project Structure
- apps/web: Astro frontend
- apps/server: Express API

## Setup
1. Copy .env.example to .env and fill in values.
2. Ensure MongoDB is running locally on port 27017 (or set MONGO_URI to your instance).
2. Install dependencies:
   npm install
3. Start local dev:
   npm run dev

## Required Environment Values
- MONGO_URI: MongoDB connection string
- PUBLIC_API_BASE_URL: frontend target for API calls (default http://localhost:8787)
- PUBLIC_MAPBOX_TOKEN: Mapbox public token for map rendering
- GOOGLE_PLACES_API_KEY: backend key for real Places lookup

## Key Endpoints
- GET /api/restaurants
- POST /api/restaurants
- PATCH /api/restaurants/:id
- DELETE /api/restaurants/:id
- GET /api/address-lookup?name=<restaurant>

## Notes
- If GOOGLE_PLACES_API_KEY is not set, address lookup returns a manual-entry placeholder candidate.
- Search defaults to Vancouver center with 40km radius.
