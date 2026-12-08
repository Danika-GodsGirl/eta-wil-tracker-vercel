# Security notes

- Do not commit `.env`, database URLs, email keys, real passwords or student records.
- Sessions are random server-side tokens stored only in HTTP-only cookies; the database stores their SHA-256 hashes.
- Passwords are stored with bcrypt and are never returned by the API.
- Student and staff access is calculated on every request from the server-side session and current records.
- Coordinators and lecturers are restricted to their allocated campus; managers retain all-campus access.
- Evaluation reporting is anonymous to staff at API level, not merely hidden in the page.
- The app rejects cross-origin write requests and sets CSP, clickjacking, MIME-sniffing, referrer and browser-permission headers.
- `ALLOW_EPHEMERAL_DEMO=true` is for local preview only. A real Vercel deployment must use PostgreSQL.
- Email verification and password reset require a verified institutional sender in production.

Report a suspected exposure immediately, rotate affected keys, revoke sessions and preserve logs for investigation.

