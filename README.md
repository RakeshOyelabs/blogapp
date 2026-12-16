# Oyelabs Blog — Full-Stack Editorial Blog

Full-stack blog application built with **React**, **React Router 6**, **Axios**, **SCSS**, **Node.js**, **Express**, **JWT (HTTP-only cookies)**, **Multer**, and **MySQL**.

## Folder Structure

- `client/` — React frontend (Vite, React Router 6.4+, Context API, Axios, SCSS)
- `api/` — Express REST API (controllers, routes, JWT & Multer middleware, MySQL pool)
- `database/schema.sql` — MySQL Workbench compatible schema for `lama_blog`

## Setup Instructions

### 1. Database (MySQL)

1. Open MySQL Workbench (or `mysql` CLI) and run `database/schema.sql`.
2. Update `api/.env` with your MySQL credentials (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
3. Optional: seed sample editorial articles and a demo author (`editor@lamablog.dev` / `Password123!`):
   ```bash
   cd api
   npm run seed
   ```

### 2. Run Both Frontend & Backend with One Command

From the project root (`d:\oyelabs\blogapp`):

```bash
npm run dev
```

This starts both the Express API (`http://localhost:8800`) and the React frontend (`http://localhost:5173`) together.

*(You can also run them separately if preferred:)*

#### Backend API

```bash
cd api
npm install
npm run dev
```

The API runs on `http://localhost:8800`. Health endpoint: `GET /api/health`.

#### Frontend Client

```bash
cd client
npm install
npm run dev
```

The React app runs on `http://localhost:5173` and proxies `/api` and `/uploads` to `http://localhost:8800`.
