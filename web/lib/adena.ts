export interface AdenaAccount {
  address?: string;
  account?: { address?: string };
  addresses?: string[];
  coins?: string;
}

export interface AdenaResponse<T = unknown> {
  code?: number;
  status?: string;
  type?: string;
  message?: string;
  error?: unknown;
  data?: T;
}

export interface AdenaContractMessage {
  type: "/vm.m_call";
  value: {
    caller: string;
    send: string;
    pkg_path: string;
    func: string;
    args: string[];
  };
}

export interface AdenaProvider {
  AddEstablish(appName: string): Promise<AdenaResponse<unknown>>;
  GetAccount(): Promise<AdenaResponse<AdenaAccount>>;
  DoContract?(request: { messages: AdenaContractMessage[] }): Promise<AdenaResponse<unknown>>;
}

declare global {
  interface Window {
    adena?: AdenaProvider;
  }
}

export function getAdena(): AdenaProvider | null {
  if (typeof window === "undefined") return null;
  return window.adena ?? null;
}

function extractMessage(response: AdenaResponse<unknown> | undefined): string {
  if (!response) return "Adena returned an empty response";
  if (response.message) return response.message;
  const data = response.data as Record<string, unknown> | undefined;
  if (data && typeof data === "object") {
    for (const key of ["message", "error", "status"]) {
      if (typeof data[key] === "string" && data[key]) return data[key] as string;
    }
  }
  if (typeof response.error === "string") return response.error;
  if (response.error && typeof response.error === "object") {
    const error = response.error as Record<string, unknown>;
    if (typeof error.message === "string") return error.message;
  }
  if (response.status) return `Wallet request failed (${response.status})`;
  return "Wallet request failed";
}

function unwrap<T>(response: AdenaResponse<T>): T {
  if (!response) throw new Error("Adena returned an empty response");
  const failed = (typeof response.code === "number" && response.code !== 0) || response.status === "failure";
  if (failed) throw new Error(extractMessage(response));
  return response.data as T;
}

function readAddress(account: AdenaAccount | undefined): string {
  if (!account) return "";
  if (typeof account.address === "string") return account.address;
  if (typeof account.account?.address === "string") return account.account.address;
  if (Array.isArray(account.addresses) && typeof account.addresses[0] === "string") {
    return account.addresses[0];
  }
  return "";
}

export async function connectAdena(appName: string): Promise<string> {
  const provider = getAdena();
  if (!provider) {
    throw new Error("Adena extension not found. Install Adena from adena.app, then refresh this page.");
  }
  const established = await provider.AddEstablish(appName);
  unwrap(established);
  const account = unwrap(await provider.GetAccount());
  const address = readAddress(account);
  if (!address) throw new Error("Adena did not return an account address");
  return address;
}

export async function restoreAdena(): Promise<string> {
  const provider = getAdena();
  if (!provider) return "";
  try {
    const account = unwrap(await provider.GetAccount());
    return readAddress(account);
  } catch {
    return "";
  }
}

export interface ContractCall {
  caller: string;
  pkgPath: string;
  func: string;
  args: string[];
  send?: string;
}

function findTxHash(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const record = value as Record<string, unknown>;
  for (const key of ["hash", "txhash", "tx_hash"]) {
    if (typeof record[key] === "string") return record[key] as string;
  }
  const nested = record.result ?? record.response ?? record.tx;
  if (nested && nested !== value) return findTxHash(nested);
  return "";
}

export async function callContract(call: ContractCall): Promise<{ hash: string }> {
  const provider = getAdena();
  if (!provider) throw new Error("Adena extension not found");
  if (typeof provider.DoContract !== "function") {
    throw new Error("This Adena version does not expose DoContract");
  }
  const response = await provider.DoContract({
    messages: [
      {
        type: "/vm.m_call",
        value: {
          caller: call.caller,
          send: call.send ?? "",
          pkg_path: call.pkgPath,
          func: call.func,
          args: call.args,
        },
      },
    ],
  });
  const data = unwrap(response);
  return { hash: findTxHash(data) || findTxHash(response) };
}
