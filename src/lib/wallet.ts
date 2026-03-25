// ============================================================
// VCEEZY V2 — Wallet connection abstraction
// ============================================================
// Simulated wallet connection for development.
// When ready for production, wire in HashConnect or
// @hashgraph/hedera-wallet-connect with a real WalletConnect
// project ID.
// ============================================================

// ── Types ─────────────────────────────────────────────────────

export interface WalletConnectionResult {
  accountId: string;
  network: "testnet" | "mainnet";
}

export interface SignResult {
  success: boolean;
  transactionId: string | null;
  error?: string;
}

type ConnectionCallback = (result: WalletConnectionResult) => void;
type DisconnectionCallback = () => void;

// ── Internal state ────────────────────────────────────────────

let _isConnected = false;
let _accountId: string | null = null;
let _onConnect: ConnectionCallback | null = null;
let _onDisconnect: DisconnectionCallback | null = null;

// ── Mock helpers ──────────────────────────────────────────────

function generateMockAccountId(): string {
  const num = Math.floor(100_000 + Math.random() * 899_999);
  return `0.0.${num}`;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Public API ────────────────────────────────────────────────

export async function initWallet(): Promise<void> {
  // No-op for mock mode. When wiring HashConnect, initialize here.
}

export async function connectWallet(): Promise<WalletConnectionResult> {
  await initWallet();

  // Simulate connection latency
  await delay(1200);

  const accountId = generateMockAccountId();
  _isConnected = true;
  _accountId = accountId;

  const result: WalletConnectionResult = { accountId, network: "testnet" };
  _onConnect?.(result);
  return result;
}

export async function disconnectWallet(): Promise<void> {
  _isConnected = false;
  _accountId = null;
  _onDisconnect?.();
}

export function getAccountId(): string | null {
  return _accountId;
}

export function isWalletConnected(): boolean {
  return _isConnected;
}

export async function signTransaction(
  transaction: unknown
): Promise<SignResult> {
  if (!_isConnected || !_accountId) {
    return { success: false, transactionId: null, error: "No wallet connected" };
  }

  // Simulate user approving in HashPack (~1.5s)
  await delay(1500);

  const mockTxId = `0.0.${Date.now()}@${Math.floor(Date.now() / 1000)}.000000000`;

  console.debug("[wallet] Simulated transaction sign:", transaction);

  return { success: true, transactionId: mockTxId };
}

// ── Event registration ────────────────────────────────────────

export function onConnect(cb: ConnectionCallback): void {
  _onConnect = cb;
}

export function onDisconnect(cb: DisconnectionCallback): void {
  _onDisconnect = cb;
}
