#!/usr/bin/env node
// PostToolUse (Write|Edit): formatea con Prettier el archivo editado si está en este repo.
// Nunca bloquea (siempre exit 0).
import path from "node:path";
import fs from "node:fs";
import { spawnSync } from "node:child_process";

const EXT = new Set([".ts", ".html", ".css", ".scss", ".json", ".md", ".yaml", ".yml", ".mjs"]);

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  try {
    const input = JSON.parse(raw);
    const project = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
    const file = input.tool_input?.file_path;
    if (!file) return;
    const abs = path.resolve(project, file);
    const rel = path.relative(project, abs);
    if (rel.startsWith("..") || path.isAbsolute(rel)) return; // fuera de portfolio-web
    if (rel.split(path.sep).includes("node_modules")) return;
    if (!EXT.has(path.extname(abs).toLowerCase())) return;
    const bin = path.join(project, "node_modules", "prettier", "bin", "prettier.cjs");
    if (!fs.existsSync(bin)) return; // prettier aún no instalado
    spawnSync(process.execPath, [bin, "--write", "--log-level", "warn", abs], { cwd: project, stdio: "ignore", timeout: 25000 });
  } catch {
    // formatear es opcional; nunca romper la sesión
  }
});
