# SpiceBox Cloud Kitchen Order Management System — Project Deliverable

## 1. Project Overview
SpiceBox Cloud Kitchen OMS is a multi-location cloud kitchen order management platform supporting centralized order entry, real-time Kitchen Display Systems (KDS) across three kitchen hubs, order lifecycle tracking (`New → Preparing → Ready → Completed` / `Cancelled`), kitchen & menu management, and daily sales reporting.

## 2. Problem Statement & Objectives
- **Problem:** Multi-kitchen food operations struggle with manual order routing, missed special instructions, lack of real-time kitchen visibility, and fragmented daily sales reconciliation.
- **Objectives:**
  - Centralize order entry and automatic kitchen routing.
  - Provide each kitchen with a dedicated, real-time (< 3s) Kitchen Display System.
  - Enforce role-based access control (`admin` vs `kitchen_staff` locked to assigned kitchen).
  - Track status transitions with an audit history and generate accurate `Asia/Kolkata` daily sales reports.

## 3. Technology Stack
- **Frontend:** React 19, TypeScript, Vite 8, Lucide Icons, CSS Variables (Dark & Light themes with glassmorphism)
- **Backend:** Laravel 12, PHP 8.2, REST APIs, Form Request validation
- **Database:** MySQL / TiDB Cloud Starter (MySQL wire-compatible, TLS/SSL)
- **Deployment:** Netlify Free (Frontend) + Render Free Docker (Backend) + TiDB Cloud Starter (Database)

## 4. System Architecture
```
[ React 19 + Vite SPA (Netlify) ]
        │  HTTPS + Bearer Token (VITE_API_BASE_URL)
        ▼
[ Laravel 12 REST API (Render Docker / Apache + PHP 8.2) ]
        │  PDO MySQL + TLS (/etc/ssl/certs/ca-certificates.crt)
        ▼
[ TiDB Cloud Starter / MySQL Database ]
```

## 5. Main Modules & User Roles
- **Admin (`admin@spicebox.local`):**
  - **Dashboard:** Live kitchen routing counts (`New`, `Preparing`, `Ready`, `Today`).
  - **New Order:** Multi-item order entry with quantity controls, automatic `₹` calculation, and kitchen routing.
  - **Orders:** Filterable order list with 2-second live sync, order detail editing, two-step cancellation confirmation, `Ready → Completed` action, and status history timeline.
  - **Kitchen Display:** View any of the 3 kitchens' KDS queues.
  - **Menu Items & Kitchens:** Full CRUD management with confirmation dialogs and safe deletion (`409` guard when referenced by orders).
  - **Sales Reports:** Daily sales metrics, kitchen-wise breakdown, and completed order details in `Asia/Kolkata`.
- **Kitchen Staff (`kitchen1@spicebox.local`, `kitchen2@spicebox.local`, `kitchen3@spicebox.local`):**
  - Automatically routed to `/kitchen-display` locked to their assigned kitchen.
  - Can advance orders `New → Preparing → Ready` (with duplicate-click protection and backend authorization).

## 6. Database Overview
- `users`: accounts, `role` (`admin` / `kitchen_staff`), `kitchen_id` FK, hashed `api_token`.
- `kitchens`: kitchen locations (`name`, `location`, `is_active`).
- `menu_items`: dishes (`name`, `description`, `price`, `is_available`).
- `orders`: order header (`order_number`, `kitchen_id`, `order_source`, `table_number`, `delivery_details`, `special_instructions`, `total_amount`, `status`).
- `order_items`: line items (`order_id`, `menu_item_id`, `item_name`, `quantity`, `unit_price`, `subtotal`).
- `order_status_histories`: immutable audit log (`order_id`, `previous_status`, `new_status`, `changed_by`, `changed_at`).

## 7. API Integration
All frontend requests go through `frontend/src/api/client.ts` using normalized `VITE_API_BASE_URL` (preventing duplicate `/api/api` paths), Bearer token injection, `401` session-expiry handling, network error normalization, and safe `5xx` error masking. See `docs/spicebox-oms.postman_collection.json` and `README.md` for full endpoint tables.

## 8. Screenshots
- `[Screenshot Placeholder: Admin Dashboard (Dark & Light Themes)]`
- `[Screenshot Placeholder: Order Entry & Kitchen Routing]`
- `[Screenshot Placeholder: Kitchen Display System (/kitchen-display) Desktop & Tablet]`
- `[Screenshot Placeholder: Menu & Kitchen Management]`
- `[Screenshot Placeholder: Daily Sales Reports]`

## 9. Testing & Results
- **Backend (`php artisan test`):** 13 tests, 155 assertions passing (`ExampleTest`, `KitchenDisplayTest`, `DailySalesReportTest`, `CoreBackendCrudTest`).
- **Frontend (`tsc && vite build`):** TypeScript check and Vite production bundle build with 0 errors.

## 10. Deployment Links
- **Frontend (Netlify):** https://spicebox-oms.netlify.app
- **Backend API (Render):** https://spicebox-oms-api.onrender.com
- **Repository (GitHub):** https://github.com/Deepak-tech06/cynaris-internship

## 11. Known Limitations & Future Enhancements
- **Render Free Cold Starts:** Free web instances sleep after 15 minutes of zero inbound traffic (~50–60s cold start on wake-up).
- **Polling vs WebSockets:** Uses 2-second HTTP polling for simplicity and zero extra broker cost; can be upgraded to Laravel Reverb/WebSockets if needed later.
- **Future Enhancements:** Role-based staff account management UI, printable KOT receipts, and exportable CSV/PDF sales reports.
