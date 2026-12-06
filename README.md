# Raunak Karn — Portfolio (Full Stack)

Personal portfolio and study-materials hub.

**Stack**
- Frontend: hand-written HTML, CSS, vanilla JavaScript (no build step)
- Backend: Node.js + Express
- Database: SQLite (file-based, zero setup)
- Auth: Google Sign-In (Google Identity Services + google-auth-library)
- File uploads: Multer, saved to `backend/uploads/`

---

## Features

- Responsive portfolio home page with hero, about, skills, projects, contact
- **Study Materials** section — browse PDFs, photos and videos
- **Google Sign-In** required to download materials (keeps a log of who used what)
- **Contact form** — messages stored in the database
- **Admin panel** at `/admin.html` to upload / delete materials and view all messages + signed-in users
- Dark/light theme toggle, smooth reveals, filterable project and material grids

---

## Folder structure

```
raunak-portfolio/
├── frontend/
│   ├── index.html         ← main portfolio page
│   ├── admin.html         ← admin upload panel
│   ├── css/
│   │   └── styles.css     ← all styles (new indigo/cyan palette)
│   └── js/
│       ├── main.js        ← general interactions + contact form
│       ├── auth.js        ← Google sign-in handling
│       ├── materials.js   ← study materials gallery + modal
│       └── admin.js       ← admin panel logic
├── backend/
│   ├── server.js          ← Express app entry
│   ├── routes/
│   │   ├── contact.js
│   │   ├── materials.js
│   │   ├── admin.js
│   │   └── authGoogle.js
│   ├── middleware/
│   │   └── auth.js        ← admin key gate
│   ├── db/
│   │   ├── schema.sql     ← SQLite schema
│   │   └── init.js        ← opens/creates database file
│   └── uploads/           ← stored files (pdfs/, images/, videos/)
├── database.sqlite        ← generated on first run
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## Setup

### 1. Install Node.js ≥ 18
Check with `node -v`.

### 2. Install dependencies
```bash
cd raunak-portfolio
npm install
```

### 3. Configure environment
```bash
cp .env.example .env
```
Open `.env` and set:
- `ADMIN_KEY` — a long random string you'll type into the admin page
- `GOOGLE_CLIENT_ID` — see next step

### 4. Get a Google OAuth client ID
1. Go to **[Google Cloud Console → Credentials](https://console.cloud.google.com/apis/credentials)**.
2. Create a project if you don't have one.
3. Click **Create Credentials → OAuth client ID → Web application**.
4. Add **Authorized JavaScript origins**:
   - `http://localhost:4000`
   - (later, your deployed URL, e.g. `https://yoursite.com`)
5. Copy the Client ID into:
   - `.env` → `GOOGLE_CLIENT_ID`
   - `frontend/index.html` → the `data-client_id` attribute on the `g_id_onload` div

### 5. Run it
```bash
npm start
```
Open **http://localhost:4000/** — portfolio
Open **http://localhost:4000/admin.html** — admin panel (enter your `ADMIN_KEY`)

---

## Database

The database is a single file: `database.sqlite` in the project root, created automatically on first run from `backend/db/schema.sql`.

### Tables

| Table | What it stores |
|---|---|
| `users` | Google sign-ins — google_id, email, name, picture, timestamps |
| `contact_messages` | Every contact-form submission |
| `study_materials` | Uploaded PDFs, photos and videos + metadata |
| `download_logs` | Who downloaded what, and when |
| `visitor_entries` | Optional raw visit log |

### Inspecting data
Any SQLite GUI works — **DB Browser for SQLite** is free and easy. Or from the terminal:
```bash
sqlite3 database.sqlite
sqlite> SELECT name, email, created_at FROM contact_messages;
sqlite> SELECT title, file_type, downloads FROM study_materials;
```

---

## Uploading study materials

1. Open `/admin.html`
2. Enter your admin key
3. Fill the upload form (Title, Category, Description, pick File Type and the file)
4. Hit **Upload** — the file is stored in `backend/uploads/{pdfs,images,videos}` and a database row is created
5. It appears immediately on the home page under **Study Materials**

Public visitors see the gallery but must **Sign in with Google** before they can download. Every download is logged.

---

## Customising

- **Your details** — already in `frontend/index.html` (Raunak Karn, B.Sc. Software Engineering)
- **Social links** — fill in the empty `href="#"` values on the social icons and footer links
- **Colors** — all variables live at the top of `frontend/css/styles.css` (`--accent`, `--accent-2`, `--bg`, …). Change those two accent values to re-theme the whole site.
- **Projects** — edit the six `.project-card` blocks in `index.html`

---

## Deploying

For a quick deploy:
- Push to GitHub
- Deploy to **Railway** or **Render** — both support Node + SQLite with persistent disks
- Set the same env vars (`ADMIN_KEY`, `GOOGLE_CLIENT_ID`, `PORT`) in their dashboard
- Add your production URL to the Google OAuth client's "Authorized JavaScript origins"

For higher traffic, swap SQLite for PostgreSQL — the schema translates with minimal changes.

---

## License

MIT — do what you want with it.
