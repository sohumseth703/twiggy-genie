
import { Router } from "express";
import { dishes, restaurants } from "../services/data.service.js";

const router = Router();

// GET /api/dishes/search
router.get("/search", (req, res) => {
  const city = req.query.city?.toString().trim().toLowerCase();
  const diet = req.query.diet?.toString().trim().toLowerCase();
  const minSpice = Number(req.query.minSpice);
  const maxSpice = Number(req.query.maxSpice);
  const maxPrice = Number(req.query.maxPrice);

  const excludeAllergens =
    req.query.excludeAllergens
      ?.toString()
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean) ?? [];

  let results = dishes;

  // Filter by restaurant city and availability
  results = results.filter((dish) => {
    const restaurant = restaurants.find(
      (item) => item.id === dish.restaurant_id
    );

    return (
      restaurant &&
      restaurant.is_open &&
      (!city || restaurant.city.toLowerCase() === city)
    );
  });

  // Filter by diet
  if (diet === "veg") {
    results = results.filter((dish) => dish.veg_type === "veg");
  } else if (diet === "jain") {
    results = results.filter(
      (dish) => dish.veg_type === "veg" && dish.jain_friendly
    );
  } else if (diet === "nonveg") {
    results = results.filter((dish) => dish.veg_type === "nonveg");
  } else if (diet === "eggetarian") {
    results = results.filter(
      (dish) => dish.veg_type === "veg" || dish.veg_type === "egg"
    );
  }

  // Filter by maximum price
  if (req.query.maxPrice !== undefined && Number.isFinite(maxPrice)) {
    results = results.filter((dish) => dish.price <= maxPrice);
  }

  // Filter by minimum spice level
  if (req.query.minSpice !== undefined && Number.isFinite(minSpice)) {
    results = results.filter((dish) => dish.spice_level >= minSpice);
  }

  // Filter by maximum spice level
  if (req.query.maxSpice !== undefined && Number.isFinite(maxSpice)) {
    results = results.filter((dish) => dish.spice_level <= maxSpice);
  }

  // Exclude dishes containing selected allergens
  if (excludeAllergens.length > 0) {
    results = results.filter(
      (dish) =>
        !dish.allergens.some((allergen) =>
          excludeAllergens.includes(allergen.toLowerCase())
        )
    );
  }

  return res.status(200).json({
    success: true,
    count: results.length,
    filters: {
      city: city || null,
      diet: diet || null,
      maxPrice: req.query.maxPrice ?? null,
      minSpice: req.query.minSpice ?? null,
      maxSpice: req.query.maxSpice ?? null,
      excludeAllergens,
    },
    data: results,
  });
});

export default router;
