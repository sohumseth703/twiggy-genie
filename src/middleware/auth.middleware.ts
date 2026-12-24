
import type { Request, Response, NextFunction } from "express";
import { getUserByToken } from "../services/user.service.js";

export interface AuthenticatedRequest extends Request {
  user?: NonNullable<ReturnType<typeof getUserByToken>>;
}

export function authenticate(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication token required"
    });
  }

  const token = authorization.slice(7).trim();
  const user = getUserByToken(token);

  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token"
    });
  }

  req.user = user;
  next();
}
