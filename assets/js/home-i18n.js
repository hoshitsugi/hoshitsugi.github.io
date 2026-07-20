export const homeTranslations = {
  en: {
    "meta.title": "Hoshitsugi | Independent Open Source",
    "meta.description": "Hoshitsugi is a GitHub organization for independently developed software released as open source.",
    "a11y.skip": "Skip to content",
    "a11y.home": "Hoshitsugi home",
    "a11y.primaryNav": "Primary navigation",
    "a11y.projectFacts": "Project characteristics",
    "nav.about": "About",
    "nav.projects": "Projects",
    "hero.kicker": "INDEPENDENT OPEN SOURCE",
    "hero.statement": "Build. Verify. Publish.",
    "hero.lead": "Current work makes a jailbroken iPhone act as an NFC-F card.",
    "hero.primary": "View projects",
    "hero.index.label": "PUBLIC PROJECTS",
    "hero.scroll": "SCROLL TO ENTER THE ORBIT",
    "about.kicker": "ABOUT HOSHITSUGI",
    "about.type": "OPEN SOURCE / SINCE 2026",
    "about.intro": "Hoshitsugi is a GitHub organization for publishing independently developed software as open source. It was created in 2026 and is currently run by one developer.",
    "about.current": "The first project includes a backend that makes a jailbroken iPhone act as an NFC-F Type 3 Tag and an iOS app that reads cards and starts or stops the backend.",
    "about.future": "Work will not be limited to FeliCa, NFC, or Apple platforms; software in other fields will also be released as open source.",
    "about.github": "Open GitHub",
    "projects.kicker": "PUBLIC PROJECTS",
    "projects.title": "Projects.",
    "projects.body": "Each project has its own page, repositories, requirements, and verified setup.",
    "project.status": "PUBLIC / v0.1.0",
    "project.kicker": "NFC-F / iOS",
    "project.body": "A student ID app and an nfcd backend for read-only NFC-F Type 3 Tag emulation on a jailbroken iPhone.",
    "project.fact1": "APP + BACKEND",
    "project.fact2": "READ-ONLY",
    "project.open": "Open project",
    "method.kicker": "WHAT GETS PUBLISHED",
    "method.title": "Code, build steps, verified setup.",
    "method.body": "Every public project links directly to its repository. Limits and untested environments are stated instead of being hidden.",
    "closing.kicker": "OPEN SOURCE / GITHUB",
    "closing.title": "See what Hoshitsugi is building.",
    "closing.action": "Visit GitHub",
    "footer.note": "Independently developed open-source software."
  },
  ja: {
    "meta.title": "Hoshitsugi | 個人開発のオープンソース",
    "meta.description": "Hoshitsugiは、個人で開発したソフトウェアをオープンソースとして公開するGitHub Organizationです。",
    "a11y.skip": "本文へ移動",
    "a11y.home": "Hoshitsugiホーム",
    "a11y.primaryNav": "メインナビゲーション",
    "a11y.projectFacts": "プロジェクトの特徴",
    "nav.about": "Hoshitsugiについて",
    "nav.projects": "プロジェクト",
    "hero.kicker": "INDEPENDENT OPEN SOURCE",
    "hero.statement": "つくる。確かめる。公開する。",
    "hero.lead": "現在は、脱獄したiPhoneをNFC-Fカードとして動かすソフトウェアを開発しています。",
    "hero.primary": "プロジェクトを見る",
    "hero.index.label": "公開プロジェクト",
    "hero.scroll": "スクロールして軌道へ",
    "about.kicker": "HOSHITSUGIについて",
    "about.type": "OPEN SOURCE / 2026–",
    "about.intro": "Hoshitsugiは、個人で開発したソフトウェアをオープンソースとして公開するGitHub Organizationです。2026年に作成し、現在は一人で運営しています。",
    "about.current": "最初のプロジェクトでは、脱獄したiPhoneをNFC-F Type 3 Tagとして動かすバックエンドと、カードの読み取りやバックエンドの起動・停止を行うiOSアプリを開発しています。",
    "about.future": "FeliCaやNFC、Apple製品に限らず、ほかの分野のソフトウェアも開発し、すべてオープンソースで公開します。",
    "about.github": "GitHubを開く",
    "projects.kicker": "公開プロジェクト",
    "projects.title": "Projects.",
    "projects.body": "各プロジェクトの詳細、リポジトリ、必要環境、検証結果は個別のページにまとめています。",
    "project.status": "公開中 / v0.1.0",
    "project.kicker": "NFC-F / iOS",
    "project.body": "学生証向けアプリとnfcd内のバックエンドを組み合わせ、脱獄iPhoneで読み取り専用のNFC-F Type 3 Tagエミュレーションを行います。",
    "project.fact1": "アプリ + バックエンド",
    "project.fact2": "読み取り専用",
    "project.open": "プロジェクトを開く",
    "method.kicker": "公開するもの",
    "method.title": "コード、ビルド手順、検証環境。",
    "method.body": "公開プロジェクトから各リポジトリへ直接移動できます。制約や未検証の環境も明記します。",
    "closing.kicker": "OPEN SOURCE / GITHUB",
    "closing.title": "Hoshitsugiの開発を見る。",
    "closing.action": "GitHubを開く",
    "footer.note": "個人開発のソフトウェアをオープンソースで公開しています。"
  }
};

function setMeta(name, value) {
  const selector = name.startsWith("og:") ? `meta[property="${name}"]` : `meta[name="${name}"]`;
  document.querySelector(selector)?.setAttribute("content", value);
}

function resolveLanguage() {
  const requested = new URLSearchParams(window.location.search).get("lang");
  if (requested === "ja" || requested === "en") return requested;
  return navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en";
}

export function initHomeI18n() {
  const switcher = document.querySelector("[data-language-switch]");
  let language = resolveLanguage();

  const apply = () => {
    const copy = homeTranslations[language];
    document.documentElement.lang = language;
    document.title = copy["meta.title"];
    setMeta("description", copy["meta.description"]);
    setMeta("og:title", copy["meta.title"]);
    setMeta("og:description", copy["meta.description"]);

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const value = copy[element.dataset.i18n];
      if (typeof value === "string") element.textContent = value;
    });

    document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
      const value = copy[element.dataset.i18nAriaLabel];
      if (typeof value === "string") element.setAttribute("aria-label", value);
    });

    document.querySelectorAll("[data-language-link]").forEach((element) => {
      const url = new URL(element.getAttribute("href"), window.location.origin);
      url.searchParams.set("lang", language);
      element.setAttribute("href", `${url.pathname}${url.search}${url.hash}`);
    });

    if (switcher) {
      const next = language === "ja" ? "en" : "ja";
      switcher.disabled = false;
      switcher.querySelector("[data-language-label]").textContent = next === "ja" ? "JP" : "EN";
      switcher.setAttribute("aria-label", language === "ja" ? "Switch to English (EN)" : "日本語に切り替える (JP)");
    }
  };

  switcher?.addEventListener("click", () => {
    language = language === "ja" ? "en" : "ja";
    const url = new URL(window.location.href);
    url.searchParams.set("lang", language);
    history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    apply();
  });

  apply();
  return () => language;
}
