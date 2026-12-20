/*
 * 【MODIFIED】File purpose: central i18n configuration for the static Wisteria landing site.
 * Main functions: declares supported locales, aliases, shared navigation/footer structure, and compatibility routes.
 * Latest modification purpose: group all three products, help and policy links without changing existing routes.
 */
(function () {
  window.WISTERIA_I18N_CONFIG = {
    storageKey: "wisteria-language",
    manualStorageKey: "wisteria-language-manual",
    defaultLocale: "en",
    // Enable these otherwise-pending locales only on the payment return page.
    pageLocales: {
      "payment-success": ["ja", "es"],
      "payment-success.html": ["ja", "es"],
    },
    locales: [
      {
        code: "en",
        label: "English",
        htmlLang: "en",
        pathPrefix: "",
      },
      {
        code: "zh-Hans",
        label: "简体中文",
        htmlLang: "zh-Hans",
        pathPrefix: "/zh-Hans",
      },
      {
        code: "ja",
        label: "日本語",
        htmlLang: "ja",
        pathPrefix: "/ja",
        pending: true,
      },
      {
        code: "ko",
        label: "한국어",
        htmlLang: "ko",
        pathPrefix: "/ko",
        pending: true,
      },
      {
        code: "de",
        label: "Deutsch",
        htmlLang: "de",
        pathPrefix: "/de",
        pending: true,
      },
      {
        code: "es",
        label: "Español",
        htmlLang: "es",
        pathPrefix: "/es",
        pending: true,
      },
    ],
    aliases: {
      "zh": "zh-Hans",
      "zh-cn": "zh-Hans",
      "zh-hans": "zh-Hans",
      "zh-hk": "zh-Hans",
      "zh-tw": "zh-Hans",
    },
    sharedLayout: {
      brand: "Wisteria Software",
      nav: [
        { href: "outlinesave.html", label: "OutlineSave" },
        { href: "demo.html", label: "Demo", i18nKey: "demo", zhHref: "/democn" },
        { href: "outline-pro.html#pricing", label: "Pricing", i18nKey: "pricing.html" },
        { href: "https://blog.wisteriasoftware.uk/Product-Docs/en/how-to-organize-long-chatgpt-conversations-with-outlinesave/", label: "Guides", i18nKey: "guide", zhHref: "https://blog.wisteriasoftware.uk/Outline/outline/getting-started/" },
        { href: "support.html", label: "Support" },
      ],
      pageNav: {
        "inbox.html": [
          { href: "#search-demo", label: "Search demo", i18nKey: "inbox-search" },
          { href: "#outlinesave", label: "Import chats", i18nKey: "inbox-import" },
          { href: "#install", label: "Installation", i18nKey: "inbox-install" },
          { href: "#faq", label: "FAQ", i18nKey: "inbox-faq" },
          { href: "support.html#contact", label: "Contact support", i18nKey: "inbox-contact" },
        ],
      },
      footerGroups: [
        { id: "products", label: "Products" },
        { id: "support", label: "Help & Support" },
        { id: "legal", label: "Legal & Policies" },
      ],
      footer: [
        { group: "products", href: "outlinesave.html", label: "OutlineSave" },
        { group: "products", href: "englishflow/", label: "EnglishFlow" },
        { group: "products", href: "inbox.html", label: "Inbox" },
        { group: "support", href: "support.html#help-guides", label: "Help & Guides", i18nKey: "support-help-guides" },
        { group: "support", href: "support.html#contact", label: "Contact Support", i18nKey: "support-contact" },
        { group: "legal", href: "privacy.html", label: "Privacy Policy" },
        { group: "legal", href: "englishflow-privacy.html", label: "EnglishFlow Privacy" },
        { group: "legal", href: "terms.html", label: "Terms of Service" },
        { group: "legal", href: "refund.html", label: "Refund Policy" },
      ],
      company: {
        year: 2026,
        legalName: "Wisteria Software Ltd.",
        number: "16965144",
        email: "support@wisteriasoftware.uk",
      },
    },
    // 【MODIFIED】Legacy path pages are compatibility-only; the official first-stage language model is query/runtime.
    legacyPathPrefixes: ["/zh-Hans"],
  };

})();
