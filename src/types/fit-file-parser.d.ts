declare module "fit-file-parser" {
  export default class FitParser {
    constructor(options?: Record<string, unknown>);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    parse(content: ArrayBuffer, callback: (error: any, data: any) => void): void;
  }
}
