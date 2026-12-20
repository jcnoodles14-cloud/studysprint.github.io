# StudySprint

A free, mobile-friendly study planner built with plain HTML, CSS and JavaScript. It can be hosted with GitHub Pages and supports offline use after the first successful visit.

## Features

- Add homework and revision tasks
- Choose a subject, due date and priority
- Mark tasks complete and filter/search the list
- Weekly due-date planner
- Progress overview and daily goal
- Light and dark themes
- Export and import a JSON backup
- Local browser storage (no account or server needed)
- Installable Progressive Web App (PWA)
- Basic offline caching through a service worker

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a browser.

For service-worker/offline testing, use a local web server rather than opening the file directly. For example, if Python is installed:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Publish with GitHub Pages

1. Create a GitHub repository named `studysprint`.
2. Upload the contents of this folder to the repository root (so `index.html` is at the top level).
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Choose the `main` branch and `/ (root)`, then save.
6. Wait for GitHub Pages to publish the site. The Pages section will show the website address.

If you use a repository name other than `studysprint`, the relative asset paths in this project should still work when hosted under a repository subpath.

## Important: how data works

This version stores tasks in the browser's `localStorage` on the device being used. It does **not** have user accounts, cloud synchronisation, a database, analytics or payment processing. Clearing browser data or switching devices may mean tasks are unavailable, so use **Export backup** regularly.

Do not put private or sensitive information into the task list. Anyone with access to the same browser profile may be able to use the app.

## Monetisation ideas (not implemented)

Keep the core planner free while testing whether students find it useful. Potential future extras could include optional themes or enhanced planning tools. Do not add subscriptions, ads or payment collection until you have checked platform rules, privacy requirements and age restrictions with a parent or guardian. Never promise income; revenue depends on users and costs.

## Privacy

The app does not send task content to a server. Google Fonts is referenced in `styles.css`; if you want to avoid that external request, remove the `@import` line and the app will use system fonts. The app has no sign-in or tracking code.

## Project files

- `index.html` — page structure
- `styles.css` — responsive design and themes
- `app.js` — task, planner, backup and theme behaviour
- `manifest.webmanifest` — installable app metadata
- `sw.js` — offline cache
- `icons/` — app icons

## Licence

MIT. See [LICENSE](LICENSE).


## New features in the complete upgrade

- Revision timetable: add and remove subject sessions by weekday and time.
- Focus timer: 15, 25 and 45 minute sessions, pause and reset.
- Study streak: counts days with a completed task or finished focus session.
- Weekly progress: shows tasks added and completed during the current week.
- All new data stays in this browser using local storage; no account or cloud sync is used.
