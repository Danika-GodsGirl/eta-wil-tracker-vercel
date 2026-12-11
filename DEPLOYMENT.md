# Beginner-friendly GitHub and Vercel deployment

## 1. Create the private GitHub repository

1. Sign in to GitHub and choose **New repository**.
2. Name it `eta-wil-vercel`.
3. Select **Private**.
4. Upload every file and folder from this package, including `.env.example` but not any `.env` file.
5. Commit the upload.

Never place a database address, Resend key, password or student data in GitHub.

## 2. Import it into Vercel

1. In Vercel, select **Add New → Project**.
2. Import the private `eta-wil-vercel` repository.
3. Leave the framework as **Other**. Vercel reads `vercel.json` from the package.
4. Do not deploy until the database is connected.

## 3. Add PostgreSQL

1. In the Vercel project, open **Storage** or **Marketplace**.
2. Add a PostgreSQL provider such as Neon.
3. Connect it to this project.
4. Confirm that a `DATABASE_URL` environment variable now exists in **Settings → Environment Variables**.

Use a separate test database first. Do not connect a spreadsheet or database containing live students.

## 4. Add environment variables

In **Settings → Environment Variables**, add:

| Name | Pilot value | Purpose |
|---|---|---|
| `DEMO_SEED` | `true` | Loads only the fictional test records. |
| `ALLOW_EPHEMERAL_DEMO` | `false` | Prevents accidental non-persistent storage on Vercel. |
| `STAFF_EMAIL_DOMAIN` | `etacollege.com` | Restricts new staff accounts to the eta domain. |
| `APP_URL` | Your final Vercel address | Creates correct verification/reset links. |
| `RESEND_API_KEY` | Add when testing email | Sends invitations and secure account links. |
| `EMAIL_FROM` | A verified sender | The name/address shown on account emails. |
| `ALLOW_DEV_LINKS` | `false` | Prevents verification links appearing in API responses. |

Apply the values to Production, Preview and Development as appropriate. Use a different database for preview deployments if possible.

## 5. Deploy and check

1. Select **Deploy**.
2. Open `https://YOUR-ADDRESS.vercel.app/api/health`.
3. Confirm it shows `"ok": true` and `"database": "connected"`.
4. Open the main address and sign in with each fictional account listed in `README.md`.
5. Check that the Cape Town (eta CPT) coordinator cannot see the Johannesburg (eta JHB) demo student.
6. Submit a student WIL entry, approve it as coordinator, and confirm the student sees the approval.
7. Submit an evaluation and confirm the coordinator result contains no student name or number.

## 6. Email setup

For real registration and password reset, create a Resend account, verify an eta-owned sending domain and add `RESEND_API_KEY` plus `EMAIL_FROM` in Vercel. Do not use a personal mailbox or paste the key into source code.

## 7. Remove fictional data only after sign-off

First set `DEMO_SEED=false` in Vercel so the examples are not recreated. Then run the guarded cleanup from a trusted local copy with the correct `DATABASE_URL`:

```text
CONFIRM_REMOVE_DEMO=YES npm run clear-demo
```

On Windows PowerShell:

```text
$env:CONFIRM_REMOVE_DEMO='YES'; npm run clear-demo
```

The cleanup removes only the explicit demonstration records and `@example.test` accounts. Keep a database backup before any real-data import.

## 8. Go-live decision

Do not switch students from the Apps Script platform until the Vercel pilot has passed role-by-role acceptance testing, email delivery, backup/restore testing and an approved data-migration rehearsal. Until then, the original platform stays unchanged and remains the source system.

