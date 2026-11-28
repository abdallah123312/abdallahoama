import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
for (const name of ["icon-192", "icon-512"]) {
  const b64 = readFileSync(join(root, `${name}.b64.txt`), "utf8").trim();
  writeFileSync(join(root, `${name}.png`), Buffer.from(b64, "base64"));
}
console.log("icons written");
