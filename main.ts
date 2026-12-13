// Tidebanner Tactics hand-in: copy the static game and its screenshots
// to the output directory and write the dossier the judge reads.
// Runs on Node 22 with the standard library only, no network, and
// writes identical bytes on every run.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), {
  recursive: true,
});

// The caps this competition's gate enforces, passed whole so the
// dossier built here is byte for byte the one the gate rebuilds:
// 160 KiB of source text, at most 4 screenshots of 256 KiB each,
// game/ within 993 entries, 48 MiB and 1000-byte paths.
const dossier = buildDossier(repoRoot, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
if (dossier.length > 1536 * 1024) {
  throw new Error("dossier.json exceeds the 1.5 MiB cap: " + dossier.length + " bytes");
}
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log("Tidebanner Tactics: game, screenshots and dossier written to " + outputDir);
