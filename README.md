# eta WIL Tracker — Vercel package

This is a separate Vercel-compatible reconstruction of the uploaded eta WIL Google Apps Script platform. It preserves the original eta interface and workflows while moving storage, sessions and permissions to a server-side PostgreSQL backend.

The original Google Apps Script project is not connected to, edited or replaced by this package.

## Signing in

Everyone uses one sign-in page: students, lecturers, campus coordinators and WIL managers.

1. **First sign-in.** Staff add your approved email to your staff or student record. The WIL administrator issues you a temporary password. Enter it with your email and choose a personal password (at least 10 characters with a letter and a number).
2. **Start using the tracker** as soon as you save your personal password. Tick **Keep me signed in** on your own device for a 30-day session. The standard session lasts 12 hours.
3. **Forgot your password?** Ask the WIL administrator for another temporary password. Choosing a new personal password ends your older sessions.

The configured WIL administrator generates passwords in **Set-up → Temporary passwords**. Each password applies to one email, expires after 72 hours, and is replaced when a new one is issued for that account.

After five wrong passwords the account waits 15 minutes. Sign-in messages never reveal whether an email has an account.

Once signed in, open your name (top right) for **My account**, **Change password**, the theme switch and **Sign out**. Changing your password can also sign out your other devices, and **My account → Sign out everywhere** ends every session.

## Getting around

- The side menu groups the sections you can use. Collapse it to icons with the button at the bottom (or press `[`); on a phone, open it with the menu button.
- Press **Ctrl K** (⌘ K on a Mac) or `/` to jump to any page or action by typing.
- The bell lists what needs your attention; the same items appear at the top of the Dashboard and My WIL with quick actions.

## Staff roles and classes

1. The WIL administrator opens **Set-up → Staff accounts**, edits the member, and selects their role and campus. To let a lecturer choose their classes, use **Assigned programmes → Add programme** for each programme they teach. **Assign specific courses** adds individual courses directly.
2. Use **Bulk upload lecturers** in **Staff accounts** to import Excel or CSV with **Name**, **Surname**, **eta email**, **Programmes**, and optional **Campus** columns. Separate programmes with `|` and use names or programme codes such as `HCF | DSE`. Pick a default campus for rows without a campus. Re-importing adds programmes to existing lecturers in the same campus.
3. The lecturer opens **My classes**, selects each course they teach from their assigned programmes, and clicks **Save my classes**. They can then add or upload students in **Students** and create activities in **Activities**. Their access to students, entries, activities and workplaces is limited to their own campus. Student lists and activities are also limited to their classes.
4. Students see class activities under **My WIL → My WIL activities**. Campus WIL coordinators and WIL managers approve hours.

## WIL files

- Students choose **Submit and add evidence** when logging hours, or **Evidence files** on an existing entry. They can add and remove evidence while the entry is awaiting approval or has been returned. The student, campus WIL coordinator and WIL managers can download the evidence.
- Lecturers select files in **Activity documents** before saving an activity, or use **Activity files** on an existing activity for an assigned class at their campus. Students in that class open **Activity files** under **My WIL activities**.
- Each entry or activity can have up to five files. The maximum is 3 MB per file. Accepted types are PDF, DOCX, XLSX, PPTX, JPG and PNG. Downloads require a signed-in account with access to the entry or activity.

## What is included

- The complete WIL interface in the same design as the eta Research Ethics Tracker: one sign-in page, a grouped side menu, quick jump search, and light, dark or device themes.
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
| Cape Town (eta CPT) coordinator | `coordinator@example.test` |
| Cape Town (eta CPT) lecturer | `lecturer@example.test` |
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

