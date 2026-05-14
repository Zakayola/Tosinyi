/**
 * SoroVault — Vault Routes
 *
 * REST API endpoints for vault CRUD and state queries.
 *
 * Endpoints:
 *   GET  /api/v1/vaults              — list all vaults (with optional ?status= filter)
 *   GET  /api/v1/vaults/:id          — get a single vault by ID
 *   GET  /api/v1/vaults/address/:addr — vaults by creator or beneficiary
 *   POST /api/v1/vaults              — index a new vault (called by indexer)
 *   PUT  /api/v1/vaults/:id/status   — update vault status (called by indexer)
 *
 * Contributor opportunities:
 *   - (trivial) Add a ?kind= query parameter filter to GET /api/v1/vaults
 *   - (medium)  Add pagination: ?page=1&limit=20 with total count in response headers
 *   - (medium)  Add sorting: ?sort=created_at&order=desc
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import {
  getAllVaults,
  getVaultById,
  getVaultsByAddress,
  upsertVault,
} from "../db/db.js";
import type { Vault, VaultStatus } from "../types.js";

// ── JSON Schema for request validation ───────────────────────────────────────

const vaultBodySchema = {
  type: "object",
  required: [
    "id", "creator", "beneficiary", "asset", "amount",
    "kind", "status", "unlock_ledger", "approvals_required",
    "approvals_received", "approvers", "oracle", "created_at",
  ],
  properties: {
    id:                 { type: "number" },
    creator:            { type: "string", minLength: 56, maxLength: 56 },
    beneficiary:        { type: "string", minLength: 56, maxLength: 56 },
    asset:              { type: "string" },
    amount:             { type: "string" },
    kind:               { type: "string", enum: ["TimeLock", "Vesting", "Milestone", "MultiApproval"] },
    status:             { type: "string", enum: ["Active", "Unlocked", "Claimed", "Cancelled"] },
    unlock_ledger:      { type: "number" },
    approvals_required: { type: "number" },
    approvals_received: { type: "number" },
    approvers:          { type: "array", items: { type: "string" } },
    oracle:             { type: "string" },
    created_at:         { type: "number" },
  },
  additionalProperties: false,
};

const statusBodySchema = {
  type: "object",
  required: ["status"],
  properties: {
    status: { type: "string", enum: ["Active", "Unlocked", "Claimed", "Cancelled"] },
  },
};

// ── Route plugin ─────────────────────────────────────────────────────────────

export async function vaultRoutes(app: FastifyInstance) {
  /**
   * GET /api/v1/vaults
   * Returns all indexed vaults.
   *
   * Query params:
   *   ?status=Active|Unlocked|Claimed|Cancelled  — filter by status
   */
  app.get("/", async (req: FastifyRequest<{ Querystring: { status?: string } }>, reply: FastifyReply) => {
    let vaults = getAllVaults();
    const { status } = req.query;

    if (status) {
      const valid: VaultStatus[] = ["Active", "Unlocked", "Claimed", "Cancelled"];
      if (!valid.includes(status as VaultStatus)) {
        return reply.badRequest(`Invalid status filter. Must be one of: ${valid.join(", ")}`);
      }
      vaults = vaults.filter((v) => v.status === status);
    }

    return reply.send({ data: vaults, count: vaults.length });
  });

  /**
   * GET /api/v1/vaults/:id
   * Returns a single vault by numeric ID.
   */
  app.get("/:id", async (req: FastifyRequest<{ Params: { id: string } }>, reply: FastifyReply) => {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return reply.badRequest("Vault ID must be a number");

    const vault = getVaultById(id);
    if (!vault) return reply.notFound(`Vault ${id} not found`);

    return reply.send({ data: vault });
  });

  /**
   * GET /api/v1/vaults/address/:addr
   * Returns all vaults where the given Stellar address is creator or beneficiary.
   */
  app.get("/address/:addr", async (req: FastifyRequest<{ Params: { addr: string } }>, reply: FastifyReply) => {
    const { addr } = req.params;
    if (addr.length !== 56) {
      return reply.badRequest("Invalid Stellar address length — must be 56 characters");
    }

    const vaults = getVaultsByAddress(addr);
    return reply.send({ data: vaults, count: vaults.length });
  });

  /**
   * POST /api/v1/vaults
   * Index a new vault discovered from the Soroban RPC.
   * Typically called by an off-chain indexer process.
   *
   * Contributor opportunity (medium):
   *   - Add signature verification to ensure only trusted indexers can call this.
   */
  app.post(
    "/",
    { schema: { body: vaultBodySchema } },
    async (req: FastifyRequest<{ Body: Omit<Vault, "indexed_at"> }>, reply: FastifyReply) => {
      const existing = getVaultById(req.body.id);
      if (existing) {
        return reply.conflict(`Vault ${req.body.id} already indexed`);
      }

      const vault: Vault = {
        ...req.body,
        indexed_at: new Date().toISOString(),
      };

      upsertVault(vault);
      return reply.status(201).send({ data: vault });
    }
  );

  /**
   * PUT /api/v1/vaults/:id/status
   * Update a vault's status (e.g., Active → Unlocked after on-chain event).
   */
  app.put(
    "/:id/status",
    { schema: { body: statusBodySchema } },
    async (
      req: FastifyRequest<{ Params: { id: string }; Body: { status: VaultStatus } }>,
      reply: FastifyReply
    ) => {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) return reply.badRequest("Vault ID must be a number");

      const vault = getVaultById(id);
      if (!vault) return reply.notFound(`Vault ${id} not found`);

      vault.status = req.body.status;
      upsertVault(vault);

      return reply.send({ data: vault });
    }
  );
}
