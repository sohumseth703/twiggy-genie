
import { Router } from "express";
import {
  registerUser,
  loginUser
} from "../services/user.service.js";
import {
  authenticate,
  type AuthenticatedRequest
} from "../middleware/auth.middleware.js";
import type { DietType } from "../types/user.types.js";

const router = Router();

const validDiets: DietType[] = [
  "veg",
  "jain",
  "eggetarian",
  "nonveg"
];

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      city,
      address,
      diet,
      allergens,
      budget
    } = req.body;

    if (
      !name || !email || !password ||
      !city || !address ||
      !validDiets.includes(diet) ||
      !Array.isArray(allergens) ||
      !Number.isFinite(budget) ||
      budget <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid or missing registration details"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters"
      });
    }

    const result = await registerUser({
      name,
      email,
      password,
      city,
      address,
      diet,
      allergens,
      budget
    });

    return res.status(201).json({
      success: true,
      data: result
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Registration failed";

    return res.status(409).json({
      success: false,
      message
    });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const result = await loginUser(email, password);

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password"
    });
  }
});

// GET /api/auth/me
router.get(
  "/me",
  authenticate,
  (req: AuthenticatedRequest, res) => {
    const user = req.user!;

    return res.status(200).json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        city: user.city,
        address: user.address,
        diet: user.diet,
        allergens: user.allergens,
        budget: user.budget
      }
    });
  }
);

export default router;
