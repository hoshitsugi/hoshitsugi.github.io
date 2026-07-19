export const translations = {
  en: {
    "meta.title": "Hoshitsugi | NFC-F on iOS",
    "meta.description": "Hoshitsugi develops an NFC-F emulation backend and companion student ID app for rootless jailbroken iPhones.",
    "a11y.skip": "Skip to content",
    "nav.stack": "Stack",
    "nav.tested": "Tested",
    "nav.limits": "Limits",
    "nav.github": "GitHub",
    "hero.kicker": "HOSHITSUGI / CURRENT WORK",
    "hero.title": "NFC-F on a jailbroken iPhone.",
    "hero.lead": "A rootless backend runs inside nfcd. Its companion app reads unencrypted Type 3 Tag blocks and passes them across a fixed profile boundary.",
    "hero.primary": "Trace the handoff",
    "hero.secondary": "Read the limits",
    "hero.tested.label": "TESTED",
    "hero.tested.value": "IPHONE 8 · IOS 16.0.2 · ROOTLESS",
    "hero.scroll": "SCROLL TO TRACE THE SIGNAL",
    "signal.kicker": "01 / SIGNAL PATH",
    "signal.title": "The app hands a 99-byte profile to the backend.",
    "signal.body": "The two repositories have separate jobs. Data crosses the boundary in one fixed binary record, then a command-line client starts emulation.",
    "pipe.card": "PERMITTED CARD",
    "pipe.app": "APP",
    "pipe.profile": "PROFILE / 99 B",
    "pipe.control": "CONTROL",
    "pipe.backend": "BACKEND",
    "pipe.reader": "NFC-F READER",
    "signal.read.label": "READ",
    "signal.read.body": "Unencrypted Type 3 Tag blocks",
    "signal.handoff.label": "HANDOFF",
    "signal.handoff.body": "System Code, Service Code, IDm, six trailing PMm bytes and 1–4 blocks",
    "signal.present.label": "PRESENT",
    "signal.present.body": "Request Response and Read Without Encryption",
    "projects.kicker": "02 / TWO REPOSITORIES",
    "projects.title": "Each repository owns one side of the boundary.",
    "backend.kicker": "BACKEND / ROOTLESS TWEAK",
    "backend.summary": "The part that talks to the reader. It runs inside nfcd, configures Device Host routing, answers supported NFC-F commands and restores the previous route when stopped.",
    "app.kicker": "APP / CORE NFC CLIENT",
    "app.summary": "The part you operate. It scans an NFC-F student ID, stores the readable blocks, selects a saved profile and asks the backend to start or stop.",
    "project.source": "Open repository",
    "fact.runtime": "Runtime",
    "fact.interface": "Interface",
    "fact.mode": "Mode",
    "fact.profile": "Profile",
    "fact.reader": "Reader",
    "fact.storage": "Storage",
    "fact.blocks": "Blocks",
    "fact.export": "Export",
    "backend.mode": "Read only",
    "app.storage": "Keychain-backed",
    "app.export": "Plain JSON",
    "tested.kicker": "03 / TESTED ENVIRONMENT",
    "tested.title": "This is the setup tested from scan to reader.",
    "tested.body": "iPhone 8 on iOS 16.0.2, using a rootless jailbreak and ElleKit 1.1.3 or later. That is the extent of the current hardware claim.",
    "tested.device": "Device",
    "tested.jailbreak": "Jailbreak",
    "tested.dependency": "Dependency",
    "tested.card": "App test card",
    "tested.blocks": "blocks 0–3",
    "tested.caveat": "Other iPhone models and iOS versions are untested. They are not blocked in code, but they are not guaranteed to work.",
    "setup.kicker": "04 / SETUP ORDER",
    "setup.title": "Backend first. App second.",
    "setup.body": "Build notes are kept in each repository. Install the resulting packages in this order.",
    "setup.step1.title": "Install the backend",
    "setup.step1.body": "Build and install org.hoshitsugi.iosnfcfcardemulation, then confirm iosnfcfctl is available.",
    "setup.step2.title": "Install the app",
    "setup.step2.body": "Build IOSDeGakuseisyo after the backend is in place.",
    "setup.step3.title": "Scan a permitted card",
    "setup.step3.body": "Only use a card you own or have permission to test.",
    "setup.step4.title": "Start the saved profile",
    "setup.step4.body": "Select it in the app. Stop emulation when the test is finished.",
    "setup.note.label": "WHY JAILBREAK",
    "setup.note.body": "The backend injects into nfcd and changes NFC routing. A normal App Store or AltStore install cannot provide that access.",
    "limits.kicker": "05 / BOUNDARIES",
    "limits.title": "Read-only, single-service emulation.",
    "limits.supported.title": "Implemented",
    "limits.supported.body": "Request Response, Read Without Encryption, and two- or three-byte block-list elements.",
    "limits.missing.title": "Not implemented",
    "limits.missing.body": "Writes, multiple services, encrypted services and mutual authentication.",
    "limits.data.title": "Stored data",
    "limits.data.body": "On-device card data uses a Keychain-backed key. Exported JSON backups are not encrypted.",
    "limits.profile.title": "Profile scope",
    "limits.profile.body": "The backend accepts a System Code, Service Code, IDm, six trailing PMm bytes and one to four blocks. The app has been tested with FE00 / 1A8B / blocks 0–3.",
    "closing.kicker": "SOURCE / APACHE-2.0",
    "closing.title": "Read the code before you install it.",
    "closing.body": "Both repositories are public. Their READMEs contain the build commands, protocol details and tested setup.",
    "footer.note": "Independent open-source work. Not affiliated with Apple, any school or any card issuer."
  },
  ja: {
    "meta.title": "Hoshitsugi | iOS向けNFC-Fプロジェクト",
    "meta.description": "rootless脱獄済みiPhone向けのNFC-Fエミュレーション基盤と学生証アプリを開発しています。",
    "a11y.skip": "本文へ移動",
    "nav.stack": "構成",
    "nav.tested": "検証環境",
    "nav.limits": "制約",
    "nav.github": "GitHub",
    "hero.kicker": "HOSHITSUGI / 現在の開発",
    "hero.title": "脱獄iPhoneでNFC-Fをエミュレート。",
    "hero.lead": "rootlessバックエンドがnfcd内で動作します。専用アプリで暗号化されていないType 3 Tagのブロックを読み、固定長のプロファイルとして渡します。",
    "hero.primary": "受け渡しを見る",
    "hero.secondary": "制約を確認",
    "hero.tested.label": "検証済み",
    "hero.tested.value": "IPHONE 8 · IOS 16.0.2 · ROOTLESS",
    "hero.scroll": "信号の流れをたどる",
    "signal.kicker": "01 / 信号経路",
    "signal.title": "アプリからバックエンドへ、99バイトを渡す。",
    "signal.body": "2つのリポジトリは役割を分けています。固定長のバイナリを境界にしてデータを渡し、コマンドラインクライアントからエミュレーションを開始します。",
    "pipe.card": "許可を得たカード",
    "pipe.app": "アプリ",
    "pipe.profile": "プロファイル / 99 B",
    "pipe.control": "制御",
    "pipe.backend": "バックエンド",
    "pipe.reader": "NFC-Fリーダー",
    "signal.read.label": "読み取り",
    "signal.read.body": "暗号化されていないType 3 Tagブロック",
    "signal.handoff.label": "受け渡し",
    "signal.handoff.body": "System Code、Service Code、IDm、PMmの末尾6バイト、1〜4ブロック",
    "signal.present.label": "提示",
    "signal.present.body": "Request ResponseとRead Without Encryption",
    "projects.kicker": "02 / 2つのリポジトリ",
    "projects.title": "読み取りと提示は、別々のリポジトリが担う。",
    "backend.kicker": "バックエンド / ROOTLESS TWEAK",
    "backend.summary": "リーダーと通信する側です。nfcd内で動作し、Device Host routingを設定して対応するNFC-Fコマンドに応答します。停止時には元のroutingへ戻します。",
    "app.kicker": "アプリ / CORE NFCクライアント",
    "app.summary": "利用者が操作する側です。NFC-F学生証を読み、取得できるブロックを保存します。保存したプロファイルを選び、バックエンドの開始と停止を行います。",
    "project.source": "リポジトリを開く",
    "fact.runtime": "実行先",
    "fact.interface": "操作",
    "fact.mode": "モード",
    "fact.profile": "プロファイル",
    "fact.reader": "読み取り",
    "fact.storage": "端末内保存",
    "fact.blocks": "ブロック数",
    "fact.export": "書き出し",
    "backend.mode": "読み取り専用",
    "app.storage": "Keychainの鍵で暗号化",
    "app.export": "平文JSON",
    "tested.kicker": "03 / 検証済み環境",
    "tested.title": "実機で確認したのは、この構成です。",
    "tested.body": "iPhone 8、iOS 16.0.2、rootless脱獄、ElleKit 1.1.3以降の組み合わせです。現時点で実機確認できている範囲はここまでです。",
    "tested.device": "端末",
    "tested.jailbreak": "脱獄",
    "tested.dependency": "依存",
    "tested.card": "アプリの試験カード",
    "tested.blocks": "ブロック0〜3",
    "tested.caveat": "コード上で機種をホワイトリスト指定しているわけではありません。ただし、ほかのiPhoneとiOSは未検証で、動作保証はありません。",
    "setup.kicker": "04 / 導入順序",
    "setup.title": "バックエンドを先に。その後アプリを入れる。",
    "setup.body": "ビルド手順は各リポジトリにあります。生成したパッケージを次の順序で導入します。",
    "setup.step1.title": "バックエンドを入れる",
    "setup.step1.body": "org.hoshitsugi.iosnfcfcardemulationをビルドして導入し、iosnfcfctlが使えることを確認します。",
    "setup.step2.title": "アプリを入れる",
    "setup.step2.body": "バックエンドの導入後にIOSDeGakuseisyoをビルドします。",
    "setup.step3.title": "許可を得たカードを読む",
    "setup.step3.body": "自分が所有するカードか、試験の許可を得たカードだけを使用してください。",
    "setup.step4.title": "保存したプロファイルを開始する",
    "setup.step4.body": "アプリで選択して開始します。試験が終わったら停止します。",
    "setup.note.label": "脱獄が必要な理由",
    "setup.note.body": "バックエンドはnfcdへ注入し、NFC routingを変更します。通常のApp StoreアプリやAltStoreアプリには、この権限がありません。",
    "limits.kicker": "05 / 対応範囲",
    "limits.title": "読み取り専用、1サービス構成。",
    "limits.supported.title": "実装済み",
    "limits.supported.body": "Request Response、Read Without Encryption、2バイト形式と3バイト形式のblock list element。",
    "limits.missing.title": "未実装",
    "limits.missing.body": "書き込み、複数サービス、暗号化サービス、相互認証。",
    "limits.data.title": "保存データ",
    "limits.data.body": "端末内のカードデータはKeychainの鍵で暗号化します。書き出したJSONバックアップは暗号化されません。",
    "limits.profile.title": "プロファイルの範囲",
    "limits.profile.body": "バックエンドはSystem Code、Service Code、IDm、PMmの末尾6バイト、1〜4ブロックを受け取ります。アプリで検証した構成はFE00 / 1A8B / ブロック0〜3です。",
    "closing.kicker": "ソース / APACHE-2.0",
    "closing.title": "導入前に、まずコードを読んでください。",
    "closing.body": "どちらのリポジトリも公開しています。ビルドコマンド、プロトコルの詳細、検証済み環境は各READMEにあります。",
    "footer.note": "独立したオープンソース開発です。Apple、学校、カード発行元とは関係ありません。"
  }
};

const supportedLanguages = new Set(Object.keys(translations));

function preferredLanguage() {
  const query = new URLSearchParams(window.location.search).get("lang");
  if (supportedLanguages.has(query)) return query;

  try {
    const stored = window.localStorage.getItem("hoshitsugi-language");
    if (supportedLanguages.has(stored)) return stored;
  } catch {
    // Storage can be unavailable in private browsing or hardened contexts.
  }

  return navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en";
}

function updateMetadata(language) {
  const copy = translations[language];
  document.title = copy["meta.title"];
  document.querySelector('meta[name="description"]')?.setAttribute("content", copy["meta.description"]);
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", copy["meta.title"]);
  document.querySelector('meta[property="og:description"]')?.setAttribute("content", copy["meta.description"]);
}

export function applyLanguage(language, { persist = false, updateUrl = false } = {}) {
  const nextLanguage = supportedLanguages.has(language) ? language : "en";
  const copy = translations[nextLanguage];

  document.documentElement.lang = nextLanguage;
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const value = copy[element.dataset.i18n];
    if (typeof value === "string") element.textContent = value;
  });

  const switcher = document.querySelector("[data-language-switch]");
  const label = document.querySelector("[data-language-label]");
  if (switcher && label) {
    const toJapanese = nextLanguage === "en";
    label.textContent = toJapanese ? "JP" : "EN";
    switcher.setAttribute("aria-label", toJapanese ? "日本語に切り替える" : "Switch to English");
  }

  updateMetadata(nextLanguage);

  if (persist) {
    try {
      window.localStorage.setItem("hoshitsugi-language", nextLanguage);
    } catch {
      // Language still applies for the current page when storage is blocked.
    }
  }

  if (updateUrl) {
    const url = new URL(window.location.href);
    if (nextLanguage === "ja") url.searchParams.set("lang", "ja");
    else url.searchParams.delete("lang");
    window.history.replaceState({}, "", url);
  }

  document.dispatchEvent(new CustomEvent("site:languagechange", { detail: { language: nextLanguage } }));
  return nextLanguage;
}

export function initI18n() {
  let currentLanguage = applyLanguage(preferredLanguage());
  const switcher = document.querySelector("[data-language-switch]");

  switcher?.addEventListener("click", () => {
    currentLanguage = applyLanguage(currentLanguage === "en" ? "ja" : "en", {
      persist: true,
      updateUrl: true
    });
  });

  if (switcher) switcher.disabled = false;

  return () => currentLanguage;
}
