declare module "pdf-parse" {
  type PdfInfo = Record<string, unknown>;

  type PdfParseResult = {
    numpages: number;
    numrender: number;
    info: PdfInfo;
    metadata: unknown;
    version: string;
    text: string;
  };

  export default function pdfParse(dataBuffer: Uint8Array | Buffer): Promise<PdfParseResult>;
}
