
import fs from "node:fs";
import path from "node:path";

export interface Restaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
}

export interface Dish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: "veg" | "egg" | "nonveg";
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
}

const dataDirectory = path.resolve(process.cwd(), "data");

function loadJson<T>(filename: string): T {
  const filePath = path.join(dataDirectory, filename);
  const fileContents = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(fileContents) as T;
}

export const restaurants = loadJson<Restaurant[]>("restaurants.json");
export const dishes = loadJson<Dish[]>("dishes.json");

export function getDatasetSummary() {
  return {
    restaurantCount: restaurants.length,
    dishCount: dishes.length,
    openRestaurantCount: restaurants.filter(
      (restaurant) => restaurant.is_open
    ).length,
    closedRestaurantCount: restaurants.filter(
      (restaurant) => !restaurant.is_open
    ).length
  };
}
