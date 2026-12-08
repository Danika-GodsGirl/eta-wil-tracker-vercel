# eta WIL Tracker — Vercel package

This is a separate Vercel-compatible reconstruction of the uploaded eta WIL Google Apps Script platform. It preserves the original eta interface and workflows while moving storage, sessions and permissions to a server-side PostgreSQL backend.

The original Google Apps Script project is not connected to, edited or replaced by this package.

## What is included

- The complete WIL interface and eta colour branding.
- Student accounts, WIL logs, reflections, ratings and course/lecturer evaluations.
- Manager, campus coordinator and lecturer/reviewer roles.
- Campus-restricted student, activity, approval and partner views.
- Activities, partner network, dashboards, research comparisons, exports and setup tools.
- All ten uploaded programme/course catalogues.
- PostgreSQL persistence for Vercel.
- Fictional demonstration data and accounts only.
- Automated workflow, access-control, source-integrity and HTTP tests.

## Quick local preview

1. Install [Node.js 20 or newer](https://nodejs.org/).
2. Open a terminal in this folder.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

The local preview intentionally uses temporary in-memory data. It is erased when the preview stops.

Demo accounts all use the password `DemoPass123!`:

| View | Email |
|---|---|
| WIL manager | `owner@example.test` |
| Cape Town coordinator | `coordinator@example.test` |
| Cape Town lecturer | `lecturer@example.test` |
| Student | `student@example.test` |

These are fictional credentials, not secrets, and must not be retained for a real launch.

## Verification

Run:

```text
npm run verify
```

This checks the reconstructed interface, the complete programme seed, browser syntax, role/campus isolation, student submission, coordinator approval, anonymous evaluation reporting, the health endpoint and secure-cookie login.

## Deploying

Follow [DEPLOYMENT.md](DEPLOYMENT.md). The short version is:

1. Put this folder in a new private GitHub repository.
2. Import that repository into Vercel.
3. Connect a PostgreSQL database and add the environment variables.
4. Deploy, open `/api/health`, and test all four demo roles.
5. Only after sign-off, remove the fictional records and plan a separate controlled import of real data.

## Important production boundary

This package is deployment-ready for a dummy-data pilot. It is not a live student-data migration. Real student records, password accounts and historic WIL evidence should only be migrated after a data-field mapping, POPIA/access review, backup and acceptance test have been approved.

