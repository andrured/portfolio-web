#!/usr/bin/env node
// PreToolUse (Write|Edit): bloquea escrituras peligrosas antes de que ocurran.
// Exit 2 = bloquea la acción y le devuelve el motivo a Claude por stderr.
import path from "node:path";

const CONTENT_EXT = new Set([".md", ".mdx", ".yaml", ".yml", ".txt"]);

const SECRET_RULES = [
  { name: "llave privada", re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: "AWS access key", re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { name: "token de GitHub", re: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
];

const CONTENT_RULES = [
  { name: "flag de CTF/lab", re: /\b(?:HTB|THM|CWL|FLAG|flag)\{[^}\s]{3,}\}/, fix: "reemplázala por [REDACTED]" },
  { name: "hash de 32 hex (NT/NTLM o flag)", re: /\b[a-fA-F0-9]{32}\b/, fix: "trúncalo: primeros 8 caracteres + '…'" },
  { name: "hash Kerberos completo", re: /\$krb5(?:tgs|asrep)\$[^\s]{40,}/, fix: "deja solo el prefijo ($krb5tgs$23$*usuario*…)" },
];

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.setEncoding("utf8");
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
  });
}

function block(msg) {
  process.stderr.write(`[guard-writes] BLOQUEADO: ${msg}\n`);
  process.exit(2);
}

function findLine(text, re) {
  const lines = text.split(/\r?\n/);
  const i = lines.findIndex((l) => re.test(l));
  return i === -1 ? null : i + 1;
}

const raw = await readStdin();
let input;
try {
  input = JSON.parse(raw);
} catch {
  process.stderr.write("[guard-writes] No pude leer el input del hook; revisa la configuración.\n");
  process.exit(1);
}

const ti = input.tool_input ?? {};
if (!ti.file_path) process.exit(0);

const base = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const abs = path.resolve(base, ti.file_path);
const norm = abs.replace(/\\/g, "/").toLowerCase();
const fileName = path.basename(norm);
const ext = path.extname(norm);

// 1) notes-private es solo lectura
if (norm.includes("/notes-private/")) {
  block("notes-private es de solo lectura. Escribe la versión pública en ../writeups con el agente writeup-editor.");
}

// 2) archivos de entorno
if (/^\.env(\..+)?$/.test(fileName) && fileName !== ".env.example") {
  block(`no se escriben archivos de entorno (${fileName}). Usa variables en Amplify o .env.example sin valores.`);
}

// Texto nuevo que se va a escribir
const chunks = [];
if (typeof ti.content === "string") chunks.push(ti.content);
if (typeof ti.new_string === "string") chunks.push(ti.new_string);
if (Array.isArray(ti.edits)) for (const e of ti.edits) if (typeof e?.new_string === "string") chunks.push(e.new_string);
const text = chunks.join("\n");
if (!text) process.exit(0);

// 3) secretos en cualquier archivo
for (const r of SECRET_RULES) {
  if (r.re.test(text)) block(`${r.name} detectada en ${ti.file_path}. Nunca va en el repo.`);
}

// 4) contenido publicable: markdown/yaml, o cualquier archivo dentro de writeups
const isPublicContent = CONTENT_EXT.has(ext) || norm.includes("/writeups/");
if (isPublicContent) {
  for (const r of CONTENT_RULES) {
    if (r.re.test(text)) {
      const line = findLine(text, r.re);
      block(`${r.name} en ${ti.file_path}${line ? ` (línea ~${line} del texto nuevo)` : ""}: ${r.fix}.`);
    }
  }
  if (norm.includes("/writeups/") && /^status:\s*active\b/m.test(text)) {
    block("contenido con status: active no se publica (HTB activo o lab vigente). Espera a que se retire.");
  }
}

process.exit(0);
