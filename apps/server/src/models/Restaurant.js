import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    placeId: { type: String, default: "" },
    googleRating: { type: Number, default: 0, min: 0, max: 5 },
    googleReviewCount: { type: Number, default: 0, min: 0 },
    visited: { type: Boolean, default: false },
    visitedDate: { type: Date, default: null },
    userRating: { type: Number, default: null, min: 0, max: 5 },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    }
  },
  {
    timestamps: true
  }
);

restaurantSchema.index({ placeId: 1 });
restaurantSchema.index({ name: 1, address: 1 });

export const Restaurant = mongoose.model("Restaurant", restaurantSchema);
