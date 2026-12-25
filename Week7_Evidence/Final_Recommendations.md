# Week 7 — Final Recommendations

1. **Production Cold-Start Mitigation (When Budget Allows):** Upgrade the Render backend from Free to an always-on instance (or use a scheduled `/up` health-check ping during kitchen operating hours) to eliminate the ~41s cold start after 15 minutes of inactivity.
2. **Staff Account Management (Future Enhancement):** Add an Admin-only Staff Management endpoint and UI to create kitchen staff accounts and reset passwords without CLI access.
3. **Printable KOT / Exportable Reports (Future Enhancement):** Add thermal KOT ticket printing on `/kitchen-display` and CSV/PDF export on Daily Sales Reports.
4. **Milestone Readiness:** All Weeks 1–7 core requirements, automated tests (`13/13`), frontend build, and live E2E integration checks pass. The project is ready for internship submission.
