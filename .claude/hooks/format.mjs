// PostToolUse : formate le fichier que Claude vient d'écrire avec l'outil du projet (Biome ou Prettier).
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const PRETTIER_CONFIGS = [
  ".prettierrc",
  ".prettierrc.json",
  ".prettierrc.yaml",
  ".prettierrc.yml",
  ".prettierrc.js",
  ".prettierrc.cjs",
  ".prettierrc.mjs",
  "prettier.config.js",
  "prettier.config.cjs",
  "prettier.config.mjs",
];

let input = "";
for await (const chunk of process.stdin) input += chunk;
const file = JSON.parse(input).tool_input?.file_path;
const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const has = (...names) => names.some((name) => existsSync(join(root, name)));

// Binaires installés dans le projet, sans rien télécharger.
function runner() {
  if (has("pnpm-lock.yaml")) return ["pnpm", "exec"];
  if (has("yarn.lock")) return ["yarn"];
  if (has("bun.lock", "bun.lockb")) return ["bunx", "--no-install"];
  return ["npx", "--no"];
}

function formatter() {
  if (has("biome.json", "biome.jsonc")) {
    return {
      files: /\.(ts|tsx|js|jsx|mjs|cjs|json|jsonc|css|graphql)$/,
      args: ["biome", "check", "--write", "--no-errors-on-unmatched"],
    };
  }
  if (has(...PRETTIER_CONFIGS)) {
    return {
      files: /\.(ts|tsx|js|jsx|mjs|cjs|json|css|scss|md|mdx|html|vue|svelte|ya?ml)$/,
      args: ["prettier", "--write", "--log-level", "silent"],
    };
  }
  return null;
}

const tool = formatter();
if (file && tool?.files.test(file)) {
  const [command, ...prefix] = runner();
  try {
    execFileSync(command, [...prefix, ...tool.args, file], { cwd: root, stdio: "ignore" });
  } catch {
    // Les erreurs restantes remontent par la vérification du projet, pas ici.
  }
}
