export const translations = {
  en: {
    "meta.title": "NFC-F on iOS | Hoshitsugi",
    "meta.description": "An open-source iOS project combining an app and an nfcd backend to provide limited, read-only NFC-F Type 3 Tag emulation on a jailbroken iPhone.",
    "a11y.skip": "Skip to content",
    "a11y.home": "Hoshitsugi home",
    "a11y.primaryNav": "Primary navigation",
    "nav.project": "Overview",
    "nav.tested": "Verified setup",
    "nav.limits": "Limits",
    "nav.github": "GitHub",
    "hero.kicker": "HOSHITSUGI / PROJECT 001",
    "hero.title": "NFC-F on iOS.",
    "hero.lead": "An open-source implementation that combines an iOS app with a backend inside nfcd to provide limited, read-only NFC-F Type 3 Tag emulation on a jailbroken iPhone.",
    "hero.primary": "See how it works",
    "hero.secondary": "See the verified setup",
    "hero.project.label": "CAPABILITY",
    "hero.project.value": "NFC-F Type 3 Tag emulation",
    "hero.scroll": "SCROLL TO EXPLORE",
    "signal.kicker": "01 / OVERVIEW",
    "signal.title": "Make a jailbroken iPhone respond as an NFC-F Type 3 Tag.",
    "signal.body": "Core NFC can read supported NFC-F cards, but public iOS APIs do not let third-party apps emulate arbitrary NFC-F cards. This project combines an app that reads and stores cards with a rootless backend running inside nfcd to provide NFC-F Type 3 Tag emulation.",
    "pipe.card": "Permitted card",
    "pipe.core": "Read with Core NFC",
    "pipe.app": "Save card in app",
    "pipe.profile": "Build profile",
    "pipe.control": "Start / stop",
    "pipe.backend": "Backend in nfcd",
    "pipe.reader": "Respond to reader",
    "signal.read.label": "INPUT",
    "signal.read.body": "Unencrypted NFC-F Type 3 Tag blocks available through Core NFC",
    "signal.handoff.label": "HANDOFF",
    "signal.handoff.body": "The app encodes identifiers and 1–4 blocks as a 99-byte profile record",
    "signal.present.label": "OUTPUT",
    "signal.present.body": "The backend responds to Request Response and Read Without Encryption",
    "projects.kicker": "02 / SYSTEM",
    "projects.title": "The system consists of an app and a backend.",
    "backend.kicker": "BACKEND / nfcd",
    "backend.summary": "iOSNFCFCardEmulation is the backend that responds to NFC-F readers. It runs inside nfcd and provides limited, read-only NFC-F Type 3 Tag emulation. It does not read cards or include a user interface.",
    "app.kicker": "APP / Core NFC",
    "app.summary": "IOSDeGakuseisyo is the student ID app for this system. It reads unencrypted blocks from a card you own or are permitted to use, saves the card, and tells the backend when to start or stop emulation.",
    "project.source": "View repository",
    "fact.runtime": "Runtime",
    "fact.interface": "Interface",
    "fact.mode": "Mode",
    "fact.profile": "Profile record",
    "fact.profileSize": "99 bytes",
    "fact.reader": "Reader",
    "fact.storage": "Storage",
    "fact.blocks": "Blocks",
    "fact.export": "Backup",
    "backend.mode": "Read-only",
    "app.storage": "Keychain-backed encryption",
    "app.export": "Unencrypted JSON",
    "tested.kicker": "03 / VERIFIED SETUP",
    "tested.title": "Verified with one physical-device setup.",
    "tested.body": "The full path, from reading a card in the app to answering an NFC-F reader, has been confirmed with the following setup.",
    "tested.device": "Device",
    "tested.jailbreak": "Jailbreak",
    "tested.dependency": "Required package",
    "tested.card": "Card",
    "tested.blocks": "blocks 0–3",
    "tested.caveat": "Other setups are untested. The code does not restrict the device model or iOS version, but operation is not guaranteed.",
    "setup.kicker": "04 / INSTALLATION",
    "setup.title": "A rootless jailbreak is required.",
    "setup.body": "This system cannot run as a standard iOS app alone. Add the Hoshitsugi repository to Sileo, then install the backend and app in that order.",
    "setup.source.action": "Add to Sileo",
    "setup.step1.title": "Prepare the device",
    "setup.step1.body": "Use a rootless jailbreak and install ElleKit 1.1.3 or later.",
    "setup.step2.title": "Add the repository",
    "setup.step2.body": "Open the link above or enter the repository URL in Sileo.",
    "setup.step3.title": "Install both packages",
    "setup.step3.body": "Install iOS NFC-F Card Emulation first, then install IOSDeGakuseisyo.",
    "setup.step4.title": "Start emulation",
    "setup.step4.body": "Read a card you own or are permitted to use, select the saved card, and start emulation.",
    "setup.note.label": "WHY JAILBREAK",
    "setup.note.body": "Public iOS APIs do not allow arbitrary NFC-F card emulation. The backend injects into nfcd and changes NFC routing, which cannot be done by a standard App Store or AltStore app alone.",
    "limits.kicker": "05 / CURRENT LIMITS",
    "limits.title": "Currently limited to read-only emulation.",
    "limits.supported.title": "Supported",
    "limits.supported.body": "Request Response, Read Without Encryption, one service, and one to four data blocks.",
    "limits.missing.title": "Not supported",
    "limits.missing.body": "Writes, multiple services, encrypted services, and mutual authentication.",
    "limits.data.title": "Stored data",
    "limits.data.body": "On-device card data uses a Keychain-backed key. Exported JSON backups are not encrypted.",
    "limits.profile.title": "Not a complete card copy",
    "limits.profile.body": "Only unencrypted data available through Core NFC is used. Protected services and authentication data are neither copied nor emulated.",
    "closing.kicker": "SOURCE / APACHE-2.0",
    "closing.title": "Build it yourself.",
    "closing.body": "Source code for the app and backend is public. Each repository documents its requirements, build commands, protocol details, and verified setup.",
    "footer.note": "Not affiliated with Apple, any school, or any card issuer."
  },
  ja: {
    "meta.title": "NFC-F on iOS | Hoshitsugi",
    "meta.description": "iOSアプリとnfcd内のバックエンドを組み合わせ、脱獄iPhoneで読み取り専用のNFC-F Type 3 Tagエミュレーションを行うオープンソースプロジェクトです。",
    "a11y.skip": "本文へ移動",
    "a11y.home": "Hoshitsugiホーム",
    "a11y.primaryNav": "メインナビゲーション",
    "nav.project": "概要",
    "nav.tested": "検証環境",
    "nav.limits": "制約",
    "nav.github": "GitHub",
    "hero.kicker": "HOSHITSUGI / PROJECT 001",
    "hero.title": "NFC-F on iOS.",
    "hero.lead": "iOSアプリとnfcd内のバックエンドを組み合わせ、脱獄iPhoneで読み取り専用のNFC-F Type 3 Tagエミュレーションを行うオープンソース実装です。",
    "hero.primary": "仕組みを見る",
    "hero.secondary": "検証環境を見る",
    "hero.project.label": "対応機能",
    "hero.project.value": "NFC-F Type 3 Tagエミュレーション",
    "hero.scroll": "スクロールして詳細を見る",
    "signal.kicker": "01 / 概要",
    "signal.title": "脱獄iPhoneをNFC-F Type 3 Tagとして動かす。",
    "signal.body": "Core NFCでは対応するNFC-Fカードを読み取れますが、iOSの公開APIには、サードパーティ製アプリが任意のNFC-Fカードをエミュレートする機能がありません。このプロジェクトでは、カードを管理するアプリと、nfcd内で動くrootlessバックエンドを組み合わせてNFC-F Type 3 Tagエミュレーションを実現します。",
    "pipe.card": "使用権限のあるカード",
    "pipe.core": "Core NFCで読み取る",
    "pipe.app": "アプリに保存",
    "pipe.profile": "プロファイルを作成",
    "pipe.control": "開始・停止",
    "pipe.backend": "nfcd内のバックエンド",
    "pipe.reader": "リーダーへ応答",
    "signal.read.label": "入力",
    "signal.read.body": "Core NFCで読み取れる、暗号化されていないNFC-F Type 3 Tagのブロックを取得",
    "signal.handoff.label": "受け渡し",
    "signal.handoff.body": "識別情報と1〜4ブロックから、99バイトのプロファイルレコードを作成",
    "signal.present.label": "出力",
    "signal.present.body": "バックエンドがRequest ResponseとRead Without Encryptionに応答",
    "projects.kicker": "02 / 構成",
    "projects.title": "アプリとバックエンドで構成しています。",
    "backend.kicker": "バックエンド / nfcd",
    "backend.summary": "iOSNFCFCardEmulationは、NFC-Fリーダーに応答するバックエンドです。nfcd内で動作し、読み取り専用のNFC-F Type 3 Tagエミュレーションを提供します。カードの読み取り機能やUIは含みません。",
    "app.kicker": "アプリ / Core NFC",
    "app.summary": "IOSDeGakuseisyoは、このシステムの学生証向けアプリです。使用権限のあるカードから暗号化されていないブロックを読み取って保存し、エミュレーションの開始と停止をバックエンドへ指示します。",
    "project.source": "リポジトリを開く",
    "fact.runtime": "実行先",
    "fact.interface": "操作コマンド",
    "fact.mode": "モード",
    "fact.profile": "プロファイルレコード",
    "fact.profileSize": "99バイト",
    "fact.reader": "読み取りAPI",
    "fact.storage": "端末内保存",
    "fact.blocks": "ブロック数",
    "fact.export": "バックアップ",
    "backend.mode": "読み取り専用",
    "app.storage": "Keychainの鍵で暗号化",
    "app.export": "暗号化なしのJSON",
    "tested.kicker": "03 / 検証環境",
    "tested.title": "実機で動作を確認した環境。",
    "tested.body": "カードの読み取りからNFC-Fリーダーへの応答まで、次の環境で確認しています。",
    "tested.device": "端末",
    "tested.jailbreak": "脱獄",
    "tested.dependency": "依存パッケージ",
    "tested.card": "カード",
    "tested.blocks": "ブロック0〜3",
    "tested.caveat": "この環境以外は未検証です。実装では機種やiOSバージョンを制限していませんが、動作は保証できません。",
    "setup.kicker": "04 / インストール",
    "setup.title": "動作にはrootless脱獄が必要です。",
    "setup.body": "このシステムは、通常のiOSアプリ単体では動作しません。HoshitsugiリポジトリをSileoに追加し、バックエンド、アプリの順にインストールします。",
    "setup.source.action": "Sileoに追加",
    "setup.step1.title": "端末",
    "setup.step1.body": "rootless脱獄環境を用意し、ElleKit 1.1.3以降をインストールします。",
    "setup.step2.title": "リポジトリ",
    "setup.step2.body": "上のリンクを開くか、SileoでリポジトリURLを入力します。",
    "setup.step3.title": "パッケージ",
    "setup.step3.body": "iOS NFC-F Card Emulationを先に、その後IOSDeGakuseisyoをインストールします。",
    "setup.step4.title": "エミュレーション",
    "setup.step4.body": "使用権限のあるカードを読み取り、保存したカードを選んでエミュレーションを開始します。",
    "setup.note.label": "脱獄が必要な理由",
    "setup.note.body": "iOSの公開APIでは、任意のNFC-Fカードをエミュレートできません。バックエンドはnfcdに注入してNFCルーティングを変更するため、通常のApp StoreアプリやAltStoreアプリだけでは実現できません。",
    "limits.kicker": "05 / 制約",
    "limits.title": "現在は読み取り専用です。",
    "limits.supported.title": "対応",
    "limits.supported.body": "Request Response、Read Without Encryption、1サービス、1〜4ブロック。",
    "limits.missing.title": "未対応",
    "limits.missing.body": "書き込み、複数サービス、暗号化サービス、相互認証。",
    "limits.data.title": "保存データ",
    "limits.data.body": "端末内のカードデータはKeychainの鍵で暗号化します。書き出したJSONバックアップは暗号化されません。",
    "limits.profile.title": "カード全体の複製には対応していません",
    "limits.profile.body": "Core NFCで読み取れる暗号化されていないデータだけを使用します。保護されたサービスや認証情報は、取得もエミュレーションもしません。",
    "closing.kicker": "ソースコード / APACHE-2.0",
    "closing.title": "自分でビルドする。",
    "closing.body": "アプリとバックエンドのソースコードを公開しています。必要環境、ビルド手順、プロトコル、検証環境は各READMEで確認できます。",
    "footer.note": "Apple、学校、カード発行元とは関係ありません。"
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

  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    const value = copy[element.dataset.i18nAriaLabel];
    if (typeof value === "string") element.setAttribute("aria-label", value);
  });

  document.querySelectorAll("[data-language-home]").forEach((element) => {
    element.setAttribute("href", nextLanguage === "ja" ? "/?lang=ja" : "/");
  });

  const switcher = document.querySelector("[data-language-switch]");
  const label = document.querySelector("[data-language-label]");
  if (switcher && label) {
    const toJapanese = nextLanguage === "en";
    label.textContent = toJapanese ? "JP" : "EN";
    switcher.setAttribute("aria-label", toJapanese ? "日本語に切り替える (JP)" : "Switch to English (EN)");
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
