declare module "qrcode" {
  export type QRCodeErrorCorrectionLevel = "L" | "M" | "Q" | "H";

  export interface QRCodeRenderOptions {
    errorCorrectionLevel?: QRCodeErrorCorrectionLevel;
    margin?: number;
    width?: number;
    color?: {
      dark?: string;
      light?: string;
    };
  }

  export interface QRCodeSymbol {
    version: number;
    modules: { size: number };
  }

  export function create(text: string, options?: QRCodeRenderOptions): QRCodeSymbol;

  export function toCanvas(
    canvas: HTMLCanvasElement,
    text: string,
    options?: QRCodeRenderOptions,
  ): Promise<HTMLCanvasElement>;

  export function toDataURL(text: string, options?: QRCodeRenderOptions): Promise<string>;
}
