
export type DietType = "veg" | "jain" | "eggetarian" | "nonveg";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  city: string;
  address: string;
  diet: DietType;
  allergens: string[];
  budget: number;
  createdAt: string;
}

export interface AuthToken {
  token: string;
  userId: string;
  createdAt: string;
}
