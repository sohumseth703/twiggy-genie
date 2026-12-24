
import { Router } from "express";
import {
  addToCart,
  getCart,
  updateCartItem,
  clearCart
} from "../services/cart.service.js";
import {
  authenticate,
  type AuthenticatedRequest
} from "../middleware/auth.middleware.js";

const router = Router();

// All cart endpoints require authentication
router.use(authenticate);

// GET /api/cart
router.get("/", (req: AuthenticatedRequest, res) => {
  const cart = getCart(req.user!.id);

  return res.status(200).json({
    success: true,
    data: cart
  });
});

// POST /api/cart/items
router.post("/items", (req: AuthenticatedRequest, res) => {
  try {
    const { dishId, quantity } = req.body;

    if (
      typeof dishId !== "string" ||
      !dishId.trim() ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid dishId and quantity (1–20) are required"
      });
    }

    const cart = addToCart(req.user!, dishId, quantity);

    return res.status(200).json({
      success: true,
      data: cart
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not add item";

    return res.status(400).json({
      success: false,
      message
    });
  }
});

// PATCH /api/cart/items/:dishId
router.patch("/items/:dishId", (req: AuthenticatedRequest, res) => {
  try {
    const { quantity } = req.body;

    if (
      !Number.isInteger(quantity) ||
      quantity < 0 ||
      quantity > 20
    ) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be between 0 and 20"
      });
    }

    const cart = updateCartItem(
  req.user!,
  String(req.params.dishId),
  quantity
);

    return res.status(200).json({
      success: true,
      data: cart
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not update cart";

    return res.status(400).json({
      success: false,
      message
    });
  }
});

// DELETE /api/cart
router.delete("/", (req: AuthenticatedRequest, res) => {
  const cart = clearCart(req.user!.id);

  return res.status(200).json({
    success: true,
    data: cart
  });
});

export default router;
