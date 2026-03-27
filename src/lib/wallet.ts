// ============================================================
// VCEEZY V2 — HashConnect v3 wallet connection
// ============================================================
// Requires NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID in .env.local
// Get a free ID at https://cloud.walletconnect.com
// ============================================================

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

let _hc: any = null;
let _accountId: string | null = null;
let _isConnected = false;
let _onConnect: ConnectionCallback | null = null;
let _onDisconnect: DisconnectionCallback | null = null;

const APP_METADATA = {
  name: "VCEEZY",
  description: "A Universe of Sound — Music NFTs on Hedera",
  icons: ["https://vceezy.com/icon.png"],
  url: typeof window !== "undefined" ? window.location.origin : "https://vceezy.com",
};

export async function initWallet(): Promise<void> {
  if (typeof window === "undefined") return;
  if (_hc) return;

  const { HashConnect, HashConnectConnectionState } = await import("hashconnect");
  const { LedgerId } = await import("@hashgraph/sdk");

  const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? "";
  console.log("[wallet] projectId:", projectId ? `${projectId.slice(0, 6)}...` : "EMPTY");
  console.log("[wallet] origin:", APP_METADATA.url);
  if (!projectId) {
    console.error(
      "[wallet] NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID is not set. " +
      "Get a free ID at https://cloud.walletconnect.com"
    );
    return;
  }

  try {
    _hc = new HashConnect(LedgerId.MAINNET, projectId, APP_METADATA, false);
  } catch (err) {
    console.error("[wallet] HashConnect constructor failed:", err);
    return;
  }

  _hc.pairingEvent.on((sessionData: { accountIds: string[]; network: string }) => {
    const id = sessionData.accountIds[0] ?? null;
    if (id) {
      _accountId = id;
      _isConnected = true;
      _onConnect?.({ accountId: id, network: "mainnet" });
    }
  });

  _hc.disconnectionEvent.on(() => {
    _accountId = null;
    _isConnected = false;
    _onDisconnect?.();
  });

  _hc.connectionStatusChangeEvent.on((status: string) => {
    if (status === HashConnectConnectionState.Paired) {
      const ids: string[] =
        _hc.connectedAccountIds?.map((a: { toString: () => string }) => a.toString()) ?? [];
      if (ids.length > 0 && !_isConnected) {
        _accountId = ids[0];
        _isConnected = true;
        _onConnect?.({ accountId: ids[0], network: "mainnet" });
      }
    } else if (status === HashConnectConnectionState.Disconnected && _isConnected) {
      _accountId = null;
      _isConnected = false;
      _onDisconnect?.();
    }
  });

  try {
    await _hc.init();
    console.log("[wallet] HashConnect init success");
  } catch (err) {
    console.error("[wallet] HashConnect init failed:", err);
  }
}

export async function connectWallet(): Promise<WalletConnectionResult> {
  await initWallet();

  if (_isConnected && _accountId) {
    return { accountId: _accountId, network: "mainnet" };
  }

  // Check if already paired after init (e.g. HashPack extension or iframe auto-paired)
  const existingIds: string[] =
    _hc.connectedAccountIds?.map((a: { toString: () => string }) => a.toString()) ?? [];
  if (existingIds.length > 0) {
    _accountId = existingIds[0];
    _isConnected = true;
    return { accountId: existingIds[0], network: "mainnet" };
  }

  return new Promise<WalletConnectionResult>((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(new Error("Wallet connection timed out")),
      5 * 60 * 1000
    );

    const prev = _onConnect;
    _onConnect = (result) => {
      clearTimeout(timeout);
      _onConnect = prev ?? null;
      resolve(result);
    };

    void _hc.openPairingModal("dark");
  });
}

export async function disconnectWallet(): Promise<void> {
  if (_hc) {
    try { await _hc.disconnect(); } catch { /* best-effort */ }
  }
  _accountId = null;
  _isConnected = false;
}

export function getAccountId(): string | null {
  return _accountId;
}

export function isWalletConnected(): boolean {
  return _isConnected;
}

export function onConnect(cb: ConnectionCallback): void {
  _onConnect = cb;
}

export function onDisconnect(cb: DisconnectionCallback): void {
  _onDisconnect = cb;
}

export async function signTransaction(transaction: unknown): Promise<SignResult> {
  if (!_isConnected || !_accountId || !_hc) {
    return { success: false, transactionId: null, error: "No wallet connected" };
  }
  try {
    const { AccountId } = await import("@hashgraph/sdk");
    const accountId = AccountId.fromString(_accountId);
    const receipt = await _hc.sendTransaction(accountId, transaction as any);
    return {
      success: true,
      transactionId: receipt?.transactionId?.toString() ?? null,
    };
  } catch (err) {
    return {
      success: false,
      transactionId: null,
      error: err instanceof Error ? err.message : "Transaction failed",
    };
  }
}
