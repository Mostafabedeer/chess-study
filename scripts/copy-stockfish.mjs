import { copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceDirectory = resolve(
  root,
  "node_modules",
  "stockfish",
  "bin",
);
const targetDirectory = resolve(root, "public", "engine");
const engineFiles = [
  "stockfish-19-lite-single.js",
  "stockfish-19-lite-single.wasm",
];

await mkdir(targetDirectory, { recursive: true });

for (const file of engineFiles) {
  await copyFile(
    resolve(sourceDirectory, file),
    resolve(targetDirectory, file),
  );
}
