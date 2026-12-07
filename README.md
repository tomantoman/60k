# ISM Portal (hackathon prototype)

A student platform with five modules:

| # | Module | Route | Status |
|---|---|---|---|
| 1 | Courses: content, required software, Mac/Linux compatibility | `/courses` | ✅ skeleton |
| 2 | Mentors: students who aced a course; grades and skills shown separately | `/mentors` | ✅ skeleton |
| 3 | Professors: teaching style, advice, contact (**no ratings**, per university rules) | `/professors` | ✅ skeleton |
| 4 | Internships matched to skills | `/internships` | 🚧 placeholder |
| 5 | Project bank reviewed by professors | `/projects` | 🚧 placeholder |

## Run

```bash
npm install
npm run dev   # http://localhost:3000
```

### Hackathon demo

Set `UNIHUB_DEMO_MODE=1` on the deployment and redeploy. Use the same setting
when running the production build locally. In PowerShell:

```powershell
npm run build
$env:UNIHUB_DEMO_MODE = "1"
npm run start
```

The **Туршилтын эрх** buttons appear under the sign-in form on both `/` and
`/login`. Anyone with access to this demo can sign in as a seeded student,
Buddy, professor, or admin. Demo mode starts with separate seed data and stores
changes in a `demo` subdirectory of `UNIHUB_DATA_DIR` or in the system temporary
directory by default. Seeded demo sign-in works across Vercel function instances.
Changes made during the demo still use the JSON store and can be temporary or
different across instances. Use a persistent directory and a single server
process for repeatable demos with saved changes.

Outside demo mode, production uses the regular sign-in. Set
`UNIHUB_ADMIN_PASSWORD` to a unique password of 16–128 characters to enable the
seeded administrator. Production sessions require HTTPS in deployment.

## Where things live

- `src/lib/types.ts`: data shapes (Course, Software, Mentor, Grade, Skill, Professor)
- `src/lib/mock-data.ts`: **placeholder data: edit this to add content**
- `src/lib/queries.ts`: data access. Swap the mock data for a database here; pages don't change.
- `src/components/ui.tsx`: shared UI (nav, cards, tags, OS support cells)
- `src/app/<module>/page.tsx`: list pages; `src/app/<module>/[id]/page.tsx`: detail pages

Search for `TODO` to find the open work.

Portal photography from Pexels: [Ludovic Delot](https://www.pexels.com/photo/a-group-of-students-sitting-in-a-library-and-studying-16420458/)
and [fauxels](https://www.pexels.com/photo/group-of-people-sitting-indoors-3184319/).
