# 168hrs log

<p align="center">
<img src="public/168hrs-log%20logo.jpeg" alt="168hrs log" width="120" />
</p>

<p align="center">
<strong>Know where every minute of your week is going.</strong>
</p>

A local-first time log. It isn't another planning app: there are no to-do lists, schedules to keep, or targets to miss. You record what you actually did, and see what's left unaccounted for. Companion to [168hrs](https://github.com/AhmedX5342/168hrs), which plans the week.

---

## The problem

Every week has exactly **168 hours**, and it's easy to reach the end of one without knowing where they went.

- What did today actually look like?
- Which parts of my life get the most time?
- How many hours simply disappear?
- Is this week any different from the last one?

A plan shows what you meant to do. **168hrs log** shows what happened, including the gaps.

## Goals

- **Account for every minute.** Time you haven't logged is shown, not hidden.
- **Make logging quick.** Start a timer, or add the entry afterwards.
- **Observe, don't plan.** No tasks to complete and nothing to fall behind on.
- **Don't feed an obsession.** The app tracks its own screen time, so you can see how long you spend logging.

---

## Features

### Logging
- **One-tap timers** for each time area; starting one stops the other
- **Manual entries** for time you forgot to track, with overlap and future-time checks
- **Other** for one-off activities: name it on the spot without adding a new area
- **Sleep prompt** once a day (skippable), plus manual sleep logging

### Seeing where it went
- **Four views** on Home and Analytics: bar chart, pie chart, timeline, and schedule
- **Day, week, and month** analytics, with a trend across the last 12 periods
- **Unlogged time** shown alongside your areas
- **App time**, kept separate from your totals
- **Breakdown by area** with hours and percentages

### Your data
- **Excel export** by year, month, or date range (summary, daily, and timeline sheets)
- **JSON backup** export and import
- **No account and no server**

### App
- Onboarding with custom time areas, icons, and colors
- Light and dark themes (default dark)
- Any first day of the week, 12 or 24-hour clock
- Web app and Android APK

---

## Stack

- React 19, TypeScript, and Vite
- react-router-dom
- Recharts
- ExcelJS
- Tailwind CSS 4 with Radix UI primitives
- Capacitor (Android)

---

## Setup

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

```bash
npm run build    # production build → dist/
npm run preview  # preview the production build
```

Path alias: `@/*` → `src/*`.

---

## Routes

| Path         | Page                               |
| ------------ | ---------------------------------- |
| `/`          | Today so far                       |
| `/tasks`     | Timers and manual logging          |
| `/analytics` | Day, week, and month views, export |
| `/settings`  | Preferences, time areas, backups   |

---

## Project structure

```
src/
├── main.tsx      # entry and routes
├── pages/        # route screens
├── components/   # charts, views, dialogs, UI
├── features/     # life-area colors and icons
└── lib/          # storage, time math, Excel export
```

---

## Android

```bash
npm run build
npx cap add android   # first time only
npm run icons         # app icon and splash from assets/
npx cap sync android
```

CI: [`.github/workflows/android-build.yml`](.github/workflows/android-build.yml) builds a debug APK on every push and attaches it to a GitHub Release.

For new builds to install over old ones, set the `DEBUG_KEYSTORE_BASE64` repository secret to a base64-encoded debug keystore. Without it, each build is signed with a different key.

---

## Data

Everything stays on your device, in **localStorage**. Export a backup from **Settings** before clearing browser data, uninstalling, or switching devices.


## Building APK locally
# Install dependencies
npm ci

# Build web application
npm run build

# Generate the app icon and splash from assets/
npm run icons

# Sync Capacitor Android
npx cap sync android

# Build APK
cd android
./gradlew assembleDebug