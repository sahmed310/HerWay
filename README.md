# HerWay — Full-stack showcase MVP

**Tagline:** A Google Map for Women, Made by Women  
**Project context:** Metropolitan University, Department of CSE  
**Showcase build date:** 8 December 2026

## Important honesty / safety notes

- This is an educational MVP, not an official safety authority or emergency service.
- A women-contributor checkbox is a voluntary self-declaration. It does not verify gender or identity.
- Review API authorization is enforced on the server for accounts that made the declaration. Do not describe self-declaration as proof of gender.
- Seeded venues are public business listings for discovery. Their lighting, staff behaviour, crowd comfort, transport, washroom, prayer space, female staff and sanitary-product availability are **Not confirmed**. Listing a venue does not mean HerWay has certified it as safe.
- Reviews are first-hand user submissions, held pending until admin moderation.
- The initial catalogue is a starter set of public Sylhet listings, not “every restaurant” and not a collection of posts from private Facebook groups. Ask page/group admins for permission before reusing community posts. Do not copy member identities or private posts.
- Public listing details can become outdated. The source link and last-checked date are shown.

## Tech stack

- Frontend: HTML5, CSS3, Vanilla JavaScript (Fetch API, DOM)
- Backend: Node.js and Express.js (REST API)
- Database: MongoDB with Mongoose
- Authentication: bcryptjs password hashing + JWT bearer tokens
- Security basics: Helmet headers, login/register rate limiting, server-side role checks, input validation
- Version control recommendation: Git and GitHub

This showcase edition uses plain HTML/CSS/JavaScript so `index.html` is directly visible in the project folder. The app itself should be opened through the local server at `http://localhost:5000`, not by double-clicking `index.html`, because API requests need the backend.

## Requirements

- Node.js 18 or newer
- MongoDB Community Server running locally OR a MongoDB Atlas connection string
- VS Code (recommended)

## Setup on Windows / VS Code

1. Extract the ZIP.
2. In VS Code choose **File → Open Folder** and open the `herway-showcase` folder. The root must contain `index.html`, `package.json`, `server`, `public`, and `scripts`.
3. Open **Terminal → New Terminal**.
4. Install packages:

   ```powershell
   npm.cmd install
   ```

5. Copy `.env.example` to a new file named `.env` in the root folder.
6. Edit `.env`:
   - `MONGODB_URI`: use local `mongodb://127.0.0.1:27017/herway` or your Atlas connection string.
   - `JWT_SECRET`: replace with a long random secret (at least 32 characters).
   - `ADMIN_EMAIL` and `ADMIN_PASSWORD`: choose your private admin credentials. Password must be at least 10 characters.
7. Make sure MongoDB is running.
8. Start the server:

   ```powershell
   npm.cmd run dev
   ```

9. Open **http://localhost:5000** in Chrome.
10. Register a normal test account. To create the admin account, restart the server after setting `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`; the server creates it on startup.

## Folder structure

```text
herway-showcase/
├── index.html              # Frontend entry point
├── package.json            # Dependencies and scripts
├── .env.example            # Environment template; copy to .env
├── README.md               # Setup and presentation notes
├── public/
│   ├── app.js              # Frontend behaviour and API calls
│   └── styles.css          # Responsive UI
├── server/
│   ├── index.js             # Express API, auth and moderation
│   ├── models.js            # MongoDB schemas
│   └── seedPlaces.js        # Public Sylhet place seed data
└── scripts/
    └── seed.js              # Optional database seed/admin script
```

## Features in this MVP

- Browse and search initial Sylhet restaurant/café listings
- Public source link and last-checked date for each listing
- Explicit “Not confirmed” labels for unverified safety-related details
- Register and sign in
- Passwords hashed with bcrypt
- JWT authentication
- Self-declared women-contributor gate
- Server-side restriction: only eligible accounts can submit reviews
- Server-side restriction: reviews can only be submitted for active Sylhet places
- Reviews start as pending
- Admin-only review moderation (approve/reject)
- Anonymous display option for published reviews

## API endpoints

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| GET | `/api/health` | API health | Public |
| POST | `/api/auth/register` | Create account | Public |
| POST | `/api/auth/login` | Sign in | Public |
| GET | `/api/auth/me` | Current account | Signed in |
| GET | `/api/places` | List/search Sylhet places | Public |
| GET | `/api/places/:id` | Place details + published reviews | Public |
| POST | `/api/reviews` | Submit a review | Signed in + self-declared |
| GET | `/api/my/reviews` | Own reviews | Signed in |
| GET | `/api/admin/reviews` | Pending reviews | Admin |
| PATCH | `/api/admin/reviews/:id` | Approve/reject | Admin |

## Data collection method for the project

1. Start with public business information (official pages, public directories, map listings).
2. Record the source URL and the date checked.
3. Ask venues or page administrators to confirm business details and facilities.
4. Invite volunteers to submit their own visit experiences using a consent notice.
5. Do not scrape private Facebook groups, copy private posts, or republish names/photos without permission.
6. Keep unverified fields as `Not confirmed`; do not infer safety from star ratings or popularity.
7. Admin reviews submissions before publishing; users should avoid including personal identifiers.

## Known limitations / future work

- Self-declaration is not identity verification.
- JWT is stored in browser localStorage in this demo; production should use secure HttpOnly cookies, HTTPS, CSRF protection and stricter CORS.
- Add email verification, password reset, audit logs, duplicate/spam detection and a formal moderation policy.
- Add a real map using Leaflet/OpenStreetMap and geocoded coordinates after verifying each address.
- Add pagination, image upload moderation and a consent-based field-research workflow.
- Add backups, monitoring, automated tests and a privacy policy before deployment.

## Presentation reminder

Say clearly: “We built a working educational full-stack MVP. Our initial venue catalogue comes from public listings; we have not independently certified any venue as safe. Women contributors can self-declare, submit first-hand reviews, and reviews are moderated before publication.”
