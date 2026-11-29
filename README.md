# Campus Lost & Found

A campus-focused platform for reporting lost and found belongings, browsing listings, and submitting ownership claims.

## Technology
- Frontend: React + Vite
- Backend: Node.js + Express microservices (Auth, Item, Claim)
- Database: PostgreSQL
- Cache: Redis
- Containers: Docker Compose

## Source bundle
The cleaned project source is available as [Campus-Lost-and-Found-source.zip](./Campus-Lost-and-Found-source.zip). Download and extract it to access the full source tree, including frontend, backend services, SQL schema/seed data, Docker configuration, tests and HLD/LLD documentation.

The archive intentionally excludes the actual environment file, dependencies, and generated build outputs. Create your local environment file from the example and set your own strong DB_PASSWORD and JWT_SECRET before starting services.

## Quick start
1. Extract the source archive.
2. Copy .env.example to .env and configure secrets.
3. Run `docker compose up --build -d` from the extracted project root.
4. In another terminal, run `cd frontend && npm install && npm run dev`.
5. Open the Vite URL shown in the terminal (normally http://localhost:5173).

See the full README inside the archive for setup details and test commands.

## Security
Never commit real environment files, passwords, JWT secrets, API keys or private tokens.
