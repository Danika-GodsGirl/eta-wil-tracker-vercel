# Verification report — 7 December 2026

## Passed

- Reconstructed page contains one interface, one browser API bridge and all ten programme catalogues.
- No `google.script.run` call remains in the Vercel browser bundle.
- No real eta manager name or email address is present in the dummy seed.
- Browser bundle and server files pass JavaScript syntax checks.
- Cape Town coordinator can see the Cape Town demo student but not the Johannesburg demo student.
- Student can submit a WIL entry and a coordinator can approve it with a comment.
- Coordinator evaluation results omit the student identifier.
- Local HTTP page, database health endpoint, secure-cookie staff login and campus-filtered data pass end-to-end testing.
- `npm audit` reports zero known dependency vulnerabilities.

Automated command: `npm run verify`

Result: 4 workflow tests passed plus the HTTP integration test; 0 failed.

## Deliberately not performed

- No Vercel project was created or deployed.
- No live Apps Script project, Google Sheet, student record or eta account was accessed or changed.
- No real invitation, verification or password-reset email was sent.
- No production data import was attempted.

These items require the deployment environment, approved institutional credentials and a separately authorised migration rehearsal.

