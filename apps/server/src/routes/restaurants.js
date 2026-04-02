import { Router } from "express";
import { Restaurant } from "../models/Restaurant.js";

export const restaurantsRouter = Router();

restaurantsRouter.get("/", async (_req, res, next) => {
  try {
    const restaurants = await Restaurant.find().sort({ visited: 1, createdAt: -1 }).lean();
    res.json({ restaurants });
  } catch (error) {
    next(error);
  }
});

restaurantsRouter.post("/", async (req, res, next) => {
  try {
    const { name, address, coordinates, googleRating, googleReviewCount, placeId, allowDuplicate } = req.body;

    // Validation
    if (!name || !address || !coordinates) {
      return res.status(400).json({ error: "Name, address, and coordinates are required" });
    }

    const trimmedName = String(name).trim();
    const trimmedAddress = String(address).trim();
    
    if (trimmedName.length < 2) {
      return res.status(400).json({ error: "Restaurant name must be at least 2 characters" });
    }
    
    if (trimmedAddress.length < 5) {
      return res.status(400).json({ error: "Address must be at least 5 characters" });
    }

    if (typeof coordinates.lat !== "number" || typeof coordinates.lng !== "number") {
      return res.status(400).json({ error: "Coordinates must include valid lat and lng numbers" });
    }

    if (coordinates.lat < -90 || coordinates.lat > 90 || coordinates.lng < -180 || coordinates.lng > 180) {
      return res.status(400).json({ error: "Coordinates out of valid geographic range" });
    }

    const duplicateQuery = placeId
      ? { placeId }
      : {
          name: new RegExp(`^${trimmedName}$`, "i"),
          address: new RegExp(`^${trimmedAddress}$`, "i")
        };

    const possibleDuplicate = await Restaurant.findOne(duplicateQuery).lean();
    if (possibleDuplicate && !allowDuplicate) {
      return res.status(409).json({ error: "DUPLICATE: Possible duplicate restaurant exists" });
    }

    const created = await Restaurant.create({
      name: trimmedName,
      address: trimmedAddress,
      coordinates,
      placeId: placeId || "",
      googleRating: Number(googleRating) || 0,
      googleReviewCount: Number(googleReviewCount) || 0,
      visited: false,
      visitedDate: null,
      userRating: null
    });

    return res.status(201).json({ restaurant: created });
  } catch (error) {
    next(error);
  }
});

restaurantsRouter.patch("/:id", async (req, res, next) => {
  try {
    const allowedFields = [
      "name",
      "address",
      "googleRating",
      "googleReviewCount",
      "visited",
      "visitedDate",
      "userRating",
      "coordinates"
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        updates[key] = req.body[key];
      }
    }

    // Auto-set visitedDate when marking visited
    if (updates.visited === true && !updates.visitedDate) {
      updates.visitedDate = new Date();
    } else if (updates.visited === false) {
      updates.visitedDate = null;
    }

    const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });

    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    return res.json({ restaurant });
  } catch (error) {
    next(error);
  }
});

restaurantsRouter.delete("/:id", async (req, res, next) => {
  try {
    const deleted = await Restaurant.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    return res.status(204).send();
  } catch (error) {
    next(error);
  }
});
