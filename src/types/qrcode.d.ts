declare module "qrcode" {
  interface QrCreated {
    modules: {
      size: number;
      get(x: number, y: number): boolean;
    };
    version: number;
    maskPattern: number;
    errorCorrectionLevel: { bit: number };
  }

  interface QrCodeCreateOptions {
    errorCorrectionLevel?: "L" | "M" | "Q" | "H";
    version?: number;
    maskPattern?: number;
  }

  interface QrCodeApi {
    create(text: string, options?: QrCodeCreateOptions): QrCreated;
  }

  const QRCode: QrCodeApi;
  export default QRCode;
}
