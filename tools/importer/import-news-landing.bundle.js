/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-news-landing.js
  var import_news_landing_exports = {};
  __export(import_news_landing_exports, {
    default: () => import_news_landing_default
  });

  // tools/importer/transformers/patients-stryker-cleanup.js
  var TransformHook = { beforeTransform: "beforeTransform", afterTransform: "afterTransform" };
  var PATIENTS_HOST_RE = /^https?:\/\/patients\.stryker\.com(?=[/?#]|$)/i;
  var CORP_HOST_RE = /^https?:\/\/www\.stryker\.com(?=[/?#]|$)/i;
  function sourceHostFor(payload) {
    try {
      const { hostname } = new URL(payload.params.originalURL);
      if (hostname === "www.stryker.com") return CORP_HOST_RE;
    } catch (e) {
    }
    return PATIENTS_HOST_RE;
  }
  function rewriteSourceLink(href, hostRe = PATIENTS_HOST_RE) {
    if (!href) return null;
    const value = href.trim();
    let rest;
    if (value.startsWith("/") && !value.startsWith("//")) rest = value;
    else if (hostRe.test(value)) rest = value.replace(hostRe, "") || "/";
    else return null;
    rest = rest.replace(/^\/{2,}/, "/");
    const [, path, suffix = ""] = rest.match(/^([^?#]*)([?#].*)?$/);
    if (!/\.html?$/i.test(path) || path.startsWith("/content/dam/")) return null;
    let edsPath = path.replace(/\.html?$/i, "");
    if (hostRe === CORP_HOST_RE) {
      edsPath = edsPath.replace(/^\/content\/stryker(?=\/)/, "");
      edsPath = edsPath.split("/").map((seg) => seg.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).join("/");
    }
    if (/(^|\/)index$/i.test(edsPath)) edsPath = edsPath.replace(/index$/i, "");
    return `${edsPath || "/"}${suffix}`;
  }
  function transform(hookName, element, payload) {
    const isSaResources = !!(payload && payload.template && payload.template.name === "sa-resources");
    const isIvsTreatment = !!(payload && payload.template && ["ivs-treatment", "ivs-get-the-facts", "ivs-contact"].includes(payload.template.name));
    const isNewsDetail = !!(payload && payload.template && [
      "news-detail",
      "news-detail-xf",
      "text-only",
      "long-page-detail-corp",
      "long-page-detail-corp-fragments",
      "event-detail",
      "contact-division",
      "people",
      "people-fragments",
      "ivs-footnotes",
      "ivs-footnotes-fragments",
      "news-landing"
    ].includes(payload.template.name));
    const isSkinnedContent = isSaResources || isIvsTreatment || isNewsDetail;
    if (hookName === TransformHook.beforeTransform) {
      WebImporter.DOMUtils.remove(element, ["#onetrust-consent-sdk"]);
      if (isNewsDetail) return;
      if (isIvsTreatment) {
        WebImporter.DOMUtils.remove(element, [".fullWidthImageHero .hero-space", ".tabs-nav"]);
        element.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((heading) => {
          heading.querySelectorAll('[style*="ffb500" i]').forEach((span) => {
            const text = span.textContent.replace(/ /g, " ").trim();
            if (!text) return;
            const em = element.ownerDocument.createElement("em");
            const strong = element.ownerDocument.createElement("strong");
            while (span.firstChild) strong.appendChild(span.firstChild);
            em.appendChild(strong);
            span.replaceWith(em);
          });
        });
        element.querySelectorAll(".buttonset a.btn-gold").forEach((a) => {
          if (a.closest("em") && a.closest("strong")) return;
          a.removeAttribute("class");
          a.removeAttribute("style");
          const strong = element.ownerDocument.createElement("strong");
          const em = element.ownerDocument.createElement("em");
          a.replaceWith(strong);
          strong.appendChild(em);
          em.appendChild(a);
        });
        return;
      }
      if (isSaResources) {
        element.querySelectorAll("a.btn-gold").forEach((a) => {
          if (a.closest("em") && a.closest("strong")) return;
          a.removeAttribute("class");
          const strong = element.ownerDocument.createElement("strong");
          const em = element.ownerDocument.createElement("em");
          a.replaceWith(strong);
          strong.appendChild(em);
          em.appendChild(a);
        });
        element.querySelectorAll('a[target="_blank" i][href]').forEach((a) => {
          const href = a.getAttribute("href").trim();
          if (!href || href.endsWith("#_blank") || /^(mailto|tel):/i.test(href)) return;
          a.setAttribute("href", `${href.replace(/#$/, "")}#_blank`);
        });
        return;
      }
      element.querySelectorAll('[style*="ffb500" i]').forEach((span) => {
        const text = span.textContent.replace(/ /g, " ").trim();
        if (!text) return;
        const strong = element.ownerDocument.createElement("strong");
        const em = element.ownerDocument.createElement("em");
        em.textContent = text;
        strong.appendChild(em);
        let target = span;
        let parent = span.parentElement;
        while (parent && (parent.tagName === "B" || parent.tagName === "STRONG" || parent.classList && parent.classList.contains("futura-bold")) && parent.textContent.replace(/ /g, " ").trim() === text) {
          target = parent;
          parent = parent.parentElement;
        }
        let next = target.nextSibling;
        while (next && next.nodeType === 3 && !next.textContent.trim()) next = next.nextSibling;
        const alreadyHasBr = next && next.nodeType === 1 && next.tagName === "BR";
        if (alreadyHasBr) {
          target.replaceWith(strong);
        } else {
          target.replaceWith(strong, element.ownerDocument.createElement("br"));
        }
      });
      [...element.querySelectorAll("p")].forEach((p) => {
        const kids = [...p.childNodes].filter((n) => {
          if (n.nodeType === 3) return n.textContent.trim() !== "";
          if (n.nodeType === 1 && n.tagName === "BR") return false;
          return n.nodeType === 1;
        });
        if (kids.length !== 1) return;
        const only = kids[0];
        const isLabel = only.nodeType === 1 && (only.tagName === "B" || only.tagName === "STRONG" || only.classList && only.classList.contains("futura-bold"));
        if (!isLabel) return;
        const nextP = p.nextElementSibling;
        if (!nextP || nextP.tagName !== "P") return;
        nextP.insertBefore(element.ownerDocument.createElement("br"), nextP.firstChild);
        nextP.insertBefore(only, nextP.firstChild);
        p.remove();
      });
      element.querySelectorAll(".standalone-link a").forEach((a) => {
        if (a.querySelector("strong")) return;
        const strong = element.ownerDocument.createElement("strong");
        while (a.firstChild) strong.appendChild(a.firstChild);
        a.appendChild(strong);
      });
    }
    if (hookName === TransformHook.afterTransform) {
      WebImporter.DOMUtils.remove(element, [
        "#header",
        "footer#footer",
        ".c-back-to-top"
      ]);
      if (isSkinnedContent) {
        WebImporter.DOMUtils.remove(element, ["#publishedDate", ".container.c-disclaimer.page-section"]);
        if (isIvsTreatment) {
          element.querySelectorAll('a[href="#disclaimer"]').forEach((a) => {
            const sup = a.querySelector("sup");
            if (sup) a.replaceWith(sup);
            else a.replaceWith(...a.childNodes);
          });
          const hiw = [...element.querySelectorAll("h3")].find((h) => h.textContent.replace(/ /g, " ").trim() === "How it works" && !h.querySelector("strong, b"));
          if (hiw) {
            const strong = element.ownerDocument.createElement("strong");
            while (hiw.firstChild) strong.appendChild(hiw.firstChild);
            hiw.appendChild(strong);
          }
        }
      } else {
        WebImporter.DOMUtils.remove(element, [
          ".c-disclaimer",
          "#publishedDate"
        ]);
      }
      WebImporter.DOMUtils.remove(element, [
        "#businessUnitTag",
        "#hiddenPublishedDate"
      ]);
      WebImporter.DOMUtils.remove(element, ["input", "link", "noscript"]);
      const TRACKING_HOST_RE = /(demdex\.net|munchkin|marketo|omtrdc\.net|everesttech\.net|adobedtm|contextweb\.com|thrtle\.com|doubleclick|scorecardresearch|bidswitch|adnxs)/i;
      const PLACEHOLDER_RE = /(\{\{|\}\}|\$\{|%7B%7B|%24%7B)/;
      const isOffDomain = (ref) => /^https?:\/\//i.test(ref) && !/(^|\.)(stryker\.com|aem\.page|aem\.live|hlx\.(page|live))/i.test(ref);
      element.querySelectorAll("img[src], a[href], iframe[src], iframe[data-src]").forEach((node) => {
        const ref = node.getAttribute("src") || node.getAttribute("href") || node.getAttribute("data-src") || "";
        const isPixel = node.tagName === "IMG" && !node.getAttribute("alt") && isOffDomain(ref);
        if (TRACKING_HOST_RE.test(ref) || PLACEHOLDER_RE.test(ref) || isPixel) {
          const wrapper = node.closest("p, picture, div") || node;
          wrapper.remove();
        }
      });
      element.querySelectorAll("p").forEach((p) => {
        if (!p.textContent.trim() && !p.querySelector("img, picture, a")) p.remove();
      });
      const hostRe = sourceHostFor(payload);
      element.querySelectorAll("a[href]").forEach((a) => {
        const rewritten = rewriteSourceLink(a.getAttribute("href"), hostRe);
        if (rewritten !== null) a.setAttribute("href", rewritten);
      });
      if (isSkinnedContent) return;
      element.querySelectorAll("h1").forEach((h1) => {
        const h2 = element.ownerDocument.createElement("h2");
        [...h1.attributes].forEach((attr) => h2.setAttribute(attr.name, attr.value));
        while (h1.firstChild) h2.appendChild(h1.firstChild);
        h1.replaceWith(h2);
      });
    }
  }

  // tools/importer/import-news-landing.js
  var PAGE_TEMPLATE = {
    name: "news-landing",
    description: "www.stryker.com news landing pages: Columns (page-title) with the H1, then Tabs Corp (filtered) \u2014 Pages (the landing folder), Items (source data-list-size), Showing / Read More / Load More labels and one row per tab (label | tags; no tag = every page). `published` + `last-updated: show` for the Last Updated line.",
    urls: [
      "https://www.stryker.com/us/en/about/governance/cyber-security/product-security.html",
      "https://www.stryker.com/us/en/acute-care/news.html",
      "https://www.stryker.com/us/en/ent/news.html",
      "https://www.stryker.com/us/en/orthopaedic-instruments/news.html",
      "https://www.stryker.com/us/en/sustainability/news.html",
      "https://www.stryker.com/us/en/endoscopy/news.html",
      "https://www.stryker.com/us/en/communications/news.html",
      "https://www.stryker.com/us/en/emergency-care/news.html",
      "https://www.stryker.com/us/en/sage/news.html",
      "https://www.stryker.com/us/en/smart-care/news.html"
    ],
    blocks: []
  };
  var transformers = [transform];
  function executeTransformers(hookName, element, payload) {
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: PAGE_TEMPLATE });
    transformers.forEach((fn) => {
      try {
        fn.call(null, hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  var clean = (s) => (s || "").replace(/\s+/g, " ").trim();
  var ALSO_TAGGED = {
    "/us/en/acute-care/news": [
      "stryker:business-unit/acute-care/news",
      "stryker:business-unit/acute-care/news/articles",
      "stryker:custom/acute-care/acute-care-bu-news"
    ],
    // the Communications newsroom lists two features that now live in /us/en/about/news/2024/
    // features/ (their /us/en/communications/news/ links redirect there), tagged innovation and
    // research as the tab on the page
    "/us/en/communications/news": [
      "stryker:content-type/news/communications/innovation-and-research"
    ]
  };
  var GOLD = /(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))/i;
  function publishedDate(document) {
    var _a;
    const value = ((_a = document.querySelector("#hiddenPublishedDate")) == null ? void 0 : _a.getAttribute("value")) || "";
    const m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : "";
  }
  function tagName(path) {
    const m = path.match(/^\/etc\/tags\/([^/]+)\/(.+)$/);
    return m ? `${m[1]}:${m[2]}` : "";
  }
  function pageTitle(document, hero) {
    var _a;
    const src = hero == null ? void 0 : hero.querySelector("h1");
    if (!src) return [];
    const h1 = document.createElement("h1");
    const title = clean(src.textContent);
    const gold = GOLD.test(src.getAttribute("style") || "") || [...src.querySelectorAll("[style]")].some((el) => GOLD.test(el.getAttribute("style")));
    if (gold) {
      const strong = document.createElement("strong");
      const em = document.createElement("em");
      em.textContent = title;
      strong.append(em);
      h1.append(strong);
    } else {
      h1.textContent = title;
    }
    const cell = [h1];
    const intro = clean((_a = hero.querySelector("p.content")) == null ? void 0 : _a.textContent);
    if (intro) {
      const p = document.createElement("p");
      p.textContent = intro;
      cell.push(p);
    }
    return [WebImporter.Blocks.createBlock(document, { name: "Columns (page-title)", cells: [[cell]] })];
  }
  function newsList(document, widget, path) {
    var _a, _b;
    const rows = [["Pages", `${path}/`]];
    if (ALSO_TAGGED[path]) rows.push(["Also tagged", ALSO_TAGGED[path].join(", ")]);
    const size = widget.getAttribute("data-list-size");
    if (size) rows.push(["Items", size]);
    const items = [...widget.querySelectorAll("div.news")];
    const show = [
      items.some((it) => it.querySelector("img")) && "image",
      items.some((it) => {
        var _a2;
        return clean((_a2 = it.querySelector("p")) == null ? void 0 : _a2.textContent);
      }) && "description"
    ].filter(Boolean);
    if (show.length) rows.push(["Show", show.join(", ")]);
    const countText = (_a = widget.querySelector(".news-count-indicator")) == null ? void 0 : _a.getAttribute("data-text");
    if (countText) rows.push(["Showing", countText.replace(/\$\{(\w+)\}/g, "{$1}")]);
    const readMore = clean((_b = widget.querySelector("a.action-link")) == null ? void 0 : _b.textContent);
    if (readMore) rows.push(["Read More", readMore]);
    const loadMore = [...widget.querySelectorAll("button")].find((b) => /load more/i.test(b.textContent));
    if (loadMore) rows.push(["Load More", clean(loadMore.textContent)]);
    widget.querySelectorAll(".tab-link").forEach((tab) => {
      const tags = (tab.getAttribute("data-tags") || "").split(/\s+/).filter((t) => t && t !== "show-all-news").map(tagName).filter(Boolean);
      rows.push([clean(tab.textContent), tags.join(", ")]);
    });
    return WebImporter.Blocks.createBlock(document, { name: "Tabs Corp (filtered)", cells: rows });
  }
  function copyInline(document, from, to) {
    from.childNodes.forEach((n) => {
      var _a, _b;
      if (n.nodeType === 3) to.append(document.createTextNode(n.textContent.replace(/\u00a0/g, " ")));
      else if (n.nodeName === "BR") to.append(document.createElement("br"));
      else if (n.nodeName === "A") {
        const a = document.createElement("a");
        a.href = n.getAttribute("href");
        if (n.querySelector(".standalone-link") || n.closest(".standalone-link")) {
          const u = document.createElement("u");
          u.textContent = clean(n.textContent);
          a.append(u);
          const strong = document.createElement("strong");
          strong.append(a);
          to.append(strong);
          return;
        }
        copyInline(document, n, a);
        to.append(a);
      } else if (n.nodeName === "B" || n.nodeName === "STRONG" || ((_a = n.classList) == null ? void 0 : _a.contains("futura-bold"))) {
        if (((_b = to.closest) == null ? void 0 : _b.call(to, "strong")) || n.querySelector(".standalone-link, a")) copyInline(document, n, to);
        else {
          const strong = document.createElement("strong");
          copyInline(document, n, strong);
          to.append(strong);
        }
      } else if (n.nodeType === 1) copyInline(document, n, to);
    });
  }
  function sizeFactor(el, root) {
    let factor = 1;
    for (let n = el; n && n !== root; n = n.parentElement) {
      const m = (n.className || "").toString().match(/fontsize-(\d+)(?:-(\d+))?em/);
      if (m) factor *= m[2] ? Number(`${m[1]}.${m[2]}`) : Number(m[1]) / (Number(m[1]) >= 5 ? 10 : 1);
    }
    return factor;
  }
  function isLargeBoldLabel(p) {
    const text = clean(p.textContent);
    if (!text || p.querySelector("a")) return false;
    const bold = [...p.querySelectorAll("b, strong, .futura-bold")].find((b) => clean(b.textContent) === text);
    if (!bold) return false;
    const inner = [...bold.querySelectorAll("*")].filter((n) => clean(n.textContent) === text).pop() || bold;
    return sizeFactor(inner, p) > 1.25;
  }
  function disclaimerSection(document) {
    const paras = [...document.querySelectorAll(".c-disclaimer p:not(#publishedDate)")].map((src) => {
      const p = document.createElement("p");
      copyInline(document, src, p);
      return clean(p.textContent) ? p : null;
    }).filter(Boolean);
    if (!paras.length) return [];
    return [
      document.createElement("hr"),
      ...paras,
      WebImporter.Blocks.createBlock(document, { name: "Section Metadata", cells: { style: "disclaimer" } })
    ];
  }
  function asideText(document) {
    const rte = [...document.querySelectorAll(".c-rich-text-editor")].find((el) => !el.closest(".c-newsandannouncements") && clean(el.textContent));
    if (!rte) return { nodes: [], large: false, serif: false };
    const nodes = [];
    rte.querySelectorAll("p, ul, ol, h1, h2, h3, h4, h5, h6").forEach((el) => {
      if (el.parentElement.closest("ul, ol")) return;
      if (/^H\d$/.test(el.nodeName)) {
        const h = document.createElement(el.nodeName.toLowerCase());
        copyInline(document, el, h);
        const { firstChild: first, lastChild: last } = h;
        if ((first == null ? void 0 : first.nodeType) === 3) first.textContent = first.textContent.trimStart();
        if ((last == null ? void 0 : last.nodeType) === 3) last.textContent = last.textContent.trimEnd();
        if (clean(h.textContent)) nodes.push(h);
        return;
      }
      if (el.nodeName === "P") {
        if (isLargeBoldLabel(el)) {
          const h3 = document.createElement("h3");
          const strong = document.createElement("strong");
          strong.textContent = clean(el.textContent);
          h3.append(strong);
          nodes.push(h3);
          return;
        }
        const p = document.createElement("p");
        copyInline(document, el, p);
        if (clean(p.textContent)) nodes.push(p);
        return;
      }
      const list = document.createElement(el.nodeName.toLowerCase());
      el.querySelectorAll(":scope > li").forEach((li) => {
        const item = document.createElement("li");
        copyInline(document, li, item);
        list.append(item);
      });
      nodes.push(list);
    });
    const texts = [...rte.querySelectorAll("p, li")].filter((el) => clean(el.textContent));
    const large = texts.length > 0 && texts.every((el) => {
      const span = el.querySelector(".fontsize-1-25em");
      return span && clean(span.closest("p, li").textContent) === clean(el.textContent) && [...el.querySelectorAll(".fontsize-1-25em")].map((x) => clean(x.textContent)).join(" ") === clean(el.textContent);
    });
    const serif = texts.length > 0 && texts.every((el) => [...el.querySelectorAll(".urw-egyptienne")].map((x) => clean(x.textContent)).join(" ") === clean(el.textContent));
    const boxed = !!rte.querySelector(".dimensional-box");
    const standalone = !!rte.querySelector(".standalone-link");
    const content = boxed ? [WebImporter.Blocks.createBlock(document, { name: "Panel (left)", cells: [[nodes]] })] : nodes;
    return {
      nodes: content,
      large,
      serif,
      standalone
    };
  }
  var import_news_landing_default = {
    transform: (payload) => {
      const { document, url, params } = payload;
      const source = new URL(params.originalURL || url);
      const rawPath = source.pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      const published = publishedDate(document);
      const dateLine = document.querySelector("#publishedDate");
      const showDate = !!dateLine && !dateLine.classList.contains("hidden");
      const meta = WebImporter.Blocks.getMetadata(document);
      const main = document.createElement("div");
      main.append(...pageTitle(document, document.querySelector(".c-page-hero")));
      const widget = document.querySelector('.c-newsandannouncements[data-widget="stryker-news"]');
      if (widget) {
        const aside = asideText(document);
        main.append(document.createElement("hr"), newsList(document, widget, path), ...aside.nodes);
        const style = [
          "flex",
          "flex-67-33",
          aside.serif && "serif",
          aside.large && "p-1-25",
          aside.standalone && "standalone-url"
        ].filter(Boolean).join(", ");
        main.append(WebImporter.Blocks.createBlock(document, { name: "Section Metadata", cells: { style } }));
      }
      main.append(...disclaimerSection(document));
      document.body.replaceChildren(main);
      executeTransformers("afterTransform", main, payload);
      if (meta.Title) meta.Title = meta.Title.replace(/\s*\|\s*Stryker\s*$/i, "");
      meta.site = "corp";
      if (published) meta.published = published;
      if (published && showDate) meta["last-updated"] = "show";
      main.append(WebImporter.Blocks.getMetadataBlock(document, meta));
      return [{
        element: main,
        path,
        report: {
          title: meta.Title || document.title,
          template: PAGE_TEMPLATE.name,
          tabs: widget ? widget.querySelectorAll(".tab-link").length : 0,
          "list-size": (widget == null ? void 0 : widget.getAttribute("data-list-size")) || "",
          "last-updated": published && showDate ? "show" : ""
        }
      }];
    }
  };
  return __toCommonJS(import_news_landing_exports);
})();
