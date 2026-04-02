import { Router } from "express";
import { searchRestaurant } from "../services/googlePlaces.js";

export const addressLookupRouter = Router();

addressLookupRouter.get("/", async (req, res, next) => {
  try {
    const name = String(req.query.name || "").trim();
    if (!name) {
      return res.status(400).json({ error: "Query parameter 'name' is required" });
    }

    const result = await searchRestaurant(name);
    return res.json(result);
  } catch (error) {
    next(error);
  }
});
