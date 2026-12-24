
import { randomUUID } from "node:crypto";
import type { Order, OrderStatus } from "../types/order.types.js";
import type { UserProfile } from "../types/user.types.js";
import { getCart, clearCart } from "./cart.service.js";
import { restaurants } from "./data.service.js";

const orders = new Map<string, Order>();

const confirmations = new Map<string, {
  userId: string;
  expiresAt: number;
  cartSnapshot: string;
}>();

const DELIVERY_FEE = 30;
const CONFIRMATION_VALIDITY_MS = 5 * 60 * 1000;

// Create a consistent snapshot of the cart
function createCartSnapshot(userId: string): string {
  const cart = getCart(userId);

  return JSON.stringify({
    items: cart.items,
    subtotal: cart.subtotal
  });
}

// Preview an order before placing it
export function previewOrder(user: UserProfile) {
  const cart = getCart(user.id);

  if (cart.items.length === 0) {
    throw new Error("Your cart is empty");
  }

  const restaurantId = cart.items[0].restaurantId;

  const restaurant = restaurants.find(
    (item) => item.id === restaurantId
  );

  if (!restaurant || !restaurant.is_open) {
    throw new Error("Restaurant is closed or unavailable");
  }

  const total = Number(
    (cart.subtotal + DELIVERY_FEE).toFixed(2)
  );

  if (total > user.budget) {
    throw new Error(
      `Your order total of ₹${total} exceeds your ₹${user.budget} budget, including delivery fee`
    );
  }

  const confirmationId = randomUUID();

  confirmations.set(confirmationId, {
    userId: user.id,
    expiresAt: Date.now() + CONFIRMATION_VALIDITY_MS,
    cartSnapshot: createCartSnapshot(user.id)
  });

  return {
    confirmationId,
    restaurant: restaurant.name,
    items: cart.items,
    subtotal: cart.subtotal,
    deliveryFee: DELIVERY_FEE,
    total,
    deliveryAddress: user.address,
    message: "Please confirm before placing your order."
  };
}

// Place an order only after valid user confirmation
export function placeOrder(
  user: UserProfile,
  confirmationId: string
) {
  const confirmation = confirmations.get(confirmationId);

  if (!confirmation || confirmation.userId !== user.id) {
    throw new Error("Invalid order confirmation");
  }

  if (confirmation.expiresAt < Date.now()) {
    confirmations.delete(confirmationId);
    throw new Error("Order confirmation has expired. Preview again.");
  }

  const cart = getCart(user.id);

  if (cart.items.length === 0) {
    confirmations.delete(confirmationId);
    throw new Error("Your cart is empty");
  }

  // Ensure the cart has not changed since preview
  const currentCartSnapshot = createCartSnapshot(user.id);

  if (confirmation.cartSnapshot !== currentCartSnapshot) {
    confirmations.delete(confirmationId);

    throw new Error(
      "Cart changed after preview. Please preview your order again."
    );
  }

  const restaurantId = cart.items[0].restaurantId;

  const restaurant = restaurants.find(
    (item) => item.id === restaurantId
  );

  if (!restaurant || !restaurant.is_open) {
    confirmations.delete(confirmationId);
    throw new Error("Restaurant is closed or unavailable");
  }

  const subtotal = cart.subtotal;
  const deliveryFee = DELIVERY_FEE;

  const finalTotal = Number(
    (subtotal + deliveryFee).toFixed(2)
  );

  // Enforce the final budget, including delivery
  if (finalTotal > user.budget) {
    confirmations.delete(confirmationId);

    throw new Error(
      `Your order total of ₹${finalTotal} exceeds your ₹${user.budget} budget, including delivery fee`
    );
  }

  const order: Order = {
    id: randomUUID(),
    userId: user.id,
    restaurantId,
    items: cart.items.map((item) => ({ ...item })),
    subtotal,
    deliveryFee,
    total: finalTotal,
    deliveryAddress: user.address,
    status: "PLACED",
    confirmationId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  orders.set(order.id, order);

  // Confirmation can only be used once
  confirmations.delete(confirmationId);

  clearCart(user.id);

  return order;
}

// Get a specific order belonging to a user
export function getOrder(userId: string, orderId: string) {
  const order = orders.get(orderId);

  if (!order || order.userId !== userId) {
    return null;
  }

  return order;
}

// Get all orders belonging to a user
export function getUserOrders(userId: string) {
  return Array.from(orders.values()).filter(
    (order) => order.userId === userId
  );
}

// Update order status
export function updateOrderStatus(
  orderId: string,
  status: OrderStatus
) {
  const order = orders.get(orderId);

  if (!order || order.status === "CANCELLED") {
    return null;
  }

  order.status = status;
  order.updatedAt = new Date().toISOString();

  return order;
}

// Automatically move orders through their delivery lifecycle
export function startOrderStatusSimulator() {
  const transitions: OrderStatus[] = [
    "ACCEPTED",
    "PREPARING",
    "OUT_FOR_DELIVERY",
    "DELIVERED"
  ];

  setInterval(() => {
    for (const order of orders.values()) {
      if (
        order.status === "CANCELLED" ||
        order.status === "DELIVERED"
      ) {
        continue;
      }

      const currentIndex = transitions.indexOf(
        order.status as OrderStatus
      );

      const nextStatus =
        currentIndex === -1
          ? transitions[0]
          : transitions[currentIndex + 1];

      if (nextStatus) {
        updateOrderStatus(order.id, nextStatus);
        console.log(`Order ${order.id}: ${nextStatus}`);
      }
    }
  }, 10_000);
}

// Cancel an order
export function cancelOrder(userId: string, orderId: string) {
  const order = getOrder(userId, orderId);

  if (!order) {
    throw new Error("Order not found");
  }

  if (
    order.status === "OUT_FOR_DELIVERY" ||
    order.status === "DELIVERED" ||
    order.status === "CANCELLED"
  ) {
    throw new Error(
      `Order cannot be cancelled in ${order.status} status`
    );
  }

  order.status = "CANCELLED";
  order.updatedAt = new Date().toISOString();

  return order;
}
