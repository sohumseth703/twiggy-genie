
import { Router } from "express";
import { registerUser } from "../services/user.service.js";
import type { DietType } from "../types/user.types.js";

const router = Router();

const validDiets: DietType[] = [
  "veg",
  "jain",
  "eggetarian",
  "nonveg"
];

// POST /api/eval/token
router.post("/token", async (req, res) => {
  try {
    const { diet, allergens, city, budget } = req.body;

    if (
      !validDiets.includes(diet) ||
      !Array.isArray(allergens) ||
      !allergens.every((item) => typeof item === "string") ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof budget !== "number" ||
      !Number.isFinite(budget) ||
      budget <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid evaluation profile"
      });
    }

    const uniqueId = crypto.randomUUID();

    const result = await registerUser({
      name: "Evaluation User",
      email: `eval-${uniqueId}@twiggy.local`,
      password: crypto.randomUUID(),
      city,
      address: `${city}, India`,
      diet,
      allergens,
      budget
    });

    return res.status(201).json({
      token: result.token
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Could not create evaluation token"
    });
  }
});

export default router;
