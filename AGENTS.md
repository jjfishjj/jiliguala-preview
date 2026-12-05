# Jiliguala contributor guide

## Scope

- Keep the existing brand homepage, course pages, testimonials, and legacy public pages working.
- The learning-method library lives in `methods/`.
- Firebase Authentication and Firestore behavior lives in `methods/firebase-app.js`; access rules live in `firestore.rules`.
- The content management interface lives in `admin/`. Method documents in Firestore override the built-in catalog; setting `published` to `false` hides a built-in method.
- Default course-to-method relationships live in `methods/course-catalog.js`. Firestore `courses` documents override those defaults and the admin can change method order or publication status.
- Course chapter pages use `courses/course.html?course=<course-id>`. Weekly leaderboard summaries live in `leaderboard/{userId}`; signed-in members can read them, and each member can update only their own summary.
- Admin analytics reads member profiles plus the `practice` and `activity` collection groups. Keep aggregate displays free of member email addresses and private notes.
- Do not commit `.env*`, `.vercel/`, Firebase CLI credentials, or service-account keys.

## Before pushing

Run these checks from the repository root:

```sh
node --check methods/app.js
node --check methods/firebase-app.js
node --check admin/app.js
git diff --check
```

For UI changes, serve the repository locally and verify `/methods/` at desktop and mobile widths. Test signed-out behavior as well as Firebase-backed signed-in behavior when credentials are available.

## VARK and Firestore Emulator tests

Test dependencies are isolated under `tests/` so the static site does not gain a root Node project. From the repository root, run `npm --prefix tests ci` once, then `npm --prefix tests test`. The rules test uses the `demo-jiliguala-methods` project ID and the local Firestore Emulator; it does not deploy rules.

## GitHub and Vercel

- Create a feature branch for work that needs review, then push it to GitHub. Vercel creates a Preview deployment for the branch or pull request.
- Merge reviewed work into `main`. Vercel deploys `main` to the production domain.
- Include the Vercel Preview URL in the pull request description when a visual review is useful.
- Deploy Firestore rule changes separately with `firebase deploy --only firestore:rules --project jiliguala-methods`.
