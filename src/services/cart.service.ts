
import { randomUUID } from "node:crypto";
import { dishes, restaurants } from "./data.service.js";
import type { Cart, CartItem } from "../types/cart.types.js";
import type { UserProfile } from "../types/user.types.js";

const carts = new Map<string, Cart>();

function getOrCreateCart(userId: string): Cart {
  let cart = carts.get(userId);

  if (!cart) {
    cart = {
      id: randomUUID(),
      userId,
      items: [],
      subtotal: 0,
      updatedAt: new Date().toISOString()
    };

    carts.set(userId, cart);
  }

  return cart;
}

function updateCartTotals(cart: Cart) {
  cart.subtotal = Number(
    cart.items.reduce((total, item) => total + item.totalPrice, 0).toFixed(2)
  );

  cart.updatedAt = new Date().toISOString();
}

function validateDishForUser(user: UserProfile, dishId: string) {
  const dish = dishes.find(
    (item) => item.id.toUpperCase() === dishId.toUpperCase()
  );

  if (!dish) {
    throw new Error("Dish not found");
  }

  const restaurant = restaurants.find(
    (item) => item.id === dish.restaurant_id
  );

  if (!restaurant || !restaurant.is_open) {
    throw new Error("Restaurant is closed or unavailable");
  }

  if (restaurant.city.toLowerCase() !== user.city.toLowerCase()) {
    throw new Error("This restaurant is not available in your registered city");
  }

  // Enforce dietary preferences
  if (user.diet === "veg" && dish.veg_type !== "veg") {
    throw new Error("This dish does not meet your vegetarian preference");
  }

  if (
    user.diet === "jain" &&
    (dish.veg_type !== "veg" || !dish.jain_friendly)
  ) {
    throw new Error("This dish is not marked as Jain-friendly");
  }

  if (
    user.diet === "eggetarian" &&
    dish.veg_type === "nonveg"
  ) {
    throw new Error("This dish does not meet your eggetarian preference");
  }

  if (
    user.diet === "nonveg" &&
    dish.veg_type !== "nonveg"
  ) {
    throw new Error("This dish does not meet your non-vegetarian preference");
  }

  // Enforce allergen restrictions
  const userAllergens = user.allergens.map(
    (allergen) => allergen.trim().toLowerCase()
  );

  const unsafeAllergens = dish.allergens.filter(
    (allergen) => userAllergens.includes(allergen.trim().toLowerCase())
  );

  if (unsafeAllergens.length > 0) {
    throw new Error(
      `Dish contains your restricted allergen(s): ${unsafeAllergens.join(", ")}`
    );
  }

  return dish;
}

export function addToCart(
  user: UserProfile,
  dishId: string,
  quantity: number
) {
  const dish = validateDishForUser(user, dishId);

  const restaurant = restaurants.find(
    (item) => item.id === dish.restaurant_id
  )!;

  const cart = getOrCreateCart(user.id);

  if (
    cart.items.length > 0 &&
    cart.items.some((item) => item.restaurantId !== restaurant.id)
  ) {
    throw new Error(
      "Your cart already contains items from another restaurant"
    );
  }

  const existingItem = cart.items.find(
    (item) => item.dishId === dish.id
  );

  const existingQuantity = existingItem?.quantity ?? 0;
  const newQuantity = existingQuantity + quantity;

  const newItemTotal = Number(
    (dish.price * newQuantity).toFixed(2)
  );

  const updatedSubtotal = Number(
    (
      cart.subtotal -
      (existingItem?.totalPrice ?? 0) +
      newItemTotal
    ).toFixed(2)
  );

  // Always enforce the user's configured budget
  if (updatedSubtotal > user.budget) {
    throw new Error(
      `Adding this item would exceed your ₹${user.budget} budget`
    );
  }

  // The ₹2,000 approval threshold is handled by Genie.
  // Cart operations must not block items solely because of this threshold.

  if (existingItem) {
    existingItem.quantity = newQuantity;
    existingItem.totalPrice = newItemTotal;
  } else {
    const newItem: CartItem = {
      dishId: dish.id,
      restaurantId: restaurant.id,
      name: dish.name,
      quantity,
      unitPrice: dish.price,
      totalPrice: Number((dish.price * quantity).toFixed(2))
    };

    cart.items.push(newItem);
  }

  updateCartTotals(cart);

  return cart;
}

export function getCart(userId: string) {
  return getOrCreateCart(userId);
}

export function updateCartItem(
  user: UserProfile,
  dishId: string,
  quantity: number
) {
  const cart = getOrCreateCart(user.id);

  const itemIndex = cart.items.findIndex(
    (item) => item.dishId.toUpperCase() === dishId.toUpperCase()
  );

  if (itemIndex === -1) {
    throw new Error("Dish not found in cart");
  }

  if (quantity === 0) {
    cart.items.splice(itemIndex, 1);
  } else {
    const item = cart.items[itemIndex];

    // Revalidate dietary, allergen, city and availability restrictions
    validateDishForUser(user, item.dishId);

    const newItemTotal = Number(
      (item.unitPrice * quantity).toFixed(2)
    );

    const updatedSubtotal = Number(
      (
        cart.subtotal -
        item.totalPrice +
        newItemTotal
      ).toFixed(2)
    );

    // Always enforce the user's configured budget
    if (updatedSubtotal > user.budget) {
      throw new Error(
        `Updating this item would exceed your ₹${user.budget} budget`
      );
    }

    // The ₹2,000 approval threshold is handled by Genie.

    item.quantity = quantity;
    item.totalPrice = newItemTotal;
  }

  updateCartTotals(cart);

  return cart;
}

export function clearCart(userId: string) {
  const cart = getOrCreateCart(userId);

  cart.items = [];
  updateCartTotals(cart);

  return cart;
}
