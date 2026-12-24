
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { getDatasetSummary } from "./services/data.service.js";
import restaurantRoutes from "./routes/restaurant.routes.js";
import menuRoutes from "./routes/menu.routes.js";
import dishRoutes from "./routes/dish.routes.js";
import authRoutes from "./routes/auth.routes.js";
import evalRoutes from "./routes/eval.routes.js";
import cartRoutes from "./routes/cart.routes.js";
import orderRoutes from "./routes/order.routes.js";
import { startOrderStatusSimulator } from "./services/order.service.js";
import { mountMcpEndpoint } from "./mcp/mcp.server.js";








dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Health-check endpoint
app.get("/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Twiggy Genie API is running!",
    timestamp: new Date().toISOString()
  });
});

// Dataset verification endpoint
app.get("/api/dataset/summary", (_req, res) => {
  res.status(200).json({
    success: true,
    data: getDatasetSummary()
  });
});

// Restaurant routes
app.use("/api/restaurants", restaurantRoutes);

// Menu routes
app.use("/api/restaurants", menuRoutes);

// Dish search routes
app.use("/api/dishes", dishRoutes);

// Authentication routes
app.use("/api/auth", authRoutes);

// Evaluation routes
app.use("/api/eval", evalRoutes);

// Cart routes
app.use("/api/cart", cartRoutes);

// Order routes
app.use("/api/orders", orderRoutes);

// MCP endpoint
mountMcpEndpoint(app);

// Start server
app.listen(PORT, () => {
  console.log(`Twiggy Genie API running at http://localhost:${PORT}`);
  startOrderStatusSimulator();
  console.log("Order status simulator started.");
});
