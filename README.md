# Todo REST API

A production-ready REST API built with **Node.js**, **Express 5**, and **MongoDB**. Features secure JWT authentication with refresh token rotation, role-based access control, pagination, filtering, and rate limiting.

---

## Tech Stack

| Layer            | Technology                    |
| ---------------- | ----------------------------- |
| Runtime          | Node.js (ESM)                 |
| Framework        | Express 5                     |
| Database         | MongoDB + Mongoose            |
| Authentication   | JWT (Access + Refresh tokens) |
| Password Hashing | bcryptjs (12 rounds)          |
| Rate Limiting    | express-rate-limit            |

---

## Features

- **Dual-token JWT auth** — short-lived access tokens (15m) + long-lived refresh tokens (5d)
- **Refresh tokens stored in DB** — tokens are validated against the database and deleted on logout, preventing reuse after sign-out
- **MongoDB TTL index** — expired refresh tokens are automatically purged from the database
- **HttpOnly cookie** — refresh token is stored in an HttpOnly cookie, protecting it from XSS attacks
- **Role-Based Access Control (RBAC)** — `user` and `admin` roles with protected routes
- **Pagination** — all list endpoints support `page`, `limit` query params
- **Filtering & Sorting** — filter todos by `status`, search by `name`, sort by any field
- **Rate limiting** — 100 req/15min globally, 20 req/15min on auth routes
- **Centralized error handling** — consistent JSON error responses across the app
- **Environment-driven CORS** — allowed origins configured via `.env`
- **MVC architecture** — clean separation of models, controllers, routes, middleware, and config

---

## Project Structure

```
├── index.js                        # App entry point
├── .env.example                    # Environment variable template
└── src/
    ├── config/
    │   ├── cors.js                 # CORS configuration
    │   ├── db.js                   # MongoDB connection
    │   └── jwt.js                  # JWT helpers & cookie options
    ├── controllers/
    │   ├── authController.js       # Register, login, refresh, logout, me
    │   ├── todoController.js       # CRUD + pagination + filtering
    │   └── adminController.js      # User management (admin only)
    ├── middleware/
    │   ├── authMiddleware.js       # verifyToken, authorizeRoles
    │   └── errorMiddleware.js      # Global error handler
    ├── models/
    │   ├── userModel.js            # User schema + bcrypt hooks
    │   ├── todoModel.js            # Todo schema
    │   └── refreshTokenModel.js    # Refresh token store with TTL
    └── routes/
        ├── authRoutes.js
        ├── todoRoutes.js
        └── adminRoutes.js
```

---

## Getting Started

### Prerequisites

- Node.js v18+
- MongoDB (local or Atlas)

### Installation

```bash
git clone <your-repo-url>
cd Backend_new

# 2. Install dependencies
npm install

# 4. Start the server
npm run dev       # development (nodemon)
npm start         # production
```

---

## Environment Variables

---

## API Reference

### Base URL

```
http://localhost:3000
```

### Health Check

| Method | Endpoint  | Auth | Description          |
| ------ | --------- | ---- | -------------------- |
| GET    | `/health` | None | Server health status |

---

### Auth Routes — `/auth`

| Method | Endpoint         | Auth   | Description              |
| ------ | ---------------- | ------ | ------------------------ |
| POST   | `/auth/register` | None   | Register a new user      |
| POST   | `/auth/login`    | None   | Login and receive tokens |
| POST   | `/auth/refresh`  | Cookie | Get a new access token   |
| POST   | `/auth/logout`   | Cookie | Revoke refresh token     |
| GET    | `/auth/me`       | Bearer | Get current user info    |

#### POST `/auth/register`

```json
// Request body
{
  "username": "mehedi",
  "email": "mehedi@example.com",
  "password": "secret123"
}

// Response 201
{
  "message": "User registered successfully",
  "user": { "id": "...", "username": "mehedi", "role": "user" }
}
```

#### POST `/auth/login`

```json
// Request body
{
  "email": "mehedi@example.com",
  "password": "secret123"
}

// Response 200
{
  "message": "Login successful",
  "accessToken": "<jwt>",
  "user": { "id": "...", "username": "mehedi", "role": "user" }
}
```

> Refresh token is set automatically as an HttpOnly cookie.

#### POST `/auth/refresh`

No body needed — refresh token is read from the cookie.

```json
// Response 200
{
  "accessToken": "<new_jwt>"
}
```

#### POST `/auth/logout`

No body needed. Deletes the refresh token from the database and clears the cookie.

---

### Todo Routes — `/todo`

All routes require `Authorization: Bearer <accessToken>` header.

| Method | Endpoint    | Description                           |
| ------ | ----------- | ------------------------------------- |
| GET    | `/todo`     | Get all todos (paginated, filterable) |
| GET    | `/todo/:id` | Get a single todo                     |
| POST   | `/todo`     | Create a new todo                     |
| PUT    | `/todo/:id` | Update a todo                         |
| DELETE | `/todo/:id` | Delete a todo                         |

#### GET `/todo` — Query Parameters

| Param    | Type   | Example           | Description                                            |
| -------- | ------ | ----------------- | ------------------------------------------------------ |
| `page`   | number | `?page=2`         | Page number (default: 1)                               |
| `limit`  | number | `?limit=5`        | Items per page (default: 10, max: 100)                 |
| `status` | string | `?status=Active`  | Filter by `Active` or `Inactive`                       |
| `search` | string | `?search=grocery` | Case-insensitive name search                           |
| `sortBy` | string | `?sortBy=name`    | Sort field: `createdAt`, `updatedAt`, `name`, `status` |
| `order`  | string | `?order=asc`      | Sort direction: `asc` or `desc` (default: `desc`)      |

```json
// Response 200
{
  "count": 5,
  "pagination": {
    "total": 23,
    "totalPages": 5,
    "currentPage": 1,
    "limit": 5,
    "hasNextPage": true,
    "hasPrevPage": false
  },
  "todos": [ ... ]
}
```

#### POST `/todo`

```json
// Request body
{
  "name": "Buy groceries",
  "description": "Milk, eggs, bread",
  "status": "Active"
}
```

> Users can only see and manage their own todos. Admins can see all todos.

---

### Admin Routes — `/admin`

Requires `Authorization: Bearer <accessToken>` with `role: admin`.

| Method | Endpoint                | Description          |
| ------ | ----------------------- | -------------------- |
| GET    | `/admin/users`          | List all users       |
| PATCH  | `/admin/users/:id/role` | Update a user's role |
| DELETE | `/admin/users/:id`      | Delete a user        |

#### PATCH `/admin/users/:id/role`

```json
// Request body
{
  "role": "admin"
}
```

---

## Authentication Flow

```
1. POST /auth/login
   → Server returns accessToken (JSON) + refreshToken (HttpOnly cookie)

2. Use accessToken in Authorization header for protected routes
   → Authorization: Bearer <accessToken>

3. When accessToken expires (15m), call POST /auth/refresh
   → Cookie is sent automatically by the browser
   → Server checks token exists in DB, returns new accessToken

4. POST /auth/logout
   → Refresh token deleted from DB
   → Cookie cleared
   → Old accessToken naturally expires in ≤15m
```

---

## Error Responses

All errors follow a consistent format:

```json
{
  "error": "Description of what went wrong"
}
```

| Status | Meaning                                            |
| ------ | -------------------------------------------------- |
| 400    | Bad request / validation error                     |
| 401    | Missing or expired token                           |
| 403    | Valid token but insufficient permissions           |
| 404    | Resource not found                                 |
| 409    | Duplicate field (email or username already exists) |
| 429    | Too many requests                                  |
| 500    | Internal server error                              |

---

## Rate Limiting

| Scope                   | Limit                       |
| ----------------------- | --------------------------- |
| Global (all routes)     | 100 requests per 15 minutes |
| Auth routes (`/auth/*`) | 20 requests per 15 minutes  |

---

## Security Notes

- Passwords are hashed with **bcryptjs at 12 rounds** before storage
- Refresh tokens are stored in the database and **deleted on logout** — stolen tokens cannot be reused after sign-out
- Refresh token cookie is **HttpOnly** (not accessible via JavaScript) and **SameSite: Strict**
- Secrets are never hardcoded — all loaded from environment variables
- CORS is restricted to an explicit allowlist of origins
