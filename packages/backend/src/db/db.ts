/**
 * SoroVault — JSON Mock Database helper
 *
 * Reads and writes to `vaults.json` in the same directory.
 * This is intentionally simple — no external database required for
 * local contributor setup.
 *
 * Contributor opportunity (complexity: high):
 *   - Replace this module with a SQLite adapter using `better-sqlite3`.
 *   - Keep the same read/write interface so callers don't need to change.
 */

import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import type { Vault, VaultDB } from "../types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, "vaults.json");

function readDB(): VaultDB {
  try {
    const raw = readFileSync(DB_PATH, "utf-8");
    return JSON.parse(raw) as VaultDB;
  } catch {
    return { vaults: [] };
  }
}

function writeDB(data: VaultDB): void {
  writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
}

export function getAllVaults(): Vault[] {
  return readDB().vaults;
}

export function getVaultById(id: number): Vault | undefined {
  return readDB().vaults.find((v) => v.id === id);
}

export function getVaultsByAddress(address: string): Vault[] {
  return readDB().vaults.filter(
    (v) => v.creator === address || v.beneficiary === address
  );
}

export function upsertVault(vault: Vault): void {
  const db = readDB();
  const idx = db.vaults.findIndex((v) => v.id === vault.id);
  if (idx === -1) {
    db.vaults.push(vault);
  } else {
    db.vaults[idx] = vault;
  }
  writeDB(db);
}

export function deleteVault(id: number): boolean {
  const db = readDB();
  const before = db.vaults.length;
  db.vaults = db.vaults.filter((v) => v.id !== id);
  writeDB(db);
  return db.vaults.length < before;
}
