
# Twiggy Genie — System Architecture

## 1. Overview

Twiggy Genie is a food-ordering application built around three main components:

1. Twiggy Commerce API — manages restaurants, dishes, users, carts, and orders.
2. Twiggy MCP Server — exposes commerce capabilities as structured MCP tools.
3. Genie Web Agent — provides a conversational interface that interacts with the commerce backend.

Both the web application and MCP integration use the same commerce backend, ensuring consistent business rules and order handling.

## 2. High-Level Architecture

```text
                 USER
                   |
          +--------+--------+
          |                 |
          v                 v
    GENIE WEB APP      MCP-CAPABLE AI
      (React)                |
          |                  |
          |                  v
          |             MCP SERVER
          |              (8 Tools)
          |                  |
          +--------+---------+
                   |
                   v
           TWIGGY COMMERCE API
                (Express)
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
   RESTAURANTS    CART        ORDERS
       |           |           |
       +-----------+-----------+
                   |
                   v
             DATA SERVICES
                   |
                   v
             JSON DATASETS
```

## 3. Technology Stack

### Frontend
- React
- TypeScript
- Vite
- CSS

### Backend
- Node.js
- Express.js
- TypeScript
- JSON-based data services

### MCP Integration
- Model Context Protocol SDK
- Streamable HTTP transport
- Bearer token authentication

## 4. Backend Architecture

The backend is organized into routes, services, middleware, types, and MCP modules.

### Routes

| Route module | Responsibility |
|---|---|
| restaurant.routes.ts | Restaurant discovery |
| menu.routes.ts | Restaurant menu retrieval |
| dish.routes.ts | Dish search and filtering |
| auth.routes.ts | User registration and login |
| cart.routes.ts | Cart operations |
| order.routes.ts | Order preview, placement, tracking and cancellation |
| eval.routes.ts | Evaluation-related endpoints |

### Services

| Service | Responsibility |
|---|---|
| data.service.ts | Loads restaurant and dish datasets |
| user.service.ts | User and authentication operations |
| cart.service.ts | Cart management |
| order.service.ts | Order lifecycle and status simulation |

### Middleware

`auth.middleware.ts` handles authentication-related request validation.

### Data

The application loads runtime datasets from:

- `data/restaurants.json`
- `data/dishes.json`
- `data/intents.json`

The original dataset files are also retained in `twiggy_genie_v1/`.

## 5. MCP Server Architecture

The MCP server is implemented in:

`src/mcp/mcp.server.ts`

The endpoint is mounted at:

`POST /mcp`

Production MCP endpoint:

`https://twiggy-genie-ke80.onrender.com/mcp`

It uses authenticated HTTP requests and Streamable HTTP transport.

### Available MCP Tools

| Tool | Responsibility |
|---|---|
| search_restaurants | Search available restaurants |
| get_menu | Retrieve a restaurant menu |
| add_to_cart | Add dishes to the cart |
| view_cart | View current cart contents |
| preview_order | Calculate and validate an order before placement |
| place_order | Place an order after confirmation |
| track_order | Retrieve order status |
| cancel_order | Cancel an eligible order |

All tools use the same backend services and business rules as the web application.

## 6. Order Lifecycle

The order process is designed to require explicit user confirmation.

1. User searches for restaurants and dishes.
2. User adds selected dishes to the cart.
3. The application requests an order preview.
4. The backend validates the cart, restaurant availability, budget, and confirmation details.
5. A confirmation ID is generated with a limited validity period.
6. The user explicitly approves the order.
7. The backend validates the confirmation and creates the order.
8. The order status simulator updates order progress.
9. Users can track their orders and cancel eligible orders.

### Order Validation

The backend checks:
- Non-empty cart.
- Restaurant availability.
- User and cart ownership.
- Budget constraints.
- Confirmation ID validity and expiry.
- Cart changes between preview and placement.
- Order ownership and cancellation eligibility.

## 7. Authentication and Safety

The application uses Bearer token authentication for protected operations.

The MCP endpoint validates the supplied token and identifies the authenticated user.

Safety measures include:
- User-specific cart and order access.
- Dietary preference and allergen filtering.
- Budget validation.
- Explicit order confirmation.
- Confirmation expiry.
- Prevention of invalid order cancellation.

## 8. Frontend Architecture

The React application is located in `genie/`.

The frontend is organized around:
- Application interface in `src/App.tsx`.
- Styling in `src/App.css` and `src/index.css`.
- Authentication services.
- Restaurant and dish services.
- Cart services.
- Order services.

The frontend communicates with the backend through `/api` routes using HTTP requests.

During local development, Vite proxies `/api` requests to the backend at `http://localhost:3000`.

In production, Vercel rewrites `/api` requests to the deployed Render backend.

## 9. Order Status Simulation

The backend includes an order status simulator.

It periodically advances eligible orders through their lifecycle. The frontend refreshes order history to display updated statuses.

Cancellation is restricted once an order reaches an ineligible stage.

## 10. Deployment Architecture

The application is publicly deployed with a separate frontend and backend:

- Frontend: Vercel.
- Backend: Render.
- Runtime dataset: JSON files included with the backend deployment.

### Production URLs

| Component | URL |
|---|---|
| Frontend | https://twiggy-genie-accio-round2-2026.vercel.app/ |
| Backend | https://twiggy-genie-ke80.onrender.com |
| Health Check | https://twiggy-genie-ke80.onrender.com/health |
| MCP Endpoint | https://twiggy-genie-ke80.onrender.com/mcp |
| GitHub Repository | https://github.com/sohumseth703/twiggy-genie |

The frontend communicates with the deployed backend through the configured Vercel API rewrite.

The deployed backend exposes the health-check endpoint and authenticated MCP endpoint.

Note: The Render free-tier backend may take some time to wake up after a period of inactivity.

## 11. Local Development

### Backend

From the repository root:

```bash
npm install
npm run dev
```

Default backend address:

`http://localhost:3000`

Health check:

`GET /health`

### Frontend

From the `genie/` directory:

```bash
npm install
npm run dev
```

Default frontend address:

`http://localhost:5173`

### Production Build

Backend:

```bash
npm run build
```

Frontend:

```bash
cd genie
npm run build
```

## 12. Future Improvements

Potential future improvements include:
- Persistent database storage.
- External payment integration.
- Real-time order updates.
- Production-grade rate limiting and monitoring.
- Integration with additional MCP-compatible AI assistants.
- Expanded automated testing.

---

**Project:** Twiggy Genie  
**Purpose:** AI-powered food ordering through web and MCP interfaces.  
**Status:** Implemented, deployed, and live-tested.
