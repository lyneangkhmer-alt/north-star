# Northstar Private School Management System

A responsive school website and role-based management system for admissions, student and teacher records, classes, learning progress, attendance, tuition, expenses, and reports. The public website, administrator portal, teacher portal, and student portal use the same Express API and MySQL database.

## Requirements

- Node.js 20.11 or newer
- MySQL 8.0.16 or newer
- A MySQL setup account that can create a database and tables, plus an application account with access to the school database
- For containerized setup: Docker Engine and Docker Compose v2

## Run with Docker Compose

Docker Compose starts the app and a local MySQL 8.4 database. The database and private uploads are stored in named Docker volumes.

1. Copy `.env.example` to `.env`. Set a random `SESSION_SECRET` of at least 32 characters, strong `DB_PASSWORD` and `DB_SETUP_PASSWORD` values, and `ADMIN_EMAIL` and `ADMIN_PASSWORD`. The admin password must be at least 12 characters with uppercase, lowercase, and a number. Keep `.env` private; it is ignored by Git and Docker.
2. Build the image and start MySQL:

   ```powershell
   docker compose build
   docker compose up -d db
   ```

3. Initialize the schema and create the first administrator:

   ```powershell
   docker compose run --rm app npm run db:setup
   docker compose run --rm app npm run admin:create
   ```

4. Start the website and open <http://127.0.0.1:3000>:

   ```powershell
   docker compose up -d app
   ```

The Compose app port is bound to localhost for local use. For an AWS deployment, use an AWS database and follow the production notes below instead of exposing the Compose database port.

## Install and run on Windows

1. Copy `.env.example` to `.env` and set your MySQL connection details. Replace `SESSION_SECRET` with a private random secret of at least 32 characters. For example, run `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` and copy the output into `.env`.
2. Install packages with `npm install`.
3. Configure `DB_SETUP_USER` and `DB_SETUP_PASSWORD` with a MySQL account that can create the configured database. Run `npm run db:setup`. This creates the tables and a starter catalogue of eight courses, classes, and core subjects.
4. Configure `DB_USER` and `DB_PASSWORD` as the restricted application account. Set `ADMIN_EMAIL` and a private `ADMIN_PASSWORD` (at least 12 characters with uppercase, lowercase, and a number), then run `npm run admin:create`. The password is stored as a bcrypt hash.
5. Run `npm start` and open `http://127.0.0.1:3000`.

The public school website is at `/`; the sign-in form opens from **Student login** and accepts administrator, teacher, and student accounts. After admin approval, the student's one-time temporary password is shown once and must be changed on first login. Teachers are provisioned the same way when an administrator creates their profile.

For local testing, run `npm run demo:users` after `npm run db:setup`. It creates one demo administrator and two enrolled demo students with generated temporary passwords, prints those passwords once, and requires each account to change its password on first login. The command refuses to overwrite existing demo accounts.

## Project map

- `public/index.html`, `public/css/site.css`, `public/js/public.js` — school website, online application, status lookup, contact form, and sign-in.
- `public/portal.html`, `public/css/portal.css`, `public/js/portal.js` — shared responsive portal with role-specific admin, teacher, and student views.
- `server.js` — Express server, security headers, session configuration, static assets, and REST route registration.
- `src/routes/` — public, authentication, admin, teacher, and student APIs.
- `src/db.js`, `src/session-store.js`, `src/middleware.js`, `src/validation.js` — MySQL pool, persistent sessions, role/CSRF protection, and input helpers.
- `database/schema.sql` — relational schema for the required school entities, plus class assignments, homework results, registration history, contact messages, and sessions.
- `scripts/init-db.js`, `scripts/create-admin.js` — database initialization and secure first-admin provisioning.
- `.env.example` — environment variable template; keep real `.env` credentials private.
- `Dockerfile`, `compose.yaml` — production Node.js container and local app/MySQL Compose setup.
- `.github/workflows/ci.yml` — runs unit tests and builds the container on pushes to `main` and pull requests.

## Included workflows

- Public course and teacher listings; online applications with an optional JPEG, PNG, or WebP photo (maximum 2 MB); unique application references and email-protected status checks.
- Admin review history, approve/reject actions, class assignment, student account provisioning, student search/filter/profile, teacher and salary management, courses, classes, subjects, teaching assignments, announcements, and finance.
- Public contact-form submissions are available for administrators in the **Contact messages** portal section.
- Teacher-assigned class rosters, attendance, exam/quiz/project scores, homework assignment, and feedback.
- Student-only profile, classes, attendance, grades, homework, tuition status, and announcements.
- Tuition payments are recorded transactionally with linked income rows and checked against the monthly fee. Monthly income, expenses, balance, unpaid tuition, charts, CSV reports, and print-to-PDF are available in the admin finance portal.
- Passwords use bcrypt; session cookies are HTTP-only and same-site; state-changing API calls require a session CSRF token; login and public forms are rate limited; access is role-checked server-side; uploaded photos stay outside the public static directory.

## Starting data and production notes

The database starts with course/class/subject examples, but **does not invent student or teacher records**. Add real records or approve genuine applications; the schema supports more than 200 students. The earlier browser-only demo is not automatically migrated into MySQL.

## GitHub and AWS deployment

- The local Git repository is on `main`, and an `origin` remote is configured. Review it with `git remote -v` before pushing. Project files are staged for the first commit. `.gitignore` excludes `.env`, other `.env.*` files, dependencies, and private uploads. The CI workflow runs tests and builds the Docker image on pushes to `main` and pull requests. Commit `.env.example`, never real environment files, passwords, database dumps, or uploaded student photos.
- After reviewing the staged files and confirming `origin` is yours, commit and push with `git commit -m "Prepare for Docker deployment"` and `git push -u origin main`. No commit or push has been made.
- Build the image with `docker build -t northstar-school .`. The image runs as the non-root `node` user, listens on port `3000`, and has a database-aware health check.
- For AWS, use a managed MySQL database such as RDS in private subnets and allow database access only from the app's security group. Configure the container with `HOST=0.0.0.0`, `PORT=3000`, `NODE_ENV=production`, and `TRUST_PROXY=1` only when traffic passes through one trusted reverse proxy/load balancer. Terminate public HTTPS with an AWS load balancer and ACM certificate; do not expose MySQL publicly.
- Supply `SESSION_SECRET`, database credentials, and other private settings at runtime through AWS Secrets Manager or Systems Manager Parameter Store, not GitHub or the image. For RDS, set `DB_SSL_CA_FILE` to the mounted AWS RDS CA bundle path; the connection verifies the certificate. Apply the schema and create the initial admin using one-off container runs with appropriately privileged setup credentials, then remove those setup credentials from the app's runtime configuration.
- Keep `/app/uploads` on persistent storage (for example, an encrypted EBS/EFS volume); container-local files are ephemeral. Back up the database and uploaded files, configure retention, and review privacy requirements before entering student data.
- The default non-container server binds to `127.0.0.1`. Do not expose it directly to the internet.

Run the available unit checks with `npm test`. Database integration and end-to-end account flows require the configured MySQL server.
