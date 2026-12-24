
import { Router } from "express";
import { dishes, restaurants } from "../services/data.service.js";

const router = Router();

// GET /api/restaurants/:restaurantId/menu
router.get("/:restaurantId/menu", (req, res) => {
  const restaurantId = req.params.restaurantId.toUpperCase();

  const restaurant = restaurants.find(
    (item) => item.id === restaurantId
  );

  if (!restaurant) {
    return res.status(404).json({
      success: false,
      message: "Restaurant not found"
    });
  }

  const vegOnly = req.query.vegOnly === "true";

  let menu = dishes.filter(
    (dish) => dish.restaurant_id === restaurantId
  );

  if (vegOnly) {
    menu = menu.filter((dish) => dish.veg_type === "veg");
  }

  return res.status(200).json({
    success: true,
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      city: restaurant.city,
      is_open: restaurant.is_open
    },
    count: menu.length,
    data: menu
  });
});

export default router;
