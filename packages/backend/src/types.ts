/**
 * SoroVault — Vault Types
 *
 * Mirrors the on-chain Soroban contract types for use in the off-chain API.
 * Keep this file in sync with packages/contracts/contracts/sorovault/src/lib.rs
 *
 * Contributor opportunity (complexity: trivial):
 *   - Add JSDoc comments to each field explaining its semantics.
 */

export type VaultKind = "TimeLock" | "Vesting" | "Milestone" | "MultiApproval";

export type VaultStatus = "Active" | "Unlocked" | "Claimed" | "Cancelled";

export interface Vault {
  id: number;
  creator: string;
  beneficiary: string;
  asset: string;
  amount: string;         // stored as string to avoid JS bigint issues
  kind: VaultKind;
  status: VaultStatus;
  unlock_ledger: number;
  approvals_required: number;
  approvals_received: number;
  approvers: string[];
  oracle: string;
  created_at: number;
  /** ISO timestamp — populated by the indexer when the vault is discovered. */
  indexed_at: string;
}

export interface VaultDB {
  vaults: Vault[];
}
