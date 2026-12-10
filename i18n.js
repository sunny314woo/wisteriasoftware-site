/*
 * 【MODIFIED】File purpose: runtime i18n and shared layout renderer for the static Wisteria landing site.
 * Main functions: resolves language preference, renders shared navigation/footer, applies translations, and records missing keys.
 * Latest modification purpose: keep the first-stage language model query/runtime-first while preserving legacy /zh-Hans/ entry pages.
 */
(function () {
  const config = window.WISTERIA_I18N_CONFIG || {};
  const dictionaries = window.WISTERIA_I18N_DICTIONARIES || {};
  const defaultLocale = config.defaultLocale || "en";
  const locales = config.locales || [{ code: defaultLocale, label: "English", htmlLang: "en" }];
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const pageLocales = new Set((config.pageLocales && config.pageLocales[currentPage]) || []);
  const selectableLocales = locales.filter((locale) => !locale.pending || pageLocales.has(locale.code));
  const supported = new Set(locales.map((locale) => locale.code));
  const selectable = new Set(selectableLocales.map((locale) => locale.code));
  const localeByCode = locales.reduce((all, locale) => {
    all[locale.code] = locale;
    return all;
  }, {});
  const storageKey = config.storageKey || "wisteria-language";
  const manualStorageKey = config.manualStorageKey || `${storageKey}-manual`;
  const missingKeys = [];
  const missingKeySet = new Set();
  let activeLanguage = defaultLocale;

  /**
   * 【MODIFIED】Records an i18n fallback that should be visible during QA.
   * @param {string} type - Missing item category, such as dictionary, selector, or page.
   * @param {string} key - Translation key, selector, or page identifier.
   * @param {string} language - Locale being applied.
   * @param {string} page - Current page key.
   * Side effects: writes to window.WisteriaI18n.missingKeys when the public object is available and warns in the console.
   */
  function recordMissing(type, key, language, page) {
    if (language === defaultLocale) return;
    const id = `${type}:${language}:${page}:${key}`;
    if (missingKeySet.has(id)) return;
    missingKeySet.add(id);
    const entry = { type, key, language, page };
    missingKeys.push(entry);
    if (window.WisteriaI18n) {
      window.WisteriaI18n.missingKeys = missingKeys;
    }
    if (window.console && typeof window.console.warn === "function") {
      window.console.warn("[Wisteria i18n missing]", entry);
    }
  }

  function pageKey() {
    const file = window.location.pathname.split("/").pop();
    // The public host serves both /support and /support.html without changing URLs.
    if (file && !file.includes(".") && dictionaries["zh-Hans"]?.pages?.[`${file}.html`]) return `${file}.html`;
    return file || "index.html";
  }

  function pathLanguage() {
    const match = locales.find((locale) => {
      if (!locale.pathPrefix) return false;
      return window.location.pathname === `${locale.pathPrefix}/`
        || window.location.pathname.startsWith(`${locale.pathPrefix}/`);
    });
    return match ? match.code : defaultLocale;
  }

  /**
   * 【MODIFIED】Converts internal locale codes into public query values.
   * @param {string} language - Internal locale code, such as zh-Hans.
   * Output: public query value, such as zh-CN.
   * Side effects: none.
   */
  function publicLanguageCode(language) {
    if (language === "zh-Hans") return "zh-CN";
    return language;
  }

  function normalizeLanguage(value) {
    if (!value) return defaultLocale;
    const lower = value.toLowerCase();
    if (supported.has(value)) return value;
    if (config.aliases && config.aliases[lower]) return config.aliases[lower];

    const directMatch = locales.find((locale) => locale.code.toLowerCase() === lower);
    if (directMatch) return directMatch.code;

    const languageMatch = locales.find((locale) => lower.startsWith(locale.code.toLowerCase().split("-")[0]));
    return languageMatch && selectable.has(languageMatch.code) ? languageMatch.code : defaultLocale;
  }

  /**
   * 【MODIFIED】Reads the URL language parameter for first-stage runtime language switching.
   * Input: current window.location.search.
   * Output: normalized locale code or null when no supported query language exists.
   * Side effects: none.
   */
  function queryLanguage() {
    try {
      const value = new URLSearchParams(window.location.search).get("lang");
      if (!value) return null;
      const normalized = normalizeLanguage(value);
      return selectable.has(normalized) ? normalized : defaultLocale;
    } catch (error) {
      return null;
    }
  }

  function readSavedLanguage() {
    try {
      const saved = localStorage.getItem(storageKey);
      return selectable.has(saved) ? saved : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * 【MODIFIED】Persists a user-selected locale.
   * @param {string} language - Locale code to store.
   * @param {boolean} manual - Whether this came from a user action or explicit query parameter.
   * Side effects: writes localStorage keys used by the i18n runtime.
   */
  function saveLanguage(language, manual) {
    try {
      localStorage.setItem(storageKey, language);
      if (manual) localStorage.setItem(manualStorageKey, "1");
    } catch (error) {
      return;
    }
  }

  /**
   * 【MODIFIED】Chooses the initial language without redirecting away from the English default path.
   * Input priority: query parameter, saved user choice, legacy localized path, browser language, default locale.
   * Output: locale code.
   * Side effects: explicit query parameters and legacy path entries are saved so child pages keep the selected language.
   */
  function preferredLanguage() {
    const queried = queryLanguage();
    if (queried) {
      saveLanguage(queried, true);
      return queried;
    }
    const staticLanguage = document.documentElement.dataset.staticLanguage;
    if (selectable.has(staticLanguage)) return staticLanguage;
    const saved = readSavedLanguage();
    if (supported.has(saved)) return saved;
    const pathLocale = pathLanguage();
    if (selectable.has(pathLocale) && pathLocale !== defaultLocale) {
      saveLanguage(pathLocale, true);
      return pathLocale;
    }
    const browserLanguage =
      navigator.languages && navigator.languages.length ? navigator.languages[0] : navigator.language;
    return normalizeLanguage(browserLanguage);
  }

  function rememberOriginalHtml(element) {
    if (!element.dataset.i18nOriginalHtml) {
      element.dataset.i18nOriginalHtml = element.innerHTML;
    }
  }

  function rememberOriginalText(element) {
    if (!element.dataset.i18nOriginalText) {
      element.dataset.i18nOriginalText = element.textContent;
    }
  }

  function rememberOriginalAttribute(element, attribute) {
    const key = `i18nOriginalAttr${attribute.replace(/[^a-z0-9]/gi, "")}`;
    if (!element.dataset[key]) {
      element.dataset[key] = element.getAttribute(attribute) || "";
    }
    return key;
  }

  function getValue(dictionary, key) {
    return key.split(".").reduce((value, part) => {
      if (!value || typeof value !== "object") return undefined;
      return value[part];
    }, dictionary);
  }

  /**
   * 【MODIFIED】Translates a single runtime string for inline page scripts.
   * @param {string} key - Dot-separated dictionary key.
   * @param {string} fallback - English fallback string.
   * Output: localized string when available, otherwise fallback.
   * Side effects: records missing runtime keys for QA visibility.
   */
  function translateString(key, fallback) {
    if (activeLanguage === defaultLocale) return fallback;
    const value = getValue(currentDictionary(activeLanguage), key);
    if (value === undefined) {
      recordMissing("runtime", key, activeLanguage, pageKey());
      return fallback;
    }
    return value;
  }

  function hrefFile(anchor) {
    const href = anchor.dataset.i18nBaseHref || anchor.getAttribute("href") || "";
    return href.split("#")[0].split("?")[0].replace(/^\//, "");
  }

  function currentDictionary(language) {
    return dictionaries[language] || {};
  }

  function sharedPublicHref(href) {
    const pathname = href.split(/[?#]/, 1)[0];
    const publicPath = pathname === "index.html" ? "./" : pathname.replace(/\.html$/, "");
    return publicPath + href.slice(pathname.length);
  }

  /**
   * 【MODIFIED】Returns a URL with only the lang query parameter changed for runtime language switching.
   * @param {string} language - Locale code selected by the user.
   * Output: path/search/hash string for the current page.
   * Side effects: none.
   */
  function languageUrl(language) {
    const url = new URL(window.location.href);
    if (language === defaultLocale) {
      url.searchParams.delete("lang");
    } else {
      url.searchParams.set("lang", publicLanguageCode(language));
    }
    return `${url.pathname}${url.search}${url.hash}`;
  }

  function selectLanguage(language) {
    const normalized = normalizeLanguage(language);
    if (!selectable.has(normalized)) return;
    saveLanguage(normalized, true);
    if (document.documentElement.dataset.staticLanguage && normalized === defaultLocale) {
      const url = new URL(window.location.href);
      url.pathname = `/${pageKey()}`;
      url.searchParams.set("lang", publicLanguageCode(normalized));
      window.location.assign(url.href);
      return;
    }
    const target = languageUrl(normalized);
    if (target !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(null, "", target);
    }
    applyLanguage(normalized);
  }

  /**
   * 【MODIFIED】Builds public links for shared navigation/footer using query parameters, not localized paths.
   * @param {string} href - Base static page href from config.sharedLayout.
   * @param {string} language - Active locale.
   * Output: href with ?lang=zh-CN when active locale is Chinese; English remains clean.
   * Side effects: none.
   */
  function localizedHref(href, language) {
    const publicHref = sharedPublicHref(href);
    if (language === defaultLocale) return publicHref;
    try {
      const url = new URL(publicHref, window.location.origin);
      url.searchParams.set("lang", publicLanguageCode(language));
      return `${url.pathname}${url.search}${url.hash}`;
    } catch (error) {
      return publicHref;
    }
  }

  /**
   * 【MODIFIED】Renders shared header and footer from a single configuration source.
   * Input: config.sharedLayout plus any existing <header>/<footer> mount points.
   * Output: normalized DOM for navigation and footer.
   * Side effects: replaces header/footer innerHTML on pages that include those elements.
   */
  function renderSharedLayout() {
    const layout = config.sharedLayout || {};
    const header = document.querySelector("header");
    if (header && layout.nav) {
      const current = pageKey();
      const itemPage = (href) => href.split("#")[0].split("?")[0].replace(/^\//, "");
      const isCurrent = (item) => itemPage(item.href) === current || (item.activePages || []).includes(current);
      const navLinks = layout.nav.map((item, index) => {
        const children = Array.isArray(item.children) ? item.children : [];
        const active = isCurrent(item) || children.some(isCurrent) ? " active" : "";
        const parentKey = item.i18nKey || itemPage(item.href);
        if (!children.length) {
          return `<a class="nav-link${active}" data-i18n-key="${parentKey}" data-i18n-base-href="${item.href}" href="${sharedPublicHref(item.href)}">${item.label}</a>`;
        }
        const id = `shared-nav-submenu-${index}`;
        const submenu = children.map((child) => {
          const childFile = itemPage(child.href);
          const childKey = child.i18nKey || childFile;
          const activeClass = isCurrent(child) ? " active" : "";
          const currentAttribute = childFile === current ? ' aria-current="page"' : "";
          return `<a class="nav-link nav-submenu-link${activeClass}" data-i18n-key="${childKey}" data-i18n-base-href="${child.href}" href="${sharedPublicHref(child.href)}"${currentAttribute}>${child.label}</a>`;
        }).join("");
        return `<div class="nav-menu"><button type="button" class="nav-link nav-disclosure${active}" data-i18n-key="${parentKey}" aria-expanded="false" aria-controls="${id}">${item.label}</button><div id="${id}" class="nav-submenu" hidden>${submenu}</div></div>`;
      }).join("");
      const headerWordmark = header.hasAttribute("data-company-wordmark")
        ? '<span style="display:inline-flex;align-items:center;gap:8px;white-space:nowrap;color:#30253c;font-size:18px;font-weight:750;letter-spacing:-.35px"><img src="asset/wisteria-header-mark.svg" width="29" height="31" alt="">Wisteria Software</span>'
        : '<img src="asset/wisteria-header-floral.svg" width="132" height="36" alt="Wisteria" style="display:block;width:132px;height:36px;object-fit:contain">';
      header.innerHTML = [
        '<div class="nav-wrap">',
        `<a class="brand" data-i18n-base-href="index.html" href="${sharedPublicHref("index.html")}">${headerWordmark}</a>`,
        '<nav aria-label="Primary">',
        '<button type="button" class="nav-link nav-mobile-toggle" data-i18n-key="menu" aria-controls="shared-nav-items" aria-expanded="false">Menu</button>',
        `<div class="nav-items" id="shared-nav-items">${navLinks}</div>`,
        '</nav>',
        '</div>',
      ].join("");
    }

    const footer = document.querySelector("footer");
    if (footer && layout.footer) {
      const groups = layout.footerGroups || [{ id: "products", label: "Products" }];
      const links = groups.map((group) => {
        const items = layout.footer.filter((item) => (item.group || "products") === group.id).map((item) => {
          const keyAttr = item.i18nKey ? ` data-i18n-key="${item.i18nKey}"` : "";
          return `<li><a${keyAttr} data-i18n-base-href="${item.href}" href="${sharedPublicHref(item.href)}">${item.label}</a></li>`;
        }).join("");
        return `<div class="footer-group"><h2 data-footer-group="${group.id}">${group.label}</h2><ul role="list">${items}</ul></div>`;
      }).join("");
      footer.innerHTML = [
        `<div class="footer-links">${links}</div>`,
        `<p>${layout.companyHtml || ""}</p>`,
      ].join("");
    }
  }

  // Link lists use disclosure buttons, with the same destinations on touch and desktop.
  function ensureNavigation() {
    const nav = document.querySelector("header nav");
    if (!nav) return;
    const mobileButton = nav.querySelector(".nav-mobile-toggle");
    const groups = [...nav.querySelectorAll(".nav-menu")];
    const mobile = window.matchMedia ? window.matchMedia("(max-width: 760px)") : null;
    function closeGroup(group) {
      group.querySelector(".nav-disclosure").setAttribute("aria-expanded", "false");
      group.querySelector(".nav-submenu").hidden = true;
    }
    function closeAll() {
      groups.forEach(closeGroup);
      nav.classList.remove("is-mobile-open");
      mobileButton.setAttribute("aria-expanded", "false");
    }
    mobileButton.addEventListener("click", () => {
      const open = mobileButton.getAttribute("aria-expanded") !== "true";
      closeAll();
      mobileButton.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-mobile-open", open);
    });
    groups.forEach((group) => {
      const button = group.querySelector(".nav-disclosure");
      button.addEventListener("click", () => {
        const open = button.getAttribute("aria-expanded") !== "true";
        groups.forEach(closeGroup);
        button.setAttribute("aria-expanded", String(open));
        group.querySelector(".nav-submenu").hidden = !open;
      });
    });
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a, .language-toggle")) closeAll();
    });
    document.addEventListener("click", (event) => { if (!nav.contains(event.target)) closeAll(); });
    document.addEventListener("focusin", (event) => {
      if (!nav.contains(event.target)) closeAll();
    });
    nav.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const group = event.target.closest(".nav-menu");
      const wasMobileOpen = nav.classList.contains("is-mobile-open");
      closeAll();
      if (wasMobileOpen && mobile?.matches) mobileButton.focus();
      else if (group) group.querySelector(".nav-disclosure").focus();
    });
    if (mobile) mobile.addEventListener("change", () => {
      const focusWasInside = nav.contains(document.activeElement);
      const focusWasToggle = document.activeElement === mobileButton;
      closeAll();
      if (mobile.matches && focusWasInside) mobileButton.focus();
      else if (!mobile.matches && focusWasToggle) groups[0]?.querySelector(".nav-disclosure").focus();
    });
  }

  /**
   * 【MODIFIED】Translates shared navigation and footer text rendered from the common layout config.
   * @param {string} language - Locale currently being applied.
   * Output: none.
   * Side effects: mutates nav/footer DOM text and records missing shared keys.
   */
  function translateShared(language) {
    const dictionary = currentDictionary(language);
    const shared = dictionary.shared || {};

    document.querySelectorAll("nav .nav-link").forEach((anchor) => {
      rememberOriginalText(anchor);
      const key = anchor.dataset.i18nKey || hrefFile(anchor);
      const translated = shared.nav && shared.nav[key];
      if (!translated) recordMissing("shared.nav", key, language, pageKey());
      anchor.textContent = language !== defaultLocale && translated ? translated : anchor.dataset.i18nOriginalText;
      if (anchor.tagName === "A") anchor.setAttribute("href", localizedHref(anchor.dataset.i18nBaseHref || anchor.getAttribute("href") || "", language));
    });

    const brand = document.querySelector("header .brand");
    if (brand) {
      brand.href = localizedHref("index.html", language);
      brand.setAttribute("aria-label", language === "zh-Hans" ? "Wisteria Software 首页" : "Wisteria Software home");
    }
    const nav = document.querySelector("header nav");
    if (nav) nav.setAttribute("aria-label", language === "zh-Hans" ? "主导航" : "Primary");
    document.querySelectorAll("[data-footer-group]").forEach((heading) => {
      rememberOriginalText(heading);
      const key = `group-${heading.dataset.footerGroup}`;
      const translated = shared.footer && shared.footer[key];
      if (!translated) recordMissing("shared.footer", key, language, pageKey());
      heading.textContent = language !== defaultLocale && translated ? translated : heading.dataset.i18nOriginalText;
    });

    document.querySelectorAll(".footer-links a").forEach((anchor) => {
      rememberOriginalText(anchor);
      const key = anchor.dataset.i18nKey || hrefFile(anchor);
      const translated = shared.footer && shared.footer[key];
      if (!translated) recordMissing("shared.footer", key, language, pageKey());
      anchor.textContent = language !== defaultLocale && translated ? translated : anchor.dataset.i18nOriginalText;
      anchor.setAttribute("href", localizedHref(anchor.dataset.i18nBaseHref || anchor.getAttribute("href") || "", language));
    });

    document.querySelectorAll("footer > p").forEach((paragraph) => {
      const mailLink = paragraph.querySelector("a");
      if (!mailLink) return;
      rememberOriginalHtml(paragraph);
      paragraph.innerHTML =
        language !== defaultLocale && shared.company
          ? `${shared.company}<a href="mailto:support@wisteriasoftware.uk">support@wisteriasoftware.uk</a>`
          : paragraph.dataset.i18nOriginalHtml;
    });
  }

  /**
   * 【MODIFIED】Applies explicit data-i18n attributes while recording missing keys.
   * @param {string} language - Locale currently being applied.
   * Output: none.
   * Side effects: mutates annotated DOM nodes and translated attributes.
   */
  function translateAnnotatedElements(language) {
    const dictionary = currentDictionary(language);

    document.querySelectorAll("[data-i18n]").forEach((element) => {
      const key = element.getAttribute("data-i18n");
      const value = getValue(dictionary, key);
      rememberOriginalHtml(element);
      element.innerHTML = language === defaultLocale || value === undefined
        ? element.dataset.i18nOriginalHtml
        : value;
      if (value === undefined) recordMissing("data-i18n", key, language, pageKey());
    });

    document.querySelectorAll("[data-i18n-attrs]").forEach((element) => {
      const attrs = element.getAttribute("data-i18n-attrs").split(",").map((attr) => attr.trim()).filter(Boolean);
      attrs.forEach((attribute) => {
        const key = element.getAttribute(`data-i18n-${attribute}`);
        if (!key) return;
        const value = getValue(dictionary, key);
        const originalKey = rememberOriginalAttribute(element, attribute);
        element.setAttribute(
          attribute,
          language === defaultLocale || value === undefined ? element.dataset[originalKey] : value
        );
        if (value === undefined) recordMissing("data-i18n-attr", key, language, pageKey());
      });
    });
  }

  function translatePageMetadata(pageConfig, language) {
    if (!document.documentElement.dataset.i18nOriginalTitle) {
      document.documentElement.dataset.i18nOriginalTitle = document.title;
    }
    document.title = language !== defaultLocale && pageConfig.title
      ? pageConfig.title
      : document.documentElement.dataset.i18nOriginalTitle;

    const description = document.querySelector('meta[name="description"]');
    if (!description) return;
    if (!description.dataset.i18nOriginalContent) {
      description.dataset.i18nOriginalContent = description.getAttribute("content") || "";
    }
    description.setAttribute(
      "content",
      language !== defaultLocale && pageConfig.description
        ? pageConfig.description
        : description.dataset.i18nOriginalContent
    );
  }

  /** Applies page metadata only. Body translation is exclusively data-i18n key based. */
  function translatePage(language) {
    const dictionary = currentDictionary(language);
    const pageConfig = dictionary.pages && dictionary.pages[pageKey()];
    if (!pageConfig && language !== defaultLocale) return;
    translatePageMetadata(pageConfig || {}, language);
  }

  /**
   * 【MODIFIED】Compatibility API for callers that need the current-page language URL.
   * @param {string} language - Locale code.
   * Output: current path with lang query adjusted; no path redirect is generated.
   * Side effects: none.
   */
  function localizedPath(language) {
    return languageUrl(language);
  }

  /**
   * 【MODIFIED】Injects the language selector into the shared navigation.
   * @param {string} language - Initial active locale.
   * Output: none.
   * Side effects: mutates navigation DOM, updates URL query on user selection, writes localStorage through saveLanguage.
   */
  function ensureLanguageControl(language) {
    const nav = document.querySelector("header nav");
    if (!nav || document.querySelector(".language-control")) return;

    const control = document.createElement("div");
    control.className = "language-control";

    const button = document.createElement("button");
    button.type = "button";
    button.className = "language-toggle";
    button.setAttribute("aria-haspopup", "menu");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Language");
    button.innerHTML = [
      '<span class="language-icon" aria-hidden="true">🌐</span>',
      '<span class="language-label">Language</span>',
      '<span class="language-caret" aria-hidden="true">▾</span>',
    ].join("");

    const menu = document.createElement("ul");
    menu.className = "language-menu";
    menu.setAttribute("role", "menu");
    menu.hidden = true;

    function closeMenu() {
      menu.hidden = true;
      button.setAttribute("aria-expanded", "false");
    }

    selectableLocales.forEach((locale) => {
      const item = document.createElement("li");
      item.setAttribute("role", "none");

      const option = document.createElement("button");
      option.type = "button";
      option.className = "language-option";
      option.setAttribute("role", "menuitemradio");
      option.setAttribute("data-language", locale.code);
      option.textContent = locale.label;
      option.addEventListener("click", () => {
        closeMenu();
        selectLanguage(locale.code);
      });

      item.append(option);
      menu.append(item);
    });

    button.addEventListener("click", () => {
      const isOpen = button.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        closeMenu();
      } else {
        menu.hidden = false;
        button.setAttribute("aria-expanded", "true");
      }
    });

    document.addEventListener("click", (event) => {
      if (!control.contains(event.target)) closeMenu();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    control.append(button);
    control.append(menu);
    nav.append(control);
  }

  function syncLanguageControl(language) {
    const button = document.querySelector(".language-toggle");
    const label = document.querySelector(".language-label");
    if (button && label) {
      const locale = localeByCode[language];
      label.textContent = locale ? locale.label : "Language";
    }

    document.querySelectorAll(".language-option").forEach((option) => {
      const isActive = option.getAttribute("data-language") === language;
      option.classList.toggle("is-active", isActive);
      option.setAttribute("aria-checked", isActive ? "true" : "false");
    });
  }

  /**
   * 【MODIFIED】Applies a locale to the current document.
   * @param {string} language - Locale code to apply.
   * Output: none.
   * Side effects: updates html lang/data attributes, DOM text, metadata, and language selector state.
   */
  function applyLanguage(language) {
    const normalized = selectable.has(language) ? language : defaultLocale;
    activeLanguage = normalized;
    document.documentElement.lang = (localeByCode[normalized] && localeByCode[normalized].htmlLang) || normalized;
    document.documentElement.setAttribute("data-current-language", normalized);
    translateShared(normalized);
    translateAnnotatedElements(normalized);
    translatePage(normalized);

    syncLanguageControl(normalized);
  }

  const initialLanguage = preferredLanguage();
  renderSharedLayout();
  ensureLanguageControl(initialLanguage);
  ensureNavigation();
  applyLanguage(initialLanguage);

  window.WisteriaI18n = {
    applyLanguage,
    currentLanguage: () => document.documentElement.lang,
    localizedPath,
    missingKeys,
    selectLanguage,
    t: translateString,
  };
})();
