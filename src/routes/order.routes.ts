
import { Router } from "express";
import {
  previewOrder,
  placeOrder,
  getOrder,
  getUserOrders,
  cancelOrder
} from "../services/order.service.js";
import {
  authenticate,
  type AuthenticatedRequest
} from "../middleware/auth.middleware.js";

const router = Router();

// All order routes require authentication
router.use(authenticate);

// POST /api/orders/preview
router.post("/preview", (req: AuthenticatedRequest, res) => {
  try {
    const preview = previewOrder(req.user!);

    return res.status(200).json({
      success: true,
      data: preview
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not preview order";

    return res.status(400).json({
      success: false,
      message
    });
  }
});

// POST /api/orders/place
router.post("/place", (req: AuthenticatedRequest, res) => {
  try {
    const { confirmationId } = req.body;

    if (
      typeof confirmationId !== "string" ||
      !confirmationId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Confirmation ID is required"
      });
    }

    const order = placeOrder(req.user!, confirmationId);

    return res.status(201).json({
      success: true,
      data: order
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not place order";

    return res.status(400).json({
      success: false,
      message
    });
  }
});

// GET /api/orders
router.get("/", (req: AuthenticatedRequest, res) => {
  return res.status(200).json({
    success: true,
    data: getUserOrders(req.user!.id)
  });
});

// GET /api/orders/:orderId
router.get("/:orderId", (req: AuthenticatedRequest, res) => {
  const order = getOrder(
    req.user!.id,
    String(req.params.orderId)
  );

  if (!order) {
    return res.status(404).json({
      success: false,
      message: "Order not found"
    });
  }

  return res.status(200).json({
    success: true,
    data: order
  });
});

// POST /api/orders/:orderId/cancel
router.post("/:orderId/cancel", (req: AuthenticatedRequest, res) => {
  try {
    const order = cancelOrder(
      req.user!.id,
      String(req.params.orderId)
    );

    return res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not cancel order";

    return res.status(400).json({
      success: false,
      message
    });
  }
});

export default router;
