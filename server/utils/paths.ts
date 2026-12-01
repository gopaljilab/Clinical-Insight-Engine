import path from "path";
import { existsSync } from "fs";
import { fileURLToPath } from "url";

/**
 * Resolves the workspace root across ESM (`tsx`/`vitest`) and bundled CJS
 * (`dist/index.cjs`) runtimes where `import.meta.url` is unavailable.
 */
export function getProjectRoot(importMetaUrl?: string): string {
  if (typeof importMetaUrl === "string" && importMetaUrl.length > 0) {
    const dir = path.dirname(fileURLToPath(importMetaUrl));
    const candidate = [
      dir,
      path.resolve(dir, ".."),
      path.resolve(dir, "..", ".."),
    ].find((p) => existsSync(path.join(p, "package.json")));
    if (candidate) {
      return candidate;
    }
  }
  return process.cwd();
}

/** Resolves the absolute path to `analyze.py` in the workspace root. */
export function resolveAnalyzePyPath(importMetaUrl?: string): string {
  return path.resolve(getProjectRoot(importMetaUrl), "analyze.py");
}
