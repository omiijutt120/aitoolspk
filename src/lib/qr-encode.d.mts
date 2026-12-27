export type QrMatrix = {
  size: number;
  version: number;
  modules: boolean[][];
};
export function qrMatrix(text: string): QrMatrix | null;
