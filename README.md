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

Quick sign-in and seed credentials are available in development. For a production
prototype, set `UNIHUB_ADMIN_PASSWORD` to a unique password of 16–128 characters
to enable sign-in for the seeded administrator. The production session cookie
requires HTTPS in deployment. Set `UNIHUB_DATA_DIR` to a writable, persistent
directory if the default `data` directory is unsuitable. The JSON store is
intended for a single server process.

## Where things live

- `src/lib/types.ts`: data shapes (Course, Software, Mentor, Grade, Skill, Professor)
- `src/lib/mock-data.ts`: **placeholder data: edit this to add content**
- `src/lib/queries.ts`: data access. Swap the mock data for a database here; pages don't change.
- `src/components/ui.tsx`: shared UI (nav, cards, tags, OS support cells)
- `src/app/<module>/page.tsx`: list pages; `src/app/<module>/[id]/page.tsx`: detail pages

Search for `TODO` to find the open work.

Portal photography from Pexels: [Ludovic Delot](https://www.pexels.com/photo/a-group-of-students-sitting-in-a-library-and-studying-16420458/)
and [fauxels](https://www.pexels.com/photo/group-of-people-sitting-indoors-3184319/).
