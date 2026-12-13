import type { QRCodeRenderOptions, QRCodeSymbol } from "qrcode";

type QrApi = {
  create: (text: string, options?: QRCodeRenderOptions) => QRCodeSymbol;
  toDataURL: (text: string, options?: QRCodeRenderOptions) => Promise<string>;
};

export async function loadQr(): Promise<QrApi> {
  const mod = await import("qrcode");
  if (typeof mod.create === "function" && typeof mod.toDataURL === "function") {
    return mod;
  }
  const fallback = (mod as { default?: QrApi }).default;
  if (
    fallback &&
    typeof fallback.create === "function" &&
    typeof fallback.toDataURL === "function"
  ) {
    return fallback;
  }
  throw new Error("QR library failed to load");
}

export function pngWidth(dataUrl: string): number {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const header = atob(base64.slice(0, 32));
  return (
    (header.charCodeAt(16) << 24) |
    (header.charCodeAt(17) << 16) |
    (header.charCodeAt(18) << 8) |
    header.charCodeAt(19)
  );
}
export function qrFailureMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/too big|cannot contain/i.test(message)) {
    return "内容超出当前纠错等级的容量。请缩短文字，或改用更低的纠错等级。";
  }
  return "暂时无法生成二维码。请检查内容后再试。";
}
