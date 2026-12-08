# Uploaded source audit

The eight pasted-text attachments were inspected by byte hash, size, boundary and content.

| Attachment | Finding | Used in the reconstruction |
|---|---|---|
| Pasted text (1) | Main Apps Script data/workflow backend and ten-programme seed | Backend behaviour and programme catalogue |
| Pasted text (2) | Apps Script account, verification, reset and staff-auth backend | Authentication behaviour and role rules |
| Pasted text (3) | Complete browser script | Yes; one copy, with the Apps Script bridge replaced by `/api/rpc` |
| Pasted text (4) | First half of the complete HTML page and styling | Yes |
| Pasted text (5) | Second half of the same HTML page | Yes; joined to attachment 4 at the exact split tag |
| Pasted text (6) | Middle slice already present inside attachment 3 | No duplicate copy added |
| Pasted text (7) | Final slice already present inside attachment 3 | No duplicate copy added |
| Pasted text (8) | Byte-for-byte duplicate of attachment 7 | No duplicate copy added |

The supplied inline manifest and `include('Shell1')`, `include('Shell2')`, `include('Untitled')` statements describe the Apps Script assembly mechanism. Vercel does not need these includes; the reconstructed page and single browser bundle replace them.

## Verified fixes and upgrades

- Replaced browser-visible session tokens with HTTP-only, SameSite cookies.
- Replaced the Google Sheet row store with transactional PostgreSQL records.
- Centralised role and campus permission checks in the server API.
- Fixed evaluation-result anonymity: coordinator/manager views no longer receive `studentId`.
- Added failed-login lockout and password hashing with bcrypt.
- Added same-origin request validation, security headers and a restrictive content security policy.
- Added a database health endpoint and guarded demo-data removal.
- Removed real manager names/emails from the migrated seed.
- Added automated regression and end-to-end HTTP tests.

