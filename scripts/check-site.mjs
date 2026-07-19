import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { translations } from "../assets/js/i18n.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const htmlPath = path.join(root, "index.html");
const html = await readFile(htmlPath, "utf8");
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

const requiredFiles = [
  "index.html",
  "LICENSE",
  "assets/favicon.svg",
  "assets/css/base.css",
  "assets/css/layout.css",
  "assets/css/motion.css",
  "assets/js/main.js",
  "assets/js/i18n.js",
  "assets/js/motion.js",
  "assets/js/scene.js",
  "assets/vendor/three/three.module.min.js",
  "assets/vendor/three/three.core.min.js",
  "assets/vendor/three/LICENSE"
];

for (const file of requiredFiles) {
  try {
    await access(path.join(root, file));
  } catch {
    failures.push(`Missing required file: ${file}`);
  }
}

const localReferences = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
  .map((match) => match[1])
  .filter((reference) => !reference.startsWith("#") && !/^(?:https?:|mailto:|tel:|data:)/.test(reference));

for (const reference of localReferences) {
  const file = reference.split(/[?#]/, 1)[0];
  try {
    await access(path.join(root, file));
  } catch {
    failures.push(`Broken local reference: ${reference}`);
  }
}

const languageKeys = Object.fromEntries(
  Object.entries(translations).map(([language, copy]) => [language, new Set(Object.keys(copy))])
);
const allKeys = new Set(Object.values(translations).flatMap((copy) => Object.keys(copy)));

for (const [language, keys] of Object.entries(languageKeys)) {
  const missing = [...allKeys].filter((key) => !keys.has(key));
  check(missing.length === 0, `${language} is missing translation keys: ${missing.join(", ")}`);
}

const markupKeys = [...html.matchAll(/data-i18n="([^"]+)"/g)].map((match) => match[1]);
for (const key of new Set(markupKeys)) {
  for (const language of Object.keys(translations)) {
    check(typeof translations[language][key] === "string", `${language} has no value for data-i18n key: ${key}`);
  }
}

check((html.match(/<h1(?:\s|>)/g) || []).length === 1, "The page must contain exactly one h1.");
for (const sectionId of ["main", "top", "stack", "tested", "setup", "limits"]) {
  check(html.includes(`id="${sectionId}"`), `Missing landmark or section id: ${sectionId}`);
}

const runtimeAssetTags = [...html.matchAll(/<(?:script|link)\b[^>]*>/gi)].map((match) => match[0]);
const hasRemoteRuntimeAsset = runtimeAssetTags.some((tag) => (
  /<script\b/i.test(tag) && /\bsrc="https?:/i.test(tag)
) || (
  /<link\b/i.test(tag) && /\brel="stylesheet"/i.test(tag) && /\bhref="https?:/i.test(tag)
));
check(!hasRemoteRuntimeAsset, "Runtime scripts and styles must not use a CDN.");
check(!/<a[^>]+target="_blank"(?![^>]+rel="[^"]*noopener)/i.test(html), "A target=_blank link is missing rel=noopener.");

const authoredFiles = [
  "index.html",
  "README.md",
  "assets/css/base.css",
  "assets/css/layout.css",
  "assets/css/motion.css",
  "assets/js/i18n.js",
  "assets/js/motion.js",
  "assets/js/scene.js",
  "assets/js/main.js"
];
const authoredText = (await Promise.all(authoredFiles.map((file) => readFile(path.join(root, file), "utf8")))).join("\n");
const copySmells = [
  /\bdelv(?:e|es|ing)\b/i,
  /\bintricate\b/i,
  /\bseamless(?:ly)?\b/i,
  /\bcutting-edge\b/i,
  /\bnot just\b/i,
  /\bstands as\b/i,
  /\bserves as\b/i,
  /\bunlock(?:s|ing|ed)?\b/i,
  /\btransformative\b/i,
  /—/
];

for (const pattern of copySmells) {
  check(!pattern.test(authoredText), `Copy audit matched ${pattern}. Review the phrase before release.`);
}

if (failures.length) {
  console.error(`Site check failed with ${failures.length} issue(s):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`Site check passed: ${markupKeys.length} translated elements, ${requiredFiles.length} required files.`);
}
