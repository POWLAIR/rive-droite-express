#!/usr/bin/env node
// Exports a Claude Code session transcript (JSONL) as a readable Markdown report:
// metadata, token usage, tools used, files touched, then the conversation.
//
// Usage:
//   node scripts/export-conversation.mjs                 # latest session of this project
//   node scripts/export-conversation.mjs <session.jsonl> # a given transcript
//   node scripts/export-conversation.mjs --all           # every session of this project
//
// Output: conversations-ia/<date>-<slug>-<id8>.md (committed at each session).
// No dependency; Node 20+.

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = join(ROOT, "conversations-ia");
const RESULT_MAX = 400; // characters kept per tool result
const INPUT_MAX = 300; // characters kept per tool input

// ---------- locate transcripts ----------
function projectDir() {
  const slug = ROOT.replace(/[^a-zA-Z0-9]/g, "-");
  return join(homedir(), ".claude", "projects", slug);
}

function listSessions() {
  const dir = projectDir();
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".jsonl"))
    .map((f) => ({ path: join(dir, f), mtime: statSync(join(dir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime)
    .map((s) => s.path);
}

// ---------- helpers ----------
// Extra terms to mask, e.g. EXPORT_REDACT="surname,nickname" pnpm export:conversation
const EXTRA_TERMS = (process.env.EXPORT_REDACT ?? "")
  .split(",")
  .map((t) => t.trim())
  .filter(Boolean)
  .map((t) => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"));

const redact = (s) =>
  EXTRA_TERMS.reduce((acc, re) => acc.replace(re, "[masqué]"), s)
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[email]")
    .replace(/\b(gh[pousr]_[A-Za-z0-9]{8})[A-Za-z0-9]+/g, "$1…[token]")
    .replace(/\bsk-[A-Za-z0-9_-]{8,}/g, "sk-…[key]");

const truncate = (s, n) => (s.length > n ? `${s.slice(0, n)}… [+${s.length - n} car.]` : s);

// Strip harness-injected blocks (system reminders, pasted-content wrappers, local-command noise).
function cleanUserText(text) {
  return text
    .replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "")
    .replace(/<local-command-caveat>[\s\S]*?<\/local-command-caveat>/g, "")
    .replace(/<\/?pasted_content[^>]*>/g, "")
    .trim();
}

const fmt = (n) => n.toLocaleString("fr-FR");
const fence = (s) => `\`\`\`text\n${s.replace(/```/g, "ʼʼʼ")}\n\`\`\``;

function textOf(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((b) => (b.type === "text" ? b.text : b.type === "image" ? "[image]" : ""))
    .filter(Boolean)
    .join("\n");
}

function summarizeInput(name, input) {
  if (!input || typeof input !== "object") return "";
  const main =
    input.command ??
    input.file_path ??
    input.path ??
    input.pattern ??
    input.query ??
    input.skill ??
    input.url ??
    input.description;
  if (main) return truncate(String(main), INPUT_MAX);
  return truncate(JSON.stringify(input), INPUT_MAX);
}

// ---------- parse ----------
function parse(file) {
  const lines = readFileSync(file, "utf8").split("\n").filter(Boolean);
  const events = [];
  for (const l of lines) {
    try {
      events.push(JSON.parse(l));
    } catch {
      /* skip corrupt line */
    }
  }

  const messages = []; // ordered transcript items
  const usageByMsg = new Map(); // assistant message id -> usage (last wins: streaming repeats)
  const toolCounts = new Map();
  const toolErrors = new Map();
  const toolNameById = new Map();
  const files = new Set();
  const models = new Set();
  let title = "";
  let first = null;
  let last = null;
  let sessionId = "";
  let version = "";
  let userTurns = 0;

  for (const e of events) {
    if (e.timestamp) {
      first ??= e.timestamp;
      last = e.timestamp;
    }
    sessionId ||= e.sessionId ?? "";
    version ||= e.version ?? "";
    if (e.type === "ai-title" && e.aiTitle) title = e.aiTitle;

    if (e.type === "assistant" && e.message) {
      const m = e.message;
      if (m.model && m.model !== "<synthetic>") models.add(m.model);
      if (m.id && m.usage) usageByMsg.set(m.id, m.usage);
      for (const b of Array.isArray(m.content) ? m.content : []) {
        if (b.type === "text" && b.text?.trim()) {
          messages.push({ kind: "assistant", ts: e.timestamp, text: b.text });
        } else if (b.type === "tool_use") {
          toolNameById.set(b.id, b.name);
          toolCounts.set(b.name, (toolCounts.get(b.name) ?? 0) + 1);
          const fp = b.input?.file_path ?? b.input?.path;
          if (fp && ["Write", "Edit", "NotebookEdit"].includes(b.name))
            files.add(fp.replace(`${ROOT}/`, ""));
          messages.push({
            kind: "tool",
            ts: e.timestamp,
            id: b.id,
            name: b.name,
            summary: summarizeInput(b.name, b.input),
          });
        }
      }
    }

    if (e.type === "user" && e.message) {
      const c = e.message.content;
      if (Array.isArray(c)) {
        for (const b of c) {
          if (b.type === "tool_result") {
            const name = toolNameById.get(b.tool_use_id) ?? "?";
            if (b.is_error) toolErrors.set(name, (toolErrors.get(name) ?? 0) + 1);
            messages.push({
              kind: "result",
              ts: e.timestamp,
              id: b.tool_use_id,
              error: !!b.is_error,
              text: textOf(b.content),
            });
          }
        }
      }
      const text = cleanUserText(textOf(c).replace(/\[image\]/g, "[image]"));
      const isHuman = e.origin?.kind === "human" || (!e.origin && e.userType === "external");
      if (text && isHuman && !(Array.isArray(c) && c.every((b) => b.type === "tool_result"))) {
        userTurns++;
        messages.push({ kind: "user", ts: e.timestamp, text });
      }
    }
  }

  const tokens = { input: 0, cacheWrite: 0, cacheRead: 0, output: 0, thinking: 0 };
  for (const u of usageByMsg.values()) {
    tokens.input += u.input_tokens ?? 0;
    tokens.cacheWrite += u.cache_creation_input_tokens ?? 0;
    tokens.cacheRead += u.cache_read_input_tokens ?? 0;
    tokens.output += u.output_tokens ?? 0;
    tokens.thinking += u.output_tokens_details?.thinking_tokens ?? 0;
  }

  return {
    messages,
    tokens,
    toolCounts,
    toolErrors,
    files,
    models,
    title,
    first,
    last,
    sessionId,
    version,
    userTurns,
    apiCalls: usageByMsg.size,
  };
}

// ---------- render ----------
function duration(a, b) {
  if (!a || !b) return "n/a";
  const s = Math.round((new Date(b) - new Date(a)) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min ${s % 60} s`;
}

function render(d) {
  const t = d.tokens;
  const total = t.input + t.cacheWrite + t.cacheRead + t.output;
  const out = [];
  out.push(`# ${d.title || "Conversation Claude Code"}`);
  out.push("");
  out.push(`Rapport d'usage généré depuis le transcript de session \`${d.sessionId}\`.`);
  out.push("");
  out.push("## Résumé");
  out.push("");
  out.push("| | |");
  out.push("| --- | --- |");
  out.push(`| Début | ${d.first ?? "n/a"} |`);
  out.push(`| Fin | ${d.last ?? "n/a"} |`);
  out.push(`| Durée | ${duration(d.first, d.last)} |`);
  out.push(`| Modèle(s) | ${[...d.models].join(", ") || "n/a"} |`);
  out.push(`| Version Claude Code | ${d.version || "n/a"} |`);
  out.push(`| Messages utilisateur | ${d.userTurns} |`);
  out.push(`| Appels au modèle | ${d.apiCalls} |`);
  out.push(`| Appels d'outils | ${[...d.toolCounts.values()].reduce((a, b) => a + b, 0)} |`);
  out.push("");
  out.push("## Tokens");
  out.push("");
  out.push("| Type | Tokens |");
  out.push("| --- | ---: |");
  out.push(`| Entrée (hors cache) | ${fmt(t.input)} |`);
  out.push(`| Écriture du cache | ${fmt(t.cacheWrite)} |`);
  out.push(`| Lecture du cache | ${fmt(t.cacheRead)} |`);
  out.push(`| Sortie | ${fmt(t.output)} |`);
  out.push(`| dont réflexion | ${fmt(t.thinking)} |`);
  out.push(`| **Total** | **${fmt(total)}** |`);
  out.push("");
  out.push(
    "La lecture du cache est comptée à chaque appel : le total dépasse donc largement la taille de la conversation.",
  );
  out.push("");
  out.push("## Outils utilisés");
  out.push("");
  if (d.toolCounts.size) {
    out.push("| Outil | Appels | Erreurs |");
    out.push("| --- | ---: | ---: |");
    for (const [n, c] of [...d.toolCounts].sort((a, b) => b[1] - a[1]))
      out.push(`| \`${n}\` | ${c} | ${d.toolErrors.get(n) ?? 0} |`);
  } else out.push("Aucun.");
  out.push("");
  if (d.files.size) {
    out.push("## Fichiers écrits ou modifiés");
    out.push("");
    for (const f of [...d.files].sort()) out.push(`- \`${f}\``);
    out.push("");
  }
  out.push("## Conversation");
  out.push("");
  for (const m of d.messages) {
    const time = m.ts ? m.ts.slice(11, 19) : "";
    if (m.kind === "user") {
      out.push(`### Utilisateur (${time})`, "", redact(m.text), "");
    } else if (m.kind === "assistant") {
      out.push(`### Claude (${time})`, "", redact(m.text.trim()), "");
    } else if (m.kind === "tool") {
      out.push(`- **${m.name}** : \`${redact(m.summary).replace(/`/g, "'").replace(/\n/g, " ")}\``);
    } else if (m.kind === "result") {
      const body = redact(truncate(m.text.trim(), RESULT_MAX));
      if (body)
        out.push(
          "",
          `<details><summary>Résultat${m.error ? " (erreur)" : ""}</summary>`,
          "",
          fence(body),
          "",
          "</details>",
          "",
        );
    }
  }
  return `${out.join("\n").replace(/\n{3,}/g, "\n\n")}\n`;
}

function slugify(s) {
  return (
    s
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 50) || "conversation"
  );
}

function exportOne(file) {
  const d = parse(file);
  if (!d.messages.length) return null;
  const date = (d.first ?? new Date().toISOString()).slice(0, 10);
  const name = `${date}-${slugify(d.title)}-${d.sessionId.slice(0, 8)}.md`;
  mkdirSync(OUT_DIR, { recursive: true });
  const target = join(OUT_DIR, name);
  writeFileSync(target, render(d));
  return target;
}

// ---------- main ----------
const arg = process.argv[2];
let targets;
if (arg === "--all") targets = listSessions();
else if (arg) targets = [resolve(arg)];
else targets = listSessions().slice(0, 1);

if (!targets.length) {
  console.error(`Aucun transcript trouvé dans ${projectDir()}`);
  process.exit(1);
}
for (const f of targets) {
  const out = exportOne(f);
  console.log(out ? `✓ ${out.replace(`${ROOT}/`, "")}` : `- ignoré (vide) : ${f}`);
}
