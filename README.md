# Operation Sentinel

**Graph-aware police force allocation and incident-response dashboard**

Operation Sentinel is a full-stack command-center application for planning police deployments across connected geographic zones. It converts zone risk, available personnel, rank constraints, fatigue, and live absences into an auditable roster and a deterministic incident-response decision.

The project began as a hackathon prototype and was rebuilt as a production-oriented portfolio project with a real API, PostgreSQL persistence, authentication, validation, concurrency checks, real-time events, automated tests, CI, and cloud deployment.

## Live deployment

- Frontend: [operation-sentinel-ruby.vercel.app](https://operation-sentinel-ruby.vercel.app)
- API health: [operation-sentinel-api.onrender.com/health](https://operation-sentinel-api.onrender.com/health)
- Source: [github.com/AyushRai291/operation-sentinel](https://github.com/AyushRai291/operation-sentinel)

The free Render service can take several seconds to wake after inactivity.

## What it does

- Displays operational zones on a Leaflet heat map.
- Allocates deployable officers proportionally using zone size and threat density.
- Keeps 15% of field strength in a real, traceable reserve pool.
- Generates multi-day, three-shift rosters with rank and fatigue-aware selection.
- Simulates mass absence and resolves the deficit through graph traversal, reserve deployment, and escalation.
- Prevents stale concurrent zone updates through optimistic concurrency control.
- Persists roster runs, assignments, users, zones, officers, and audit events in PostgreSQL.
- Broadcasts zone, roster, and incident updates through Socket.IO.

## Core algorithm pipeline

```text
Zone size + threat density
          |
          v
Weighted zone score (30% size, 70% density)
          |
          v
Largest Remainder allocation ----> exact integer force total
          |
          v
Shift split + rank/fatigue-aware officer selection
          |
          v
PostgreSQL roster + audit trail

Incident / absence
          |
          v
BFS over connected lower-risk zones
          |
          +---- donor surplus available? ----> transfer
          |
          +---- remaining deficit? ----------> 15% reserve
          |
          +---- still unresolved? -----------> critical escalation
```

### 1. Exact proportional allocation

Each zone receives a weight:

```text
zoneWeight = 0.30 * size + 0.70 * density
```

Naive rounding can lose or create officers. Sentinel uses the **Largest Remainder Method**: take each quota's floor, then assign the remaining officers to the largest fractional remainders. The final integer allocation therefore equals the available deployable strength exactly.

### 2. Graph-based incident response

Zones form an adjacency graph. The chaos engine runs **Breadth-First Search (BFS)** from the affected zone and visits reachable lower-risk zones in hop order. It only transfers genuine surplus, then consumes actual reserve officers, and finally emits a manual mutual-aid escalation if a deficit remains.

The graph module also includes a reusable **Dijkstra shortest-path utility** with injectable edge cost plus path reconstruction, allowing future routing by travel time, road risk, or distance instead of hop count.

### 3. Scheduling constraints

- Field ranks are normalized before scheduling.
- Low-fatigue officers are preferred; night duty adds a higher fatigue cost.
- A DSP or Inspector is selected as shift leader when one is eligible.
- An officer is assigned at most once per generated day.
- Unfillable slots are returned as explicit shortfalls instead of being hidden.

### 4. Concurrency and auditability

Every zone has a version. Update requests include `expectedVersion`; PostgreSQL performs the change only when the stored version matches. Competing stale updates receive HTTP `409`, preventing silent overwrites. Important actions are stored in `audit_logs` and emitted to connected dashboards.

## Architecture

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Web client | React 18, Vite, Tailwind CSS, Zustand | Dashboard, map, roster, incident controls |
| Geospatial UI | Leaflet, React-Leaflet | Zone visualization and threat styling |
| API | Node.js, Express 5 | Auth, validation, orchestration, error handling |
| Real-time | Socket.IO | Zone, roster, and incident events |
| Data | PostgreSQL, `pg` | Durable operational and audit records |
| Security | JWT, bcrypt, Helmet, CORS, rate limiting, Zod | Authentication and request protection |
| Quality | Vitest, Supertest, GitHub Actions, Dependabot | Unit/API tests and continuous integration |
| Hosting | Vercel + Render | Static frontend, API, and managed PostgreSQL |

## API surface

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API and database readiness |
| `POST` | `/api/auth/login` | Authenticate an operator |
| `GET` | `/api/zones` | Read zones and graph adjacency |
| `PATCH` | `/api/zones/:id` | Update a zone with version checking |
| `GET` | `/api/officers` | Read the personnel pool |
| `POST` | `/api/rosters/generate` | Generate and persist a roster |
| `POST` | `/api/incidents/resolve` | Simulate absence and run auto-resolution |
| `GET` | `/api/audit-logs` | Read the operational audit trail |

All `/api/*` routes except login require a bearer token.

## Local setup

### Prerequisites

- Node.js `20.19+`
- PostgreSQL

### 1. Install dependencies

```bash
git clone https://github.com/AyushRai291/operation-sentinel.git
cd operation-sentinel
npm install
npm install --prefix server
```

### 2. Configure environment

```bash
cp .env.example .env
cp server/.env.example server/.env
```

Set the PostgreSQL connection, JWT secret, admin bootstrap credentials, and frontend origin in `server/.env`. Point `VITE_API_URL` in `.env` to the API, normally `http://localhost:4000`.

### 3. Create schema and seed demo data

Apply [`server/db/schema.sql`](server/db/schema.sql) to your database, then run:

```bash
npm run seed --prefix server
```

The seed creates three connected Jamshedpur zones and 100 demo officers. Admin credentials come from environment variables and are never committed.

### 4. Run both applications

```bash
npm run dev:api
```

In another terminal:

```bash
npm run dev
```

Open `http://localhost:5173`.

## Tests and build

```bash
npm test
npm run test:coverage
npm test --prefix server
npm run build
```

Current verified baseline:

- 12/12 automated tests passing
- 86.21% statement coverage
- 78.22% branch coverage
- 0 known production dependency vulnerabilities at verification time
- GitHub Actions CI passing on `main`

## Repository layout

```text
src/
  logic/                 allocation, graph, and incident algorithms
  components/            map, zone, login, and roster UI
  views/                 personnel and audit screens
  store/                 Zustand client state
server/
  src/                   Express API, auth, database, repository
  db/schema.sql           PostgreSQL schema
  scripts/seed.js         deterministic demo data
  test/                   API integration tests
.github/workflows/ci.yml  test and build pipeline
render.yaml               Render infrastructure definition
vercel.json               Vercel SPA configuration
```

## Engineering trade-offs and next steps

This version is intentionally a focused portfolio system, not a production emergency-services platform. The next meaningful upgrades would be role-based permissions, refresh-token rotation, Redis-backed Socket.IO scaling, travel-time edge weights from a routing provider, database migrations, end-to-end browser tests, and observability with metrics and tracing.

## Author contribution

**Ayush Rai — algorithm and core-system owner**

- Designed the weighted allocation and exact integer-distribution flow.
- Implemented BFS-based deficit resolution and reusable shortest-path utilities.
- Added reserve, fatigue, rank, shortfall, and escalation rules.
- Integrated the algorithms with the API, persistent audit trail, automated tests, and production architecture.

## License and responsible use

This is an educational portfolio project using synthetic/demo data. It is not connected to any police department and must not be used for real operational decisions without domain review, security hardening, and independent validation.
