/**
 * SoroVault — Shared Frontend Types
 *
 * Mirror of the backend types for use in Next.js components.
 * These must stay in sync with:
 *   - packages/backend/src/types.ts
 *   - packages/contracts/contracts/sorovault/src/lib.rs
 */

export type VaultKind = "TimeLock" | "Vesting" | "Milestone" | "MultiApproval";
export type VaultStatus = "Active" | "Unlocked" | "Claimed" | "Cancelled";

export interface Vault {
  id: number;
  creator: string;
  beneficiary: string;
  asset: string;
  amount: string;
  kind: VaultKind;
  status: VaultStatus;
  unlock_ledger: number;
  approvals_required: number;
  approvals_received: number;
  approvers: string[];
  oracle: string;
  created_at: number;
  indexed_at: string;
}

export interface VaultListResponse {
  data: Vault[];
  count: number;
}
