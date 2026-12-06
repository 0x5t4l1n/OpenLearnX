# Deployment guide

This is the canonical guide for local development and production self-hosting. See the [README](../README.md) and [quick start](../QUICK_START.md) for prerequisites, source setup and local blockchain configuration.

## Local development

Start MongoDB and Anvil before deploying the contract. Use the contract address printed by the deployment script in both backend and frontend configuration. Follow the quick start to run Flask on port 5000 and Next.js on port 3000. Anvil accounts are for local testing only; never use them on a public network.

## Production / self-hosting

Use the maintained Compose configuration in the repository root.

1. Copy `.env.example` to `.env` and populate unique random secrets (`SECRET_KEY`, `JWT_SECRET_KEY`, `ADMIN_TOKEN`, and `MONGO_INITDB_ROOT_PASSWORD`). Generate each secret separately, for example with `openssl rand -hex 32`.
2. Run `docker compose up -d`. To build locally, use `docker compose up -d --build`.
3. Inspect `docker compose ps` and `docker compose logs openlearnx mongodb`. The application listens on `http://127.0.0.1:8080` by default.
4. For public access, configure an HTTPS reverse proxy, restrict access to admin endpoints, and keep MongoDB and Redis on the private network.
5. Configure the appropriate blockchain provider and deployed contract address if certificate functionality is needed. Keep signing keys server-side. The optional Compose blockchain profile is a local test network, not a production chain.

## Operations

- Use tagged GHCR images for reproducible releases; see the [README's container instructions](../README.md#docker--ghcr-self-hosting).
- Back up persistent database and uploads volumes before upgrades; test restoration in a separate environment.
- Keep code execution disabled unless a separately isolated execution service is configured.
- Restrict CORS to trusted frontend origins (`CORS_ALLOWED_ORIGINS`), use TLS, rotate secrets as needed and monitor health and logs.
- See [security policies](../SECURITY.md) and [technical documentation](../DOCUMENTATION.md) for further details.
