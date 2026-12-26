/*
 * 【MODIFIED】File purpose: runtime i18n and shared layout renderer for the static Wisteria landing site.
 * Main functions: resolves language preference, renders two-row horizontal tab navigation and shared footer with social links, handles /zh-Hans/ subpath switching, applies translations, and records missing keys.
 * Latest modification purpose: replace dropdown menus with always-visible two-row horizontal product and page tabs with active highlighting on both rows.
 */
(function () {
  const config = window.WISTERIA_I18N_CONFIG || {};
  const dictionaries = window.WISTERIA_I18N_DICTIONARIES || {};
  const defaultLocale = config.defaultLocale || "en";
  const locales = config.locales || [{ code: defaultLocale, label: "English", htmlLang: "en" }];
  const staticChinesePages = new Set(config.staticChinesePages || []);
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
    const pathname = window.location.pathname;
    if (pathname === "/" || pathname === "/zh-Hans" || pathname === "/zh-Hans/") {
      return "index.html";
    }
    const file = pathname.split("/").pop();
    if (file && !file.includes(".") && (dictionaries["zh-Hans"]?.pages?.[`${file}.html`] || staticChinesePages.has(`${file}.html`))) {
      return `${file}.html`;
    }
    return file || "index.html";
  }

  function pathLanguage() {
    const match = locales.find((locale) => {
      if (!locale.pathPrefix) return false;
      return window.location.pathname === locale.pathPrefix
        || window.location.pathname === `${locale.pathPrefix}/`
        || window.location.pathname.startsWith(`${locale.pathPrefix}/`);
    });
    return match ? match.code : defaultLocale;
  }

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

  function saveLanguage(language, manual) {
    try {
      localStorage.setItem(storageKey, language);
      if (manual) localStorage.setItem(manualStorageKey, "1");
    } catch (error) {
      return;
    }
  }

  function preferredLanguage() {
    const queried = queryLanguage();
    if (queried) {
      if (!document.querySelector("header[data-shared-header]")) saveLanguage(queried, true);
      return queried;
    }
    const staticLanguage = document.documentElement.dataset.staticLanguage;
    if (selectable.has(staticLanguage)) return staticLanguage;
    const pathLocale = pathLanguage();
    if (selectable.has(pathLocale) && pathLocale !== defaultLocale) return pathLocale;
    // The extension uses an unlocalized sales URL. Keep its existing browser
    // and saved-language behavior without rewriting source or the price anchor.
    if (pageKey() === "outline-pro.html" && new URLSearchParams(location.search).has("source")) {
      return readSavedLanguage() || normalizeLanguage(navigator.languages?.[0] || navigator.language);
    }
    if (staticChinesePages.has(pageKey())) return defaultLocale;
    if (document.querySelector("header[data-shared-header]") && navigationLanguage()) {
      return navigationLanguage() === "en" ? "en" : "zh-Hans";
    }
    return readSavedLanguage() || normalizeLanguage(navigator.languages?.[0] || navigator.language);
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

  function isExternalHref(href) {
    return /^(?:https?:|mailto:|tel:)/i.test(href);
  }

  function shouldOpenNewTab(href) {
    if (!isExternalHref(href)) return false;
    try {
      const host = new URL(href).hostname.toLowerCase();
      return host !== "wisteriasoftware.uk" && host !== "blog.wisteriasoftware.uk";
    } catch (_) {
      return true;
    }
  }

  function sharedPublicHref(href) {
    if (!href || href.startsWith("#") || isExternalHref(href)) return href;
    const pathname = href.split(/[?#]/, 1)[0];
    const clean = pathname.replace(/^\//, "");
    let publicPath;
    if (clean === "" || clean === "index.html") {
      publicPath = "/";
    } else if (clean.endsWith(".html")) {
      publicPath = `/${clean.replace(/\.html$/, "")}`;
    } else {
      publicPath = `/${clean}`;
    }
    return publicPath + href.slice(pathname.length);
  }

  function staticLocalizedPathname(page, language, keepHtmlExtension) {
    const isIndex = page === "index.html";
    const suffix = isIndex ? "" : (keepHtmlExtension ? page : page.replace(/\.html$/, ""));
    if (language === "zh-Hans") {
      return isIndex ? "/zh-Hans/" : `/zh-Hans/${suffix}`;
    }
    return isIndex ? "/" : `/${suffix}`;
  }

  function languageUrl(language) {
    const url = new URL(window.location.href);
    const current = pageKey();
    if (staticChinesePages.has(current) && (language === defaultLocale || language === "zh-Hans")) {
      const keepHtml = /\.html$/i.test(url.pathname);
      url.pathname = staticLocalizedPathname(current, language, keepHtml);
      url.searchParams.delete("lang");
      return `${url.pathname}${url.search}${url.hash}`;
    }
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
    const current = pageKey();
    if (staticChinesePages.has(current) && (normalized === defaultLocale || normalized === "zh-Hans")) {
      const target = languageUrl(normalized);
      const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (target !== currentFull) {
        window.location.assign(target);
        return;
      }
      applyLanguage(normalized);
      return;
    }
    if (document.documentElement.dataset.staticLanguage && normalized === defaultLocale) {
      const url = new URL(window.location.href);
      url.pathname = staticLocalizedPathname(current, defaultLocale, /\.html$/i.test(url.pathname));
      url.searchParams.delete("lang");
      window.location.assign(url.href);
      return;
    }
    const target = languageUrl(normalized);
    if (target !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(null, "", target);
    }
    applyLanguage(normalized);
  }

  function localizedHref(href, language, options) {
    if (!href || href.startsWith("#")) return href;
    if (options && options.zhHref && language === "zh-Hans") {
      if (options.zhHref.startsWith("/blue-bunny-play/zh-Hans/") && navigationLanguage() === "zh-Hant") {
        return options.zhHref.replace("/zh-Hans/", "/zh-Hant/");
      }
      return options.zhHref;
    }
    if (isExternalHref(href)) return href;
    if (options && options.localize === false) return sharedPublicHref(href);
    const pathname = href.split(/[?#]/, 1)[0];
    const clean = pathname.replace(/^\//, "");
    const suffix = href.slice(pathname.length);
    if (language === "zh-Hans" && staticChinesePages.has(clean)) {
      return staticLocalizedPathname(clean, "zh-Hans", false) + suffix;
    }
    return sharedPublicHref(href);
  }

  function itemPage(href) {
    return (href || "").split("#")[0].split("?")[0].replace(/^\//, "");
  }

  function itemHash(href) {
    const idx = (href || "").indexOf("#");
    return idx >= 0 ? href.slice(idx).toLowerCase() : "";
  }

  function resolveActiveSubtabIndex(children, current, currentHash) {
    if (!Array.isArray(children) || children.length === 0) return -1;
    const normalizedHash = (currentHash || "").toLowerCase();
    const matches = [];
    children.forEach((child, index) => {
      if (isExternalHref(child.href)) return;
      const page = itemPage(child.href);
      const pageMatches = page === current
        || (Array.isArray(child.matchPages) && child.matchPages.includes(current));
      if (pageMatches) {
        matches.push({ index, hash: itemHash(child.href) });
      }
    });
    if (matches.length === 0) return -1;
    if (normalizedHash) {
      const exactHash = matches.find((entry) => entry.hash === normalizedHash);
      if (exactHash) return exactHash.index;
    }
    const basePage = matches.find((entry) => !entry.hash);
    if (basePage) return basePage.index;
    return matches[0].index;
  }

  function renderNavLink(item, options) {
    const opts = options || {};
    const page = itemPage(item.href);
    const key = item.i18nKey || page;
    const classes = ["nav-link", opts.extraClass, opts.isActive ? "active" : ""].filter(Boolean).join(" ");
    const currentAttr = opts.ariaCurrent ? ` aria-current="${opts.ariaCurrent}"` : "";
    const alternate = item.zhHref ? ` data-zh-href="${item.zhHref}"` : "";
    const localizeAttr = item.localize === false ? ' data-i18n-localize="false"' : "";
    // On the product page, ordinary self-links already have a localized path.
    // Keep the existing link handler for extension referrals and all pricing URLs.
    const localSection = page === "outlinesave.html" && pageKey() === page
      && !new URLSearchParams(location.search).has("source");
    const productLink = !localSection && ["outline-pro.html", "outlinesave.html"].includes(page)
      ? ` data-outlinesave-link="${sharedPublicHref(item.href)}"` : "";
    const externalAttrs = shouldOpenNewTab(item.href) ? ' target="_blank" rel="noopener noreferrer"' : "";
    const indexAttr = opts.subtabIndex !== undefined ? ` data-subtab-index="${opts.subtabIndex}"` : "";
    return `<a class="${classes}"${currentAttr}${indexAttr} data-i18n-key="${key}" data-i18n-base-href="${item.href}"${alternate}${localizeAttr}${productLink}${externalAttrs} href="${sharedPublicHref(item.href)}">${item.label}</a>`;
  }

  let activeSubrowProduct = null;

  function renderHeader(current) {
    const layout = config.sharedLayout || {};
    const header = document.querySelector("header");
    if (header && layout.nav) {
      const productItems = layout.nav.filter((item) => Array.isArray(item.children) && item.children.length > 0);
      const utilityItems = layout.nav.filter((item) => !Array.isArray(item.children) || item.children.length === 0);
      const activeProduct = productItems.find((item) => Array.isArray(item.pages) && item.pages.includes(current)) || null;
      const fallbackProduct = productItems.find((item) => item.id === layout.defaultProductId) || productItems[0] || null;
      const subrowProduct = activeProduct || fallbackProduct;
      activeSubrowProduct = subrowProduct;

      const productTabsHtml = productItems.map((item) => {
        const isProductActive = Boolean(activeProduct && activeProduct.id === item.id);
        return renderNavLink(item, {
          extraClass: "nav-tab",
          isActive: isProductActive,
          ariaCurrent: isProductActive ? "true" : "",
        });
      }).join("");

      const utilityLinksHtml = utilityItems.map((item) => {
        const isCurrent = itemPage(item.href) === current;
        return renderNavLink(item, {
          extraClass: "nav-tab nav-utility-link",
          isActive: isCurrent,
          ariaCurrent: isCurrent ? "page" : "",
        });
      }).join("");

      let subrowHtml = "";
      if (subrowProduct && Array.isArray(subrowProduct.children) && subrowProduct.children.length > 0) {
        const activeSubIndex = resolveActiveSubtabIndex(subrowProduct.children, current, window.location.hash);
        const contextChip = !activeProduct
          ? `<span class="nav-subcontext" data-i18n-key="${subrowProduct.i18nKey || subrowProduct.id}">${subrowProduct.label}</span>`
          : "";
        const subLinksHtml = subrowProduct.children.map((child, index) => {
          const isSubActive = index === activeSubIndex;
          return renderNavLink(child, {
            extraClass: "nav-subtab",
            isActive: isSubActive,
            ariaCurrent: isSubActive ? "page" : "",
            subtabIndex: index,
          });
        }).join("");
        subrowHtml = [
          '<div class="nav-row-secondary">',
          '<div class="nav-subwrap">',
          `<nav class="nav-subtabs" data-nav-scroller data-subrow-product="${subrowProduct.id || ""}" aria-label="${subrowProduct.label}">`,
          contextChip,
          subLinksHtml,
          "</nav>",
          "</div>",
          "</div>",
        ].join("");
      }

      const headerWordmark = `<img src="/asset/wisteria-header-mark.svg" width="29" height="31" alt=""><span>${layout.brand}</span>`;
      header.innerHTML = [
        '<div class="nav-row-primary">',
        '<div class="nav-wrap">',
        `<a class="brand" data-i18n-base-href="index.html" href="/">${headerWordmark}</a>`,
        '<nav class="nav-primary" aria-label="Primary">',
        `<div class="nav-product-tabs" data-nav-scroller>${productTabsHtml}${utilityLinksHtml}</div>`,
        "</nav>",
        "</div>",
        "</div>",
        subrowHtml,
      ].join("");
    }

  }

  function renderFooter(layout) {
    const footer = document.querySelector("footer");
    if (footer && layout.footer) {
      const groups = layout.footerGroups || [{ id: "products", label: "Products" }];
      const links = groups.map((group) => {
        const items = layout.footer.filter((item) => (item.group || "products") === group.id).map((item) => {
          const keyAttr = item.i18nKey ? ` data-i18n-key="${item.i18nKey}"` : "";
          const alternate = item.zhHref ? ` data-zh-href="${item.zhHref}"` : "";
          const localizeAttr = item.localize === false ? ' data-i18n-localize="false"' : "";
          const externalAttrs = shouldOpenNewTab(item.href) ? ' target="_blank" rel="noopener noreferrer"' : "";
          return `<li><a${keyAttr} data-i18n-base-href="${item.href}"${alternate}${localizeAttr}${externalAttrs} href="${sharedPublicHref(item.href)}">${item.label}</a></li>`;
        }).join("");
        return `<div class="footer-group"><h2 data-footer-group="${group.id}">${group.label}</h2><ul role="list">${items}</ul></div>`;
      }).join("");
      const company = layout.company;
      const social = layout.social || {};
      const socialBlock = (social.x || social.xiaohongshu) ? [
        '<div class="footer-social">',
        social.x ? `<a class="footer-social-x" href="${social.x.href}" target="_blank" rel="noopener noreferrer" aria-label="Anna · X"><svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg><span>${social.x.label}</span></a>` : "",
        social.xiaohongshu ? [
          '<button type="button" class="footer-xhs" popovertarget="footer-qr">',
          '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M1 1h5v5H1zM10 1h5v5h-5zM1 10h5v5H1zM10 9v3h3v3m-4 0h1m5-6v2"/></svg>',
          `<span data-i18n="shared.footer.social-xhs">${social.xiaohongshu.label}</span></button>`,
          '<div id="footer-qr" popover="auto" role="dialog" aria-label="小红书 · Xiaohongshu">',
          `<strong data-i18n="shared.footer.social-xhs">${social.xiaohongshu.label}</strong>`,
          '<button type="button" popovertarget="footer-qr" popovertargetaction="hide" aria-label="关闭 / Close">×</button>',
          `<img src="/${social.xiaohongshu.image}" alt="小红书二维码 / Xiaohongshu QR code" width="987" height="371" loading="lazy">`,
          "</div>",
        ].join("") : "",
        "</div>",
      ].join("") : "";
      footer.innerHTML = [
        '<div class="footer-company">',
        `<div class="footer-wordmark"><img src="/asset/wisteria-header-mark.svg" width="26" height="28" alt="">${layout.brand}</div>`,
        `<p>© ${company.year} ${company.legalName}<br>`,
        '<span data-i18n="shared.company.registration">Registered in England and Wales.</span><br>',
        `<span data-i18n="shared.company.number">Company No. </span>${company.number}<br>`,
        `<span data-i18n="shared.company.email">Email: </span><a href="mailto:${company.email}">${company.email}</a></p>`,
        socialBlock,
        "</div>",
        `<div class="footer-links">${links}</div>`,
      ].join("");
      if (social.xiaohongshu && !("showPopover" in HTMLElement.prototype)) {
        footer.querySelector("#footer-qr").remove();
        footer.querySelector(".footer-xhs").onclick = () => window.open("/" + social.xiaohongshu.image, "_blank", "noopener");
      }
    }
  }

  function revealActiveTabs() {
    const header = document.querySelector("header");
    if (!header) return;
    header.querySelectorAll("[data-nav-scroller]").forEach((scroller) => {
      const active = scroller.querySelector('[aria-current="page"], [aria-current="true"], .active');
      if (!active || scroller.scrollWidth <= scroller.clientWidth) return;
      const targetLeft = active.offsetLeft - (scroller.clientWidth - active.offsetWidth) / 2;
      scroller.scrollLeft = Math.max(0, targetLeft);
    });
  }

  function syncActiveSubtabs() {
    if (!activeSubrowProduct || !Array.isArray(activeSubrowProduct.children)) return;
    const subtabs = document.querySelectorAll("header .nav-subtab[data-subtab-index]");
    if (!subtabs.length) return;
    const activeIndex = resolveActiveSubtabIndex(activeSubrowProduct.children, pageKey(), window.location.hash);
    subtabs.forEach((link) => {
      const isActive = Number(link.dataset.subtabIndex) === activeIndex;
      link.classList.toggle("active", isActive);
      if (isActive) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
    revealActiveTabs();
  }

  function initScrollFadeFallback() {
    if (window.CSS && typeof window.CSS.supports === "function" && window.CSS.supports("animation-timeline", "scroll()")) {
      return;
    }
    if (typeof IntersectionObserver !== "function") return;
    document.querySelectorAll("header [data-nav-scroller]").forEach((scroller) => {
      const first = scroller.firstElementChild;
      const last = scroller.lastElementChild;
      if (!first || !last) return;
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.target === first) {
            scroller.classList.toggle("more-start", entry.intersectionRatio < 1);
          }
          if (entry.target === last) {
            scroller.classList.toggle("more-end", entry.intersectionRatio < 1);
          }
        });
      }, { root: scroller, threshold: 1, rootMargin: "1px" });
      observer.observe(first);
      observer.observe(last);
    });
  }

  function ensureNavigation() {
    const header = document.querySelector("header");
    if (!header) return;
    window.addEventListener("hashchange", syncActiveSubtabs);
    window.addEventListener("resize", () => window.requestAnimationFrame?.(revealActiveTabs));
    initScrollFadeFallback();
    window.requestAnimationFrame?.(revealActiveTabs);
  }

  function translateShared(language) {
    const dictionary = currentDictionary(language);
    const shared = dictionary.shared || {};

    document.querySelectorAll("header .nav-link, header .nav-subcontext").forEach((element) => {
      rememberOriginalText(element);
      const key = element.dataset.i18nKey || hrefFile(element);
      const translated = shared.nav && shared.nav[key];
      if (!translated) recordMissing("shared.nav", key, language, pageKey());
      element.textContent = language !== defaultLocale && translated ? translated : element.dataset.i18nOriginalText;
      if (element.tagName === "A") {
        const base = element.dataset.i18nBaseHref || element.getAttribute("href") || "";
        element.setAttribute("href", localizedHref(base, language, {
          zhHref: element.dataset.zhHref,
          localize: element.dataset.i18nLocalize !== "false",
        }));
      }
    });

    const brand = document.querySelector("header .brand");
    if (brand) {
      brand.setAttribute("href", localizedHref("index.html", language));
      brand.setAttribute("aria-label", language === "zh-Hans" ? "Wisteria Software 首页" : "Wisteria Software home");
    }
    const nav = document.querySelector("header nav.nav-primary") || document.querySelector("header nav");
    if (nav) nav.setAttribute("aria-label", language === "zh-Hans" ? "主导航" : "Primary");
    const subnav = document.querySelector("header .nav-subtabs");
    if (subnav && activeSubrowProduct) {
      const productName = (language !== defaultLocale && shared.nav && shared.nav[activeSubrowProduct.i18nKey]) || activeSubrowProduct.label;
      subnav.setAttribute("aria-label", language === "zh-Hans" ? `${productName} 页面导航` : `${productName} navigation`);
    }

    translateFooter(language);
  }

  function translateFooter(language) {
    const shared = currentDictionary(language).shared || {};
    document.querySelectorAll("[data-footer-group]").forEach((heading) => {
      rememberOriginalText(heading);
      const key = `group-${heading.dataset.footerGroup}`;
      const translated = shared.footer && shared.footer[key];
      if (!translated) recordMissing("shared.footer", key, language, pageKey());
      heading.textContent = language !== defaultLocale && translated ? translated : heading.dataset.i18nOriginalText;
    });

    document.querySelectorAll(".footer-links a[data-i18n-base-href]").forEach((anchor) => {
      rememberOriginalText(anchor);
      const key = anchor.dataset.i18nKey || hrefFile(anchor);
      const translated = shared.footer && shared.footer[key];
      if (!translated) recordMissing("shared.footer", key, language, pageKey());
      anchor.textContent = language !== defaultLocale && translated ? translated : anchor.dataset.i18nOriginalText;
      anchor.setAttribute("href", localizedHref(anchor.dataset.i18nBaseHref || anchor.getAttribute("href") || "", language === "zh-Hant" ? "zh-Hans" : language, {
        zhHref: language === "zh-Hant" ? anchor.dataset.zhHref?.replace("/zh-Hans/", "/zh-Hant/") : anchor.dataset.zhHref,
        localize: anchor.dataset.i18nLocalize !== "false",
      }));
    });
  }

  function translateAnnotatedElements(language, root = document) {
    const dictionary = currentDictionary(language);

    root.querySelectorAll("[data-i18n]").forEach((element) => {
      const key = element.getAttribute("data-i18n");
      const value = getValue(dictionary, key);
      rememberOriginalHtml(element);
      element.innerHTML = language === defaultLocale || value === undefined
        ? element.dataset.i18nOriginalHtml
        : value;
      if (value === undefined) recordMissing("data-i18n", key, language, pageKey());
    });

    root.querySelectorAll("[data-i18n-attrs]").forEach((element) => {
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

  function translatePage(language) {
    const dictionary = currentDictionary(language);
    const pageConfig = dictionary.pages && dictionary.pages[pageKey()];
    if (!pageConfig && language !== defaultLocale) return;
    translatePageMetadata(pageConfig || {}, language);
  }

  function localizedPath(language) {
    return languageUrl(language);
  }

  // Share the navigation language across product pages in this tab.
  function navigationLanguage() {
    try { return sessionStorage.getItem("wisteria-navigation"); } catch { return null; }
  }

  function rememberNavigation(code) {
    try { sessionStorage.setItem("wisteria-navigation", code); } catch {}
  }

  function languageToggle(onChange, chinese = "zh-Hans") {
    const nav = document.querySelector("header[data-shared-header] nav.nav-primary");
    if (!nav) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "language-control";
    button.innerHTML = '<span lang="en">EN</span><span aria-hidden="true">/</span><span lang="zh">中</span>';
    button.addEventListener("click", () => {
      const code = button.dataset.language === "en" ? chinese : "en";
      rememberNavigation(code);
      onChange(code);
    });
    nav.append(button);
    return button;
  }

  function syncLanguageControl(language, navigationOnly = false) {
    const control = document.querySelector("header button.language-control");
    if (!control) return;
    control.dataset.language = language;
    const en = language === "en";
    const action = navigationOnly
      ? (en ? "切换为中文导航" : "Switch navigation to English")
      : (en ? "切换到中文" : "Switch to English");
    control.setAttribute("aria-label", action);
  }

  function applyLanguage(language) {
    const normalized = selectable.has(language) ? language : defaultLocale;
    activeLanguage = normalized;
    document.documentElement.lang = (localeByCode[normalized] && localeByCode[normalized].htmlLang) || normalized;
    document.documentElement.setAttribute("data-current-language", normalized);
    translateShared(normalized);
    translateAnnotatedElements(normalized);
    translatePage(normalized);
    syncLanguageControl(normalized);
    window.requestAnimationFrame?.(revealActiveTabs);
  }

  // Standalone products keep their body language independent of the site UI.
  const standalone = document.querySelector("footer[data-standalone]");
  if (standalone) {
    const localLinks = standalone.querySelectorAll("a");
    renderFooter(config.sharedLayout);
    const lang = document.documentElement.lang;
    const language = lang === "zh-Hant" ? lang : lang.startsWith("zh") ? "zh-Hans" : "en";
    translateFooter(language);
    translateAnnotatedElements(language, standalone);
    for (const link of localLinks) {
      const list = standalone.querySelector('[data-footer-group="' + link.dataset.group + '"] + ul');
      list.appendChild(document.createElement("li")).append(link);
    }
    const alternates = Array.from(document.querySelectorAll('link[rel="alternate"][hreflang]'))
      .filter(link => ["en", "zh-Hans", "zh-Hant"].includes(link.hreflang));
    if (alternates.length > 1) {
      rememberNavigation(language);
      let chinese = "zh-Hans";
      try {
        if (language !== "en") sessionStorage.setItem("bunny-chinese", language);
        if (sessionStorage.getItem("bunny-chinese") === "zh-Hant") chinese = "zh-Hant";
      } catch {}
      languageToggle(code => {
        const target = alternates.find(link => link.hreflang === code);
        window.location.assign(new URL(target.href).pathname + location.search + location.hash);
      }, chinese);
      syncLanguageControl(language);
      // Keep both Chinese scripts reachable without a menu in the header.
      const other = alternates.find(link => link.hreflang === (language === "zh-Hant" ? "zh-Hans" : "zh-Hant"));
      if (other) {
        const link = document.createElement("a");
        link.lang = link.hreflang = other.hreflang;
        link.href = new URL(other.href).pathname + location.search;
        link.textContent = other.hreflang === "zh-Hans" ? "简体中文" : "繁體中文";
        standalone.querySelector(".footer-social").append(link);
      }
    } else if (location.pathname.startsWith("/englishflow/")) {
      // EnglishFlow articles currently have a single source language.
      const tutorial = location.pathname.startsWith("/englishflow/tutorial/");
      renderHeader(tutorial ? "englishflow/tutorial/" : "englishflow/");
      languageToggle(updateNavigation);
      const preference = navigationLanguage() === "zh-Hant" ? "zh-Hans" : navigationLanguage();
      updateNavigation(selectable.has(preference) ? preference : language);
      function updateNavigation(code) {
        document.querySelector("header").lang = standalone.lang = code;
        translateShared(code);
        translateAnnotatedElements(code, standalone);
        syncLanguageControl(code, true);
        window.requestAnimationFrame?.(revealActiveTabs);
      }
    }
    window.addEventListener("resize", () => window.requestAnimationFrame?.(revealActiveTabs));
    window.requestAnimationFrame?.(revealActiveTabs);
    return;
  }

  const initialLanguage = preferredLanguage();
  if (document.querySelector("header[data-shared-header]") && staticChinesePages.has(pageKey())) {
    if (initialLanguage !== "zh-Hans" || navigationLanguage() !== "zh-Hant") rememberNavigation(initialLanguage);
  }
  renderHeader(pageKey());
  renderFooter(config.sharedLayout);
  languageToggle(selectLanguage);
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
