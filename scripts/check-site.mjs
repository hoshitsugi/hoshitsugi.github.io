import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { homeTranslations } from "../assets/js/home-i18n.js";
import { translations as projectTranslations } from "../assets/js/i18n.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];

function check(condition, message) {
  if (!condition) failures.push(message);
}

function normalizeMarkupText(markup) {
  return markup
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const requiredFiles = [
  ".github/workflows/ci.yml",
  ".github/workflows/publish-apt-repository.yml",
  ".gitignore",
  ".nojekyll",
  "index.html",
  "projects/ios-nfcf/index.html",
  "repo-source/config.json",
  "repo-source/index.html",
  "repo-source/assets/RepositoryIcon-1024.png",
  "repo-source/assets/CydiaIcon.png",
  "repo-source/assets/CydiaIcon@2x.png",
  "repo-source/assets/CydiaIcon@3x.png",
  "repo/index.html",
  "repo/Release",
  "repo/Packages",
  "repo/Packages.bz2",
  "repo/Packages.gz",
  "repo/Packages.xz",
  "repo/CydiaIcon.png",
  "repo/CydiaIcon@2x.png",
  "repo/CydiaIcon@3x.png",
  "repo/assets/packages/org.hoshitsugi.iosnfcfcardemulation.png",
  "repo/assets/packages/org.hoshitsugi.iosdegakuseisyo.png",
  "repo/depictions/org.hoshitsugi.iosnfcfcardemulation.json",
  "repo/depictions/org.hoshitsugi.iosdegakuseisyo.json",
  "repo/pool/org.hoshitsugi.iosnfcfcardemulation",
  "repo/pool/org.hoshitsugi.iosdegakuseisyo",
  "README.md",
  "LICENSE",
  "assets/favicon.svg",
  "assets/css/home.css",
  "assets/css/base.css",
  "assets/css/layout.css",
  "assets/css/motion.css",
  "assets/js/home.js",
  "assets/js/home-i18n.js",
  "assets/js/home-scene.js",
  "assets/js/main.js",
  "assets/js/i18n.js",
  "assets/js/motion.js",
  "assets/js/scene.js",
  "assets/js/scene/chamber.js",
  "assets/js/scene/device-models.js",
  "assets/js/scene/primitives.js",
  "assets/js/scene/signal-system.js",
  "assets/js/scene/timeline.js",
  "assets/vendor/three/three.module.min.js",
  "assets/vendor/three/three.core.min.js",
  "assets/vendor/three/LICENSE",
  "scripts/build-apt-repository.py",
  "scripts/download-latest-releases.py",
  "scripts/test-apt-repository.py",
  "scripts/verify-apt-repository.py"
];

for (const file of requiredFiles) {
  try {
    await access(path.join(root, file));
  } catch {
    failures.push(`Missing required file: ${file}`);
  }
}

const repositoryConfig = JSON.parse(await readFile(path.join(root, "repo-source/config.json"), "utf8"));
const repository = repositoryConfig.repository;
const repositoryPackages = repositoryConfig.packages;
check(repository && typeof repository === "object", "APT repository configuration is missing repository metadata.");
check(repository?.baseUrl === "https://hoshitsugi.github.io/repo", "APT repository base URL must match the GitHub Pages path.");
check(Array.isArray(repository?.architectures) && repository.architectures.includes("iphoneos-arm64"), "APT repository must include iphoneos-arm64.");
check(Array.isArray(repositoryPackages) && repositoryPackages.length === 2, "APT repository must define the app and backend packages.");
if (Array.isArray(repositoryPackages)) {
  const packageIds = repositoryPackages.map((entry) => entry.id);
  check(new Set(packageIds).size === packageIds.length, "APT repository package ids must be unique.");
  check(packageIds.includes("org.hoshitsugi.iosnfcfcardemulation"), "APT repository is missing the backend package.");
  check(packageIds.includes("org.hoshitsugi.iosdegakuseisyo"), "APT repository is missing the app package.");
  for (const entry of repositoryPackages) {
    check(/^[^/]+\/[^/]+$/.test(entry.releaseRepository ?? ""), `APT package ${entry.id ?? "unknown"} has an invalid releaseRepository.`);
    check(/^https:\/\//.test(entry.projectUrl ?? ""), `APT package ${entry.id ?? "unknown"} needs an HTTPS projectUrl.`);
    check(/^https:\/\//.test(entry.sourceUrl ?? ""), `APT package ${entry.id ?? "unknown"} needs an HTTPS sourceUrl.`);
    check(Array.isArray(entry.compatibility) && entry.compatibility.length > 0, `APT package ${entry.id ?? "unknown"} has no compatibility rows.`);
    try {
      const poolFiles = await readdir(path.join(root, "repo/pool", entry.id));
      check(poolFiles.some((file) => file.endsWith(".deb")), `APT package ${entry.id ?? "unknown"} has no generated .deb asset.`);
    } catch {
      failures.push(`APT package ${entry.id ?? "unknown"} has no generated pool directory.`);
    }
  }
}

async function checkPage({ file, translations, sectionIds }) {
  const absolutePath = path.join(root, file);
  const html = await readFile(absolutePath, "utf8");
  const pageLabel = file === "index.html" ? "home" : file;

  const localReferences = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((reference) => !reference.startsWith("#") && !/^[a-z][a-z0-9+.-]*:/i.test(reference));

  for (const reference of localReferences) {
    const cleanReference = reference.split(/[?#]/, 1)[0];
    const target = cleanReference.startsWith("/")
      ? path.join(root, cleanReference.slice(1))
      : path.resolve(path.dirname(absolutePath), cleanReference);
    try {
      await access(target);
    } catch {
      failures.push(`${pageLabel} has a broken local reference: ${reference}`);
    }
  }

  const languageKeys = Object.fromEntries(
    Object.entries(translations).map(([language, copy]) => [language, new Set(Object.keys(copy))])
  );
  const allKeys = new Set(Object.values(translations).flatMap((copy) => Object.keys(copy)));

  for (const [language, keys] of Object.entries(languageKeys)) {
    const missing = [...allKeys].filter((key) => !keys.has(key));
    check(missing.length === 0, `${pageLabel}: ${language} is missing translation keys: ${missing.join(", ")}`);
  }

  const markupFallbacks = [...html.matchAll(/<([a-z][\w-]*)\b[^>]*\bdata-i18n="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/gi)];
  const markupKeys = markupFallbacks.map((match) => match[2]);

  for (const key of new Set(markupKeys)) {
    for (const language of Object.keys(translations)) {
      check(typeof translations[language][key] === "string", `${pageLabel}: ${language} has no value for data-i18n key ${key}.`);
    }
  }

  for (const [, , key, fallbackMarkup] of markupFallbacks) {
    const fallback = normalizeMarkupText(fallbackMarkup);
    check(
      fallback === translations.en[key],
      `${pageLabel}: English fallback differs from translations.en["${key}"]: "${fallback}"`
    );
  }

  const ariaFallbacks = [...html.matchAll(/<[^>]+\bdata-i18n-aria-label="([^"]+)"[^>]*>/gi)];
  for (const [tag, key] of ariaFallbacks) {
    for (const language of Object.keys(translations)) {
      check(typeof translations[language][key] === "string", `${pageLabel}: ${language} has no ARIA translation for ${key}.`);
    }
    const fallback = tag.match(/\saria-label="([^"]*)"/i)?.[1] ?? "";
    check(fallback === translations.en[key], `${pageLabel}: ARIA fallback differs from translations.en["${key}"].`);
  }

  const titleFallback = normalizeMarkupText(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const descriptionFallback = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] ?? "";
  const ogTitleFallback = html.match(/<meta\s+property="og:title"\s+content="([^"]*)"/i)?.[1] ?? "";
  const ogDescriptionFallback = html.match(/<meta\s+property="og:description"\s+content="([^"]*)"/i)?.[1] ?? "";
  check(titleFallback === translations.en["meta.title"], `${pageLabel}: title fallback differs from the English locale.`);
  check(descriptionFallback === translations.en["meta.description"], `${pageLabel}: meta description differs from the English locale.`);
  check(ogTitleFallback === translations.en["meta.title"], `${pageLabel}: Open Graph title differs from the English locale.`);
  check(ogDescriptionFallback === translations.en["meta.description"], `${pageLabel}: Open Graph description differs from the English locale.`);

  check((html.match(/<h1(?:\s|>)/g) || []).length === 1, `${pageLabel} must contain exactly one h1.`);
  for (const sectionId of sectionIds) {
    check(html.includes(`id="${sectionId}"`), `${pageLabel} is missing section id ${sectionId}.`);
  }

  const runtimeAssetTags = [...html.matchAll(/<(?:script|link)\b[^>]*>/gi)].map((match) => match[0]);
  const hasRemoteRuntimeAsset = runtimeAssetTags.some((tag) => (
    /<script\b/i.test(tag) && /\bsrc="https?:/i.test(tag)
  ) || (
    /<link\b/i.test(tag) && /\brel="stylesheet"/i.test(tag) && /\bhref="https?:/i.test(tag)
  ));
  check(!hasRemoteRuntimeAsset, `${pageLabel}: runtime scripts and styles must not use a CDN.`);
  check(!/<a[^>]+target="_blank"(?![^>]+rel="[^"]*noopener)/i.test(html), `${pageLabel}: target=_blank link lacks rel=noopener.`);

  return { html, markupCount: markupKeys.length, ariaCount: ariaFallbacks.length };
}

const home = await checkPage({
  file: "index.html",
  translations: homeTranslations,
  sectionIds: ["main", "top", "about", "projects"]
});
const project = await checkPage({
  file: "projects/ios-nfcf/index.html",
  translations: projectTranslations,
  sectionIds: ["main", "top", "project", "tested", "setup", "limits"]
});

check(home.html.includes('href="/projects/ios-nfcf/"'), "Home page must link to the NFC-F project page.");
check(project.html.includes("data-language-home"), "Project page must provide a language-preserving home link.");
check(
  !/99\s*バイト|99\s*bytes|iPhone 8|16\.0\.2|ElleKit|Service Code|iosnfcfctl/.test(home.html + Object.values(homeTranslations.ja).join("\n") + Object.values(homeTranslations.en).join("\n")),
  "Implementation details must stay on the project page, not the Hoshitsugi home page."
);

const localeText = {
  ja: [...Object.values(homeTranslations.ja), ...Object.values(projectTranslations.ja)].join("\n"),
  en: [...Object.values(homeTranslations.en), ...Object.values(projectTranslations.en)].join("\n")
};
const terminologyRules = [
  ["ja", /コンポーネント|クライアント|基盤|NFC-Fタグ|ROOTLESS TWEAK|エミュレーション情報|エミュレーション用データ|保存した項目|検証用プロファイル|(?<!NFC-F )Type 3 Tag/, "Use the established app, backend, card, profile, and NFC-F Type 3 Tag terms."],
  ["ja", /CORE NFC|\bNFCD\b|NFC routing/, "Use the official spellings Core NFC, nfcd, and NFCルーティング."],
  ["ja", /平文JSON|実装済み|未実装|導入/, "Use 暗号化なしのJSON, 対応／未対応, and インストール."],
  ["en", /\bcomponents?\b|\btwo-part\b|NFC-F tags|ROOTLESS TWEAK|Test profile|saved profile|Plain JSON|Read only|configuration|(?<!NFC-F )Type 3 Tag/, "Use the concrete app/backend/card terms and established technical spelling."]
];
for (const [language, pattern, message] of terminologyRules) {
  check(!pattern.test(localeText[language]), `${language} terminology audit matched ${pattern}. ${message}`);
}

const authoredFiles = [
  "index.html",
  "projects/ios-nfcf/index.html",
  "README.md",
  "assets/css/home.css",
  "assets/css/base.css",
  "assets/css/layout.css",
  "assets/css/motion.css",
  "assets/js/home.js",
  "assets/js/home-i18n.js",
  "assets/js/home-scene.js",
  "assets/js/i18n.js",
  "assets/js/motion.js",
  "assets/js/scene.js",
  "assets/js/scene/chamber.js",
  "assets/js/scene/device-models.js",
  "assets/js/scene/primitives.js",
  "assets/js/scene/signal-system.js",
  "assets/js/scene/timeline.js",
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
  console.log(
    `Site check passed: 2 pages, ${home.markupCount + project.markupCount} translated elements, `
    + `${home.ariaCount + project.ariaCount} translated labels, ${requiredFiles.length} required files.`
  );
}
