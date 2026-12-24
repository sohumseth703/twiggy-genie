
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import type { UserProfile, AuthToken, DietType } from "../types/user.types.js";

const users: UserProfile[] = [];
const tokens: AuthToken[] = [];

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  city: string;
  address: string;
  diet: DietType;
  allergens: string[];
  budget: number;
}

export async function registerUser(input: RegisterInput) {
  const email = input.email.trim().toLowerCase();

  const existingUser = users.find((user) => user.email === email);

  if (existingUser) {
    throw new Error("An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  const user: UserProfile = {
    id: randomUUID(),
    name: input.name.trim(),
    email,
    passwordHash,
    city: input.city.trim(),
    address: input.address.trim(),
    diet: input.diet,
    allergens: input.allergens,
    budget: input.budget,
    createdAt: new Date().toISOString()
  };

  users.push(user);

  const token = randomUUID();

  tokens.push({
    token,
    userId: user.id,
    createdAt: new Date().toISOString()
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      city: user.city,
      address: user.address,
      diet: user.diet,
      allergens: user.allergens,
      budget: user.budget
    }
  };
}

export async function loginUser(emailInput: string, password: string) {
  const email = emailInput.trim().toLowerCase();

  const user = users.find((item) => item.email === email);

  if (!user) {
    throw new Error("Invalid email or password");
  }

  const passwordMatches = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!passwordMatches) {
    throw new Error("Invalid email or password");
  }

  const token = randomUUID();

  tokens.push({
    token,
    userId: user.id,
    createdAt: new Date().toISOString()
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      city: user.city,
      address: user.address,
      diet: user.diet,
      allergens: user.allergens,
      budget: user.budget
    }
  };
}

export function getUserByToken(token: string) {
  const authToken = tokens.find((item) => item.token === token);

  if (!authToken) {
    return null;
  }

  return users.find((user) => user.id === authToken.userId) ?? null;
}
