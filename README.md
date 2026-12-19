# SpiceBox Cloud Kitchen — Order Management System

Centralized multi-location Order Management System for SpiceBox Cloud Kitchen (Week 1: Order Entry & Kitchen Routing, Week 2: Kitchen Display System, Week 3: Daily Sales Reports & Production Prep).

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, CSS Variables (Dark & Light themes)
- **Backend:** Laravel 12, PHP 8.2, REST APIs
- **Database:** MySQL (XAMPP MariaDB)

## Local Development Setup

### 1. Start MySQL (XAMPP)
Start MySQL from the XAMPP Control Panel (or run `C:\xampp\mysql\bin\mysqld.exe --defaults-file=C:\xampp\mysql\bin\my.ini`).
Ensure the `spicebox_oms` database exists and run migrations + seeders:
```powershell
cd backend
C:\xampp\php\php.exe artisan migrate --seed
```

### 2. Start Laravel API Server
```powershell
cd backend
C:\xampp\php\php.exe artisan serve --host=127.0.0.1 --port=8000
```

### 3. Start React Frontend
```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser (`http://localhost:5173/kitchen-display` for the Kitchen Display System).

### Seeded Accounts
Configure `SEED_ADMIN_PASSWORD` and `SEED_KITCHEN_PASSWORD` in `backend/.env` before running `php artisan migrate --seed` (if omitted, `UserSeeder` generates random passwords):
- **Admin Email:** `admin@spicebox.local`
- **Kitchen Staff Emails:** `kitchen1@spicebox.local`, `kitchen2@spicebox.local`, `kitchen3@spicebox.local`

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
