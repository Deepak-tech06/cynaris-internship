# SpiceBox Cloud Kitchen — Order Management System (Week 1)

Centralized multi-location Order Management System for SpiceBox Cloud Kitchen.

## Tech Stack
- **Frontend:** React, TypeScript, Vite, CSS Variables (Dark & Light themes)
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

Open `http://localhost:5173` in your browser.

### Seeded Accounts
Configure `SEED_ADMIN_PASSWORD` and `SEED_KITCHEN_PASSWORD` in `backend/.env` before running `php artisan migrate --seed` (if omitted, `UserSeeder` generates random passwords):
- **Admin Email:** `admin@spicebox.local`
- **Kitchen Staff Emails:** `kitchen1@spicebox.local`, `kitchen2@spicebox.local`, `kitchen3@spicebox.local`
