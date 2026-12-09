# Mereceu

**Mereceu** is a gamified habit and reward platform designed for child development (ages 6+) and family routines. Everyday activities, reading, studying, tidying up, helping at home, caring for pets, become point-based challenges validated by guardians. Children earn points per family and exchange them in a virtual reward store (items, privileges, outings, screen time, etc.).

Built as an academic project at **IFCE**, inspired by positive reinforcement, token economy, and Self-Determination Theory (Deci & Ryan).

---

## Core Concepts

- **Family-centered domain:** Tasks, rewards, approvals, history, and point balances are all scoped to a `Family`.
- **N:N memberships:** Guardians (`Responsible`) and children (`Child`) can belong to multiple families (e.g., separated parents or extended family). A child's points are tracked per family (`FamilyChild.points`), never mixed across families, and are preserved if the child leaves and later rejoins.
- **Role separation:**
  - **Responsible** (`ADMINISTRADOR` / `RESPONSAVEL`): creates families, invites members via `inviteCode`, manages tasks and rewards, reviews submissions and redemptions, and views family history.
  - **Child**: logs in with `username` + access code (`loginCode`), completes open tasks (with optional photo proof), tracks family points, requests rewards, and views their own history.

---

## Key Features

- **Authentication & Profiles:** JWT-based auth for `Responsible` (email + bcrypt-hashed password) and `Child` (username + access code), with profile editing and photo uploads.
- **Tasks & Approval Flow:**
  - Task status lifecycle: `ABERTA` -> `EM_ANALISE` -> `FECHADA` (closed tasks can be reopened by a guardian without refunding previously awarded points or altering history).
  - Completion status lifecycle: `EM_ANALISE` -> `APROVADA` | `RECUSADA` (supports photo proof and optional rejection reason; stores title, points, and category snapshots).
  - Due date validation prevents past deadlines on creation/update and blocks submissions after expiration.
- **Reward Store & Redemptions:**
  - Supports reward types (`ITEM`, `PRIVILEGIO`, `DINHEIRO`, `PASSEIO`, `TEMPO_TELA`, `OUTRO`), optional redemption limits, and active/inactive visibility.
  - Redemption lifecycle: `PENDENTE` -> `APROVADO` | `RECUSADO` with atomic upfront point and unit reservation, automatic refund on rejection, and snapshots of reward name and cost.
- **History & Filtering:** Unified history of approved/rejected tasks and redemptions (for both child and guardian) and combinable status + category filters for tasks.
- **API Documentation:** Interactive Swagger UI served at `GET /docs` from `backend/docs/openapi.yaml`.

---

## Screenshots

<table>
  <tr>
    <td align="center">
      <img src="https://i.imgur.com/kwnkhXw.jpeg" alt="Welcome Screen" width="200" /><br />
      <sub><b>Welcome</b></sub>
    </td>
    <td align="center">
      <img src="https://i.imgur.com/sucoUhp.jpeg" alt="Role Selection" width="200" /><br />
      <sub><b>Role Selection</b></sub>
    </td>
    <td align="center">
      <img src="https://i.imgur.com/7XdB9rk.jpeg" alt="Guardian Home" width="200" /><br />
      <sub><b>Guardian Home</b></sub>
    </td>
    <td align="center">
      <img src="https://i.imgur.com/05B0DNs.jpeg" alt="Guardian Family Home" width="200" /><br />
      <sub><b>Guardian Family Home</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="https://i.imgur.com/GIVJuTj.jpeg" alt="Guardian Tasks" width="200" /><br />
      <sub><b>Guardian Tasks</b></sub>
    </td>
    <td align="center">
      <img src="https://i.imgur.com/i84y1eQ.jpeg" alt="Guardian Rewards" width="200" /><br />
      <sub><b>Guardian Rewards</b></sub>
    </td>
    <td align="center">
      <img src="https://i.imgur.com/gSPkcWn.jpeg" alt="Child Family Home" width="200" /><br />
      <sub><b>Child Family Home</b></sub>
    </td>
    <td></td>
  </tr>
</table>

---

## Tech Stack

| Layer                 | Technologies                                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backend**           | Node.js (Docker: 24-alpine / CI: 22), TypeScript, Express 5, Prisma 7, PostgreSQL 17, Zod, JWT, bcrypt, Multer, AWS SDK v3 (S3 / LocalStack), Pino, Swagger UI |
| **Mobile**            | React Native, Expo (SDK 54), Expo Router, TypeScript, Axios, Zod, `expo-secure-store`, `expo-image-picker`, `expo-haptics`, `react-native-reanimated`          |
| **Testing & Quality** | Jest, Supertest (E2E), ESLint, Prettier, GitHub Actions CI                                                                                                     |
| **Infrastructure**    | Docker, Docker Compose, LocalStack (S3)                                                                                                                        |

---

## Project Structure

```text
Mereceu/
├── backend/
│   ├── docs/openapi.yaml         # OpenAPI 3 specification (served at /docs)
│   ├── prisma/
│   │   ├── migrations/           # PostgreSQL migrations
│   │   ├── seed/                 # Idempotent demo seed + local images
│   │   └── schema.prisma         # Data models and enums
│   ├── src/
│   │   ├── config/               # Prisma, Zod env validation, S3 storage, logger
│   │   ├── constants/            # Auth roles, error/success codes, HTTP status
│   │   ├── controllers/          # HTTP request/response handlers
│   │   ├── errors/               # Centralized AppError
│   │   ├── middlewares/          # Auth, RBAC, Multer upload, Zod validation, error handler
│   │   ├── repositories/         # Prisma data access layer
│   │   ├── routes/               # Express routers (/auth, /child, /responsible, /family, /health, /docs)
│   │   ├── services/             # Business logic & transactions
│   │   └── validations/          # Zod schemas and inferred types
│   └── test/e2e/                 # End-to-end test suites (Jest + Supertest)
├── mobile/
│   ├── api/                      # Axios client, error mapping, response validation
│   ├── app/                      # Expo Router screens (auth, child, responsible)
│   ├── components/               # Reusable UI kit (components/ui) and domain components
│   ├── config/                   # Mobile env validation (Zod)
│   ├── constants/                # Design tokens, colors, icons, status labels
│   ├── context/                  # Auth state provider
│   ├── hooks/                    # Data fetching and action hooks
│   ├── schemas/                  # Zod schemas for requests/responses
│   ├── scripts/                  # LAN IP helper (set-api-url.js)
│   ├── services/                 # API service wrappers
│   └── storage/                  # Token persistence via expo-secure-store
├── docker-compose.yml            # postgres, postgres-test, localstack, backend
└── .github/workflows/ci.yml      # PR quality gate (lint, format, typecheck, prisma, E2E)
```

---

## Getting Started

### Prerequisites

- **Docker** and **Docker Compose** (for PostgreSQL, LocalStack S3, and Backend)
- **Node.js** (v22+ recommended, required for running the mobile app and local scripts)
- **Expo Go** on a physical device or an Android/iOS emulator _(the app uses `expo-secure-store` and is intended for mobile devices/emulators rather than web browsers)_

### 1. Environment Variables

Create `.env` in the repository root (based on `.env.example`) for Docker Compose:

| Variable                | Description                                             | Example        |
| ----------------------- | ------------------------------------------------------- | -------------- |
| `POSTGRES_USER`         | PostgreSQL username                                     | `postgres`     |
| `POSTGRES_PASSWORD`     | PostgreSQL password                                     | `postgres`     |
| `POSTGRES_DB`           | Development database name                               | `mereceu`      |
| `POSTGRES_TEST_DB`      | Test database name (`postgres-test`)                    | `mereceu_test` |
| `LOCALSTACK_AUTH_TOKEN` | LocalStack token (if required by your LocalStack image) | ``             |

Create `backend/.env` (based on `backend/.env.example`), validated by Zod in `backend/src/config/env.ts`:

| Variable              | Description                                                                        | Default / Example                                       |
| --------------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `PORT`                | HTTP server port                                                                   | `3000` (Zod default: `3001`)                            |
| `NODE_ENV`            | `development` \| `test` \| `production`                                            | `development`                                           |
| `DATABASE_URL`        | PostgreSQL connection string                                                       | `postgresql://postgres:postgres@localhost:5432/mereceu` |
| `JWT_SECRET`          | Secret key (minimum 32 characters)                                                 | _(32+ char string)_                                     |
| `CORS_ORIGIN`         | Comma-separated allowed origins                                                    | `http://localhost:8081,http://localhost:3000`           |
| `S3_ENDPOINT`         | Internal S3/LocalStack endpoint (overridden to `http://localstack:4566` in Docker) | `http://localhost:4566`                                 |
| `S3_PUBLIC_ENDPOINT`  | Public S3 endpoint used in presigned URLs (use your LAN IP for physical phones)    | `http://<YOUR_LAN_IP>:4566`                             |
| `S3_REGION`           | AWS/S3 region                                                                      | `us-east-1`                                             |
| `S3_ACCESS_KEY`       | S3 access key                                                                      | `test`                                                  |
| `S3_SECRET_KEY`       | S3 secret key                                                                      | `test`                                                  |
| `S3_BUCKET`           | S3 bucket name                                                                     | `mereceu`                                               |
| `S3_FORCE_PATH_STYLE` | Required for LocalStack (`true` \| `false`)                                        | `true`                                                  |

Create `mobile/.env` (validated in `mobile/config/env.ts`):

| Variable              | Description                                                                                | Example                     |
| --------------------- | ------------------------------------------------------------------------------------------ | --------------------------- |
| `EXPO_PUBLIC_API_URL` | Backend base URL reachable from your device (`localhost` does not work on physical phones) | `http://<YOUR_LAN_IP>:3000` |

### 2. Run the Backend & Infrastructure

```bash
docker compose up -d --build
```

Migrations are applied automatically on container startup (`prisma migrate deploy`).

- Health check: `http://localhost:3000/health`
- Swagger UI: `http://localhost:3000/docs`

Useful Docker commands:

```bash
docker compose logs -f backend   # Follow backend logs
docker compose down              # Stop containers
docker compose down -v           # Stop containers and wipe database/LocalStack volumes
```

#### Optional: Populate Demo Data (Seed)

An idempotent seed script with local sample images is included:

```bash
cd backend
npm install
npm run seed
```

### 3. Run the Mobile App

```bash
cd mobile
npm install
npm run dev:lan
```

`npm run dev:lan` detects your local LAN IP, updates `EXPO_PUBLIC_API_URL` in `mobile/.env` and `S3_PUBLIC_ENDPOINT` in `backend/.env`, and starts Expo. _(If `backend/.env` was updated, restart the backend container with `docker compose up -d` so presigned image URLs use the new IP.)_

Other useful mobile commands:

```bash
npm start               # Start Expo without modifying .env
npx expo start -c       # Clear Metro cache after env changes
npx expo start --tunnel # Use tunnel mode when device and PC are on different networks
npm run lint            # Run Expo ESLint
```

---

## Scripts & Testing

### Backend (`cd backend`)

| Script                                        | Description                                                                                    |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `npm run dev`                                 | Start backend locally with `tsx watch`                                                         |
| `npm run build`                               | Compile TypeScript (`tsc && tsc-alias`)                                                        |
| `npm start`                                   | Run compiled production build (`dist/server.js`)                                               |
| `npm test`                                    | Run full Jest E2E test suite (requires `postgres-test` on `:5433` and `localstack` on `:4566`) |
| `npm run seed`                                | Run idempotent database & S3 demo seed                                                         |
| `npm run lint` / `lint:fix`                   | Run ESLint                                                                                     |
| `npm run format` / `format:check`             | Run Prettier                                                                                   |
| `npm run typecheck`                           | Run `tsc --noEmit`                                                                             |
| `npm run prisma:validate` / `prisma:generate` | Validate schema / regenerate Prisma Client                                                     |
| `npm run check`                               | Run lint, format check, typecheck, Prisma validate, and E2E tests                              |

---

## Development Workflow

- **Methodology:** Scrumban.
- **Branching:** `main`, `develop`, and short-lived branches named `feature/<scope>/<kebab-case>` or `fix/<scope>/<kebab-case>` (`backend`, `mobile`, `docker`, `prisma`, `database`, `docs`).
- **Commits:** Conventional Commits (`feat(scope): ...`, `fix(scope): ...`).
- **CI (`.github/workflows/ci.yml`):** Every PR to `develop` or `main` runs the `quality` job: Prisma generate, ESLint, Prettier check, TypeScript typecheck, Prisma validate, and the full E2E test suite against PostgreSQL 17 and LocalStack S3.

---

## Team

- **David Ericson** — Full Stack / Lead — [@DavidEricson00](https://github.com/DavidEricson00)
- **Danillo Vaz** — Backend — [@lightpotat0](https://github.com/lightpotat0)
- **Rodrigo Matos** — Frontend / Design & Prototyping — [@RodrigoMatos00](https://github.com/RodrigoMatos00)
