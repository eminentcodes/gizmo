export const UGNOT_PER_GNO = 1_000_000;

function groupDigits(value: string): string {
  return value.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const sign = value < 0 ? "-" : "";
  return sign + groupDigits(Math.trunc(Math.abs(value)).toString());
}

export function formatGno(ugnot: number, withUnit = true): string {
  if (!Number.isFinite(ugnot)) return withUnit ? "0 GNO" : "0";
  const sign = ugnot < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(ugnot));
  const whole = Math.floor(abs / UGNOT_PER_GNO);
  const frac = abs % UGNOT_PER_GNO;
  let fracText = frac.toString().padStart(6, "0").replace(/0+$/, "");
  let text = sign + groupDigits(whole.toString());
  if (fracText.length > 0) text += "." + fracText;
  return withUnit ? text + " GNO" : text;
}

export function formatBps(bps: number): string {
  if (!Number.isFinite(bps)) return "0.0%";
  return (bps / 100).toFixed(1) + "%";
}

export function shortAddress(address: string, head = 7, tail = 5): string {
  if (!address) return "";
  if (address.length <= head + tail + 1) return address;
  return address.slice(0, head) + "..." + address.slice(-tail);
}

export function isLikelyAddress(value: string): boolean {
  return /^g1[a-z0-9]{38}$/.test(value.trim().toLowerCase());
}

export function outcomeLabel(outcome: string): string {
  if (outcome === "win") return "Win";
  if (outcome === "loss") return "Loss";
  if (outcome === "push") return "Push";
  return outcome || "Open";
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDate(unixSeconds: number): string {
  if (!unixSeconds || unixSeconds <= 0) return "Not yet";
  const date = new Date(unixSeconds * 1000);
  if (Number.isNaN(date.getTime())) return "Not yet";
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

export function formatBlock(height: number): string {
  return height > 0 ? "#" + formatNumber(height) : "pending";
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
