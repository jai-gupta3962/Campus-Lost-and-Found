# Campus Lost & Found

A campus-focused platform for reporting lost and found belongings, browsing listings, and submitting ownership claims.

## Technology

- **Frontend:** React + Vite
- **Backend:** Node.js + Express microservices
- **Database:** PostgreSQL
- **Cache:** Redis
- **Containers:** Docker Compose

## Services

| Service | Default port | Responsibility |
|---|---:|---|
| Auth Service | 5001 | Registration, login, JWT authentication and user access |
| Item Service | 5002 | Lost/found item listings, search and item status |
| Claim Service | 5003 | Ownership claims and reports |
| PostgreSQL | 5432 | Persistent relational data |
| Redis | 6379 | Caching used by the item service |
| Frontend | 5173 | React web application |

## Repository layout

```text
Campus-Lost-and-Found/
├── backend/services/
│   ├── auth-service/
│   ├── item-service/
│   └── claim-service/
├── database/
│   ├── schema.sql
│   └── seed.sql
├── frontend/
├── docker-compose.yml
├── .env.example
├── .gitignore
├── Campus_Lost_and_Found_HLD.drawio
├── Campus_Lost_and_Found_LLD.drawio
└── README.md
```

## Prerequisites

- Node.js and npm
- Docker Desktop with Docker Compose

## Local setup

1. Clone the repository:

   ```bash
   git clone https://github.com/jai-gupta3962/Campus-Lost-and-Found.git
   cd Campus-Lost-and-Found
   ```

2. Create your local environment file from the safe template:

   **Windows PowerShell**
   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS/Linux**
   ```bash
   cp .env.example .env
   ```

3. Edit `.env` and set a strong, unique `DB_PASSWORD` and `JWT_SECRET`. Do not commit `.env` or share its values.

4. Start the database, cache and backend services:

   ```bash
   docker compose up --build -d
   docker compose ps
   ```

5. Install frontend dependencies and run the frontend in a separate terminal:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

6. Open the Vite URL shown in the terminal (normally `http://localhost:5173`).

## Useful commands

```bash
docker compose logs -f
docker compose ps
docker compose stop
docker compose start
docker compose down
```

`docker compose down -v` removes named volumes and can delete local database data. Avoid it unless you intentionally want to reset the database.

## Health checks

The backend services expose health endpoints on their configured ports:

- Auth: `http://localhost:5001/health`
- Item: `http://localhost:5002/health`
- Claim: `http://localhost:5003/health`

## Tests

From the project root, install backend dependencies as required by the workspace/package setup, then run the available scripts:

```bash
npm run test:health
npm run test:auth
npm run test:api
```

## Architecture and project documentation

- `Campus_Lost_and_Found_HLD.drawio` — High-level design
- `Campus_Lost_and_Found_LLD.drawio` — Low-level design
- `Campus_Lost_and_Found_Project_Proposal.pdf` — Project proposal

## Security notes

- Real `.env` files, credentials, tokens, and private keys must never be committed.
- `.env.example` contains placeholders only; replace them locally.
- Use unique production credentials and restrict CORS to the deployed frontend origin before public deployment.

## Current implementation scope

The repository contains the React frontend, three Node.js backend services, PostgreSQL schema and seed data, Redis configuration, Docker Compose setup, tests, and design documentation.
