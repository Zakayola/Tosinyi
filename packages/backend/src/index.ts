/**
 * SoroVault — Fastify API Server
 *
 * Repository: https://github.com/zakayola/sorovault
 * Author:     AlAfiz <https://github.com/AlAfiz>
 *
 * Off-chain layer that:
 *  1. Serves a REST API for the Next.js frontend.
 *  2. Uses a local JSON file as a mock database (no external DB required).
 *  3. Exposes Stellar account info via @stellar/stellar-sdk.
 *
 * Contributor opportunities:
 *  - (trivial) Add a health check route at GET /health
 *  - (medium)  Add event streaming from the Soroban RPC to keep vaults.json in sync
 *  - (high)    Replace the JSON mock DB with a SQLite or Postgres adapter
 */

import Fastify from "fastify";
import cors from "@fastify/cors";
import sensible from "@fastify/sensible";
import { StellarToml, Networks } from "@stellar/stellar-sdk";

import { vaultRoutes } from "./routes/vaults.js";
import { accountRoutes } from "./routes/accounts.js";

// ── Configuration ─────────────────────────────────────────────────────────────

const PORT = Number(process.env.PORT ?? 4000);
const HOST = process.env.HOST ?? "0.0.0.0";
const IS_DEV = process.env.NODE_ENV !== "production";

// Exposed for use in route handlers
export const STELLAR_NETWORK = process.env.STELLAR_NETWORK ?? "testnet";
export const RPC_URL =
  process.env.RPC_URL ?? "https://soroban-testnet.stellar.org";
export const CONTRACT_ID = process.env.SOROVAULT_CONTRACT_ID ?? "";

if (!CONTRACT_ID && !IS_DEV) {
  console.warn(
    "⚠  SOROVAULT_CONTRACT_ID is not set. On-chain queries will be skipped."
  );
}

// ── Build Fastify instance ────────────────────────────────────────────────────

const app = Fastify({
  logger: IS_DEV
    ? { transport: { target: "pino-pretty", options: { colorize: true } } }
    : true,
});

await app.register(cors, { origin: "*" });
await app.register(sensible);

// ── Register route modules ────────────────────────────────────────────────────

await app.register(vaultRoutes, { prefix: "/api/v1/vaults" });
await app.register(accountRoutes, { prefix: "/api/v1/accounts" });

// ── Health check ──────────────────────────────────────────────────────────────
// Contributor opportunity (complexity: trivial):
// This route exists but is very minimal — expand it to return:
//   - DB vault count
//   - Stellar RPC reachability
//   - Contract ID
app.get("/health", async () => ({
  status: "ok",
  service: "sorovault-backend",
  network: STELLAR_NETWORK,
  contractId: CONTRACT_ID || "not-set",
  timestamp: new Date().toISOString(),
}));

// ── Root ─────────────────────────────────────────────────────────────────────

app.get("/", async () => ({
  name: "SoroVault API",
  version: "0.1.0",
  docs: "https://github.com/zakayola/sorovault#readme",
}));

// ── Start ─────────────────────────────────────────────────────────────────────

try {
  await app.listen({ port: PORT, host: HOST });
  console.log(`\n🔐 SoroVault API running at http://localhost:${PORT}\n`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
