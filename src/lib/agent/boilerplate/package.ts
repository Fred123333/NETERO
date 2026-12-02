import { strToU8, zipSync } from "fflate";
import type { BoilerplateFile } from "./schema";

export function buildBoilerplateZip(files: BoilerplateFile[]): Uint8Array {
  const entries: Record<string, Uint8Array> = {};
  for (const file of files) {
    entries[file.path] = strToU8(file.content);
  }
  return zipSync(entries, { level: 6 });
}