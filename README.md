# Raunak Karn — Portfolio (Full Stack)

Personal portfolio and study-materials hub.

**Stack**
- Frontend: hand-written HTML, CSS, vanilla JavaScript (no build step)
- Backend: Node.js 20+ and Express
- Database: SQLite via better-sqlite3
- Auth: Google Identity Services with server-side ID-token verification
- Uploads: Multer; files are stored outside the public frontend directory

## Features

- Responsive portfolio home page with hero, about, skills, projects and contact
- Study Materials gallery for PDFs, images and videos
- Google Sign-In required to preview and download private materials
- Server-side download logging tied to verified Google accounts
- Contact form with server-side validation and database storage
- Admin panel at \`/admin.html\` for uploads, messages and signed-in users
- Dark/light theme, scroll reveals and filterable project/material grids

## Setup

### 1. Requirements

Install Node.js 20 or later.

### 2. Install dependencies

\`\`\`bash
npm install
\`\`\`

### 3. Configure environment

\`\`\`bash
cp .env.example .env
\`\`\`

Set these values in \`.env\`:
- \`ADMIN_KEY\`: a long, unique random secret (do not use the example value)
- \`GOOGLE_CLIENT_ID\`: your Google OAuth web client ID
- \`PORT\`: optional; defaults to 4000
- \`CORS_ORIGINS\`: optional comma-separated list of additional frontend origins if the frontend is hosted separately

### 4. Configure Google Sign-In

In [Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials):
1. Create an OAuth client ID of type **Web application**.
2. Add \`http://localhost:4000\`, \`https://raunakkarn.com\` and \`https://www.raunakkarn.com\` to Authorized JavaScript origins (add your actual deployed origin if different).
3. Set the same client ID in \`.env\` as \`GOOGLE_CLIENT_ID\` and in the \`data-client_id\` attribute in \`frontend/index.html\`.

### 5. Start

\`\`\`bash
npm start
\`\`\`

- Portfolio: \`http://localhost:4000/\`
- Admin panel: \`http://localhost:4000/admin.html\`
- Health check: \`http://localhost:4000/api/health\`

## Database

The SQLite database is created automatically at the project root on first start using \`backend/db/schema.sql\`. It stores users, contact messages, study materials and download logs.

## Uploading study materials

1. Open \`/admin.html\` and enter your \`ADMIN_KEY\`.
2. Enter a title, category, description and file type.
3. Select a matching PDF, image or video file and upload it.
4. The material appears in the public gallery.

Uploaded files are **not served as public static files**. The app streams a file only after validating the visitor's Google ID token on the server. Visitors must sign in to preview or download materials. Download counts and user logs are written server-side.

## Deployment notes

- Deploy the Node.js app as a persistent service (for example Railway or Render with a persistent disk).
- Set \`ADMIN_KEY\`, \`GOOGLE_CLIENT_ID\`, and \`PORT\` in the hosting provider's environment settings.
- SQLite requires persistent writable storage; do not deploy this app to a filesystem that is reset on every restart.
- If your frontend and API use different origins, add the frontend origin(s) to \`CORS_ORIGINS\`.
- Back up \`database.sqlite\` and \`backend/uploads/\` regularly.
- Never commit \`.env\`, database files, or uploaded private materials.

## Customising

- Update personal details and Google client ID in \`frontend/index.html\`.
- Replace placeholder email/social links and project URLs with your real destinations.
- Theme variables are at the top of \`frontend/css/styles.css\`.

## License

MIT
