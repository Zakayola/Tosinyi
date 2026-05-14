/**
 * SoroVault — Account Routes
 *
 * Wraps @stellar/stellar-sdk to provide account lookup for the frontend.
 *
 * Endpoints:
 *   GET /api/v1/accounts/:address — fetch account info from Stellar Horizon
 *
 * Contributor opportunities:
 *   - (trivial) Add XLM balance extraction to the response
 *   - (medium)  Cache account data with a 30-second TTL to reduce Horizon load
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { Horizon } from "@stellar/stellar-sdk";
import { STELLAR_NETWORK } from "../index.js";

const HORIZON_URLS: Record<string, string> = {
  testnet: "https://horizon-testnet.stellar.org",
  mainnet: "https://horizon.stellar.org",
};

export async function accountRoutes(app: FastifyInstance) {
  /**
   * GET /api/v1/accounts/:address
   * Returns basic Stellar account information for the given public key.
   */
  app.get("/:address", async (req: FastifyRequest<{ Params: { address: string } }>, reply: FastifyReply) => {
    const { address } = req.params;

    if (address.length !== 56 || !address.startsWith("G")) {
      return reply.badRequest("Invalid Stellar public key");
    }

    const horizonUrl = HORIZON_URLS[STELLAR_NETWORK] ?? HORIZON_URLS.testnet;
    const server = new Horizon.Server(horizonUrl);

    try {
      const account = await server.loadAccount(address);
      return reply.send({
        data: {
          id: account.id,
          sequence: account.sequence,
          balances: account.balances,
          subentry_count: account.subentry_count,
        },
      });
    } catch (err: unknown) {
      const e = err as { response?: { status?: number } };
      if (e?.response?.status === 404) {
        return reply.notFound(`Stellar account ${address} not found on ${STELLAR_NETWORK}`);
      }
      app.log.error(err, "Failed to load Stellar account");
      return reply.internalServerError("Failed to load account from Horizon");
    }
  });
}
