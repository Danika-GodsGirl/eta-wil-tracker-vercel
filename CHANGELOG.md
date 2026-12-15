# Changelog

## 1.2.0 — 14 December 2026

### Sign-in and accounts
- **Change password** from the account menu (or **My account**), with an option to sign out your other devices at the same time. Wrong current passwords count towards the same 15-minute lock as sign-in.
- **Sign out everywhere** ends every session for the account, on every device.
- **My account** shows your role, campus, when this session ends and how many devices are signed in.
- After choosing a personal password from a temporary one, you go straight into the tracker instead of signing in a second time. "Keep me signed in" carries over.
- When a session ends (expired, or signed out from another device), the page returns to sign-in and says why, instead of showing errors.
- Sign-in page: **Forgot password?** and **First time here?** open a short help view; Caps Lock warning; password strength meter; "passwords match" check; spinner on the button while signing in; a gentle shake on errors; email format check before sending.
- The email (never the password) is remembered on this device only when "Keep me signed in" is ticked.

### Navigation and menus
- The top row of tabs is now a **side menu** grouped into My learning, Overview, Teaching, Network, Insights and Administration, with icons and red counts.
- The side menu collapses to an icon rail (button at the bottom, or the `[` key) and becomes a slide-out drawer on tablets and phones.
- Slim top bar showing where you are, plus search, theme switch, a **to-do bell** and the account menu.
- **Jump to…** (Ctrl K, ⌘ K or `/`) finds any page or action by typing.
- **Light, dark or match-device theme**, remembered on the device and applied before the page draws.
- Keyboard shortcuts list in the account menu.

### Flow
- Dashboard and My WIL open with a greeting, what needs attention (entries to approve, workplaces to approve, entries returned for changes, evaluations to do, classes to choose) and one-click quick actions.
- Set-up has a sticky bar that jumps to each section.
- The browser warns before leaving with an unsaved reflection or activity.
- Students see their progress ring in the side menu.

### Look
- Icons on every button, section heading, stat tile and page heading; coloured page icons per section.

### Server
- New RPC methods: `changePassword`, `accountInfo`, `signOutEverywhere`. `chooseFirstPassword` accepts a fourth `remember` argument and now starts a session.
- The page receives the session end time (`_me.sessionExpires`).
- New tests in `test/account.test.js`.

## 1.1.0 — 11 December 2026

### Design
- Matches the eta Research Ethics Tracker: Plus Jakarta Sans (served from the app), the eta stripe, light and dark themes, white cards, dark primary buttons and coloured status pills.
- New sign-in page with the eta hero on the left and one sign-in card on the right.
- Top bar with icons for each section, a red count on **Approvals** (entries waiting) and **My evaluations** (still to do), and a menu with your name, role and **Sign out**.
- Every section opens with a page title and a short explanation. Set-up cards lost their numbers, since coordinators only see some of them.

### Sign-in
- One sign-in for students and staff (it used to be three forms on one page). Create account, forgot password, new password and the manager's set-up link are separate steps on the same card, with a show-password button and live password rules.
- **Keep me signed in** for 30 days, otherwise 12 hours (it was 6 hours for everyone).
- Signed-in state now comes from the secure cookie, so reloading or opening a new tab keeps you signed in (it used to look signed out).
- Unconfirmed accounts can ask for the confirmation email again. Emails are limited to one a minute per account.
- Verification, reset and set-up links are removed from the address bar as soon as they are read.
- A reset link also confirms the email and signs out every other device.
- Unknown emails, wrong passwords and unconfirmed accounts can no longer be told apart without the right password.
- After a 15-minute lock runs out, the next wrong password no longer locks the account again straight away.
- Staff removed and added back, and students whose email was unlinked and linked again, can sign in again.
- Signing in replaces whoever was signed in before on that browser.

### Flow
- Staff start on the Dashboard; students start on My WIL. Section order follows the daily work: Dashboard, Approvals, Students, Activities, Partners, Research, Evaluations, Set-up.
- Students open the log form with **Log WIL hours** (or **Log hours** on an activity, which fills in the course and activity). Today's date is filled in, a date is required and cannot be in the future, and the form closes with a confirmation after submitting.
- The student demo shows a banner with **Back to my staff view**.
- Error messages are clearer when the server or database cannot be reached.

### Fixes
- `npm test` works on Node 22 (`node --test test` no longer accepts a folder).
- The local preview builds email links for the port it runs on, and serves the new styles, fonts and logos.
- Demo staff and students use campus codes from the campus list (eta CPT, eta JHB), so campus filters and forms match them.
- Removed duplicate `rpc.js` and `health.js` from the project root; the API lives in `api/`.
- Added `.gitignore` so `node_modules` and `.env` files are not committed.
