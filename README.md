# FocusFlow

FocusFlow is a study productivity app. Students register, run a Pomodoro timer, manage tasks, log distractions they notice, and review charts built from their own records.

The focus score is a personal productivity heuristic. It is not a scientific or clinical measure of attention.

## Architecture

```text
FocusFlow/
  client/     React + Vite
  server/     Express + Mongoose
```

The Vite dev server proxies `/api` to the API, so the browser stays on one origin. Authentication uses an httpOnly cookie. API clients can also send `Authorization: Bearer <token>`. The token is not stored in frontend code or localStorage.

An in-progress timer is kept in React context, with a copy in localStorage so a refresh does not drop the clock. Completed sessions and distractions are written to MongoDB. localStorage is not the source of truth for study history.

Each query is scoped to `req.user`. Updating or deleting another user's task, session, or distraction returns 404.

## Database

| Collection | Purpose |
| --- | --- |
| `users` | Name, email, password hash, daily and weekly goals, Pomodoro defaults |
| `tasks` | Title, subject, priority, status, deadline. Indexed by user, status, and deadline |
| `studysessions` | Focus or break, planned vs actual seconds, concentration rating 1–5, optional task |
| `distractions` | Category, optional note, timestamp, optional session |

## Focus score

Calculated for the current local week (Monday–Sunday), using only completed focus sessions.

| Part | Weight | Rule |
| --- | --- | --- |
| Study time vs weekly goal | 30 | Minutes this week / weekly goal, capped at 100% |
| Actual vs planned duration | 25 | Average of min(actual / planned, 1) |
| Self-reported concentration | 25 | Average rating / 5. Left out when nothing was rated, and the other weights are rescaled |
| Days studied | 20 | Distinct days with a focus session / 7 |

No completed focus sessions this week produces a score of 0.

## Insights

`GET /api/dashboard/insights` builds short notes from stored sessions and distractions: busiest time of day, this week versus last week, the most common distraction category, weekly goal progress, streak, and concentration. If there is not enough history, the only message says so.

## API

| Method | Path | Auth |
| --- | --- | --- |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Cookie cleared |
| GET | `/api/auth/me` | Required |
| GET, POST | `/api/tasks` | Required |
| PUT, DELETE | `/api/tasks/:id` | Required |
| GET, POST | `/api/sessions` | Required |
| GET | `/api/sessions/analytics` | Required |
| GET, POST | `/api/distractions` | Required |
| DELETE | `/api/distractions/:id` | Required |
| GET | `/api/dashboard/summary` | Required |
| GET | `/api/dashboard/insights` | Required |
| GET, PUT | `/api/users/profile` | Required |
| PUT | `/api/users/change-password` | Required |

The client sends `tzOffset` (minutes ahead of UTC) so day boundaries follow the browser timezone.

## Local setup

Requirements: Node.js 20+ and a MongoDB Atlas cluster.

1. Create a free Atlas cluster and a database user.
2. Network access: allow your IP, or `0.0.0.0/0` only for a short-lived demo.
3. Copy the connection string. The database name in the path should be `focusflow`.

```bash
cd server
copy .env.example .env
```

Set `MONGODB_URI` and a `JWT_SECRET` of at least 16 characters. Leave `CLIENT_URL` as `http://localhost:5173` for local development.

```bash
cd ..
npm install
npm install --prefix server
npm install --prefix client
npm run seed
npm run dev
```

Open `http://localhost:5173`.

The seed script replaces demo data for one account:

- Email: `demo@focusflow.app`
- Password: `Demo1234!`

Registering a new account uses an empty database record set. The seed is only for development.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API on port 5000 and client on port 5173 |
| `npm run seed` | Loads the demo account into the Atlas database in `server/.env` |
| `npm run verify` | Runs API checks against an in-memory MongoDB |
| `npm run build` | Production client build in `client/dist` |
| `npm start` | Starts the API only |

## API checks

`npm run verify` registers a user, rejects bad input, checks cookie and bearer auth, proves one user cannot edit another's task or distraction, saves sessions, and checks dashboard, insights, and analytics. It uses a MongoDB Community Server binary already installed under `C:\Program Files\MongoDB\Server`, or `MONGOMS_SYSTEM_BINARY` when that variable points at `mongod`. Otherwise it downloads a binary on first run.

Manual check with curl, after the API is running and you have registered:

```bash
curl -c cookies.txt -H "Content-Type: application/json" -d "{\"email\":\"demo@focusflow.app\",\"password\":\"Demo1234!\"}" http://localhost:5000/api/auth/login
curl -b cookies.txt http://localhost:5000/api/dashboard/summary
```

## Deployment

**API** (Render, Railway, or any Node host)

- Build command: `npm install --prefix server`
- Start command: `npm start` from the repo root, or `npm start --prefix server`
- Environment: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (the exact frontend origin), `JWT_EXPIRES_IN=7d`
- Production cookies are `Secure` and `SameSite=None` so a separate frontend domain can stay logged in. Both sites need HTTPS.

**Frontend** (Vercel or Netlify)

- Root directory: `client`
- Build command: `npm run build`
- Publish directory: `dist`
- Environment: `VITE_API_URL=https://your-api-host/api`

Point `CLIENT_URL` at the deployed frontend origin, including the scheme, with no trailing path.

## Security notes

- Passwords are hashed with bcrypt.
- Request bodies are validated with express-validator.
- Auth routes are rate-limited outside the test run.
- Change-password issues a new cookie and rejects tokens issued before the change.
