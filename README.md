# SpiceBox Cloud Kitchen — Order Management System

Centralized multi-location Order Management System for SpiceBox Cloud Kitchen (Order Entry & Kitchen Routing, Real-Time Kitchen Display System, Order Lifecycle & History, Kitchen/Menu Management, and Daily Sales Reports).

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, CSS Variables (Dark & Light themes)
- **Backend:** Laravel 12, PHP 8.2, REST APIs
- **Database:** MySQL / TiDB Cloud (MySQL-compatible)

## Deployment URLs
- **Frontend (Netlify):** https://spicebox-oms.netlify.app
- **Backend API (Render):** https://spicebox-oms-api.onrender.com
- **Repository (GitHub):** https://github.com/Deepak-tech06/cynaris-internship

## Local Development Setup

### Prerequisites
- PHP 8.2+ (with `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `json`, `bcmath`)
- Composer 2+
- Node.js 20+ and npm
- MySQL 8.0+ / MariaDB (e.g., XAMPP)

### 1. Clone Repository
```bash
git clone https://github.com/Deepak-tech06/cynaris-internship.git
cd cynaris-internship
```

### 2. Backend Installation & Environment Configuration
```powershell
cd backend
composer install
copy .env.example .env
php artisan key:generate
```
Edit `backend/.env` and configure your local database, CORS, and seeder passwords (never commit `.env` or real passwords):
- `APP_URL=http://127.0.0.1:8000`
- `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE=spicebox_oms`, `DB_USERNAME=<your_db_user>`, `DB_PASSWORD=<your_db_password>`
- `CORS_ALLOWED_ORIGINS=http://localhost:5173`
- `SEED_ADMIN_PASSWORD=<choose_local_admin_password>`
- `SEED_KITCHEN_PASSWORD=<choose_local_kitchen_password>`

### 3. Database Creation, Migrations & Seeding
Start MySQL (e.g., from XAMPP Control Panel or `mysqld`), create the `spicebox_oms` database, then run migrations and seeders:
```sql
CREATE DATABASE IF NOT EXISTS spicebox_oms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```
```powershell
cd backend
php artisan migrate --seed
```
Seeded account emails (`UserSeeder` hashes the passwords from `SEED_ADMIN_PASSWORD` / `SEED_KITCHEN_PASSWORD`, or generates random passwords if omitted):
- **Admin Email:** `admin@spicebox.local`
- **Kitchen Staff Emails:** `kitchen1@spicebox.local`, `kitchen2@spicebox.local`, `kitchen3@spicebox.local`

### 4. Frontend Installation & API Configuration
```powershell
cd frontend
npm install
copy .env.example .env
```
- In local development, leave `VITE_API_BASE_URL=` empty in `frontend/.env` so `vite.config.ts` proxies `/api/*` requests to `http://127.0.0.1:8000`.
- In production, set `VITE_API_BASE_URL=https://spicebox-oms-api.onrender.com` (without a trailing `/api`).

### 5. Starting Laravel and Vite
```powershell
# Terminal 1 — Backend API
cd backend
php artisan serve --host=127.0.0.1 --port=8000

# Terminal 2 — Frontend Dev Server
cd frontend
npm run dev -- --host localhost --port 5173
```

Open `http://localhost:5173` for the Admin Dashboard and `http://localhost:5173/kitchen-display` for the Kitchen Display System.

## Production Deployment

### Backend (Laravel 12 + MySQL)
1. Provision a PHP 8.2+ hosting environment (e.g., Railway, Render, DigitalOcean App Platform, or VPS) with a managed MySQL database.
2. Set production environment variables (refer to `backend/.env.example`):
   - `APP_ENV=production`
   - `APP_DEBUG=false`
   - `APP_KEY=<generated via php artisan key:generate --show>`
   - `APP_URL=https://your-backend-domain`
   - `DB_CONNECTION=mysql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`
   - `CORS_ALLOWED_ORIGINS=https://your-frontend-domain`
   - `SEED_ADMIN_PASSWORD` and `SEED_KITCHEN_PASSWORD` (for initial seeding)
3. Run migrations and seeders:
   ```bash
   php artisan migrate --force
   php artisan db:seed --force
   ```

### Frontend (React + Vite)
1. Set `VITE_API_BASE_URL=https://your-backend-domain` in your frontend build environment (refer to `frontend/.env.example`).
2. Deploy `frontend` using `netlify.toml` (base `frontend`, build `npm run build`, publish `dist`, SPA redirect `/* -> /index.html`).

## Backend Architecture & Database Structure

- **Authentication & Authorization:** Token-based Bearer auth (`ApiTokenAuth` middleware) + role-based `RequireAdmin` middleware (`admin` vs `kitchen_staff` scoped by `kitchen_id`).
- **Validation:** Laravel `FormRequest` classes in `backend/app/Http/Requests/` (`StoreKitchenRequest`, `UpdateKitchenRequest`, `StoreMenuItemRequest`, `UpdateMenuItemRequest`, `UpdateOrderRequest`).
- **Database Tables:**
  - `users` (`id`, `name`, `email`, `role`, `kitchen_id` FK -> `kitchens`, `api_token`)
  - `kitchens` (`id`, `name`, `location`, `is_active`)
  - `menu_items` (`id`, `name`, `description`, `price`, `is_available`)
  - `orders` (`id`, `order_number`, `customer_name`, `order_source`, `kitchen_id` FK -> `kitchens`, `table_number`, `delivery_details`, `special_instructions`, `total_amount`, `status`)
  - `order_items` (`id`, `order_id` FK -> `orders`, `menu_item_id` FK -> `menu_items`, `item_name`, `quantity`, `unit_price`, `subtotal`)
  - `order_status_histories` (`id`, `order_id` FK -> `orders`, `previous_status`, `new_status`, `changed_by` FK -> `users`, `changed_at`)

## REST API Documentation

All protected endpoints require `Authorization: Bearer <token>` and `Accept: application/json`. A ready-to-import Postman collection is available at `docs/spicebox-oms.postman_collection.json`.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/login` | Public | Authenticate user and return Bearer token |
| `GET` | `/api/me` | Authenticated | Return current user profile |
| `POST` | `/api/logout` | Authenticated | Revoke current API token |
| `GET` | `/api/kitchens` | Authenticated | List active kitchens (`?include_inactive=1` for admin) |
| `POST` | `/api/kitchens` | Admin | Create kitchen (`name`, `location`, `is_active`) |
| `GET` | `/api/kitchens/{id}` | Admin | View kitchen details and today/pending counts |
| `PUT/PATCH` | `/api/kitchens/{id}` | Admin | Update kitchen details or active status |
| `GET` | `/api/menu-items` | Authenticated | List available menu items (`?include_unavailable=1` for admin) |
| `POST` | `/api/menu-items` | Admin | Create menu item (`name`, `description`, `price`, `is_available`) |
| `GET` | `/api/menu-items/{id}` | Admin | View single menu item |
| `PUT/PATCH` | `/api/menu-items/{id}` | Admin | Update menu item (`name`, `description`, `price`, `is_available`) |
| `DELETE` | `/api/menu-items/{id}` | Admin | Delete unused menu item (`409` if referenced by orders) |
| `GET` | `/api/dashboard/summary` | Admin | Today's order counts and kitchen breakdown |
| `GET` | `/api/orders` | Admin | List orders (supports `kitchen_id`, `status`, `search`) |
| `POST` | `/api/orders` | Admin | Create order (`kitchen_id`, `order_source`, `items[]`) |
| `GET` | `/api/orders/{id}` | Admin | View single order with items |
| `PUT/PATCH` | `/api/orders/{id}` | Admin | Update non-finalized order metadata |
| `POST` | `/api/orders/{id}/cancel` | Admin | Cancel non-completed order and log status history |
| `GET` | `/api/orders/{id}/history` | Admin / Assigned Kitchen | View order status change history |
| `GET` | `/api/kitchens/{id}/orders` | Admin / Assigned Kitchen | KDS queue for kitchen (`?status=New,Preparing`) |
| `PATCH` | `/api/orders/{id}/status` | Admin / Assigned Kitchen | Transition status (`New -> Preparing -> Ready -> Completed`) |
| `GET` | `/api/reports/daily-sales` | Admin | Daily sales metrics & breakdown (`?date=YYYY-MM-DD&kitchen_id=1`) |

## Testing Instructions

```powershell
# Backend tests (SQLite in-memory via phpunit.xml)
cd backend
C:\xampp\php\php.exe artisan test

# Frontend TypeScript & production build check
cd frontend
npm run build
```
