# WIL Tracker upgrade pack (v1)

The uploaded `wil-upgrade.js` supplies the interface enhancements. The tracker passes it the data already filtered for the signed-in user. The server validates bulk approvals and recognises the older Cape Town and Johannesburg campus labels.

## Install (2 minutes)
1. Put `wil-upgrade.js` in the same folder as `legacy-app.js`.
2. In `index.html`, add this line **directly above** the `legacy-app.js` script tag:
   `<script src="/wil-upgrade.js" defer></script>`
3. Commit to a **new branch** (not `main`). Vercel builds a preview link automatically.
4. Test on the preview (checklist below), then merge to `main`.

Review the preview with fictional data before merging the branch.

## What you get
**Everyone:** light/dark toggle, sticky scrollable menu, bigger touch targets, keyboard focus outlines, screen-reader labels, offline warning, "skip to menu" link.
**Students:** "My progress" ring with next steps, quick-hours buttons, reflection prompts and optional tab-only drafts for hours, dates and reflections.
**Staff:** "Needs attention" inbox on the Dashboard (waiting entries, high risk, not started, reviews due, missing contract/orientation, expiring agreements, sites waiting), "At a glance" charts, sortable and filterable tables, Print / save as PDF.
**Coordinators and managers:** Bulk approve standard entries after reading reflections. Student-arranged activities still use individual review.

## Test checklist on the preview
- Sign in as a student. Enable **Keep a draft in this tab**, fill hours and a reflection, and reload. Confirm the draft is gone after submitting.
- Sign in as a coordinator: Needs attention numbers match the Students/Entries tabs; bulk-approve 1 entry and confirm it shows as approved after the page refreshes.
- Sign in as a lecturer: no bulk-approve panel.
- Click table headers to sort; type in "Filter this table".
- Toggle light mode; check the header logo, badges and charts are readable.
- Phone: menu scrolls sideways, form fields do not zoom on tap.

## Notes
- Drafts are cleared on successful submission or sign-out. The draft excludes the mentor name, phone number and email.
- Bulk approval shares the individual review workflow. The server requires a pending entry, checks the campus and excludes student-arranged activities from the bulk action.
- The preview uses temporary fictional records. Production email delivery needs the separate approved-sender setup.
