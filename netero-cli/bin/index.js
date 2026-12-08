#!/usr/bin/env node
"use strict";

const { program } = require("commander");
const AdmZip = require("adm-zip");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const GITHUB_BASE = "https://github.com/Fred123333/Templates/raw/main/templates";

const TEMPLATES = {
  "bookshelf-ebook-store": { archive: "BookShelf", folder: "BookShelf" },
  "bookshelf-ebook": { archive: "BookShelf", folder: "BookShelf" },
  bookshelf: { archive: "BookShelf", folder: "BookShelf" },
  BookShelf: { archive: "BookShelf", folder: "BookShelf" },
  "saas-ai-copilot": { archive: "saas-ai-copilot", folder: "saas-ai-copilot" },
  "saas-ai-matrix-starter": { archive: "saas-ai-matrix-starter", folder: "saas-ai-matrix-starter" },
  "b2b-enterprise-multi-tenant": { archive: "b2b-enterprise-multi-tenant", folder: "b2b-enterprise-multi-tenant" },
  "micro-saas-quickstart-solo": { archive: "micro-saas-quickstart-solo", folder: "micro-saas-quickstart-solo" },
  "autonomous-agent-platform": { archive: "autonomous-agent-platform", folder: "autonomous-agent-platform" },
  "devtools-docs-blog-engine": { archive: "devtools-docs-blog-engine", folder: "devtools-docs-blog-engine" },
};

function resolveTemplate(input) {
  const key = String(input).trim();
  return (
    TEMPLATES[key] ||
    TEMPLATES[key.toLowerCase()] || {
      archive: key,
      folder: key,
    }
  );
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

function detectPackageManager(dir) {
  if (fs.existsSync(path.join(dir, "pnpm-lock.yaml"))) return "pnpm";
  if (fs.existsSync(path.join(dir, "yarn.lock"))) return "yarn";
  if (fs.existsSync(path.join(dir, "bun.lockb")) || fs.existsSync(path.join(dir, "bun.lock"))) return "bun";
  return "npm";
}

async function downloadZip(url) {
  const response = await fetch(url, { redirect: "follow" });
  if (!response.ok) {
    throw new Error("Template introuvable (HTTP " + response.status + "). Verifiez le nom du template.");
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length === 0) {
    throw new Error("Le fichier telecharge est vide.");
  }
  return buffer;
}

function extractToDestination(buffer, destination, force) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "netero-cli-"));
  try {
    new AdmZip(buffer).extractAllTo(tempDir, true);
    const entries = fs.readdirSync(tempDir);
    const singleRoot = entries.length === 1 && fs.statSync(path.join(tempDir, entries[0])).isDirectory();
    const source = singleRoot ? path.join(tempDir, entries[0]) : tempDir;

    if (fs.existsSync(destination)) {
      const isEmpty = fs.readdirSync(destination).length === 0;
      if (!isEmpty && !force) {
        throw new Error("Le dossier \"" + (path.relative(process.cwd(), destination) || destination) + "\" existe deja. Utilisez --force pour le remplacer.");
      }
      if (!isEmpty) {
        fs.rmSync(destination, { recursive: true, force: true });
      }
    }

    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.cpSync(source, destination, { recursive: true });
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function installDependencies(dir) {
  if (!fs.existsSync(path.join(dir, "package.json"))) {
    console.log("    Aucun package.json detecte, installation ignoree.");
    return true;
  }
  const manager = detectPackageManager(dir);
  console.log("    Gestionnaire detecte : " + manager);
  const result = spawnSync(manager, ["install"], {
    cwd: dir,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.error) {
    console.warn("    Impossible de lancer " + manager + " (" + result.error.message + "). Lancez \"npm install\" manuellement.");
    return false;
  }
  if (result.status !== 0) {
    console.warn("    " + manager + " install a echoue (code " + result.status + "). Lancez l'installation manuellement.");
    return false;
  }
  return true;
}

program
  .name("netero-cli")
  .description("Telecharge, extrait et installe les templates Netero")
  .version("1.0.4");

program
  .command("install <template>")
  .alias("clone")
  .description("Telecharge un template depuis GitHub et l'installe localement")
  .option("-d, --dir <path>", "Dossier de destination")
  .option("-f, --force", "Remplace le dossier s'il existe deja")
  .option("--no-install", "Ne pas executer l'installation des dependances")
  .action(async (template, options) => {
    const resolved = resolveTemplate(template);
    const url = GITHUB_BASE + "/" + encodeURIComponent(resolved.archive) + ".zip";
    const destination = path.resolve(process.cwd(), options.dir || resolved.folder);
    const relativeDestination = path.relative(process.cwd(), destination) || ".";

    console.log("\nTemplate    : " + resolved.archive);
    console.log("Source      : " + url);
    console.log("Destination : " + destination + "\n");

    try {
      console.log("1/3 Telechargement du ZIP depuis GitHub...");
      const buffer = await downloadZip(url);
      console.log("    " + (buffer.length / 1024 / 1024).toFixed(2) + " Mo telecharges.");

      console.log("2/3 Extraction de l'archive...");
      extractToDestination(buffer, destination, Boolean(options.force));
      console.log("    Projet extrait dans " + relativeDestination);

      let dependenciesReady = false;
      if (options.install === false) {
        console.log("3/3 Installation des dependances ignoree (--no-install).");
      } else {
        console.log("3/3 Installation des dependances...");
        dependenciesReady = installDependencies(destination);
      }

      console.log("\nTemplate \"" + resolved.archive + "\" installe avec succes.");
      console.log("\nProchaines etapes :");
      console.log("  cd " + relativeDestination);
      if (!dependenciesReady) {
        console.log("  npm install");
      }
      console.log("  npm run dev\n");
    } catch (error) {
      console.error("\nErreur : " + errorMessage(error));
      process.exit(1);
    }
  });

program.parse(process.argv);