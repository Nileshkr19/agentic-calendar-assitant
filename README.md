# Meet Agent

Meet Agent is a calendar assistant with a Next.js frontend, an Express API, Descope authentication and Google Calendar connections, PostgreSQL application data, and Mastra conversation memory.

## Local setup

### 1. Start PostgreSQL

Set `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` in the root `.env`, then start the database:

```sh
docker compose up -d postgres
```

The provided Compose file exposes PostgreSQL on port `5442`.

### 2. Configure the backend

Create `backend/.env` with:

```dotenv
DATABASE_URL=postgresql://<user>:<password>@localhost:5442/<database>
PORT=4000
APP_URL=http://localhost:3000
DESCOPE_PROJECT_ID=<your-descope-project-id>
DESCOPE_MANAGEMENT_KEY=<your-descope-management-key>
CALENDAR_CONNECTION_ID=<your-descope-google-calendar-outbound-app-id>
API_KEY=<your-gemini-api-key>
GEMINI_MODEL_NAME=gemini-flash-latest
```

Apply the SQL files and run the API from the backend directory:

```sh
cd backend
npm install
npm run migrate
npm run dev
```

### 3. Configure the frontend

Create `frontend/.env` with:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_DESCOPE_PROJECT_ID=<your-descope-project-id>
```

In another terminal:

```sh
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Configure the matching Descope project and outbound Google Calendar application in Descope. The backend's `APP_URL` must match the frontend origin allowed by the API's CORS configuration.

## Available scripts

- Backend: `npm run dev`, `npm run build`, `npm start`, `npm run migrate` (run inside `backend/`).
- Frontend: `npm run dev`, `npm run build`, `npm start` (run inside `frontend/`).

The backend health endpoint is `GET http://localhost:4000/health`.
