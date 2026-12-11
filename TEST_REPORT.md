# Verification report — 11 December 2026

## Passed

- The page contains one interface, one browser API bridge, every element the page script uses, local fonts and logos, and all ten programme catalogues.
- No `google.script.run` call remains in the browser bundle, and the page loads nothing from other sites (the content security policy would block it).
- No real eta manager name or email address is present in the dummy seed.
- The Cape Town (eta CPT) coordinator can see the Cape Town demo student but not the Johannesburg (eta JHB) one.
- A student can submit a WIL entry and a coordinator can approve it with a comment.
- Coordinator evaluation results omit the student identifier.
- One sign-in serves students and staff; "Keep me signed in" sets a 30-day secure cookie, otherwise 12 hours.
- An unverified account only says so after the right password; unknown emails get the same answer as known ones.
- A lock that has run out does not re-lock on the next wrong password.
- A reset link sets the password, confirms the email, signs out other devices and cannot be reused.
- Staff removed and added back can sign in again; the student demo is flagged so the page shows the way back.
- Browser run-through (Chrome, light and dark, desktop and phone width): create account → confirm email → sign in → log hours → change entry → reload and new tab stay signed in → sign out; staff sign-in → student demo → back to staff → approve.
- `npm audit --omit=dev` reports zero known vulnerabilities.

Automated command: `npm run verify`

Result: 14 workflow tests passed plus the HTTP integration test; 0 failed.

## Deliberately not performed

- No Vercel deployment was changed.
- No live student record or eta account was accessed or changed.
- No real invitation, verification or password-reset email was sent.
