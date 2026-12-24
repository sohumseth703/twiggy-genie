
import { Router } from "express";
import { restaurants } from "../services/data.service.js";

const router = Router();

// GET /api/restaurants
router.get("/", (req, res) => {
  const city = req.query.city?.toString().trim().toLowerCase();
  const cuisine = req.query.cuisine?.toString().trim().toLowerCase();
  const openOnly = req.query.openOnly !== "false";

  let results = restaurants;

  if (city) {
    results = results.filter(
      (restaurant) => restaurant.city.toLowerCase() === city
    );
  }

  if (cuisine) {
    results = results.filter(
      (restaurant) => restaurant.cuisine.toLowerCase().includes(cuisine)
    );
  }

  if (openOnly) {
    results = results.filter((restaurant) => restaurant.is_open);
  }

  res.status(200).json({
    success: true,
    count: results.length,
    data: results
  });
});

export default router;
