# Anmol Watches — Backend API

Modular-monolith Express + MongoDB/Mongoose REST API implementing the V1 Watch Store specification.

## Tech Stack
- **Runtime:** Node.js (ESM)
- **Framework:** Express 5
- **Database:** MongoDB + Mongoose (with replica-set transaction support for atomic checkout and stock restoration)
- **Validation:** Zod
- **Security:** `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken` (HttpOnly cookies for separate customer and admin sessions), `sanitize-html`, Express-5-safe NoSQL/prototype sanitizer
- **Media:** Multer + Cloudinary (or JSON image URL attachment)

## Quick Start
1. Copy `.env.example` to `.env` and set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and optional `CLOUDINARY_*` credentials.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Seed initial settings, content pages, admin account (via `SEED_ADMIN_*` env vars), and optional sample catalogue:
   ```bash
   npm run seed
   # or include sample categories & watches:
   npm run seed:sample
   ```
4. Start the server:
   ```bash
   npm run dev   # development with nodemon
   npm start     # production
   ```

## Scripts
- `npm run dev` — Start development server with `nodemon`
- `npm start` — Start production server
- `npm run seed` — Seed default `StoreSettings`, `ContentPage` entries, and `Admin` (if `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are set)
- `npm run seed:sample` — Same as `seed`, plus sample watch categories and products
- `npm test` — Run all unit and integration tests (`node --test`)
- `npm run test:unit` — Run unit tests only
- `npm run test:integration` — Run end-to-end API integration tests against MongoDB

## API Base Prefix
`/api/v1`

- Health: `GET /api/v1/health`
- Customer Auth: `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`
- Customer Account: `PATCH /account/profile`, `GET /account/orders`, `GET /account/orders/:id`, `GET|POST /account/addresses`, `PATCH|DELETE /account/addresses/:id`
- Storefront: `GET /products`, `GET /products/:slug`, `GET /categories`, `GET /settings/public`, `GET /content/:slug`
- Checkout & Confirmation: `POST /orders`, `GET /orders/confirmation/:orderNumber`
- Admin Auth: `POST /admin/auth/login`, `POST /admin/auth/logout`, `GET /admin/auth/me`
- Admin Management: `/admin/dashboard`, `/admin/products`, `/admin/categories`, `/admin/orders`, `/admin/inventory`, `/admin/settings`, `/admin/content`
