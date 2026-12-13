export function parseHex(input: string): string | null {
  const body = input.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$/.test(body)) return null;
  const full = body.length === 3 ? body.split("").map((ch) => ch + ch).join("") : body;
  return `#${full.toLowerCase()}`;
}

export function hexDraftInvalid(input: string): boolean {
  if (parseHex(input)) return false;
  const trimmed = input.trim();
  if (trimmed === "") return false;
  const body = trimmed.replace(/^#/, "");
  if (/^[0-9a-fA-F]{0,6}$/.test(body) && trimmed.length < 7) return false;
  return true;
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string): number {
  const body = hex.replace("#", "");
  const r = channelLuminance(parseInt(body.slice(0, 2), 16));
  const g = channelLuminance(parseInt(body.slice(2, 4), 16));
  const b = channelLuminance(parseInt(body.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

export const MIN_QR_CONTRAST = 3;
