/*
 * 【MODIFIED】File purpose: central i18n configuration for the static Wisteria landing site.
 * Main functions: declares supported locales, aliases, shared two-row tab navigation/footer structure, and static Chinese routes.
 * Latest modification purpose: replace dropdown submenus with two-row horizontal product & page tabs, full footer product list, X and Xiaohongshu social links, and /zh-Hans/ subpath routing.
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
    staticChinesePages: [
      "index.html",
      "outlinesave.html",
      "outline-pro.html",
      "inbox.html",
      "inbox-capture.html",
      "inbox-terms.html",
      "product.html",
      "support.html",
      "privacy.html",
      "englishflow-privacy.html",
      "terms.html",
      "refund.html",
    ],
    sharedLayout: {
      brand: "Wisteria Software",
      defaultProductId: "outlinesave",
      nav: [
        {
          id: "outlinesave",
          href: "outlinesave.html",
          label: "OutlineSave",
          i18nKey: "outlinesave.html",
          pages: ["index.html", "outlinesave.html", "outline-pro.html", "demo.html", "democn.html"],
          children: [
            { href: "outlinesave.html", label: "Overview", i18nKey: "outlinesave-overview", matchPages: ["index.html"] },
            { href: "demo.html", label: "Demo", i18nKey: "demo", zhHref: "/democn", matchPages: ["demo.html", "democn.html"] },
            { href: "outline-pro.html#pricing", label: "Pricing", i18nKey: "pricing.html" },
            { href: "outlinesave.html#features", label: "Usage", i18nKey: "outlinesave-usage" },
            {
              href: "https://blog.wisteriasoftware.uk/Product-Docs/en/how-to-organize-long-chatgpt-conversations-with-outlinesave/",
              label: "Guide",
              i18nKey: "guide",
              zhHref: "https://blog.wisteriasoftware.uk/Outline/outline/getting-started/",
            },
          ],
        },
        {
          id: "inbox",
          href: "inbox.html",
          label: "Inbox AI Library",
          i18nKey: "inbox.html",
          pages: ["inbox.html", "inbox-terms.html"],
          children: [
            { href: "inbox.html", label: "Overview", i18nKey: "inbox-overview" },
            { href: "inbox.html#search-demo", label: "Search demo", i18nKey: "inbox-search" },
            { href: "inbox.html#outlinesave", label: "Import chats", i18nKey: "inbox-import" },
            { href: "inbox.html#install", label: "Installation", i18nKey: "inbox-install" },
            { href: "inbox.html#faq", label: "FAQ", i18nKey: "inbox-faq" },
            { href: "support.html", label: "Support", i18nKey: "support.html" },
          ],
        },
        {
          id: "inbox-capture",
          href: "inbox-capture.html",
          label: "Inbox Capture",
          pages: ["inbox-capture.html"],
          children: [
            { href: "inbox-capture.html", label: "Overview", i18nKey: "capture-overview" },
            { href: "https://chromewebstore.google.com/detail/inbox-capture/ifdkdkiflmmeoecimhibjmndpehbdbnn", label: "Add to Chrome", i18nKey: "capture-download", localize: false },
            { href: "support.html#contact", label: "Support", i18nKey: "support.html" },
          ],
        },
        {
          id: "englishflow",
          href: "englishflow/",
          label: "EnglishFlow",
          i18nKey: "englishflow/",
          localize: false,
          pages: ["englishflow/", "englishflow/index.html", "englishflow/tutorial/", "englishflow-privacy.html"],
          children: [
            { href: "englishflow/", label: "Overview", i18nKey: "englishflow-overview", localize: false },
            { href: "englishflow/tutorial/", label: "API Tutorials", i18nKey: "englishflow-tutorials", localize: false },
            { href: "englishflow-privacy.html", label: "Privacy", i18nKey: "englishflow-privacy.html" },
          ],
        },
        {
          id: "blue-bunny-play",
          href: "blue-bunny-play/",
          label: "Blue Bunny Player",
          i18nKey: "blue-bunny-play/",
          zhHref: "/blue-bunny-play/zh-Hans/",
          pages: ["blue-bunny-play/", "blue-bunny-play/index.html", "blue-bunny-play/zh-Hans/", "blue-bunny-play/zh-Hant/", "babyplayer/support.html", "babyplayer/privacy.html"],
          children: [
            { href: "blue-bunny-play/", label: "Overview", i18nKey: "bunny-overview", zhHref: "/blue-bunny-play/zh-Hans/" },
            { href: "blue-bunny-play/support/", label: "Support", i18nKey: "bunny-support", zhHref: "/blue-bunny-play/zh-Hans/support/", localize: false },
            { href: "blue-bunny-play/privacy/", label: "Privacy", i18nKey: "bunny-privacy", zhHref: "/blue-bunny-play/zh-Hans/privacy/", localize: false },
          ],
        },
        { href: "support.html", label: "Support", i18nKey: "support.html" },
      ],
      footerGroups: [
        { id: "products", label: "Products" },
        { id: "support", label: "Help & Support" },
        { id: "legal", label: "Legal & Policies" },
      ],
      footer: [
        { group: "products", href: "outlinesave.html", label: "OutlineSave" },
        { group: "products", href: "inbox.html", label: "Inbox AI Library" },
        { group: "products", href: "inbox-capture.html", label: "Inbox Capture" },
        { group: "products", href: "englishflow/", label: "EnglishFlow", localize: false },
        { group: "products", href: "blue-bunny-play/", label: "Blue Bunny Player", zhHref: "/blue-bunny-play/zh-Hans/" },
        { group: "support", href: "support.html#help-guides", label: "Help & Guides", i18nKey: "support-help-guides" },
        { group: "support", href: "https://blog.wisteriasoftware.uk/", label: "Blog & Tutorials", i18nKey: "blog", localize: false },
        { group: "support", href: "support.html#contact", label: "Contact Support", i18nKey: "support-contact" },
        { group: "legal", href: "privacy.html", label: "Privacy Policy" },
        { group: "legal", href: "englishflow-privacy.html", label: "EnglishFlow Privacy" },
        { group: "legal", href: "terms.html", label: "Terms of Service" },
        { group: "legal", href: "refund.html", label: "Refund Policy" },
      ],
      social: {
        x: {
          href: "https://x.com/jerry654cat",
          label: "Anna",
        },
        xiaohongshu: {
          image: "assets/xiaohongshu-card-bottom.png",
          label: "Xiaohongshu",
        },
      },
      company: {
        year: 2026,
        legalName: "Wisteria Software Ltd.",
        number: "16965144",
        email: "support@wisteriasoftware.uk",
      },
    },
    legacyPathPrefixes: ["/zh-Hans"],
  };
})();
