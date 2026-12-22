declare module "qrcode" {
  interface QrCreated {
    modules: {
      size: number;
      get(x: number, y: number): boolean;
    };
  }

  interface QrCodeApi {
    create(text: string, options?: { errorCorrectionLevel?: "L" | "M" | "Q" | "H" }): QrCreated;
  }

  const QRCode: QrCodeApi;
  export default QRCode;
}
