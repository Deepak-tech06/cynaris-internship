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
