# Week 7 — Gap Analysis

## Summary
All 28 client requirements in the Criteria-to-Evidence Matrix are **Met (28/28)**. No Critical or High functional gaps remain in the SpiceBox OMS codebase.

## Ranked Operational / Architectural Gaps

| Rank | Severity | Area | Finding | Impact |
| --- | --- | --- | --- | --- |
| **1** | **Medium** | Production Hosting (Render Free) | Render Free web services spin down after 15 minutes of zero inbound traffic (~41s cold start observed on `/up`). | First request after idle takes ~40–60s; once KDS `Live • 2s` polling is open, the service stays awake. |
| **2** | **Low** | Real-Time Transport | KDS uses 2-second HTTP polling instead of WebSockets. | Meets `< 3s` requirement reliably at ₹0 cost, with minor continuous polling traffic. |
| **3** | **Low** | Admin User Management UI | Staff accounts (`kitchen1`–`3`) are seeded via `UserSeeder`; there is no UI to create/reset staff passwords from Admin. | Passwords must be managed via `.env` / `UserSeeder` or database CLI. |
