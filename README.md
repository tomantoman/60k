# ISM Portal

A student portal for the Information Systems Management (ISM) department at UFE, built as a hackathon prototype. Students can look up courses and the software they need, get help from experienced students ("Buddies"), find study partners, share projects with teachers, and see internship openings.

The interface is in Mongolian. Built with Next.js 16, React 19, Tailwind CSS 4 and TypeScript.

## Features

| Page | Route | What it does | Who sees it |
|---|---|---|---|
| Courses | `/courses` | Course content, required software, and whether each program runs on Windows, macOS and Linux | Everyone |
| Teachers | `/professors` | Teaching style, advice and contact details. **No ratings or reviews, by design** | Everyone |
| Buddy mentors | `/mentors` | Students who did well in a course and can help. Grades and skills are shown separately | Students, admin |
| Requests | `/requests` | Ask a Buddy for help, track the request, leave a 1–5 star rating | Students, Buddies, admin |
| Buddy matching | `/match` | Swipe through student profiles to find study, project or thesis partners. A match happens when both like each other | Students, Buddies |
| Leaderboard | `/leaderboard` | Students and Buddies log study hours (honour system, capped per entry and per day). Ranked over the last 7 days, 30 days or all time; top 3 get medals on their avatar | Everyone views; students and Buddies log |
| Forum | `/forum` | Reddit-style boards (general, course questions, software setup, teams, careers). Posts and threaded comments with up/down votes; sort by hot, new or top | Everyone reads; signed-in users post |
| Internships | `/internships` | Internship openings, each with a minimum Buddy rating | Buddies, admin |
| Project bank | `/projects` | Students post course projects they want to build for real; teachers review them | Students, teachers, admin |
| Admin | `/admin` | Approve Buddy applications, edit content, handle feedback tickets | Admin |
| Feedback | `/feedback` | Send feedback or a complaint to the admins | Everyone |

### User roles

- **Student:** default role for new accounts. Can apply to become a Buddy.
- **Buddy:** a student approved by an admin. Helps others and earns a rating that unlocks internships.
- **Teacher:** reviews projects in the project bank.
- **Admin:** manages Buddies, content and tickets.

## Running locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
```

Data is saved to `data/db.json`. The file is created automatically from the seed data in `src/lib/db.ts` and is ignored by git. Delete it to reset the data.

In development the login page shows one-click **Туршилтын эрх** (demo account) buttons.

## Demo mode and deploying to Vercel

The live demo runs on Vercel in demo mode. Set these environment variables in **Vercel → Project → Settings → Environment Variables**, then redeploy:

| Variable | Required | Purpose |
|---|---|---|
| `UNIHUB_DEMO_MODE` | Yes, `1` | Turns on demo mode: one-click demo sign-in, temporary storage, auto-matching demo profiles |
| `UNIHUB_SESSION_SECRET` | Recommended | Long random string used to sign login cookies. Falls back to a built-in key if missing |
| `UNIHUB_ADMIN_PASSWORD` | Optional | 16–128 characters. Lets the seeded admin sign in with a password outside demo mode |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` + `KV_REST_API_TOKEN`) | Recommended on Vercel | Shared storage so changes are saved permanently across instances. Added automatically when you connect Upstash for Redis in Vercel → Storage |
| `UNIHUB_DATA_DIR` | Optional | Folder for the JSON data file. Defaults to `data/` (or the system temp folder in demo mode) |

To try demo mode locally (PowerShell):

```powershell
npm run build
$env:UNIHUB_DEMO_MODE = "1"
npm run start
```

### Demo accounts

| Role | Email | Notes |
|---|---|---|
| Student | b25fa1789@ufe.edu.mn | Б.Тэмүүжин |
| Student | b25fa1412@ufe.edu.mn | Has a pending Buddy application |
| Buddy | tuvshin@ufe.edu.mn | Rating 5.0: qualifies for every internship |
| Buddy | b23fa1042@ufe.edu.mn | Rating 4.0: qualifies for only some internships |
| Teacher | erdenetsetseg.g@ufe.edu.mn | |
| Admin | admin@ufe.edu.mn | |

In demo mode, the Buddy profiles of Б.Тэмүүжин and Б.Түвшинбаяр like back automatically, so a newly registered account can show a match straight away.

### Storage

With Upstash Redis connected, all data is shared by every server instance and is permanent. Without it, data lives in a JSON file (see below).

### Known limitations without Redis

The app stores everything in one JSON file. On Vercel that file lives in temporary storage, and each server instance has its own copy:

- Sign-in and registration work across instances (the user is carried in a signed cookie).
- Other changes (matches, forum posts, projects, requests) may not appear if a later request reaches a different instance, and everything resets to the seed data after a redeploy or a quiet period.

For data that persists, replace the read and write functions in `src/lib/db.ts` with a real database (for example Vercel Postgres or Upstash Redis). The rest of the app does not need to change.

## Project structure

```
src/
  app/                 Pages (one folder per route) and API routes in app/api/
  components/          Shared UI: sidebar, cards, star ratings, email picker, dialogs
  lib/
    db.ts              JSON data store, seed data (users, requests, projects, internships)
    mock-data.ts       Courses, teachers and Buddy mentor profiles
    queries.ts         Read functions used by pages
    session.ts         Sign-in sessions and cookies
    buddy.ts           Buddy matching logic
    types.ts           Data types
public/                Images
```

To change content, edit `src/lib/mock-data.ts` (courses, teachers, mentors) or the seed data in `src/lib/db.ts`, or use the admin pages.

### Avatar rewards

Every user gets a generated avatar (initials on a colour). Rewards are added automatically from activity (rules in `src/lib/flair-types.ts`):

- **Hat** from the Buddy rating: 🧢 4.0+, 🎩 4.5+, 👑 5.0
- **Ring** around the avatar from Buddy matches: bronze 1+, silver 3+, gold 5+
- **Badges**: 🥇🥈🥉 top 3 study hours in the last 7 days, 📚 20+ study hours in 30 days, ⭐/💬 forum upvotes, 🤝 helped a student as a Buddy

The account menu shows earned rewards and the next goals.

## Ground rules

- **No ratings or criticism of teachers.** University rules forbid it. Teacher pages are descriptive only and carry a note that the information is illustrative and will be confirmed with the teachers.
- **Grades and skills are kept separate.** Grades are official results; skills are practical abilities with their own evaluation.

## Credits

Photos from Pexels: [Ludovic Delot](https://www.pexels.com/photo/a-group-of-students-sitting-in-a-library-and-studying-16420458/) and [fauxels](https://www.pexels.com/photo/group-of-people-sitting-indoors-3184319/).
