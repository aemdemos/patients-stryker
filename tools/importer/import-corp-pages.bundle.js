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
  var __objRest = (source, exclude) => {
    var target = {};
    for (var prop in source)
      if (__hasOwnProp.call(source, prop) && exclude.indexOf(prop) < 0)
        target[prop] = source[prop];
    if (source != null && __getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(source)) {
        if (exclude.indexOf(prop) < 0 && __propIsEnum.call(source, prop))
          target[prop] = source[prop];
      }
    return target;
  };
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

  // tools/importer/import-corp-pages.js
  var import_corp_pages_exports = {};
  __export(import_corp_pages_exports, {
    default: () => import_corp_pages_default
  });

  // tools/importer/transformers/corp-text-markers.js
  var STD_DRAFT_IMPORT = typeof STD_DRAFT !== "undefined" && STD_DRAFT === true;
  var STD_REVIEW_IMPORT = STD_DRAFT_IMPORT && typeof STD_REVIEW_PAGES !== "undefined" && STD_REVIEW_PAGES === true;
  function stdProductPage(doc) {
    var _a;
    return STD_DRAFT_IMPORT && ((_a = doc == null ? void 0 : doc.body) == null ? void 0 : _a.getAttribute("data-template")) === "product-detail";
  }
  function stdReviewPage(doc) {
    return STD_REVIEW_IMPORT && stdProductPage(doc);
  }
  var SIZE_WORDS = {
    "0-8": "s",
    "1-25": "l",
    "1-5": "xl",
    "1-75": "xxl",
    2: "xxxl",
    "2-5": "xxxxl"
  };
  var COLOURS = ["gold", "white", "blue", "purple", "teal", "grey", "light-gray"];
  var EXTRA_COLOURS = {
    black: "black",
    "dark-gold": "darkgold",
    "mid-grey": "midgrey",
    "pale-grey": "palegrey",
    // the rarer text colours authors set on stryker.com, at their exact values
    charcoal: "charcoal",
    jet: "jet",
    black54: "black54",
    dimgrey: "dimgrey",
    steelgrey: "steelgrey",
    smoke: "smoke",
    mist: "mist",
    plum: "plum",
    petrol: "petrol",
    ocean: "ocean"
  };
  var LOOKS = [
    "rule-gold",
    "box-gold",
    "box-blue",
    "box-purple",
    "box-teal",
    "box-dark",
    "box-dark-purple-gradient",
    "box-dark-blue-gradient",
    "box-dark-gold",
    "box-gold-gradient",
    "box-gray-gradient",
    "box-teal-gradient",
    "box-orange-gradient",
    "box-mid-gray",
    "box-pale-gray",
    "box-black"
  ];
  var HEADLINE_STEPS = [1.5, 2, 3, 4.5];
  var STEP_OF = {
    s: 0.8,
    l: 1.25,
    xl: 1.5,
    xxl: 1.75,
    xxxl: 2,
    xxxxl: 2.5
  };
  var stepOff = (w, n) => Math.abs(Math.log(STEP_OF[w] / n));
  var nearestStep = (n) => Object.keys(STEP_OF).reduce((a, b) => stepOff(b, n) < stepOff(a, n) ? b : a);
  var oneSize = (words) => {
    const sizes = words.filter((w) => STEP_OF[w]);
    if (sizes.length < 2) return words;
    const step = nearestStep(sizes.reduce((p, w) => p * STEP_OF[w], 1));
    return [...words.filter((w) => !STEP_OF[w]), step];
  };
  var headlineWord = (n) => {
    const off = (step2) => Math.abs(Math.log(step2 / n));
    const step = HEADLINE_STEPS.reduce((a, b) => off(b) < off(a) ? b : a);
    return `hl${String(step).replace(".", "")}`;
  };
  function markerWords(raw, dropped) {
    return raw.split(",").map((c) => c.trim().toLowerCase()).flatMap((c) => {
      let m = c.match(/^(?:text|size)-(\d+(?:-\d+)?)(?:em)?$/);
      if (m && SIZE_WORDS[m[1]]) return [SIZE_WORDS[m[1]]];
      if (m && m[1] === "1") return [];
      if (m && /^\d+(-\d+)?$/.test(m[1])) {
        const n = Number(m[1].replace("-", "."));
        const steps = Object.keys(SIZE_WORDS).map((k) => [Number(String(k).replace("-", ".")), SIZE_WORDS[k]]);
        const off = ([v]) => Math.abs(Math.log(v / n));
        return [steps.reduce((a, b) => off(b) < off(a) ? b : a)[1]];
      }
      m = c.match(/^(?:headline-(\d+(?:-\d+)?)|size-(\d+(?:-\d+)?)-?vw)$/);
      if (m) return [headlineWord(Number((m[1] || m[2]).replace("-", ".")))];
      m = c.match(/^color-([a-z-]+)$/);
      if (m && COLOURS.includes(m[1])) return [m[1]];
      if (m && EXTRA_COLOURS[m[1]]) return [EXTRA_COLOURS[m[1]]];
      if (c === "serif") return ["serif"];
      if (c === "body-font") return ["body"];
      if (c === "futura-bold") return ["sans"];
      if (c === "std-sans") return ["std-sans"];
      if (LOOKS.includes(c)) return [c];
      dropped.add(c);
      return [];
    });
  }
  var INLINE = /* @__PURE__ */ new Set(["A", "B", "BR", "DEL", "EM", "I", "S", "SPAN", "STRONG", "SUB", "SUP", "U"]);
  var TOKEN = /\[\[([^\][]+)\]|\]/g;
  var containerOf = (node) => {
    let el = node.parentElement;
    while (el && INLINE.has(el.tagName) && el.parentElement) el = el.parentElement;
    return el;
  };
  var SIZE_SET = /* @__PURE__ */ new Set([...Object.values(SIZE_WORDS), "hl15", "hl2", "hl3", "hl45"]);
  var COLOUR_SET = /* @__PURE__ */ new Set([...COLOURS, ...Object.values(EXTRA_COLOURS)]);
  function kindOf(word) {
    if (SIZE_SET.has(word)) return "size";
    if (COLOUR_SET.has(word)) return "colour";
    if (["serif", "body", "sans"].includes(word)) return "font";
    return "";
  }
  function convertContainer(nodes, dropped, chains = false) {
    const tokens = [];
    let offset = 0;
    let all = "";
    nodes.forEach((node) => {
      const value = node.nodeValue;
      TOKEN.lastIndex = 0;
      let m = TOKEN.exec(value);
      while (m) {
        const end = m.index + m[0].length;
        tokens.push({
          node,
          start: m.index,
          end,
          at: offset + m.index,
          to: offset + end,
          raw: m[1]
        });
        m = TOKEN.exec(value);
      }
      offset += value.length;
      all += value;
    });
    const stack = [];
    const pairs = [];
    tokens.forEach((t) => {
      if (t.raw !== void 0) {
        stack.push(t);
      } else if (stack.length) {
        const open = stack.pop();
        open.close = t;
        t.pair = open;
        pairs.push(open);
      } else {
        t.literal = true;
      }
    });
    stack.forEach((t) => {
      t.literal = true;
    });
    const between = (a, b) => all.slice(a.to, b.at);
    const gap = (a, b) => (chains ? between(a, b).replace(/\[\[[^\][]+\]|\]/g, "") : between(a, b)).trim() === "";
    pairs.sort((a, b) => a.at - b.at).forEach((p) => {
      p.words = markerWords(p.raw, dropped);
    });
    pairs.forEach((inner) => {
      const outer = pairs.find((o) => o !== inner && o.at < inner.at && o.close.at > inner.close.at && gap(o, inner) && gap(inner.close, o.close));
      if (!outer) return;
      let target = outer;
      while (target.into) target = target.into;
      if (chains) {
        const kinds = inner.words.map(kindOf);
        const innerText = inner.words.some((x) => STEP_OF[x]);
        target.words = target.words.filter((w) => !kindOf(w) || !kinds.includes(kindOf(w)) || innerText && STEP_OF[w]);
      }
      target.words.push(...inner.words);
      inner.merged = true;
      inner.into = target;
    });
    pairs.forEach((p) => {
      p.hadFont = p.words.some((w) => w === "serif" || w === "body");
    });
    pairs.forEach((p) => {
      if (!p.words.includes("std-sans")) return;
      const target = p.merged ? p.into : p;
      if (p.merged) {
        const font = target.words.some((w) => w === "serif" || w === "body") || target.hadFont;
        target.words = target.words.filter((w) => w !== "serif" && w !== "body" && w !== "std-sans");
        if (font) target.words.push("sans");
        return;
      }
      const around = pairs.some((o) => o !== p && o.at < p.at && o.close.at > p.close.at && (o.merged ? o.into : o).words.some((w) => w === "serif" || w === "body"));
      p.words = p.words.filter((w) => w !== "std-sans");
      if (around) p.words.push("sans");
    });
    tokens.filter((t) => !t.literal).sort((a, b) => b.at - a.at).forEach((t) => {
      const open = t.raw !== void 0 ? t : t.pair;
      const unique = [...new Set(oneSize(open.words))];
      const words = [...unique.filter((w) => !/\d/.test(w)), ...unique.filter((w) => /\d/.test(w))];
      let out = "";
      if (!open.merged && words.length) out = t.raw !== void 0 ? `:start-${words.join("-")}:` : ":end:";
      t.node.nodeValue = t.node.nodeValue.slice(0, t.start) + out + t.node.nodeValue.slice(t.end);
    });
  }
  function bracketsToMarkers(main) {
    const doc = main.ownerDocument;
    const walker = doc.createTreeWalker(
      main,
      4
      /* NodeFilter.SHOW_TEXT */
    );
    const byContainer = /* @__PURE__ */ new Map();
    let node = walker.nextNode();
    while (node) {
      if (node.nodeValue.includes("[") || node.nodeValue.includes("]")) {
        const container = containerOf(node);
        if (container && !container.closest("code, pre, script, style")) {
          if (!byContainer.has(container)) byContainer.set(container, []);
        }
      }
      node = walker.nextNode();
    }
    const dropped = /* @__PURE__ */ new Set();
    byContainer.forEach((_, container) => {
      const texts = [];
      const tw = doc.createTreeWalker(container, 4);
      let t = tw.nextNode();
      while (t) {
        if (containerOf(t) === container) texts.push(t);
        t = tw.nextNode();
      }
      if (texts.some((x) => x.nodeValue.includes("[["))) convertContainer(texts, dropped, stdProductPage(doc));
      if (!texts.some((x) => x.nodeValue.includes(":start-sans:") || x.nodeValue.includes("-sans:"))) return;
      container.normalize();
      const joined = [];
      const jw = doc.createTreeWalker(container, 4);
      for (let j = jw.nextNode(); j; j = jw.nextNode()) joined.push(j);
      joined.forEach((x) => {
        x.nodeValue = x.nodeValue.replace(
          /:start-sans::start-([a-z0-9-]+):([^:]*?):end::end:/g,
          (all, inner, words) => {
            const list = [.../* @__PURE__ */ new Set([...inner.split("-"), "sans"])];
            const ordered = [...list.filter((w) => !/\d/.test(w)), ...list.filter((w) => /\d/.test(w))];
            return `:start-${ordered.join("-")}:${words}:end:`;
          }
        ).replace(
          /:start-([a-z0-9-]*?)-?sans::start-([a-z0-9-]+):([^:]*?):end::end:/g,
          (all, outer, inner, words) => {
            const list = [.../* @__PURE__ */ new Set([...outer.split("-").filter(Boolean), ...inner.split("-"), "sans"])];
            const ordered = [...list.filter((w) => !/\d/.test(w)), ...list.filter((w) => /\d/.test(w))];
            return `:start-${ordered.join("-")}:${words}:end:`;
          }
        );
      });
    });
    return [...dropped];
  }
  var ADDRESS_GUARD = /((?:https?|urn)\S*?)(:(?:start-[a-z0-9-]+|end):)/gi;
  function keepMarkersReadable(main) {
    if (stdReviewPage(main.ownerDocument)) main.normalize();
    const walker = main.ownerDocument.createTreeWalker(
      main,
      4
      /* NodeFilter.SHOW_TEXT */
    );
    let node = walker.nextNode();
    while (node) {
      ADDRESS_GUARD.lastIndex = 0;
      if (ADDRESS_GUARD.test(node.nodeValue)) node.nodeValue = node.nodeValue.replace(ADDRESS_GUARD, "$1 $2");
      node = walker.nextNode();
    }
  }
  function spacesOutsideFormatting(root) {
    const doc = root.ownerDocument;
    [...root.querySelectorAll("strong, b, em, i, u, a")].reverse().forEach((el) => {
      let tail = el.lastChild;
      while (tail && tail.nodeType === 3 && !tail.nodeValue.trim()) tail = tail.previousSibling;
      if (tail && tail.nodeName === "BR" && tail.previousSibling) {
        while (el.lastChild !== tail) el.after(el.lastChild);
        el.after(tail);
      }
      const first = el.firstChild;
      if (first && first.nodeType === 3 && /^[\s\u00a0]+\S/.test(first.nodeValue)) {
        first.nodeValue = first.nodeValue.replace(/^[\s\u00a0]+/, "");
        const prev = el.previousSibling;
        if (!(prev && prev.nodeType === 3 && /[\s\u00a0]$/.test(prev.nodeValue))) el.before(doc.createTextNode(" "));
      }
      const last = el.lastChild;
      if (last && last.nodeType === 3 && /\S[\s\u00a0]+$/.test(last.nodeValue)) {
        last.nodeValue = last.nodeValue.replace(/[\s\u00a0]+$/, "");
        const next = el.nextSibling;
        if (!(next && next.nodeType === 3 && /^[\s\u00a0]/.test(next.nodeValue))) el.after(doc.createTextNode(" "));
      }
    });
  }
  function contentImageLinks(element) {
    const doc = element.ownerDocument;
    element.querySelectorAll('img[src*="/is/content/"]').forEach((img) => {
      const src = img.getAttribute("src");
      if (/\.(m3u8|mpd|mp4|webm|mov)(\?|$)/i.test(src) || img.closest("a")) return;
      const a = doc.createElement("a");
      a.setAttribute("href", src);
      a.textContent = img.getAttribute("alt") || src;
      (img.closest("picture") || img).replaceWith(a);
    });
  }
  function transform(hookName, element, payload) {
    if (hookName !== "afterTransform" || !STD_DRAFT_IMPORT) return;
    const dropped = bracketsToMarkers(element);
    keepMarkersReadable(element);
    if (stdProductPage(element.ownerDocument)) spacesOutsideFormatting(element);
    if (stdProductPage(element.ownerDocument)) contentImageLinks(element);
    if (payload && dropped.length) payload.textMarkersDropped = dropped;
  }

  // tools/importer/parsers/video.js
  var DM_HOST = "https://media-assets.stryker.com";
  function encodePath(path) {
    return path.split("/").map((part) => encodeURIComponent(part)).join("/");
  }
  function videoLink(element, document) {
    const a = document.createElement("a");
    const dm = element.querySelector("[data-asset-path]");
    if (dm) {
      const assetPath = dm.getAttribute("data-asset-path");
      const videoServer = dm.getAttribute("data-videoserver") || `${DM_HOST}/is/content/`;
      const imageServer = dm.getAttribute("data-imageserver") || `${DM_HOST}/is/image/`;
      const modifiers = dm.getAttribute("data-viewermodifiers") || "";
      const modifierPoster = (modifiers.match(/(?:^|&)VideoPlayer\.posterimage=([^&]+)/i) || [])[1];
      const poster = dm.getAttribute("data-posterimage") || modifierPoster && decodeURIComponent(modifierPoster.replace(/\+/g, " ")).trim() || assetPath;
      a.href = `${videoServer}${encodePath(assetPath)}.m3u8?poster=${imageServer}${encodePath(poster)}?fit=constrain,1&wid=909&hei=511`;
      a.textContent = (dm.getAttribute("data-asset-name") || assetPath.split("/").pop()).replace(/\.[a-z0-9]+$/i, "");
      return a;
    }
    const iframe = element.querySelector('iframe[src*="youtube"], iframe[data-src*="youtube"]');
    const src = iframe && (iframe.getAttribute("src") || iframe.getAttribute("data-src"));
    const id = src && (src.match(/(?:embed\/|v=|youtu\.be\/)([\w-]{11})/) || [])[1];
    if (!id) return null;
    a.href = `https://www.youtube.com/watch?v=${id}`;
    a.textContent = iframe.getAttribute("title") || a.href;
    return a;
  }
  function videoOptions(element) {
    var _a;
    const box = element.closest(".c-standalone-video") || element.querySelector(".c-standalone-video") || element;
    const options = [];
    if (box.matches(".black-border, .gray-border") && !box.matches(".hide-border")) options.push("border");
    const modifiers = ((_a = element.querySelector("[data-viewermodifiers]")) == null ? void 0 : _a.getAttribute("data-viewermodifiers")) || "";
    if (/(?:^|&)VideoPlayer\.autoplay=1/i.test(modifiers)) options.push("autoplay");
    if (/(?:^|&)VideoPlayer\.loop=1/i.test(modifiers)) options.push("loop");
    return options;
  }
  function parse(element, { document }) {
    const link2 = videoLink(element, document);
    if (!link2) return;
    const cells = [[link2]];
    const options = STD_DRAFT_IMPORT ? videoOptions(element) : [];
    const name = options.length ? `Video (${options.join(", ")})` : "Video";
    element.replaceWith(WebImporter.Blocks.createBlock(document, { name, cells }));
  }

  // tools/importer/parsers/cards-corp-resources.js
  var SOURCE_ORIGIN = "https://www.stryker.com";
  function text(el) {
    return (el && el.textContent ? el.textContent : "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }
  function absolute(href) {
    return href && href.startsWith("/") && !href.startsWith("//") ? `${SOURCE_ORIGIN}${href}` : href;
  }
  function newTab(source, href) {
    if (!href || href.includes("#")) return href;
    const isPdf = /\.pdf(\?|$)/i.test(href);
    const blank = (source.getAttribute("target") || "").toLowerCase() === "_blank";
    return isPdf || blank ? `${href}#_blank` : href;
  }
  function parse2(element, { document }) {
    const items = [...element.querySelectorAll(".item")];
    const rows = items.map((item) => {
      const title = item.querySelector(".title, h5, h4");
      const link2 = title && title.closest("a[href]") || item.querySelector("a[href]");
      const img = item.querySelector("img");
      if (!img || !link2 && !text(title)) return null;
      const src = absolute(img.getAttribute("src"));
      const cover = document.createElement("a");
      cover.href = src;
      const alt = img.getAttribute("alt") || "";
      cover.textContent = alt.trim() ? alt : src;
      const h5 = document.createElement("h5");
      if (!link2) {
        h5.textContent = text(title);
        return [cover, h5];
      }
      const a = document.createElement("a");
      a.href = newTab(link2, absolute(link2.getAttribute("href")));
      a.textContent = text(title) || text(link2);
      h5.append(a);
      return [cover, h5];
    }).filter(Boolean);
    if (!rows.length) {
      element.remove();
      return;
    }
    const sixUp = items.some((item) => /\bcol-md-2\b/.test(item.className));
    const name = sixUp ? "Cards Corp (resources, six-up)" : "Cards Corp (resources)";
    element.replaceWith(WebImporter.Blocks.createBlock(document, { name, cells: rows }));
  }

  // tools/importer/parsers/cards-corp-teaser.js
  var SOURCE_HOST = "www.stryker.com";
  function pagePath(item) {
    const a = item.querySelector("h3 a[href]") || item.querySelector("a.action-link[href]");
    if (!a) return null;
    let url;
    try {
      url = new URL(a.getAttribute("href"), `https://${SOURCE_HOST}/`);
    } catch (e) {
      return null;
    }
    if (url.hostname !== SOURCE_HOST || !url.pathname.startsWith("/us/")) return null;
    if (/^\/content\/dam\//.test(url.pathname) || /\.(pdf|jpe?g|png|gif|zip|docx?|xlsx?|pptx?|mp4)$/i.test(url.pathname)) return null;
    const path = url.pathname.replace(/\.html?$/i, "").split("/").map((seg) => seg.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).join("/");
    return path.replace(/(^|\/)index$/, "$1");
  }
  function clean(text5) {
    return (text5 || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function link(document, source, text5) {
    const a = document.createElement("a");
    a.setAttribute("href", source.getAttribute("href"));
    a.textContent = text5;
    return a;
  }
  function imageCell(item, document) {
    const source = item.querySelector(".img-cont img, img");
    if (!source) return "";
    const img = document.createElement("img");
    img.setAttribute("src", source.getAttribute("src"));
    img.setAttribute("alt", source.getAttribute("alt") || "");
    return [img];
  }
  function textCell(item, document) {
    const body = [];
    const title = item.querySelector("h3");
    if (title && clean(title.textContent)) {
      const h3 = document.createElement("h3");
      const titleLink = title.querySelector("a[href]");
      const sans = stdProductPage(document) && title.classList.contains("futura-bold");
      const words = (t) => sans ? `[[futura-bold]${t}]` : t;
      if (titleLink) h3.append(link(document, titleLink, words(clean(titleLink.textContent))));
      else h3.textContent = words(clean(title.textContent));
      body.push(h3);
    }
    item.querySelectorAll(".desc-container > p, :scope > p.description").forEach((source) => {
      if (!clean(source.textContent)) return;
      const p = document.createElement("p");
      p.textContent = clean(source.textContent);
      body.push(p);
    });
    const cta = item.querySelector("a.action-link[href]");
    if (cta && clean(cta.textContent)) {
      const a = link(document, cta, "");
      const u = document.createElement("u");
      u.textContent = clean(cta.textContent);
      a.append(u);
      const strong = document.createElement("strong");
      strong.append(a);
      const p = document.createElement("p");
      p.append(strong);
      body.push(p);
    }
    return body;
  }
  function parse3(element, { document, linkOnly = false }) {
    const items = [...element.querySelectorAll(".item")].filter((item) => item.querySelector("img, h3"));
    if (!items.length) return;
    const cells = items.map((item) => {
      const path = linkOnly && pagePath(item);
      if (path) {
        const a = document.createElement("a");
        a.setAttribute("href", path);
        a.textContent = path;
        return [a];
      }
      return [imageCell(item, document), textCell(item, document)];
    });
    const cols = items[0].className;
    let variant = "";
    if (/\bcol-sm-4\b/.test(cols)) variant = ", three-up";
    else if (/\bcol-sm-6\b/.test(cols)) variant = ", two-up";
    element.replaceWith(WebImporter.Blocks.createBlock(document, { name: `Cards Corp (teaser${variant})`, cells }));
  }

  // tools/importer/slide-position.js
  var SLIDE_SIDES = { "text-left": [6, 50], "text-right": [55, 5], "text-wide": [5, 5] };
  var SLIDE_HEIGHTS = {
    "text-top": 5,
    "text-upper": 18,
    "text-middle": 30,
    "text-lower": 45
  };
  function slidePosition(left, right, top, inset = 0) {
    const options = [];
    let shift = 0;
    if (left !== null && right !== null) {
      const start = left + (100 - left - right) * inset / 100;
      const distance = ([l2, r2]) => inset > 0 ? Math.abs(l2 - start) : Math.abs(l2 - left) + Math.abs(r2 - right);
      const [side, [l, r]] = Object.entries(SLIDE_SIDES).map((entry) => [entry, distance(entry[1])]).sort((a, b) => a[1] - b[1])[0][0];
      options.push(side);
      shift = Math.max(shift, Math.abs(l - left), Math.abs(r - right));
    }
    if (top !== null) {
      const [height, t] = Object.entries(SLIDE_HEIGHTS).sort((a, b) => Math.abs(a[1] - top) - Math.abs(b[1] - top))[0];
      options.push(height);
      shift = Math.max(shift, Math.abs(t - top));
    }
    return { options, shift };
  }

  // tools/importer/hero-corp-std-import.js
  var BOXES = {
    "bg-white": "box-white",
    "bg-gold": "box-gold",
    "bg-blue": "box-blue",
    "bg-light-gray": "box-gray",
    "bg-dark-gray": "box-dark",
    "bg-golden-gradient": "box-gold-gradient",
    "bg-dark-purple-gradient": "box-purple-gradient",
    "bg-dark-blue-gradient": "box-blue-gradient",
    "bg-purple": "box-purple",
    "bg-teal": "box-teal",
    "bg-black": "box-black",
    "bg-lighter-gray": "box-pale-gray",
    "bg-gray": "box-mid-gray",
    "bg-orange": "box-dark-gold",
    "bg-gray-gradient": "box-gray-gradient",
    "bg-dark-teal-gradient": "box-teal-gradient",
    "bg-dark-orange-gradient": "box-orange-gradient"
  };
  var COLOURS2 = [
    [/^(#ffb500|rgba?\(\s*255\s*,\s*181\s*,\s*0\s*(,\s*1\s*)?\))$/i, "gold"],
    [/^(#fff(fff)?|white|rgba?\(\s*255\s*,\s*255\s*,\s*255\s*(,\s*1\s*)?\))$/i, "white"],
    [/^(#edeeec|rgba?\(\s*237\s*,\s*238\s*,\s*236\s*(,\s*1\s*)?\))$/i, "light-gray"],
    [/^(#1c5687|rgba?\(\s*28\s*,\s*86\s*,\s*135\s*(,\s*1\s*)?\))$/i, "blue"]
  ];
  var CLASS_COLOURS = {
    "color-gold": "gold",
    "color-white": "white",
    "color-light-gray": "light-gray",
    "color-blue": "blue"
  };
  function colourOf(node, stop) {
    let el = node.nodeType === 1 ? node : node.parentElement;
    while (el && el !== stop) {
      const style2 = el.getAttribute && el.getAttribute("style") || "";
      const m = style2.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
      if (m) {
        const value = m[1].trim();
        const hit = COLOURS2.find(([re]) => re.test(value));
        return hit ? hit[1] : "other";
      }
      const cls = [...el.classList || []].find((c) => CLASS_COLOURS[c]);
      if (cls) return CLASS_COLOURS[cls];
      el = el.parentElement;
    }
    return "";
  }
  function colourOptions(headline2) {
    const counts = { title: {}, subline: {} };
    const doc = headline2.ownerDocument;
    const walker = doc.createTreeWalker(headline2, 4);
    let node = walker.nextNode();
    while (node) {
      const len = node.textContent.trim().length;
      if (len) {
        const bold = !!node.parentElement.closest(".futura-bold, b, strong");
        const role = bold ? "title" : "subline";
        const colour = colourOf(node, headline2) || "black";
        counts[role][colour] = (counts[role][colour] || 0) + len;
      }
      node = walker.nextNode();
    }
    const uniform = STD_DRAFT_IMPORT && stdProductPage(doc);
    return ["title", "subline"].flatMap((role) => {
      const entries = Object.entries(counts[role]).sort((a, b) => b[1] - a[1]);
      const [top] = entries;
      if (uniform && entries.length > 1) return [];
      return top && ["gold", "white", "light-gray", "blue"].includes(top[0]) ? [`${role}-${top[0]}`] : [];
    });
  }
  function sizeBrackets(root) {
    const doc = root.ownerDocument;
    root.querySelectorAll('span[class*="fontsize-"]').forEach((span) => {
      if (!span.textContent.trim()) return;
      const cls = [...span.classList].find((c) => /^fontsize-/.test(c));
      let tag = "";
      let m = cls.match(/^fontsize-(\d+(?:-\d+)?)-?vw$/);
      if (m) tag = `size-${m[1]}-vw`;
      m = cls.match(/^fontsize-(\d+(?:-\d+)?)em$/);
      if (m) tag = `text-${m[1]}`;
      if (!tag || span.querySelector('span[class*="fontsize-"]')) return;
      span.prepend(doc.createTextNode(`[[${tag}]`));
      span.append(doc.createTextNode("]"));
    });
  }
  function slideOptions({
    left,
    right,
    top,
    overlay,
    headline: headline2,
    inset = 0
  }) {
    const options = [...slidePosition(left, right, top, inset).options];
    const boxed = headline2 && headline2.querySelector('.has-background[class*="bg-"]');
    const bg = boxed && [...boxed.classList].find((c) => BOXES[c]) || overlay && BOXES[overlay.getAttribute("data-std-box")] && overlay.getAttribute("data-std-box");
    if (bg) options.push(BOXES[bg]);
    if (headline2) options.push(...colourOptions(headline2));
    if (overlay && overlay.classList.contains("mobile_Bottom")) options.push("mobile-below");
    if (overlay && (overlay.classList.contains("mobile-text-black") || overlay.querySelector(".mobile-text-black"))) options.push("mobile-text-black");
    return options;
  }
  function dropColourTags(lines, colours) {
    if (!colours.size) return;
    const TOKEN2 = /\[\[([^\][]+)\]|\]/g;
    lines.forEach((line) => {
      const doc = line.ownerDocument;
      const walker = doc.createTreeWalker(line, 4);
      const nodes = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
      const stack = [];
      const edits = [];
      nodes.forEach((node) => {
        TOKEN2.lastIndex = 0;
        let m = TOKEN2.exec(node.nodeValue);
        while (m) {
          if (m[1] !== void 0) {
            const classes = m[1].split(",").map((c) => c.trim());
            const kept = classes.filter((c) => !colours.has((c.match(/^color-(.+)$/) || [])[1]));
            const token = {
              node,
              start: m.index,
              end: m.index + m[0].length,
              kept,
              changed: kept.length !== classes.length
            };
            stack.push(token);
            if (token.changed) edits.push(token);
          } else if (stack.length) {
            const open = stack.pop();
            if (open.changed && !open.kept.length) {
              edits.push({
                node,
                start: m.index,
                end: m.index + 1,
                kept: null,
                changed: true
              });
            }
          }
          m = TOKEN2.exec(node.nodeValue);
        }
      });
      edits.reverse().forEach((e) => {
        let out = "";
        if (e.kept && e.kept.length) out = `[[${e.kept.join(",")}]`;
        e.node.nodeValue = e.node.nodeValue.slice(0, e.start) + out + e.node.nodeValue.slice(e.end);
      });
    });
  }
  function takeStripe(element) {
    const marked = element.closest("[data-std-stripe]") || element.querySelector("[data-std-stripe]");
    if (marked) return marked.getAttribute("data-std-stripe");
    let el = element;
    for (let i = 0; el && i < 6; i += 1) {
      let next = el.nextElementSibling;
      while (next && !next.matches(".fullbleedpanel") && !next.textContent.trim() && !next.querySelector("img, iframe, [data-asset-path]")) next = next.nextElementSibling;
      if (next) {
        const panel = next.matches(".fullbleedpanel") ? next.querySelector(".c-full-bleed-panel") : null;
        if (!panel || panel.textContent.replace(/[\s\u00a0]+/g, "") || panel.querySelector("img, iframe")) return "";
        let stripe = "";
        if (panel.classList.contains("bg-gold")) stripe = "stripe-gold";
        else if (panel.classList.contains("bg-golden-gradient")) stripe = "stripe-gradient";
        if (stripe) next.remove();
        return stripe;
      }
      el = el.parentElement;
    }
    return "";
  }
  function slideVideo(slide) {
    const asset = slide.querySelector('.c-standalone-video [data-asset-path], [data-asset-type^="video"][data-asset-path]');
    const path = asset && asset.getAttribute("data-asset-path");
    if (!path || path.startsWith("/content/dam/")) return "";
    const base = "https://media-assets.stryker.com/is";
    return `${base}/content/${path}.m3u8?poster=${base}/image/${path}?fit=constrain,1&wid=909&hei=511`;
  }
  function productSlide(slide, overlay) {
    var _a;
    const ef = slide.querySelector(".experienceFragment-ef");
    const col = ef && ef.querySelector(".standaloneimage");
    if (!overlay || !col) return false;
    let offset = Number((col.className.match(/aem-GridColumn--offset--default--(\d+)/) || [])[1] || 0);
    let width = Number((col.className.match(/aem-GridColumn--default--(\d+)/) || [])[1] || 0);
    const block = col.parentElement && col.parentElement.parentElement;
    const inner = Number(((_a = (col.parentElement && col.parentElement.className || "").match(/aem-Grid--default--(\d+)/)) == null ? void 0 : _a[1]) || 0);
    if (block && block.matches(".buildingblock") && inner) {
      const blockOffset = Number((block.className.match(/aem-GridColumn--offset--default--(\d+)/) || [])[1] || 0);
      const blockWidth = Number((block.className.match(/aem-GridColumn--default--(\d+)/) || [])[1] || 0);
      if (blockWidth) {
        offset = blockOffset + offset * blockWidth / inner;
        width = width * blockWidth / inner;
      }
    }
    const dark = /\bbg-(?!white)[a-z-]+/.test(ef.className);
    return offset >= 5 && width > 0 && offset + width <= 12 && !dark;
  }
  var cleanText = (value) => (value || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  function introLine(el) {
    const doc = el.ownerDocument;
    const box = doc.createElement("div");
    [...el.childNodes].forEach((n) => box.append(n.cloneNode(true)));
    const sizeSpan = box.querySelector('[class*="fontsize-"]');
    let size = sizeSpan ? (sizeSpan.className.match(/fontsize-(\d+(?:-\d+)?)em/) || [])[1] || "" : "";
    let tagged = false;
    let serif = !!box.querySelector(".urw-egyptienne");
    let gold2 = !!box.querySelector('[style*="ffb500" i], [style*="255, 181, 0"], [style*="255,181,0"]');
    const walker = doc.createTreeWalker(box, 4);
    const texts = [];
    for (let t = walker.nextNode(); t; t = walker.nextNode()) texts.push(t);
    let open = 0;
    texts.forEach((t) => {
      t.nodeValue = t.nodeValue.replace(/\[\[([^\]]+)\]/g, (m, raw) => {
        open += 1;
        raw.split(",").map((c) => c.trim()).forEach((c) => {
          const s = c.match(/^(?:text|size)-(\d+(?:-\d+)?)$/);
          if (s && !size) {
            [, size] = s;
            tagged = true;
          }
          if (c === "serif") serif = true;
          if (c === "color-gold") gold2 = true;
        });
        return "";
      });
    });
    for (let i = texts.length - 1; i >= 0 && open > 0; i -= 1) {
      while (open > 0 && texts[i].nodeValue.includes("]")) {
        const at = texts[i].nodeValue.lastIndexOf("]");
        texts[i].nodeValue = texts[i].nodeValue.slice(0, at) + texts[i].nodeValue.slice(at + 1);
        open -= 1;
      }
    }
    box.querySelectorAll("span, font").forEach((span) => span.replaceWith(...span.childNodes));
    box.querySelectorAll("*").forEach((node) => {
      [...node.attributes].forEach((attr) => {
        if (!(node.tagName === "A" && attr.name === "href")) node.removeAttribute(attr.name);
      });
    });
    return {
      node: box,
      size,
      serif,
      gold: gold2,
      tagged
    };
  }
  function introCopy(overlay) {
    const doc = overlay.ownerDocument;
    const lines = [...overlay.querySelectorAll("h1, h2, h3, p")].filter((el) => !el.parentElement.closest("h1, h2, h3, p") && !el.closest(".curatedcta, .buttonset, .c-curatedcta") && cleanText(el.textContent.replace(/\[\[[^\]]+\]|\]/g, "")));
    let title = false;
    return lines.map((el) => {
      const line = introLine(el);
      let tag = "p";
      if (/^H[1-3]$/.test(el.tagName)) tag = title ? "h2" : "h1";
      if (tag === "h1") title = true;
      const out = doc.createElement(tag);
      if (tag === "h1") {
        line.node.querySelectorAll("strong, b").forEach((s) => s.replaceWith(...s.childNodes));
        const strong = doc.createElement("strong");
        const inner = line.gold ? doc.createElement("em") : strong;
        while (line.node.firstChild) inner.append(line.node.firstChild);
        if (inner !== strong) strong.append(inner);
        out.append(strong);
      } else {
        while (line.node.firstChild) out.append(line.node.firstChild);
      }
      let size = Number((line.size || "1").replace("-", "."));
      if (line.tagged) size = size * 14 / ({ h1: 28, h2: 24.5 }[tag] || 14);
      const words = [];
      if (Math.abs(size - 1) >= 0.1) words.push(`text-${String(Math.round(size * 100) / 100).replace(".", "-")}`);
      if (line.serif && tag === "p") words.push("serif");
      if (words.length) {
        out.prepend(doc.createTextNode(`[[${words.join(",")}]`));
        out.append(doc.createTextNode("]"));
      }
      return out;
    });
  }
  function markStripes(document) {
    document.querySelectorAll(".c-autocarousel").forEach((carousel) => {
      if (carousel.closest(".slick-cloned")) return;
      const stripe = takeStripe(carousel);
      if (stripe) carousel.setAttribute("data-std-stripe", stripe);
    });
  }
  function markButtonTops(document) {
    document.querySelectorAll(".carouselslide .overlayparsys").forEach((overlay) => {
      const links = [...overlay.querySelectorAll(".c-curatedcta a")];
      const squash = (v) => v.replace(/[\s\u00a0]+/g, "");
      if (!links.length || squash(overlay.textContent) !== squash(links.map((a) => a.textContent).join(""))) return;
      const slide = overlay.closest(".carouselslide");
      const box = slide.getBoundingClientRect();
      const rect = links[0].getBoundingClientRect();
      if (!box.height || !rect.height) return;
      const at = (rect.top - box.top) / box.height * 100;
      if (at >= 0 && at <= 100) overlay.setAttribute("data-std-text-top", String(Math.round(at * 10) / 10));
    });
  }

  // tools/importer/parsers/hero-full-width-image.js
  function text2(el) {
    return (el && el.textContent ? el.textContent : "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }
  function image(src, alt, document) {
    const img = document.createElement("img");
    img.setAttribute("src", src);
    img.setAttribute("alt", alt || "");
    return img;
  }
  function inline(source, document) {
    const out = [];
    source.childNodes.forEach((node) => {
      if (node.nodeType === 3) {
        if (node.textContent.trim()) out.push(document.createTextNode(node.textContent.replace(/\u00a0/g, " ")));
      } else if (node.nodeName === "BR") {
        out.push(document.createElement("br"));
      } else if (node.nodeType === 1 && node.classList.contains("futura-bold")) {
        const strong = document.createElement("strong");
        strong.textContent = text2(node);
        out.push(strong);
      } else if (node.nodeType === 1) {
        out.push(...inline(node, document));
      }
    });
    return out;
  }
  function parse4(element, { document }) {
    const picture = element.querySelector(".imgBoxId picture");
    const mobile = picture && picture.querySelector("img");
    const desktop = picture && picture.querySelector("source[srcset]");
    const box = element.querySelector(".textBoxId");
    const rows = [];
    if (desktop) {
      const src = desktop.getAttribute("srcset").split(/\s+/)[0];
      rows.push([image(src, mobile && mobile.getAttribute("alt"), document)]);
    }
    if (mobile) rows.push([image(mobile.getAttribute("src"), mobile.getAttribute("alt"), document)]);
    const content = [];
    const headline2 = box && box.querySelector(".c-largeheadline");
    if (headline2) {
      const line1 = headline2.querySelector(".line1");
      const heading = line1 && line1.querySelector("h1, h2, h3");
      if (line1 && text2(line1)) {
        const h = document.createElement(heading ? heading.tagName.toLowerCase() : "p");
        h.append(...inline(heading || line1, document));
        content.push(h);
      }
      const line2 = headline2.querySelector(".line2");
      if (line2 && text2(line2)) {
        const p = document.createElement("p");
        p.append(...inline(line2, document));
        content.push(p);
      }
    }
    if (content.length) rows.push([content]);
    if (!rows.length) {
      element.remove();
      return;
    }
    const options = ["image-slide"];
    if (box) {
      const right = /\bpull-right\b/.test(box.className);
      options.push("top-4", right ? "left-50" : "left-1", right ? "right-1" : "right-50");
    }
    const sized = headline2 && headline2.querySelector('[class*="fontsize-"][class*="-vw"]');
    const m = sized && sized.className.match(/fontsize-(\d+(?:-\d+)?)-vw/);
    if (m) options.push(`size-${m[1]}`);
    if (STD_DRAFT_IMPORT) {
      const right = box && /\bpull-right\b/.test(box.className);
      options.splice(1, options.length - 1, "framed", right ? "text-right" : "text-left", "text-top");
      if (headline2) options.push(...colourOptions(headline2));
      const first = content[0];
      if (m && first) {
        first.prepend(document.createTextNode(`[[size-${m[1]}-vw]`));
        first.append(document.createTextNode("]"));
      }
    }
    const name = `Hero Corp (${options.join(", ")})`;
    element.replaceWith(WebImporter.Blocks.createBlock(document, { name, cells: rows }));
  }

  // tools/block-options/options.js
  var SECTION_OPTIONS = {
    label: "Section",
    // older section style names read as the standard choices (replaced when the author copies the
    // section's style): today's bg-* bands are a background + full width, a dimensional box is a
    // white background with a soft shadow, the old dividers are the line above
    aliases: {
      "bg-white": ["box-white", "full-bleed"],
      "bg-light-gray": ["box-gray", "full-bleed"],
      "light-gray": ["box-gray", "full-bleed"],
      "bg-gold": ["box-gold", "full-bleed"],
      gold: ["box-gold", "full-bleed"],
      "bg-blue": ["box-blue", "full-bleed"],
      blue: ["box-blue", "full-bleed"],
      "bg-purple": ["box-purple", "full-bleed"],
      purple: ["box-purple", "full-bleed"],
      "bg-teal": ["box-teal", "full-bleed"],
      "bg-dark-gray": ["box-dark", "full-bleed"],
      dark: ["box-dark", "full-bleed"],
      "bg-golden-gradient": ["box-gold-gradient", "full-bleed"],
      "gold-gradient": ["box-gold-gradient", "full-bleed"],
      "bg-dark-orange-gradient": ["box-orange-gradient", "full-bleed"],
      "bg-dark-teal-gradient": ["box-teal-gradient", "full-bleed"],
      "bg-gray-gradient": ["box-gray-gradient", "full-bleed"],
      "bg-black": ["box-black", "full-bleed"],
      "bg-lighter-gray": ["box-pale-gray", "full-bleed"],
      "bg-orange": ["box-dark-gold", "full-bleed"],
      "bg-dark-blue-gradient": ["box-blue-gradient", "full-bleed"],
      "bg-dark-purple-gradient": ["box-purple-gradient", "full-bleed"],
      "purple-gradient": ["box-purple-gradient", "full-bleed"],
      // the same stryker.com colours under the older migration's names (exact, never the nearest):
      // bg-silver and bg-gray are stryker.com's bg-gray (mid grey #b2b4ae), bg-dark-gold its
      // bg-orange (#af6d04)
      "bg-silver": ["box-mid-gray", "full-bleed"],
      "bg-gray": ["box-mid-gray", "full-bleed"],
      "gray-gradient": ["box-gray-gradient", "full-bleed"],
      "bg-dark-gold": ["box-dark-gold", "full-bleed"],
      boxed: ["box-white", "shadow"],
      "shadow-box": ["box-white", "shadow"],
      "gradient-inverse": ["gradient-reverse"],
      "gradient-top-to-bottom": ["gradient-up"],
      center: ["text-center"],
      "col-8": ["narrow"],
      "col-8-centre": ["narrow"],
      "col-10": ["narrow"],
      "column-10-12": ["narrow"],
      // the line above is `divider`, the patients section style; `line-above` was its review name
      "line-above": ["divider"],
      separator: ["divider"],
      "separator-row": ["divider"]
    },
    groups: [
      {
        id: "side",
        label: "Side by side",
        options: [
          ["", "No (one under the other)"],
          ["flex", "Equal parts", { needs: ["parts-2+"], hint: "The parts of the section side by side in equal widths from 600px" }],
          ["flex flex-67-33", "Wide + narrow (2/3 + 1/3)", { needs: ["parts-2+"], hint: "The first parts two thirds wide, the last part one third" }],
          ["flex flex-33-67", "Narrow + wide (1/3 + 2/3)", { needs: ["parts-2+"], hint: "The first part one third wide, the others two thirds" }]
        ]
      },
      {
        id: "side-phones",
        label: "On phones",
        flags: [
          ["flex-row-mobile", "Side by side on phones too", { needs: ["flex"], hint: "The row never stacks (e.g. social icons)" }]
        ]
      },
      {
        id: "background",
        label: "Background",
        options: [
          ["", "None"],
          ["box-white", "White", { hint: "A white box around the section\u2019s content" }],
          ["box-gray", "Light grey", { hint: "A light grey box around the section\u2019s content" }],
          ["box-gold", "Gold", { hint: "A gold box around the section\u2019s content" }],
          ["box-blue", "Blue", { hint: "A blue box, white text" }],
          ["box-purple", "Purple", { hint: "A purple box, white text" }],
          ["box-teal", "Teal", { hint: "A teal box, white text" }],
          ["box-dark", "Dark grey", { hint: "A dark grey box, white text" }],
          ["box-gold-gradient", "Gold gradient", { hint: "Dark gold into gold" }],
          ["box-blue-gradient", "Dark slate gradient", { hint: "stryker.com dark blue gradient: dark grey into slate, so it looks close to dark grey; white text" }],
          ["box-purple-gradient", "Purple gradient", { hint: "Dark grey into plum, white text" }],
          ["box-black", "Black", { hint: "A black box around the section\u2019s content" }],
          ["box-pale-gray", "Pale grey", { hint: "A pale grey box around the section\u2019s content" }],
          ["box-mid-gray", "Mid grey", { hint: "A mid grey box around the section\u2019s content" }],
          ["box-dark-gold", "Dark gold", { hint: "A dark gold box around the section\u2019s content, white text" }],
          ["box-gray-gradient", "Grey gradient", { hint: "A grey gradient box around the section\u2019s content, white text" }],
          ["box-teal-gradient", "Dark teal gradient", { hint: "A dark teal gradient box around the section\u2019s content, white text" }],
          ["box-orange-gradient", "Dark orange gradient", { hint: "A dark orange gradient box around the section\u2019s content, white text" }]
        ]
      },
      {
        id: "background-look",
        label: "The background",
        flags: [
          ["full-bleed", "Full width (a band, or the line)", { needs: ["background-or-divider"], hint: "The background, or the line above (divider), runs to the page edges; the content stays in the page width" }],
          ["shadow", "Soft shadow", { needs: ["background"], hint: "A soft shadow around the box (stryker.com dimensional box)" }]
        ]
      },
      {
        id: "gradient",
        label: "Gradient direction",
        options: [
          ["", "Left to right"],
          ["gradient-reverse", "Right to left", { needs: ["gradient"] }],
          ["gradient-up", "Bottom to top", { needs: ["gradient"] }]
        ]
      },
      {
        id: "text",
        label: "Text and width",
        flags: [
          ["text-center", "Centred text", { hint: "The section\u2019s text centred" }],
          ["narrow", "Narrow column", { hint: "The content in the centred 8/12 column from 600px (full width on phones)" }],
          ["divider", "Line above (divider)", { hint: "A grey line above the section, as wide as the content; more space around it is a spacer section" }]
        ]
      },
      {
        id: "buttons",
        label: "Buttons",
        options: [
          ["", "As authored (gold, teal)"],
          ["btn-purple", "Purple", { needs: ["buttons"], hint: "The section\u2019s buttons in purple" }],
          ["btn-blue", "Blue", { needs: ["buttons"], hint: "The section\u2019s buttons in blue" }],
          ["btn-gray", "Grey", { needs: ["buttons"], hint: "The section\u2019s buttons in dark grey" }]
        ]
      },
      {
        // the contact links beside a form (contact-aside): stryker.com draws its buttons 4 per row
        // at 98px (Sustainability, Sage) or 3 per row at 130px (Endoscopy: MOLLI)
        id: "buttons-per-row",
        label: "Buttons per row (contact links)",
        options: [
          ["", "4 per row (98px)"],
          ["buttons-3", "3 per row (130px)", { needs: ["buttons"], hint: "The contact links beside a form: wider buttons, 3 per row (stryker.com Endoscopy)" }]
        ]
      },
      {
        id: "show",
        label: "Show on",
        options: [
          ["", "Desktop and phones"],
          ["desktop-only", "Desktop only", { hint: "Hidden on phones (under 600px)" }],
          ["mobile-only", "Phones only", { hint: "Hidden from 600px" }]
        ]
      },
      {
        id: "role",
        label: "Section is",
        options: [
          ["", "A normal section"],
          ["tab-panel", "A tab", { needs: ["heading-first"], hint: "Its first heading is the tab label; tab sections in a row make one tab set" }],
          ["accordion-panel", "An accordion panel", { needs: ["heading-first"], hint: "Its heading is the label; panel sections in a row make one accordion" }],
          ["carousel", "A carousel slide", { needs: ["slide-block"], hint: "Slide sections in a row make one carousel" }]
        ]
      },
      {
        id: "accordion",
        label: "Accordion panel",
        flags: [
          ["accordion-open", "Starts open", { needs: ["accordion-panel"], hint: "The panel is open when the page loads" }]
        ]
      },
      {
        id: "carousel",
        label: "Carousel",
        flags: [
          ["autoplay", "Autoplay (5 seconds)", { needs: ["carousel"], hint: "The slides move on by themselves; set on the slides of one carousel" }],
          ["fade", "Cross-fade", { needs: ["carousel"], hint: "The slides fade instead of sliding" }],
          ["split", "Split slide", { needs: ["carousel", "columns-block"], hint: "An image beside a title on a coloured band (a Columns row)" }]
        ]
      },
      {
        id: "band",
        label: "Split slide band",
        options: [
          ["", "Purple gradient (default)"],
          ["box-blue-gradient", "Dark slate gradient", { needs: ["split"], hint: "stryker.com dark blue gradient: dark grey into slate, so it looks close to dark grey" }],
          ["box-dark", "Dark grey", { needs: ["split"] }]
        ]
      }
    ]
  };

  // tools/importer/transformers/long-page-detail-corp-article.js
  var SOURCE_ORIGIN2 = "https://www.stryker.com";
  var COMPONENTS = [
    ".c-autocarousel",
    ".c-standalone-image",
    ".c-rich-text-editor",
    ".c-standalone-video",
    ".c-curatedcta",
    // a Button Set (.buttonset > .button-group > a.btn) imports like a Curated CTA (as in
    // news-detail-sections.js on main, f4ab244)
    ".buttonset",
    ".c-largeheadline",
    ".c-section-title",
    ".c-customizeable",
    ".c-section-separator",
    ".sectionseparator"
  ].join(", ");
  var BLOCK_TAGS = /* @__PURE__ */ new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "TABLE", "BLOCKQUOTE"]);
  var KEEP_ATTRS = __spreadValues({
    // data-btn-style: the section style a link asks for (buildArticle adds it to its section);
    // data-blank-before: a blank line above its button on the source (the semantic transformer's
    // Columns `button-gap`)
    A: ["href", "data-btn-style", "data-blank-before"],
    IMG: ["src", "alt"],
    TD: ["colspan", "rowspan"],
    TH: ["colspan", "rowspan"]
  }, STD_DRAFT_IMPORT ? { P: ["data-section-style"], LI: ["data-section-style"] } : {});
  function text3(el) {
    return (el.textContent || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }
  function rename(el, tagName) {
    const doc = el.ownerDocument;
    const next = doc.createElement(tagName);
    while (el.firstChild) next.append(el.firstChild);
    el.replaceWith(next);
    return next;
  }
  function unwrap(el) {
    el.replaceWith(...el.childNodes);
  }
  function absoluteAsset(href) {
    return href && href.startsWith("/content/dam/") ? `${SOURCE_ORIGIN2}${href}` : href;
  }
  function newTabHref(source, href) {
    if (!href || href.includes("#") || /^(mailto|tel):/i.test(href)) return href;
    const isPdf = /\.pdf(\?|$)/i.test(href);
    const newTab3 = (source.getAttribute("target") || "").toLowerCase() === "_blank";
    return isPdf || newTab3 ? `${href}#_blank` : href;
  }
  var SIZE_STYLES = [
    // 0.8em (11.2px) copy is small print set in the article (e.g. a references paragraph)
    ["fontsize-8em", "disclaimer"],
    ["fontsize-1-25em", "p-1-25"],
    ["fontsize-1-5em", "p-1-5"],
    ["fontsize-1-75em", "p-1-75"],
    // long-page-detail-corp: 28px and 35px copy (p-2 / p-2-5, template CSS)
    ["fontsize-2em", "p-2"],
    ["fontsize-2-5em", "p-2-5"],
    // 49px: nested sizes only (1.75em in 2em, build-your-asc)
    ["fontsize-3-5em", "p-3-5"]
  ];
  var HEADING_SIZES = [
    ["H2", "fontsize-8em", "h2-0-8"],
    ["H2", "fontsize-1-5em", "h2-1-5"],
    ["H1", "fontsize-1-25em", "h1-1-25"],
    // build-your-asc "ASC New Build Playbook" (an H3 in 1.25em, then 1.75em inside it)
    ["H3", "fontsize-1-25em", "h3-1-25"],
    // a Heading 4 enlarged 2.5x that is the page title (Mako thank-you page; marked by
    // long-page-detail-corp-sections.js → titleFromHeading)
    ["H1", "fontsize-h4-2-5", "h4-2-5"]
  ];
  var headingSizes = () => STD_DRAFT_IMPORT ? HEADING_SIZES.filter(([tag]) => tag !== "H3") : HEADING_SIZES;
  var HEADING_TAGS = ["text-1-25", "text-1-5", "text-1-75", "text-2"];
  var SIZE_TAGS = [
    // 0.8em on part of a paragraph (TEACH talks: the 11.2px "• TSA • RSA" link groups)
    ["fontsize-8em", "text-0-8"],
    ["fontsize-1-25em", "text-1-25"],
    ["fontsize-1-5em", "text-1-5"],
    ["fontsize-1-75em", "text-1-75"],
    ["fontsize-2em", "text-2"],
    ["fontsize-2-5em", "text-2-5"]
  ];
  var FONT_STYLES = [
    ["urw-egyptienne", "serif"]
  ];
  var SIZE_FACTORS = {
    "fontsize-8em": 0.8,
    "fontsize-1-25em": 1.25,
    "fontsize-1-5em": 1.5,
    "fontsize-1-75em": 1.75,
    "fontsize-2em": 2,
    "fontsize-2-5em": 2.5,
    "fontsize-3-5em": 3.5
  };
  var REVIEW_UNUSED_SIZES = ["fontsize-3-5em"];
  function copyStyles(root) {
    const candidates = root.matches && root.matches("p, li") ? [root] : [...root.querySelectorAll("p, li")];
    const copy = candidates.filter((el) => text3(el) && !el.querySelector("p, li"));
    if (!copy.length) return null;
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    const covers = (cls) => copy.every((el) => {
      const spans = [...el.querySelectorAll(`.${cls}`)].filter((span) => !span.parentElement.closest(`.${cls}`));
      return squash(spans.map((span) => span.textContent).join("")) === squash(el.textContent);
    });
    let size;
    if (STD_DRAFT_IMPORT) {
      const steps = SIZE_STYLES.filter(([cls]) => !REVIEW_UNUSED_SIZES.includes(cls));
      size = steps.find(([cls]) => covers(cls));
      const nested = stdProductPage(root.ownerDocument || root) ? steps.filter(([cls, style2]) => /^p-\d/.test(style2) && covers(cls)) : [];
      if (nested.length > 1) {
        const em = ([, style2]) => Number(style2.slice(2).replace("-", "."));
        const product = nested.reduce((p, s) => p * em(s), 1);
        const off = (s) => Math.abs(Math.log(em(s) / product));
        size = steps.filter(([, style2]) => /^p-\d/.test(style2)).reduce((a, b) => off(b) < off(a) ? b : a);
      }
    } else {
      const covering = SIZE_STYLES.filter(([cls]) => covers(cls));
      [size] = covering;
      if (covering.length > 1) {
        const factor = covering.reduce((f, [cls]) => f * SIZE_FACTORS[cls], 1);
        const nearest = SIZE_STYLES.reduce((best, entry) => Math.abs(SIZE_FACTORS[entry[0]] - factor) < Math.abs(SIZE_FACTORS[best[0]] - factor) ? entry : best);
        const cancelled = Math.abs(factor - 1) < Math.abs(SIZE_FACTORS[nearest[0]] - factor);
        size = cancelled ? void 0 : nearest;
      }
    }
    const coversFont = (cls) => copy.every((el) => {
      const spans = [...el.querySelectorAll(`.${cls}`)].filter((span) => !span.parentElement.closest(`.${cls}`));
      const bold = [...el.querySelectorAll(".futura-bold")].filter((span) => !span.closest(`.${cls}`) && !span.parentElement.closest(".futura-bold"));
      const covered = squash(spans.map((span) => span.textContent).join("")) + squash(bold.map((span) => span.textContent).join(""));
      return spans.length > 0 && covered.length === squash(el.textContent).length;
    });
    const font = FONT_STYLES.find(([cls]) => coversFont(cls));
    return [size && size[1], font && font[1]].filter(Boolean).join(", ");
  }
  function sameLineText(node, direction) {
    let value = "";
    let sibling = node[direction];
    while (sibling && sibling.nodeName !== "BR") {
      value += sibling.textContent;
      sibling = sibling[direction];
    }
    return value.replace(/[\s\u00a0]+/g, "");
  }
  function reviewPlainBoldLabels(root, wholeParagraphs) {
    [...root.querySelectorAll("b")].forEach((b) => {
      if (b.closest(".futura-bold") || b.querySelector(".futura-bold") || b.parentElement.closest("b")) return;
      if (!text3(b) || sameLineText(b, "previousSibling") || sameLineText(b, "nextSibling")) return;
      const block = b.closest("p, li, h1, h2, h3, h4, h5, h6");
      if (!block || block.matches("h1, h2, h3, h4, h5, h6")) return;
      if (!wholeParagraphs && text3(block) === text3(b)) return;
      block.setAttribute("data-section-style", "body-font-bold");
    });
  }
  function tagPlainBoldLabels(root, wholeParagraphs) {
    if (STD_DRAFT_IMPORT) {
      reviewPlainBoldLabels(root, wholeParagraphs);
      return;
    }
    const doc = root.ownerDocument;
    [...root.querySelectorAll("b")].forEach((b) => {
      if (b.closest(".futura-bold, .standalone-link") || b.querySelector(".futura-bold") || b.parentElement.closest("b")) return;
      if (b.closest(".urw-egyptienne") && !b.closest("a") && text3(b)) {
        b.prepend(doc.createTextNode("[[serif]"));
        b.append(doc.createTextNode("]"));
        return;
      }
      if (b.closest(".urw-egyptienne, a") || b.querySelector(".urw-egyptienne, a") || !text3(b)) return;
      const block = b.closest(wholeParagraphs ? "p, li, div, h1, h2, h3, h4, h5, h6" : "p, li, h1, h2, h3, h4, h5, h6");
      if (!block || block.matches("h1, h2, h3, h4, h5, h6")) return;
      if (!wholeParagraphs && text3(block) === text3(b)) return;
      b.before(doc.createTextNode("[[body-font]"));
      b.after(doc.createTextNode("]"));
    });
  }
  var GOLD = /^(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))$/i;
  var BLUE = /^(?:#1c5687|rgb\(\s*28\s*,\s*86\s*,\s*135\s*\))$/i;
  function ownColour(el) {
    const m = (el.getAttribute("style") || "").match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    return m ? m[1].trim() : "";
  }
  var PURPLE = /^(?:#85458a|rgb\(\s*133\s*,\s*69\s*,\s*138\s*\))$/i;
  var TEAL = /^(?:#4c7d7a|rgb\(\s*76\s*,\s*125\s*,\s*122\s*\))$/i;
  var DARK_GREY = /^(?:#545857|rgb\(\s*84\s*,\s*88\s*,\s*87\s*\))$/i;
  var LIGHT_GRAY = /^(?:#b2b4ae|rgb\(\s*178\s*,\s*180\s*,\s*174\s*\))$/i;
  function hasOtherColour(node, own = GOLD) {
    if (node.nodeType !== 1) return false;
    const coloured = [node, ...node.querySelectorAll('[style*="color"]')].filter((el) => ownColour(el) && !own.test(ownColour(el)));
    return coloured.some((el) => [...el.childNodes].some((child) => child.nodeType === 3 ? child.textContent.trim() : !ownColour(child) && text3(child)));
  }
  function bracketTag(nodes, classes, root) {
    const doc = root.ownerDocument;
    const run = [...nodes];
    const loose = (n) => n.nodeName === "BR" || n.nodeType === 3 && !n.textContent.trim();
    while (run.length && loose(run[0])) run.shift();
    while (run.length && loose(run[run.length - 1])) run.pop();
    if (!run.length || !run.some((n) => n.textContent.trim())) return;
    const open = doc.createTextNode(`[[${classes}]`);
    const close = doc.createTextNode("]");
    run[0].before(open);
    run[run.length - 1].after(close);
    const edge = (n, dir) => {
      let s = n[dir];
      while (s && s.nodeType === 3 && !s.textContent.trim()) s = s[dir];
      return s;
    };
    let parent = open.parentElement;
    while (parent && parent !== root && parent === close.parentElement && !parent.matches("p, li, h1, h2, h3, h4, h5, h6, a, div") && !edge(open, "previousSibling") && !edge(close, "nextSibling")) {
      parent.before(open);
      parent.after(close);
      parent = open.parentElement;
    }
  }
  function tagTextSize(root) {
    const product = stdReviewPage(root.ownerDocument);
    const squash = (value) => (product ? value.replace(/\[\[[^\][]+\]|\]/g, "") : value).replace(/[\s\u00a0]+/g, "");
    const tags2 = STD_DRAFT_IMPORT ? SIZE_TAGS.filter(([cls]) => cls !== "fontsize-8em") : SIZE_TAGS;
    tags2.forEach(([cls, tag]) => {
      [...root.querySelectorAll(`.${cls}`)].forEach((span) => {
        if (span.parentElement.closest(`.${cls}`) || !text3(span)) return;
        const h4 = span.closest("h4");
        if (h4 && ["text-1-25", "text-1-5"].includes(tag) && squash(h4.textContent) === squash(span.textContent)) {
          bracketTag([span], tag, root);
          return;
        }
        const heading = !STD_DRAFT_IMPORT && span.closest("h2, h3");
        if (heading) {
          const own = headingSizes().filter(([t]) => t === heading.tagName).map(([, c]) => c);
          if (!own.includes(cls) && HEADING_TAGS.includes(tag)) {
            bracketTag([...span.childNodes], tag, root);
          }
          return;
        }
        const block = span.closest("p, li");
        if (!block || span.closest("h1, h2, h3, h4, h5, h6")) return;
        if (squash(block.textContent) === squash(span.textContent)) return;
        if (STD_DRAFT_IMPORT) {
          bracketTag([span], tag, root);
          return;
        }
        const nodes = [...span.childNodes];
        const blank = (n) => !n.textContent.trim() && !(n.nodeType === 1 && n.querySelector("img"));
        while (nodes.length && blank(nodes[0])) nodes.shift();
        while (nodes.length && blank(nodes[nodes.length - 1])) nodes.pop();
        bracketTag(nodes, tag, root);
      });
    });
  }
  function markGold(nodes, root) {
    const run = [...nodes];
    const loose = (n) => n.nodeName === "BR" || n.nodeType === 3 && !n.textContent.trim();
    while (run.length && loose(run[0])) run.shift();
    while (run.length && loose(run[run.length - 1])) run.pop();
    if (!run.length || !run.some((n) => n.textContent.trim())) return;
    const mark = root.ownerDocument.createElement("span");
    mark.className = "gold-text";
    run[0].before(mark);
    mark.append(...run);
  }
  function goldBoldItalic(root) {
    const doc = root.ownerDocument;
    const inside = (node, tag) => {
      for (let el = node.parentElement; el && el !== root; el = el.parentElement) {
        if (el.tagName === tag) return true;
      }
      return false;
    };
    root.querySelectorAll("span.gold-text").forEach((mark) => {
      const texts = [];
      const walker = doc.createTreeWalker(mark, 4);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (t.textContent.trim()) texts.push(t);
      }
      if (!texts.length || texts.every((t) => inside(t, "STRONG") && inside(t, "EM"))) return;
      const em = doc.createElement("em");
      em.append(...mark.childNodes);
      if (inside(mark, "STRONG")) {
        mark.append(em);
        return;
      }
      const strong = doc.createElement("strong");
      strong.append(em);
      mark.append(strong);
    });
  }
  function regularText(el, root) {
    const walker = root.ownerDocument.createTreeWalker(el, 4);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const bold = t.nodeValue.trim() && t.parentElement.closest(".futura-bold, b, strong");
      if (bold && root.contains(bold)) return false;
    }
    return true;
  }
  function markGoldRuns(root, { regular = false } = {}) {
    const tagged = /* @__PURE__ */ new Set();
    const wrap2 = (nodes) => markGold(nodes, root);
    const wrapRun = (nodes) => {
      nodes.filter((n) => n.nodeType === 1).forEach((n) => tagged.add(n));
      wrap2(nodes);
    };
    root.querySelectorAll('[style*="color"]').forEach((el) => {
      if (!GOLD.test(ownColour(el)) || [...tagged].some((t) => t.contains(el))) return;
      if (regular && !hasOtherColour(el) && regularText(el, root)) {
        el.setAttribute("data-gold-regular", "");
        return;
      }
      if (!hasOtherColour(el)) {
        wrapRun([el]);
        return;
      }
      let run = [];
      [...el.childNodes].forEach((child) => {
        if (hasOtherColour(child)) {
          wrapRun(run);
          run = [];
        } else run.push(child);
      });
      wrapRun(run);
    });
  }
  function tagColourText(root, own, tag) {
    const tagged = /* @__PURE__ */ new Set();
    const wrap2 = (nodes) => bracketTag(nodes, tag, root);
    const wrapRun = (nodes) => {
      nodes.filter((n) => n.nodeType === 1).forEach((n) => tagged.add(n));
      wrap2(nodes);
    };
    root.querySelectorAll('[style*="color"]').forEach((el) => {
      if (!own.test(ownColour(el)) || [...tagged].some((t) => t.contains(el))) return;
      if (!hasOtherColour(el, own)) {
        wrapRun([el]);
        return;
      }
      let run = [];
      [...el.childNodes].forEach((child) => {
        if (hasOtherColour(child, own)) {
          wrapRun(run);
          run = [];
        } else run.push(child);
      });
      wrapRun(run);
    });
  }
  var STD_COLOURS = {
    "1c5687": "blue",
    "85458a": "purple",
    "4c7d7a": "teal",
    545857: "grey",
    ffffff: "white",
    edeeec: "light-gray",
    af6d04: "dark-gold",
    b2b4ae: "mid-grey",
    dfe1de: "pale-grey",
    // the rarer text colours authors set on stryker.com, kept at their exact values (Stryker's
    // content export: charcoal on 59 pages, the others on one to 14 pages each)
    323232: "charcoal",
    212121: "jet",
    "000000@54": "black54",
    545454: "dimgrey",
    "8b8b8b": "steelgrey",
    f0f0f0: "smoke",
    ebebeb: "mist",
    "954f72": "plum",
    "005274": "petrol",
    "005293": "ocean"
  };
  function hexOf(value) {
    const v = (value || "").trim().toLowerCase();
    let m = v.match(/^#([0-9a-f]{3})$/);
    if (m) return m[1].split("").map((c) => c + c).join("");
    m = v.match(/^#([0-9a-f]{6})$/);
    if (m) return m[1];
    m = v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/);
    if (!m) return "";
    const hex = m.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, "0")).join("");
    const alpha = m[4] === void 0 ? 1 : Number(m[4]);
    return alpha < 1 ? `${hex}@${Math.round(alpha * 100)}` : hex;
  }
  function tagStdColours(root, { gold: gold2 = false } = {}) {
    const coloured = (el) => ownColour(el) !== "";
    const nearest = (node) => {
      for (let el = node.parentElement; el && el !== root; el = el.parentElement) {
        if (el.matches('[style*="color"]') && coloured(el)) return el;
      }
      return null;
    };
    const owners = /* @__PURE__ */ new Set();
    const walker = root.ownerDocument.createTreeWalker(root, 4);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const owner = t.nodeValue.trim() && nearest(t);
      if (owner) owners.add(owner);
    }
    const tagged = [];
    const depth = (el) => {
      let n = 0;
      for (let e = el; e && e !== root; e = e.parentElement) n += 1;
      return n;
    };
    [...owners].sort((x, y) => depth(x) - depth(y)).forEach((el) => {
      const hex = hexOf(ownColour(el));
      const goldRun = GOLD.test(ownColour(el)) && (gold2 || el.hasAttribute("data-gold-regular"));
      el.removeAttribute("data-gold-regular");
      const name = (goldRun ? "gold" : STD_COLOURS[hex]) || (hex === "000000" && tagged.some((t) => t.contains(el)) ? "black" : "");
      if (!name || !goldRun && GOLD.test(ownColour(el))) return;
      bracketTag([el], `color-${name}`, root);
      tagged.push(el);
    });
  }
  function tagGoldText(root, options) {
    if (STD_DRAFT_IMPORT) {
      markGoldRuns(root, options);
      return;
    }
    tagColourText(root, GOLD, "color-gold");
    tagColourText(root, PURPLE, "color-purple");
    tagColourText(root, DARK_GREY, "color-grey");
  }
  function reviewCleanRichText(root, { wholeParagraphs = false } = {}) {
    const blocks2 = [...root.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li")].filter((el) => text3(el));
    const centred = blocks2.length > 0 && blocks2.every((el) => /text-align:\s*center/i.test(el.getAttribute("style") || ""));
    const size = copyStyles(root);
    const doc = root.ownerDocument;
    root.querySelectorAll('a:not([href]), a[href=""]').forEach(unwrap);
    const emptyElement = (node) => node.nodeType === 1 && node.nodeName !== "BR" && !node.textContent.trim() && !node.querySelector("img, br");
    const trailingSpace = /[\s\u00a0]+$/;
    [...root.querySelectorAll('span.futura-bold, span[style*="color"], b, i, em, strong')].reverse().forEach((el) => {
      let last = el.lastChild;
      while (last && (last.nodeName === "BR" || emptyElement(last) || last.nodeType === 3 && !last.textContent.trim())) {
        if (emptyElement(last)) {
          if (/[\s\u00a0]/.test(last.textContent) && !(el.nextSibling && /^[\s\u00a0]/.test(el.nextSibling.textContent))) {
            el.after(doc.createTextNode(" "));
          }
          last.remove();
        } else el.after(last);
        last = el.lastChild;
      }
      if (last && last.nodeType === 3 && trailingSpace.test(last.textContent)) {
        last.textContent = last.textContent.replace(trailingSpace, "");
        el.after(doc.createTextNode(" "));
      }
    });
    tagPlainBoldLabels(root, wholeParagraphs);
    tagGoldText(root, { regular: stdReviewPage(doc) });
    if (stdProductPage(doc)) tagStdColours(root);
    tagTextSize(root);
    if (stdProductPage(doc)) {
      root.querySelectorAll("li").forEach((li) => {
        const links = li.querySelectorAll("a[href]");
        if (links.length !== 1 || text3(li) !== text3(links[0])) return;
        links[0].querySelectorAll("b, strong").forEach((bold) => bold.replaceWith(...bold.childNodes));
      });
    }
    const standalone = /* @__PURE__ */ new Set();
    root.querySelectorAll(".standalone-link").forEach((span) => {
      const a = span.closest("a") || span.querySelector("a");
      if (a) standalone.add(a);
    });
    standalone.forEach((a) => {
      const u = doc.createElement("u");
      while (a.firstChild) u.append(a.firstChild);
      a.append(u);
      const strong = doc.createElement("strong");
      a.replaceWith(strong);
      strong.append(a);
    });
    const squashed = (el) => el.textContent.replace(/[\s\u00a0]+/g, "");
    root.querySelectorAll(".futura-bold a[href], a[href] .futura-bold").forEach((el) => {
      const a = el.closest("a[href]");
      const block = a.closest("p, li");
      if (standalone.has(a) || a.querySelector("u, img") || !block || !squashed(a) || squashed(block) !== squashed(a)) return;
      standalone.add(a);
      a.setAttribute("data-btn-style", "no-arrow");
      const u = doc.createElement("u");
      while (a.firstChild) u.append(a.firstChild);
      a.append(u);
    });
    if (STD_DRAFT_IMPORT) {
      const squash = (t) => (t || "").replace(/[\s\u00a0]+/g, "");
      root.querySelectorAll("h2").forEach((h) => {
        const bolds = [...h.querySelectorAll("span.futura-bold")].filter((el) => !el.parentElement.closest(".futura-bold"));
        const sized = h.querySelector('[class*="fontsize-"]') || h.closest('[class*="fontsize-"]') || /\[\[[^\]]*\b(text|headline|size)-/.test(h.textContent) || h.querySelector('[style*="color"]') || h.closest('[style*="color"]');
        if (!sized && bolds.length && squash(bolds.map((el) => el.textContent).join("")) === squash(h.textContent)) {
          bolds.forEach(unwrap);
        }
      });
    }
    if (stdProductPage(root.ownerDocument)) {
      root.querySelectorAll("span.futura-bold").forEach((el) => {
        if (el.parentElement.closest(".futura-bold") || !el.textContent.trim()) return;
        el.prepend(root.ownerDocument.createTextNode("[[std-sans]"));
        el.append(root.ownerDocument.createTextNode("]"));
      });
    }
    root.querySelectorAll("span.futura-bold").forEach((el) => rename(el, "strong"));
    root.querySelectorAll("b").forEach((el) => rename(el, "strong"));
    root.querySelectorAll("i").forEach((el) => rename(el, "em"));
    goldBoldItalic(root);
    root.querySelectorAll("span, font").forEach(unwrap);
    root.querySelectorAll("strong strong, em em").forEach(unwrap);
    root.querySelectorAll("strong, em").forEach((el) => {
      if (!el.textContent.trim() && !el.querySelector("img, br")) el.remove();
    });
    root.querySelectorAll("a[href]").forEach((a) => {
      a.setAttribute("href", newTabHref(a, absoluteAsset(a.getAttribute("href"))));
    });
    root.querySelectorAll("*").forEach((el) => {
      const keep = KEEP_ATTRS[el.tagName] || [];
      [...el.attributes].forEach((attr) => {
        if (!keep.includes(attr.name)) el.removeAttribute(attr.name);
      });
    });
    root.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li").forEach((el) => {
      while (el.lastChild && (el.lastChild.nodeName === "BR" || el.lastChild.nodeType === 3 && !el.lastChild.textContent.trim())) {
        el.lastChild.remove();
      }
      if (!text3(el) && !el.querySelector("img")) el.remove();
    });
    return { centred, size };
  }
  function cleanRichText(root, { wholeParagraphs = false } = {}) {
    if (STD_DRAFT_IMPORT) return reviewCleanRichText(root, { wholeParagraphs });
    const blocks2 = [...root.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li")].filter((el) => text3(el));
    const centred = blocks2.length > 0 && blocks2.every((el) => /text-align:\s*center/i.test(el.getAttribute("style") || ""));
    const right = blocks2.length > 0 && blocks2.every((el) => /text-align:\s*right/i.test(el.getAttribute("style") || ""));
    const size = copyStyles(root);
    const doc = root.ownerDocument;
    root.querySelectorAll('a:not([href]), a[href=""]').forEach(unwrap);
    const emptyElement = (node) => node.nodeType === 1 && node.nodeName !== "BR" && !node.textContent.trim() && !node.querySelector("img, br");
    const trailingSpace = /[\s\u00a0]+$/;
    [...root.querySelectorAll('span.futura-bold, span[style*="color"], b, i, em, strong')].reverse().forEach((el) => {
      let last = el.lastChild;
      while (last && (last.nodeName === "BR" || emptyElement(last) || last.nodeType === 3 && !last.textContent.trim())) {
        if (emptyElement(last)) {
          if (/[\s\u00a0]/.test(last.textContent) && !(el.nextSibling && /^[\s\u00a0]/.test(el.nextSibling.textContent))) {
            el.after(doc.createTextNode(" "));
          }
          last.remove();
        } else el.after(last);
        last = el.lastChild;
      }
      if (last && last.nodeType === 3 && trailingSpace.test(last.textContent)) {
        last.textContent = last.textContent.replace(trailingSpace, "");
        el.after(doc.createTextNode(" "));
      }
    });
    tagPlainBoldLabels(root, wholeParagraphs);
    tagGoldText(root, { regular: stdReviewPage(doc) });
    if (stdProductPage(doc)) tagStdColours(root);
    tagTextSize(root);
    if (stdProductPage(doc)) {
      root.querySelectorAll("li").forEach((li) => {
        const links = li.querySelectorAll("a[href]");
        if (links.length !== 1 || text3(li) !== text3(links[0])) return;
        links[0].querySelectorAll("b, strong").forEach((bold) => bold.replaceWith(...bold.childNodes));
      });
    }
    const standalone = /* @__PURE__ */ new Set();
    root.querySelectorAll(".standalone-link").forEach((span) => {
      const links = span.closest("a") ? [span.closest("a")] : [...span.querySelectorAll("a")];
      links.forEach((a) => standalone.add(a));
    });
    root.querySelectorAll(".standalone-link").forEach((span) => {
      if (span.closest("a")) return;
      const walker = doc.createTreeWalker(span, 4);
      const bullets = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.parentElement.closest("a") && n.textContent.includes("\u2022")) bullets.push(n);
      }
      let coloured = span;
      while (coloured && coloured !== root && !ownColour(coloured)) coloured = coloured.parentElement;
      const blue = coloured && coloured !== root && BLUE.test(ownColour(coloured));
      bullets.forEach((n) => {
        const bullet = n.splitText(n.textContent.indexOf("\u2022"));
        bullet.splitText(1);
        bracketTag([bullet], blue ? "color-blue,body-font" : "body-font", root);
      });
    });
    standalone.forEach((a) => {
      const u = doc.createElement("u");
      while (a.firstChild) u.append(a.firstChild);
      a.append(u);
      const strong = doc.createElement("strong");
      a.replaceWith(strong);
      strong.append(a);
    });
    const squashed = (el) => el.textContent.replace(/[\s\u00a0]+/g, "");
    root.querySelectorAll(".futura-bold a[href], a[href] .futura-bold").forEach((el) => {
      const a = el.closest("a[href]");
      const block = a.closest("p, li");
      if (standalone.has(a) || a.querySelector("u, img") || !block || !squashed(a) || squashed(block) !== squashed(a)) return;
      standalone.add(a);
      a.setAttribute("data-btn-style", "no-arrow");
      const u = doc.createElement("u");
      while (a.firstChild) u.append(a.firstChild);
      a.append(u);
    });
    if (STD_DRAFT_IMPORT) {
      const squash = (t) => (t || "").replace(/[\s\u00a0]+/g, "");
      root.querySelectorAll("h2").forEach((h) => {
        const bolds = [...h.querySelectorAll("span.futura-bold")].filter((el) => !el.parentElement.closest(".futura-bold"));
        const sized = h.querySelector('[class*="fontsize-"]') || h.closest('[class*="fontsize-"]') || /\[\[[^\]]*\b(text|headline|size)-/.test(h.textContent) || h.querySelector('[style*="color"]') || h.closest('[style*="color"]');
        if (!sized && bolds.length && squash(bolds.map((el) => el.textContent).join("")) === squash(h.textContent)) {
          bolds.forEach(unwrap);
        }
      });
    }
    if (stdProductPage(root.ownerDocument)) {
      root.querySelectorAll("span.futura-bold").forEach((el) => {
        if (el.parentElement.closest(".futura-bold") || !el.textContent.trim()) return;
        el.prepend(root.ownerDocument.createTextNode("[[std-sans]"));
        el.append(root.ownerDocument.createTextNode("]"));
      });
    }
    root.querySelectorAll("span.futura-bold").forEach((el) => rename(el, "strong"));
    root.querySelectorAll("b").forEach((el) => rename(el, "strong"));
    root.querySelectorAll("i").forEach((el) => rename(el, "em"));
    if (STD_DRAFT_IMPORT) goldBoldItalic(root);
    root.querySelectorAll("span, font").forEach(unwrap);
    root.querySelectorAll("strong strong, em em").forEach(unwrap);
    root.querySelectorAll("strong, em").forEach((el) => {
      if (!el.textContent.trim() && !el.querySelector("img, br")) el.remove();
    });
    root.querySelectorAll("a[href]").forEach((a) => {
      a.setAttribute("href", newTabHref(a, absoluteAsset(a.getAttribute("href"))));
    });
    root.querySelectorAll("*").forEach((el) => {
      const keep = KEEP_ATTRS[el.tagName] || [];
      [...el.attributes].forEach((attr) => {
        if (!keep.includes(attr.name)) el.removeAttribute(attr.name);
      });
    });
    root.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li").forEach((el) => {
      while (el.lastChild && (el.lastChild.nodeName === "BR" || el.lastChild.nodeType === 3 && !el.lastChild.textContent.trim())) {
        el.lastChild.remove();
      }
      if (!text3(el) && !el.querySelector("img")) el.remove();
    });
    return { centred, right, size };
  }
  function plainBoldParagraphs(root) {
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    return new Set([...root.querySelectorAll("p")].filter((p) => {
      const all = squash(p.textContent);
      if (!all || p.querySelector(".futura-bold")) return false;
      const bold = [...p.querySelectorAll("b")].filter((b) => !b.parentElement.closest("b"));
      return squash(bold.map((b) => b.textContent).join("")) === all;
    }));
  }
  function serifHeadings(root) {
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    return new Set([...root.querySelectorAll("h2, h3")].filter((h) => {
      if (!text3(h)) return false;
      if (h.tagName === "H2") {
        if (h.querySelector("u")) return false;
        const bold = [...h.querySelectorAll(".futura-bold, b, strong")].filter((b) => !b.parentElement.closest(".futura-bold, b, strong"));
        return squash(bold.map((b) => b.textContent).join("")) !== squash(h.textContent);
      }
      if (h.querySelector(".futura-bold, b, strong")) return false;
      const spans = [...h.querySelectorAll(".urw-egyptienne")].filter((span) => !span.parentElement.closest(".urw-egyptienne"));
      return squash(spans.map((span) => span.textContent).join("")) === squash(h.textContent);
    }));
  }
  var LABEL_HEADING = /^(about stryker|media contacts?|contacts?|investor contacts?)\s*:?$/i;
  function labelHeadingsToParagraphs(root) {
    root.querySelectorAll("h2, h3, h4, h5, h6").forEach((h) => {
      if (!LABEL_HEADING.test(text3(h))) return;
      if (stdProductPage(root.ownerDocument) && h.querySelector("u")) return;
      const p = root.ownerDocument.createElement("p");
      while (h.firstChild) p.append(h.firstChild);
      p.querySelectorAll('span[class*="fontsize-"]').forEach(unwrap);
      if (!p.querySelector(".futura-bold")) {
        p.querySelectorAll("b, strong").forEach(unwrap);
        const bold = root.ownerDocument.createElement("span");
        bold.className = "futura-bold";
        while (p.firstChild) bold.append(p.firstChild);
        p.append(bold);
      }
      h.replaceWith(p);
    });
  }
  function footnoteFree(el) {
    if (!STD_DRAFT_IMPORT) return el.textContent;
    const copy = el.cloneNode(true);
    copy.querySelectorAll("sup").forEach((sup) => sup.remove());
    return copy.textContent;
  }
  function headingSpanSizes(root) {
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    const sizes = /* @__PURE__ */ new Map();
    root.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach((h) => {
      const spans = [...h.querySelectorAll('[class*="fontsize-"]')].filter((span) => /\bfontsize-\d+(?:-\d+)?em\b/.test(span.className) && !span.parentElement.closest('[class*="fontsize-"]'));
      const classes = new Set(spans.map((span) => span.className.match(/\bfontsize-(\d+(?:-\d+)?)em\b/)[1]));
      if (classes.size !== 1 || squash(spans.map(footnoteFree).join("")) !== squash(footnoteFree(h))) return;
      let [n] = [...classes];
      if (spans.length === 1 && stdReviewPage(root.ownerDocument)) {
        let factor = 1;
        let span = spans[0];
        while (span) {
          const m = span.className.match(/\bfontsize-(\d+)(?:-(\d+))?em\b/);
          if (m) factor *= m[1] === "8" && !m[2] ? 0.8 : Number(`${m[1]}.${m[2] || 0}`);
          const outer = span;
          span = [...outer.querySelectorAll('[class*="fontsize-"]')].find((inner) => /\bfontsize-\d+(?:-\d+)?em\b/.test(inner.className) && squash(footnoteFree(inner)) === squash(footnoteFree(h)) && inner.parentElement.closest('[class*="fontsize-"]') === outer);
        }
        const STEPS = ["0-8", "1", "1-25", "1-5", "1-75", "2", "2-5"];
        const off = (step) => Math.abs(Math.log(Number(step.replace("-", ".")) / factor));
        n = STEPS.reduce((x, y) => off(y) < off(x) ? y : x).replace("0-8", "8");
        if (n === "1") return;
      }
      sizes.set(h, `text-${n === "8" ? "0-8" : n}`);
    });
    return sizes;
  }
  function smallHeadings(root) {
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    const styles = /* @__PURE__ */ new Map();
    root.querySelectorAll("h1, h2, h3").forEach((h) => {
      if (!text3(h)) return;
      const match = headingSizes().find(([tag, cls]) => {
        if (h.tagName !== tag) return false;
        const spans = [...h.querySelectorAll(`.${cls}`)].filter((span) => !span.parentElement.closest(`.${cls}`));
        return squash(spans.map(footnoteFree).join("")) === squash(footnoteFree(h));
      });
      if (match) styles.set(h, match[2]);
    });
    return styles;
  }
  function splitStyledLeads(root) {
    const doc = root.ownerDocument;
    const styled = [...SIZE_STYLES, ...FONT_STYLES].map(([cls]) => `.${cls}`).join(", ");
    [...root.children].filter((el) => el.tagName === "P").forEach((p) => {
      const nodes = [...p.childNodes];
      const at = nodes.findIndex((node, i) => {
        var _a;
        return node.nodeName === "BR" && ((_a = nodes.slice(i + 1).find((next) => next.nodeType !== 3 || next.textContent.trim())) == null ? void 0 : _a.nodeName) === "BR";
      });
      if (at < 1) return;
      const lead = doc.createElement("p");
      nodes.slice(0, at).forEach((node) => lead.append(node));
      const leadText = text3(lead).replace(/[\s\u00a0]+/g, "");
      const covered = [...lead.querySelectorAll(styled)].filter((span) => !span.parentElement.closest(styled)).map((span) => span.textContent).join("").replace(/[\s\u00a0]+/g, "");
      if (!leadText || covered !== leadText || !text3(p)) {
        p.prepend(...lead.childNodes);
        return;
      }
      while (p.firstChild && (p.firstChild.nodeName === "BR" || p.firstChild.nodeType === 3 && !p.firstChild.textContent.trim())) p.firstChild.remove();
      p.before(lead);
    });
  }
  function splitGroupLabels(root) {
    const doc = root.ownerDocument;
    [...root.children].filter((el) => el.tagName === "P").forEach((p) => {
      const first = p.firstElementChild;
      if (!first || first !== p.firstChild || !first.matches(".futura-bold") || first.querySelector("a")) return;
      const breaks = [...first.querySelectorAll("br")];
      if (breaks.length < 2 || !text3(first)) return;
      const rest = [...p.childNodes].slice(1);
      if (!rest.some((n) => n.nodeType === 1 && (n.matches("a") || n.querySelector("a")))) return;
      const label = doc.createElement("p");
      label.append(first);
      p.before(label);
    });
  }
  function richTextTitle(component, doc) {
    const p = component.querySelector("p");
    if (!p) return null;
    const nodes = [...p.childNodes];
    const at = nodes.findIndex((node) => node.nodeName === "BR");
    const lead = at < 0 ? nodes : nodes.slice(0, at);
    const squash = (value) => value.replace(/[\s\u00a0]+/g, " ").trim();
    const leadText = squash(lead.map((node) => node.textContent).join(""));
    if (!leadText) return null;
    const box = doc.createElement("div");
    lead.forEach((node) => box.append(node.cloneNode(true)));
    const large = squash([...box.querySelectorAll(".fontsize-1-5em")].filter((span) => !span.parentElement.closest(".fontsize-1-5em")).map((span) => span.textContent).join(""));
    if (large !== leadText || !box.querySelector(".futura-bold, b")) return null;
    lead.forEach((node) => node.remove());
    while (p.firstChild && (p.firstChild.nodeName === "BR" || p.firstChild.nodeType === 3 && !p.firstChild.textContent.trim())) p.firstChild.remove();
    if (!text3(p)) p.remove();
    const h1 = doc.createElement("h1");
    h1.textContent = leadText;
    return h1;
  }
  function blockNodes(container, doc) {
    const nodes = [];
    let run = [];
    const flush = () => {
      if (run.some((n) => {
        var _a;
        return n.nodeType === 3 ? n.textContent.trim() : text3(n) || ((_a = n.querySelector) == null ? void 0 : _a.call(n, "img"));
      })) {
        const p = doc.createElement("p");
        p.append(...run);
        while (p.firstChild && (p.firstChild.nodeName === "BR" || p.firstChild.nodeType === 3 && !p.firstChild.textContent.trim())) p.firstChild.remove();
        while (p.lastChild && (p.lastChild.nodeName === "BR" || p.lastChild.nodeType === 3 && !p.lastChild.textContent.trim())) p.lastChild.remove();
        nodes.push(p);
      }
      run = [];
    };
    [...container.childNodes].forEach((node) => {
      if (node.nodeType === 1 && BLOCK_TAGS.has(node.tagName)) {
        flush();
        if (text3(node) || node.querySelector("img")) nodes.push(node);
      } else if (node.nodeType === 1 && node.tagName === "IMG") {
        flush();
        const p = doc.createElement("p");
        p.append(node);
        nodes.push(p);
      } else if (node.nodeType === 1 && ["DIV", "SECTION", "ARTICLE"].includes(node.tagName)) {
        flush();
        nodes.push(...blockNodes(node, doc));
      } else if (node.nodeType === 1 || node.nodeType === 3) {
        run.push(node);
      }
    });
    flush();
    return nodes;
  }
  function reviewRichTextNodes(component, doc) {
    const box = doc.createElement("div");
    const source = component.querySelector(":scope > div") || component;
    box.innerHTML = source.innerHTML;
    labelHeadingsToParagraphs(box);
    splitStyledLeads(box);
    const plainBold = plainBoldParagraphs(box);
    const serifHeads = serifHeadings(box);
    const smallHeads = smallHeadings(box);
    const spanSizes = STD_DRAFT_IMPORT ? headingSpanSizes(box) : /* @__PURE__ */ new Map();
    const elementStyles = new Map([...box.children].map((el) => [el, copyStyles(el)]));
    const { centred, size } = cleanRichText(box);
    const nodes = blockNodes(box, doc);
    nodes.forEach((node) => {
      if (plainBold.has(node)) node.boldBody = true;
      if (serifHeads.has(node)) node.serifHeading = true;
      if (smallHeads.has(node)) node.headingStyle = smallHeads.get(node);
      if (spanSizes.has(node)) node.stdHeadingSize = spanSizes.get(node);
      if (node.stdHeadingSize && !node.headingStyle && /^H[1-3]$/.test(node.tagName)) {
        node.prepend(doc.createTextNode(`[[${node.stdHeadingSize}]`));
        node.append(doc.createTextNode("]"));
      }
    });
    let last = null;
    nodes.forEach((node) => {
      const style2 = elementStyles.get(node);
      node.copyStyle = style2 === void 0 || style2 === null ? last : style2;
      if (node.copyStyle !== null) last = node.copyStyle;
    });
    const first = nodes.find((node) => node.copyStyle !== null);
    nodes.forEach((node) => {
      if (node.copyStyle === null) node.copyStyle = first ? first.copyStyle : size || "";
    });
    return { nodes, centred, size };
  }
  function richTextNodes(component, doc) {
    if (STD_DRAFT_IMPORT) return reviewRichTextNodes(component, doc);
    const box = doc.createElement("div");
    const source = component.querySelector(":scope > div") || component;
    box.innerHTML = source.innerHTML;
    const BLOCK = "p, div, ul, ol, table, h1, h2, h3, h4, h5, h6, blockquote";
    [...box.children].filter((el) => el.tagName === "DIV" && !el.querySelector(BLOCK) && text3(el) && el.firstElementChild && el.firstElementChild === el.firstChild && el.firstElementChild.matches(".futura-bold")).forEach((div) => {
      const p = doc.createElement("p");
      p.append(...div.childNodes);
      div.replaceWith(p);
      tagColourText(p, TEAL, "color-teal");
      const next = p.nextElementSibling;
      if (next && next.tagName === "P" && /^_{5,}$/.test(text3(next))) {
        const breaks = [...p.querySelectorAll("br")];
        const last2 = breaks[breaks.length - 1];
        if (last2 && !text3(p).endsWith("\n") && ![...p.childNodes].slice(-1)[0].textContent.trim()) last2.remove();
        p.append(doc.createElement("br"), ...next.childNodes);
        next.remove();
      }
    });
    labelHeadingsToParagraphs(box);
    splitStyledLeads(box);
    splitGroupLabels(box);
    const plainBold = plainBoldParagraphs(box);
    const serifHeads = serifHeadings(box);
    const smallHeads = smallHeadings(box);
    const spanSizes = STD_DRAFT_IMPORT ? headingSpanSizes(box) : /* @__PURE__ */ new Map();
    const elementStyles = new Map([...box.children].map((el) => [el, copyStyles(el)]));
    const { centred, right, size } = cleanRichText(box);
    const nodes = blockNodes(box, doc);
    nodes.forEach((node) => {
      if (plainBold.has(node)) node.boldBody = true;
      if (serifHeads.has(node)) node.serifHeading = true;
      if (smallHeads.has(node)) node.headingStyle = smallHeads.get(node);
      if (spanSizes.has(node)) node.stdHeadingSize = spanSizes.get(node);
      if (node.stdHeadingSize && !node.headingStyle && /^H[1-3]$/.test(node.tagName)) {
        node.prepend(doc.createTextNode(`[[${node.stdHeadingSize}]`));
        node.append(doc.createTextNode("]"));
      }
    });
    let last = null;
    nodes.forEach((node) => {
      const style2 = elementStyles.get(node);
      node.copyStyle = style2 === void 0 || style2 === null ? last : style2;
      if (node.copyStyle !== null) last = node.copyStyle;
    });
    const first = nodes.find((node) => node.copyStyle !== null);
    nodes.forEach((node) => {
      if (node.copyStyle === null) node.copyStyle = first ? first.copyStyle : size || "";
    });
    return {
      nodes,
      centred,
      right,
      size
    };
  }
  function imageColumnStyle(component) {
    const col = component.closest('[class*="col-sm-"]');
    const match = col && col.className.match(/\bcol-sm-(4|6)\b/);
    if (!match) return "";
    const others = [...col.parentElement.children].filter((el) => el !== col);
    if (others.some((el) => text3(el) || el.querySelector("img, video, iframe"))) return "";
    if (/\bcol-md-3\b/.test(col.className)) return "image-1-4";
    return match[1] === "4" ? "image-1-3" : "image-1-2";
  }
  function reviewImageNodes(component, doc) {
    const nodes = [...component.querySelectorAll("img")].map((source) => {
      const img = doc.createElement("img");
      img.setAttribute("src", source.getAttribute("src"));
      img.setAttribute("alt", source.getAttribute("alt") || "");
      const p = doc.createElement("p");
      p.append(img);
      return p;
    });
    if (nodes.length) {
      component.querySelectorAll(".title-content :is(h2, h3, h4, h5)").forEach((title) => {
        if (!text3(title)) return;
        const h4 = doc.createElement("h4");
        h4.textContent = text3(title);
        nodes.push(h4);
      });
      component.querySelectorAll(".c-standalone-image-content > p.u-white-space-pre").forEach((caption) => {
        if (!text3(caption)) return;
        const p = doc.createElement("p");
        p.textContent = text3(caption);
        nodes.push(p);
      });
    }
    return nodes;
  }
  function imageNodes(component, doc) {
    if (STD_DRAFT_IMPORT) return reviewImageNodes(component, doc);
    const nodes = [...component.querySelectorAll("img")].map((source) => {
      const img = doc.createElement("img");
      img.setAttribute("src", source.getAttribute("src"));
      img.setAttribute("alt", source.getAttribute("alt") || "");
      const p = doc.createElement("p");
      p.append(img);
      return p;
    });
    if (nodes.length) {
      component.querySelectorAll(".title-content :is(h2, h3, h4, h5)").forEach((title) => {
        if (!text3(title)) return;
        const h4 = doc.createElement("h4");
        h4.textContent = text3(title);
        nodes.push(h4);
      });
      component.querySelectorAll(".c-standalone-image-content > p.u-white-space-pre").forEach((caption) => {
        if (!text3(caption)) return;
        const p = doc.createElement("p");
        p.textContent = text3(caption);
        nodes.push(p);
      });
    }
    return nodes;
  }
  function buttonNodes(component, doc) {
    return [...component.querySelectorAll("a[href]")].filter((a) => text3(a)).map((source) => {
      const a = doc.createElement("a");
      a.setAttribute("href", newTabHref(source, absoluteAsset(source.getAttribute("href"))));
      if (source.matches(".action-link, li a")) {
        const u = doc.createElement("u");
        u.textContent = text3(source);
        a.append(u);
        const strong2 = doc.createElement("strong");
        strong2.append(a);
        const p2 = doc.createElement("p");
        p2.append(strong2);
        return p2;
      }
      a.textContent = text3(source);
      const colours = STD_DRAFT_IMPORT ? ["btn-purple", "btn-blue", "btn-gray"] : ["btn-purple", "btn-blue"];
      const colour = colours.find((cls) => source.classList.contains(cls));
      if (colour) a.setAttribute("data-btn-style", colour);
      if (component.hasAttribute("data-blank-before")) a.setAttribute("data-blank-before", "");
      const strong = doc.createElement("strong");
      if (source.classList.contains("btn-gold")) {
        const em = doc.createElement("em");
        em.append(a);
        strong.append(em);
      } else {
        strong.append(a);
      }
      const p = doc.createElement("p");
      p.append(strong);
      return p;
    });
  }
  function centredLine(el) {
    return /text-align:\s*center/.test(el.getAttribute("style") || "") || !!el.querySelector('[style*="text-align: center"], [style*="text-align:center"]');
  }
  function headlineTag(el) {
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    const depth = (span) => {
      let n = 0;
      if (span === el) return n;
      for (let p = span.parentElement; p && p !== el; p = p.parentElement) {
        if (/\bfontsize-/.test(p.className || "")) n += 1;
      }
      return n;
    };
    const size = [el, ...el.querySelectorAll('[class*="fontsize-"]')].map((span) => [(/\bfontsize-(\d+(?:-\d+)?)-?vw\b/.exec(span.className || "") || [])[1], squash(span.textContent).length, depth(span)]).filter(([n, length]) => n && length).sort((a, b) => b[1] - a[1] || b[2] - a[2]).map(([n]) => n)[0];
    const bold = [...el.querySelectorAll(".futura-bold, b, strong")].filter((b) => !b.parentElement.closest(".futura-bold, b, strong")).map((b) => b.textContent).join("");
    const minor = el.matches("h4, h5, h6") ? el : el.querySelector(":scope > h4, :scope > h5, :scope > h6");
    const futuraHeading = !!minor && STD_DRAFT_IMPORT && stdReviewPage(el.ownerDocument) && !minor.querySelector(".urw-egyptienne");
    const serif = squash(bold) !== squash(el.textContent) && !futuraHeading;
    if (futuraHeading && squash(bold) !== squash(minor.textContent)) {
      const wrap2 = el.ownerDocument.createElement("span");
      wrap2.className = "futura-bold";
      wrap2.append(...minor.childNodes);
      minor.append(wrap2);
    }
    const LEVEL_SIZES = {
      H1: "text-2",
      H2: "text-1-75",
      H3: "text-1-5",
      H4: "text-1-25"
    };
    const levelSize = !size && STD_DRAFT_IMPORT && stdProductPage(el.ownerDocument) ? LEVEL_SIZES[el.tagName] : "";
    return [size ? `headline-${size}` : levelSize || "", serif ? "serif" : ""].filter(Boolean).join(",");
  }
  function blankLineAfter(p, doc) {
    const end = p.lastChild && p.lastChild.nodeType === 3 && p.lastChild.textContent === "]" ? p.lastChild : null;
    let last = end ? end.previousSibling : p.lastChild;
    while (last && last.nodeType === 3 && !last.textContent.trim()) last = last.previousSibling;
    const count = last && last.nodeName === "BR" ? 1 : 2;
    for (let n = 0; n < count; n += 1) p.insertBefore(doc.createElement("br"), end);
  }
  function reviewHeadlineNodes(component, doc) {
    const box = doc.createElement("div");
    box.innerHTML = component.innerHTML;
    const BLOCKS = "h1, h2, h3, h4, h5, h6, p";
    const lines = [...box.querySelectorAll(".line")];
    const segments = (lines.length ? lines : [box]).flatMap((line) => {
      const blocks2 = [...line.querySelectorAll(BLOCKS)].filter((block) => text3(block) && !block.parentElement.closest(BLOCKS));
      return blocks2.length > 1 ? blocks2 : [line];
    });
    const tags2 = segments.map(headlineTag);
    const centredSegments = segments.map((segment) => segment !== box && centredLine(segment));
    const levels = segments.map((segment) => /^H[2-6]$/.test(segment.tagName) ? segment.tagName.toLowerCase() : "");
    const copy = segments.map((segment) => segment.tagName === "P" || !!segment.querySelector("p"));
    const parts = segments.map((segment) => segment === box ? box : rename(segment, "div"));
    const endsWithBreak = (node) => {
      let last = node;
      while (last && last.nodeType === 1 && last.nodeName !== "BR") {
        let child = last.lastChild;
        while (child && child.nodeType === 3 && !child.textContent.trim()) {
          child = child.previousSibling;
        }
        last = child;
      }
      return !!last && last.nodeName === "BR";
    };
    parts.forEach((part) => part.querySelectorAll(`${BLOCKS}, div`).forEach((block) => {
      let prev = block.previousSibling;
      while (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev = prev.previousSibling;
      const needsBreak = prev && !endsWithBreak(prev) && text3(block);
      if (needsBreak) block.before(doc.createElement("br"));
      unwrap(block);
    }));
    const sizeOf = (tag) => (/\bheadline-(\d+(?:-\d+)?)\b/.exec(tag || "") || [])[1] || "";
    const leadingBlank = parts.map((part) => {
      if (part === box) return null;
      const walker = doc.createTreeWalker(part, 5);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (n.nodeName === "BR") {
          const sized = n.parentElement.closest('[class*="fontsize-"]');
          return sized && part.contains(sized) ? (/\bfontsize-(\d+(?:-\d+)?)-?vw\b/.exec(sized.className) || [])[1] || "" : "";
        }
        if (n.nodeType === 3 ? text3(n) : n.matches("img, picture")) return null;
      }
      return null;
    });
    cleanRichText(box);
    let previous = null;
    let previousIndex = -1;
    return parts.map((part, i) => {
      if (!text3(part)) return null;
      const p = doc.createElement("p");
      while (part.firstChild) p.append(part.firstChild);
      while (p.firstChild && (p.firstChild.nodeName === "BR" || p.firstChild.nodeType === 3 && !text3(p.firstChild))) {
        p.firstChild.remove();
      }
      const blank = leadingBlank[i] !== null && previous;
      const onPrevious = blank && leadingBlank[i] === sizeOf(tags2[previousIndex]) && centredSegments[previousIndex] === centredSegments[i];
      if (blank && !onPrevious) p.prepend(doc.createElement("br"));
      if (tags2[i]) {
        p.prepend(doc.createTextNode(`[[${tags2[i]}]`));
        p.append(doc.createTextNode("]"));
      }
      if (levels[i]) p.headingLevel = levels[i];
      if (copy[i]) p.copyLine = true;
      if (centredSegments[i]) p.centredLine = true;
      if (onPrevious) blankLineAfter(previous, doc);
      previous = p;
      previousIndex = i;
      return p;
    }).filter(Boolean);
  }
  function headlineNodes(component, doc) {
    if (STD_DRAFT_IMPORT) return reviewHeadlineNodes(component, doc);
    const box = doc.createElement("div");
    box.innerHTML = component.innerHTML;
    const BLOCKS = "h1, h2, h3, h4, h5, h6, p";
    const lines = [...box.querySelectorAll(".line")];
    const segments = (lines.length ? lines : [box]).flatMap((line) => {
      const blocks2 = [...line.querySelectorAll(BLOCKS)].filter((block) => text3(block) && !block.parentElement.closest(BLOCKS));
      return blocks2.length > 1 ? blocks2 : [line];
    });
    const tags2 = segments.map(headlineTag);
    const VW = /\bfontsize-(\d+(?:-\d+)?)-?vw\b/;
    segments.forEach((segment, i) => {
      const own = (/\bheadline-(\d+(?:-\d+)?)\b/.exec(tags2[i] || "") || [])[1];
      if (!own) return;
      [...segment.querySelectorAll('[class*="fontsize-"]')].forEach((span) => {
        const n = (VW.exec(span.className) || [])[1];
        if (!n || n === own || !text3(span)) return;
        const outer = span.parentElement.closest('[class*="fontsize-"]');
        if (outer && segment.contains(outer) && VW.test(outer.className)) return;
        if ([...span.querySelectorAll('[class*="fontsize-"]')].some((inner) => (VW.exec(inner.className) || [])[1] === own)) return;
        span.classList.remove(...[...span.classList].filter((cls) => cls.startsWith("fontsize-")));
        bracketTag([...span.childNodes], `headline-${n}`, segment);
      });
    });
    const centredSegments = segments.map((segment) => segment !== box && centredLine(segment));
    const levels = segments.map((segment) => /^H[2-6]$/.test(segment.tagName) ? segment.tagName.toLowerCase() : "");
    const copy = segments.map((segment) => segment.tagName === "P" || !!segment.querySelector("p"));
    const parts = segments.map((segment) => segment === box ? box : rename(segment, "div"));
    const endsWithBreak = (node) => {
      let last = node;
      while (last && last.nodeType === 1 && last.nodeName !== "BR") {
        let child = last.lastChild;
        while (child && child.nodeType === 3 && !child.textContent.trim()) {
          child = child.previousSibling;
        }
        last = child;
      }
      return !!last && last.nodeName === "BR";
    };
    parts.forEach((part) => part.querySelectorAll(`${BLOCKS}, div`).forEach((block) => {
      let prev = block.previousSibling;
      while (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev = prev.previousSibling;
      const needsBreak = prev && !endsWithBreak(prev) && text3(block);
      if (needsBreak) block.before(doc.createElement("br"));
      unwrap(block);
    }));
    const sizeOf = (tag) => (/\bheadline-(\d+(?:-\d+)?)\b/.exec(tag || "") || [])[1] || "";
    const leadingBlank = parts.map((part) => {
      if (part === box) return null;
      const walker = doc.createTreeWalker(part, 5);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (n.nodeName === "BR") {
          const sized = n.parentElement.closest('[class*="fontsize-"]');
          return sized && part.contains(sized) ? (/\bfontsize-(\d+(?:-\d+)?)-?vw\b/.exec(sized.className) || [])[1] || "" : "";
        }
        if (n.nodeType === 3 ? text3(n) : n.matches("img, picture")) return null;
      }
      return null;
    });
    cleanRichText(box);
    let previous = null;
    let previousIndex = -1;
    return parts.map((part, i) => {
      if (!text3(part)) return null;
      const p = doc.createElement("p");
      while (part.firstChild) p.append(part.firstChild);
      while (p.firstChild && (p.firstChild.nodeName === "BR" || p.firstChild.nodeType === 3 && !text3(p.firstChild))) {
        p.firstChild.remove();
      }
      const blank = leadingBlank[i] !== null && previous;
      const onPrevious = blank && leadingBlank[i] === sizeOf(tags2[previousIndex]) && centredSegments[previousIndex] === centredSegments[i];
      if (blank && !onPrevious) p.prepend(doc.createElement("br"));
      if (tags2[i]) {
        p.prepend(doc.createTextNode(`[[${tags2[i]}]`));
        p.append(doc.createTextNode("]"));
      }
      if (levels[i]) p.headingLevel = levels[i];
      if (copy[i]) p.copyLine = true;
      if (centredSegments[i]) p.centredLine = true;
      if (onPrevious) blankLineAfter(previous, doc);
      previous = p;
      previousIndex = i;
      return p;
    }).filter(Boolean);
  }
  function whiteBox(headline2) {
    return !!headline2.querySelector(".has-background.bg-white");
  }
  function boxStyles(headline2) {
    if (whiteBox(headline2)) return "headline-box";
    const box = headline2.querySelector(".has-background");
    const bg = (box && box.className.match(/\bbg-([a-z-]+)\b/) || [])[1] || "";
    if (STD_DRAFT_IMPORT && bg && SECTION_OPTIONS.aliases[`bg-${bg}`]) return `headline-box, bg-${bg}`;
    if (/^(gold|golden-gradient)$/.test(bg)) return "headline-box, gold";
    if (bg === "gray-gradient") return "headline-box, gray-gradient";
    if (bg === "purple") return "headline-box, purple";
    if (bg === "dark-purple-gradient") return "headline-box, purple-gradient";
    if (/^(light-gray|gray)$/.test(bg)) return "headline-box, light-gray";
    if (/^blue$/.test(bg)) return "headline-box, blue";
    if (/^dark$/.test(bg) || /^dark-.*-gradient$/.test(bg)) return "headline-box, dark";
    return "";
  }
  function centredHeadline(headline2) {
    const lines = [...headline2.querySelectorAll(".line")].filter((line) => text3(line));
    return lines.length > 0 && lines.every(centredLine);
  }
  function headlineStyles(headline2) {
    return [boxStyles(headline2), centredHeadline(headline2) ? "center" : ""].filter(Boolean).join(", ");
  }
  function titleHeading(lines, doc) {
    const h1 = doc.createElement("h1");
    lines.forEach((line, i) => {
      if (i) h1.append(doc.createElement("br"));
      h1.append(...line.childNodes);
    });
    [...h1.querySelectorAll("strong, em")].reverse().forEach((el) => {
      let last = el.lastChild;
      while (last && (last.nodeName === "BR" || last.nodeType === 3 && !last.textContent.trim())) {
        if (last.nodeName === "BR") el.after(last);
        else last.remove();
        last = el.lastChild;
      }
    });
    return h1;
  }
  function videoAside(video) {
    const col = video.closest('[class*="col-sm-8"], [class*="col-sm-6"]');
    const row = col && col.parentElement;
    const width = col && /\bcol-sm-6\b/.test(col.className) ? 6 : 4;
    const aside = row && [...row.children].find((el) => el !== col && new RegExp(`\\bcol-sm-${width}\\b`).test(el.className));
    const headline2 = aside && aside.querySelector(".c-largeheadline");
    return headline2 && text3(headline2) ? headline2 : null;
  }
  function headlineVideo(headline2) {
    const col = headline2.closest('[class*="col-sm-6"]');
    const row = col && col.parentElement;
    const videoCol = row && [...row.children].find((el) => el !== col && /\bcol-sm-6\b/.test(el.className));
    const video = videoCol && videoCol.querySelector(".c-standalone-video");
    return video && video.querySelector("[data-asset-path], iframe[src]") ? video : null;
  }
  function videoTextAside(video) {
    const col = video.closest('[class*="col-sm-6"]');
    const row = col && col.parentElement;
    const aside = row && [...row.children].find((el) => el !== col && /\bcol-sm-6\b/.test(el.className));
    const rte = aside && aside.querySelector(".c-rich-text-editor");
    if (!rte || !text3(rte) || aside.querySelector("img, video, iframe, .c-standalone-video")) return null;
    return rte;
  }
  function videoTextColumns(video, rte, doc) {
    const link2 = videoLink(video, doc);
    const { nodes } = richTextNodes(rte, doc);
    if (!link2 || !nodes.length) return null;
    const media = doc.createElement("p");
    media.append(link2);
    return WebImporter.Blocks.createBlock(doc, {
      name: "Columns (columns-50-50)",
      cells: [[media, nodes]]
    });
  }
  function quoteNodes(headline2, doc) {
    const box = doc.createElement("div");
    box.innerHTML = headline2.innerHTML;
    box.querySelectorAll('.futura-bold [style*="color"]').forEach((span) => {
      const bold = span.closest(".futura-bold");
      if (!GOLD.test(ownColour(span)) || !/^[“”"‘’']+$/.test(text3(span)) || text3(bold) === text3(span)) return;
      const atStart = text3(bold).startsWith(text3(span));
      const mark = doc.createElement("span");
      mark.className = "futura-bold";
      mark.append(span);
      if (atStart) bold.before(mark);
      else bold.after(mark);
    });
    tagGoldText(box);
    box.querySelectorAll(".futura-bold").forEach((span) => {
      const strong = doc.createElement("strong");
      while (span.firstChild) strong.append(span.firstChild);
      if (/^[“”"‘’']+$/.test(text3(strong)) && (!STD_DRAFT_IMPORT || strong.querySelector(".gold-text"))) {
        const em = doc.createElement("em");
        em.append(strong);
        span.replaceWith(em);
      } else span.replaceWith(strong);
    });
    if (STD_DRAFT_IMPORT) goldBoldItalic(box);
    box.querySelectorAll("span, font").forEach(unwrap);
    box.querySelectorAll("strong strong").forEach(unwrap);
    [...box.querySelectorAll("strong")].forEach((strong) => {
      if (!strong.parentNode) return;
      let next = strong.nextSibling;
      const following = (node) => node && node.nodeType === 3 && !node.textContent.trim() ? node.nextSibling : node;
      while (following(next) && following(next).nodeName === "STRONG") {
        if (next.nodeType === 3) strong.append(next);
        const run = strong.nextSibling;
        while (run.firstChild) strong.append(run.firstChild);
        run.remove();
        next = strong.nextSibling;
      }
    });
    box.querySelectorAll("em").forEach((em) => {
      const mark = em.firstElementChild;
      if (!mark || mark.tagName !== "STRONG" || em.childNodes.length !== 1) return;
      const next = em.nextSibling;
      const prev = em.previousSibling;
      const inner = doc.createElement("em");
      while (mark.firstChild) inner.append(mark.firstChild);
      if (next && next.nodeName === "STRONG") {
        next.prepend(inner);
        em.remove();
      } else if (prev && prev.nodeName === "STRONG") {
        prev.append(inner);
        em.remove();
      } else {
        mark.append(...inner.childNodes);
      }
    });
    [...box.querySelectorAll("em, strong")].reverse().forEach((el) => {
      while (el.lastChild && (el.lastChild.nodeName === "BR" || el.lastChild.nodeType === 3 && !el.lastChild.textContent.trim())) {
        el.after(el.lastChild);
      }
    });
    const out = [];
    const blocks2 = box.querySelectorAll("p").length ? [...box.querySelectorAll("p")] : [box];
    blocks2.forEach((block) => {
      let line = doc.createElement("p");
      const flush = () => {
        if (text3(line)) out.push(line);
        line = doc.createElement("p");
      };
      [...block.childNodes].forEach((node) => {
        if (node.nodeName === "BR") flush();
        else line.append(node);
      });
      flush();
    });
    out.forEach((p) => p.querySelectorAll("*").forEach((el) => {
      [...el.attributes].forEach((attr) => el.removeAttribute(attr.name));
    }));
    return out;
  }
  function videoHeadlineColumns(video, headline2, doc, asideQuotes = [], ctas = [], asideCtas = [], mirrored = false) {
    const link2 = videoLink(video, doc);
    const boxed = !!headline2.querySelector('.has-background, [class*="bg-light-gray"]');
    const quotes = boxed ? asideQuotes : [headline2, ...asideQuotes];
    const lines = boxed ? headlineNodes(headline2, doc) : [];
    if (!link2 || boxed && !lines.length) return null;
    const media = doc.createElement("p");
    media.append(link2);
    const buttons = ctas.flatMap((cta) => buttonNodes(cta, doc));
    const firstLine = headline2.querySelector(".line") || headline2;
    const big = firstLine.querySelector('[class*="fontsize-2vw"]') || !headline2.querySelector('[class*="fontsize-1-5-vw"], [class*="fontsize-1-5vw"]');
    const statement = big && lines.length ? [rename(lines[0], "h2"), ...lines.slice(1)] : lines;
    const half = /\bcol-sm-6\b/.test((video.closest('[class*="col-sm-"]') || video).className);
    return WebImporter.Blocks.createBlock(doc, {
      name: `Columns (${half ? "columns-50-50" : "columns-67-33"}, large-headline${boxed ? ", gray-lead" : ""})`,
      cells: [/* @__PURE__ */ ((mediaCell, textCell2) => mirrored ? [textCell2, mediaCell] : [mediaCell, textCell2])(
        [media, ...buttons],
        [
          ...statement,
          ...quotes.flatMap((q) => quoteNodes(q, doc)),
          // a button in the narrow column (under the quote, e.g. Esley) stays there
          ...asideCtas.flatMap((cta) => buttonNodes(cta, doc))
        ]
      )]
    });
  }
  function footnoteList(nodes, doc) {
    const NUMBERED = /^\s*(\d+)\s*[:.)]\s*/;
    const out = [];
    let ol = null;
    nodes.forEach((node) => {
      const match = node.tagName === "P" && node.textContent.match(NUMBERED);
      const next = ol ? ol.children.length + 1 : 1;
      if (match && Number(match[1]) === next) {
        if (!ol) {
          ol = doc.createElement("ol");
          out.push(ol);
        }
        const li = doc.createElement("li");
        while (node.firstChild) li.append(node.firstChild);
        ol.append(li);
        return;
      }
      ol = null;
      out.push(node);
    });
    out.converted = out.some((node) => node.tagName === "OL" && !nodes.includes(node));
    return out;
  }
  var HERO_WHITE = /^(?:#fff|#ffffff|white|#edeeec|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\)|rgb\(\s*237\s*,\s*238\s*,\s*236\s*\))$/i;
  var HERO_HEADING_SIZE = 28;
  var HERO_TEXT_SIZES = {
    "text-1-5": 21,
    "text-1-75": 24.5,
    "text-2": 28,
    "text-2-5": 35,
    "text-3-5": 49
  };
  var HERO_BOXES = ["gold", "white", "purple", "teal", "blue", "dark-purple-gradient"];
  var HERO_BLACK = /^(?:#000|#000000|black|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))$/i;
  function heroText(container, doc) {
    if (!container) return [];
    container.querySelectorAll('[style*="color"]').forEach((el) => {
      if (!HERO_WHITE.test(ownColour(el)) || !text3(el)) return;
      const own = el.cloneNode(true);
      own.querySelectorAll('[style*="color"]').forEach((c) => {
        if (HERO_BLACK.test(ownColour(c))) c.remove();
      });
      if (!text3(own)) return;
      const outer = el.parentElement.closest('[style*="color"]');
      if (outer && container.contains(outer) && HERO_WHITE.test(ownColour(outer))) return;
      if (!el.querySelector("a[href]")) {
        el.prepend(doc.createTextNode("[[color-white]"));
        el.append(doc.createTextNode("]"));
        return;
      }
      let run = [];
      const flush = () => {
        if (run.some((n) => n.textContent.trim())) bracketTag(run, "color-white", container);
        run = [];
      };
      [...el.childNodes].forEach((child) => {
        if (child.nodeType === 1 && (child.matches("a[href]") || child.querySelector("a[href]"))) flush();
        else run.push(child);
      });
      flush();
    });
    const tagCopy2 = (n) => {
      if (typeof n.copyStyle !== "string" || !n.copyStyle || !n.firstChild) return;
      const own = n.copyStyle.split(",").map((v) => v.trim());
      const size = own.find((v) => /^p-\d/.test(v));
      const tags2 = [size ? `text-${size.slice(2)}` : "", own.includes("serif") ? "serif" : ""].filter(Boolean);
      if (!tags2.length || n.matches("ul, ol")) return;
      n.prepend(doc.createTextNode(`[[${tags2.join(",")}]`));
      n.append(doc.createTextNode("]"));
    };
    const TEXT = ".c-largeheadline, .c-rich-text-editor, .buttonset, .c-curatedcta";
    const boxColour = (c) => {
      const box = c.matches('.has-background, [class*="bg-"]') ? c : c.querySelector(".has-background");
      const name = box && (/\bbg-([a-z-]+)/.exec(box.className) || [])[1];
      return HERO_BOXES.includes(name) ? name : "";
    };
    return [...container.querySelectorAll(TEXT)].filter((c) => !c.parentElement.closest(TEXT) && text3(c)).flatMap((c) => {
      tagColourText(c, LIGHT_GRAY, "color-light-gray");
      const colour = boxColour(c);
      const mark = (nodes2) => {
        nodes2.forEach((n) => {
          if (colour) n.heroBox = colour;
        });
        return nodes2;
      };
      if (c.matches(".c-largeheadline")) return mark(headlineNodes(c, doc));
      if (c.matches(".buttonset, .c-curatedcta")) return buttonNodes(c, doc);
      c.querySelectorAll('[class*="fontsize-"]').forEach((span) => {
        const vw = (/\bfontsize-(\d+(?:-\d+)?)-?vw\b/.exec(span.className) || [])[1];
        if (!vw || !text3(span) || span.parentElement.closest('[class*="-vw"], [class*="vw "]')) return;
        span.classList.remove(...[...span.classList].filter((cls) => cls.startsWith("fontsize-")));
        bracketTag([...span.childNodes], `headline-${vw}`, c);
      });
      c.querySelectorAll("h1, h2, h3").forEach((h) => {
        h.querySelectorAll('[class*="fontsize-"]').forEach((span) => {
          const factor = SIZE_FACTORS[(/\bfontsize-[\d-]+em\b/.exec(span.className) || [])[0]];
          if (!factor || !text3(span) || span.parentElement.closest('[class*="fontsize-"]')) return;
          const px = factor * HERO_HEADING_SIZE;
          const tag = Object.entries(HERO_TEXT_SIZES).sort((a, b) => Math.abs(a[1] - px) - Math.abs(b[1] - px))[0][0];
          span.classList.remove(...[...span.classList].filter((cls) => cls.startsWith("fontsize-")));
          bracketTag([...span.childNodes], tag, c);
        });
      });
      const { nodes } = richTextNodes(c, doc);
      nodes.forEach(tagCopy2);
      return mark(nodes);
    });
  }
  function heroTextRows(nodes) {
    const colour = nodes.length ? nodes[0].heroBox : "";
    if (!colour) return { rows: nodes.length ? [[nodes]] : [], box: "" };
    const end = nodes.findIndex((n) => n.heroBox !== colour);
    const boxed = end < 0 ? nodes : nodes.slice(0, end);
    const rest = end < 0 ? [] : nodes.slice(end);
    return { rows: [[boxed], ...rest.length ? [[rest]] : []], box: colour };
  }
  function heroImage(img, doc, src) {
    const out = doc.createElement("img");
    out.setAttribute("src", src || img.getAttribute("src"));
    out.setAttribute("alt", img.getAttribute("alt") || "");
    return out;
  }
  function heroSlide(component, doc) {
    const slide = component.querySelector(".carouselslide:not(.slick-cloned)") || component;
    const desktop = slide.querySelector(".experienceFragment-ef img");
    const mobile = slide.querySelector(".experienceFragment-ef-mobile img");
    const first = desktop || mobile || slide.querySelector("img");
    const videoComponent = slide.querySelector(".c-standalone-video");
    const video = !desktop && videoComponent ? videoLink(videoComponent, doc) : null;
    const rows = [];
    if (video) rows.push([video]);
    if (first) rows.push([heroImage(first, doc)]);
    if (first && desktop && mobile) rows.push([heroImage(mobile, doc)]);
    if (!rows.length) return null;
    const overlay = slide.querySelector(".overlayparsys");
    const heroRows = heroTextRows(heroText(overlay, doc));
    rows.push(...heroRows.rows);
    const props = {};
    const style2 = overlay ? overlay.getAttribute("style") || "" : "";
    const pct = (re) => {
      const found = style2.match(re);
      return found ? String(parseFloat(found[1])) : null;
    };
    const top = pct(/top:\s*(-?\d+(?:\.\d+)?)%/i);
    const left = pct(/margin-left:\s*(-?\d+(?:\.\d+)?)%/i);
    const right = pct(/width:\s*calc\(\s*100%\s*-\s*[\d.]+%\s*-\s*(-?\d+(?:\.\d+)?)%\s*\)/i);
    if (top !== null || left !== null || right !== null) {
      props["Text position"] = [top || 0, left || 0, right || 0].join(", ");
    }
    if (overlay && overlay.classList.contains("mobile_Bottom")) props["Text on phones"] = "below";
    if (!mobile) props["Text on phones"] = "alone";
    if (heroRows.box) props["Text box"] = heroRows.box;
    const phoneColour = overlay && (/\bmobile-text-(dark_gray|black)\b/.exec(overlay.className) || [])[1];
    if (phoneColour) props["Text colour on phones"] = phoneColour.replace("_", "-");
    return { block: WebImporter.Blocks.createBlock(doc, { name: "Hero Corp", cells: rows }), props };
  }
  function stdFragmentText(sections) {
    const sizes = new Map(SIZE_STYLES.filter(([, style2]) => /^p-\d/.test(style2)).map(([cls, style2]) => [style2, (SIZE_TAGS.find(([c]) => c === cls) || [])[1]]));
    sections.forEach((section) => {
      const styles = (section.style || "").split(", ").filter(Boolean);
      const size = styles.find((st) => sizes.get(st));
      if (!size) return;
      section.nodes.filter((n) => n.nodeType === 1).forEach((node) => {
        const lines = node.matches("p, li") ? [node] : [...node.querySelectorAll("p, li")];
        lines.filter((line) => text3(line) && !line.querySelector("p, li")).forEach((line) => bracketTag([...line.childNodes], sizes.get(size), line));
      });
      section.style = styles.filter((st) => st !== size).join(", ") || void 0;
    });
    const isIcon = (section) => /^image-link(, center)?$/.test(section.style || "") && section.nodes.length === 2 && (/\b(icon|logo)\b/i.test(text3(section.nodes[1])) || STD_DRAFT_IMPORT && /(^|[\s_-])(icon|logo|linkedin|facebook|twitter|instagram|youtube)([\s_-]|$)/i.test(text3(section.nodes[1])));
    for (let i = 0; i < sections.length - 1; i += 1) {
      if (isIcon(sections[i]) && isIcon(sections[i + 1])) {
        let n = i + 1;
        while (sections[n] && isIcon(sections[n])) {
          sections[i].nodes.push(...sections[n].nodes);
          n += 1;
        }
        sections.splice(i + 1, n - i - 1);
        sections[i].style = "flex, flex-row-mobile, image-link";
      }
    }
  }
  var STD_TEMPLATE_LOOKS = [
    "disclaimer",
    "references-spaced",
    "references-body-lines",
    "contact-aside",
    "connect-band",
    "bu-resources",
    "talent-banner",
    "curated-cta",
    "back-link",
    "link-list",
    "cta-inset",
    "standalone-url"
  ];
  var STD_SECTION_STYLES = /* @__PURE__ */ new Set([
    ...SECTION_OPTIONS.groups.flatMap((g) => (g.options || g.flags).flatMap(([value]) => value.split(/[\s,]+/))).filter(Boolean),
    ...STD_TEMPLATE_LOOKS
  ]);
  var SIZE_CLASS = (n) => n === "1" ? "" : `text-${n === "8" ? "0-8" : n}`;
  var STD_TEXT_LOOKS = [
    [/^p-(\d+(?:-\d+)?)$/, () => "p, li", (m) => SIZE_CLASS(m[1]), "size"],
    [/^h([1-6])-(\d+(?:-\d+)?)$/, (m) => `h${m[1]}`, (m) => SIZE_CLASS(m[2]), "size"],
    [/^h-(\d+(?:-\d+)?)$/, () => "h2, h3", (m) => SIZE_CLASS(m[1]), "size"],
    [
      /^label-(\d+(?:-\d+)?)$/,
      () => "p:has(> strong:only-child)",
      (m) => SIZE_CLASS(m[1]),
      "size"
    ],
    [/^h-serif$/, () => "h2, h3", () => "serif", "font"],
    [/^serif$/, () => "p, li", () => "serif", "font"],
    [/^bold-body$/, () => "p, li", () => "body-font", "bold"]
  ];
  var TAGGED = {
    size: /\[\[[^\]]*\b(text|size|headline)-\d/,
    font: /\[\[[^\]]*\b(serif|body-font|futura-bold)\b/,
    bold: /\[\[[^\]]*\bbody-font\b/
  };
  function bodyFontBold(line) {
    [...line.querySelectorAll("strong, b")].filter((b) => !b.parentElement.closest("strong, b")).forEach((b) => bracketTag([b], "body-font", line));
  }
  function stdSectionStyle(section, labels) {
    const styles = (section.style || "").split(",").map((st) => st.trim()).filter(Boolean);
    const elements = section.nodes.filter((n) => n.nodeType === 1 && n.tagName !== "TABLE");
    const lines = (selector) => elements.flatMap((n) => [...n.matches(selector) ? [n] : [], ...n.querySelectorAll(selector)]).filter((line) => !line.closest("table") && text3(line) && !line.querySelector("p, li"));
    const out = [];
    const boxed = styles.includes("headline-box");
    styles.forEach((st) => {
      if (st === "headline-box") {
        const coloured = styles.some((o) => o !== st && SECTION_OPTIONS.aliases[o]);
        const doc = elements[0] && elements[0].ownerDocument;
        if (!coloured && !stdProductPage(doc)) out.push("box-white");
        return;
      }
      if (st === "body-font-bold") {
        labels.forEach(bodyFontBold);
        return;
      }
      if (st === "separator-full") {
        out.push("divider", "full-bleed");
        return;
      }
      const look = STD_TEXT_LOOKS.find(([re]) => re.test(st));
      if (look) {
        const [re, selector, cls, prop] = look;
        const m = st.match(re);
        const tag = cls(m);
        if (tag) {
          const own = (line) => TAGGED[prop].test(line.textContent);
          lines(selector(m)).filter((line) => !own(line)).forEach((line) => {
            if (prop === "bold") bodyFontBold(line);
            else bracketTag([...line.childNodes], tag, line);
          });
        }
        return;
      }
      const alias = SECTION_OPTIONS.aliases[st];
      const productDoc = section.nodes[0] && section.nodes[0].ownerDocument;
      const words = section.nodes.some((n) => text3(n).replace(/https?:\/\/\S+/g, "").trim() && !(n.nodeType === 1 && n.matches("p") && n.querySelector('a[href*="/is/image/"], a[href*="/is/content/"], img') && text3(n) === text3(n.querySelector("a") || n)));
      if (alias && alias.includes("narrow") && stdProductPage(productDoc) && words) return;
      if (alias) out.push(...boxed ? alias.filter((a) => a !== "full-bleed") : alias);
      else if (STD_SECTION_STYLES.has(st) && !(st === "cta-inset" && stdProductPage(elements[0] && elements[0].ownerDocument))) out.push(st);
    });
    return [...new Set(out)].join(", ");
  }
  function stdDropSpacers(sections) {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const sec = sections[i];
      if (sec.kind === "spacer" && !sec.nodes.length && !sec.keepSpacer) {
        const next = sections.slice(i + 1).find((s) => s.nodes.length);
        if (sec.anchor && next) next.anchor = [sec.anchor, next.anchor].filter(Boolean).join(", ");
        if (/\b(separator|divider)\b/.test(sec.style || "") && next) {
          const full = /\bseparator-full\b/.test(sec.style) ? "separator, separator-full" : "separator";
          next.style = [full, next.style].filter(Boolean).join(", ");
        }
        if (!sec.anchor || next) sections.splice(i, 1);
      }
    }
  }
  var SPACER_STEPS = [[0, ""], [30, "spacer"], [60, "spacer, large"], [90, "spacer, xlarge"], [120, "spacer, xxlarge"]];
  function spacerStep(px) {
    const off = ([step]) => Math.abs(step - px);
    return SPACER_STEPS.reduce((best, step) => off(step) < off(best) ? step : best)[1];
  }
  function sizeBandSpacers(sections) {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const sec = sections[i];
      if (sec.keepSpacer) {
        const style2 = spacerStep(sec.spacePx);
        if (style2) sec.style = style2;
        else sections.splice(i, 1);
      }
    }
  }
  function buildArticle(element, {
    keep = "",
    spacer = true,
    componentStyle = null,
    stdText = false
  } = {}) {
    const doc = element.ownerDocument;
    const main = doc.querySelector('[role="main"]') || element;
    const selector = keep ? `${COMPONENTS}, ${keep}` : COMPONENTS;
    const sections = [];
    let current = null;
    let separatorNext = false;
    let extraStyle = "";
    let lastKept = null;
    const startSection = (kind, sectionStyle) => {
      const style2 = [separatorNext || "", sectionStyle, extraStyle].filter(Boolean).join(", ") || void 0;
      separatorNext = false;
      current = {
        kind,
        style: style2,
        nodes: [],
        extra: extraStyle
      };
      sections.push(current);
      return current;
    };
    const title = startSection("title");
    const h1 = main.querySelector(".h1-title h1");
    const hasTitle = !!(h1 && text3(h1));
    if (hasTitle) {
      const heading = doc.createElement("h1");
      heading.innerHTML = h1.innerHTML;
      cleanRichText(heading);
      title.nodes.push(heading);
    }
    const date = main.querySelector(".c-publish-date h5");
    if (date && text3(date)) {
      const value = text3(date);
      const m = value.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
      const month = m && "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(m[2].toLowerCase()) / 3 + 1;
      element.setAttribute("data-first-published", month >= 1 && Number.isInteger(month) ? `${m[3]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}` : value);
    }
    const location = main.querySelector(".c-event-location-properties h5");
    if (location && text3(location)) {
      const h5 = doc.createElement("h5");
      h5.textContent = location.textContent.replace(/[\s\u00a0]+/g, " ").replace(/\s+,/g, ",").trim();
      title.nodes.push(h5);
    }
    const components = [...main.querySelectorAll(selector)].filter((el) => {
      const parent = el.parentElement && el.parentElement.closest(selector);
      return !parent && !el.closest("header, footer, .modal");
    });
    const consumed = /* @__PURE__ */ new Set();
    const videoRowColumns = (video) => {
      const aside = videoAside(video);
      if (!aside) return false;
      const asideCol = aside.closest('[class*="col-sm-"]');
      const quotes = [...asideCol.querySelectorAll(".c-largeheadline")].filter((h) => h !== aside && text3(h));
      const videoCol = video.closest('[class*="col-sm-"]');
      const ctas = [...videoCol.querySelectorAll(".c-curatedcta")].filter((c) => text3(c));
      const asideCtas = [...asideCol.querySelectorAll(".c-curatedcta")].filter((c) => text3(c));
      const cols = [...asideCol.parentElement.children];
      const mirrored = cols.indexOf(asideCol) < cols.indexOf(videoCol);
      const columns = videoHeadlineColumns(video, aside, doc, quotes, ctas, asideCtas, mirrored);
      if (!columns) return false;
      [aside, ...quotes, ...ctas, ...asideCtas].forEach((c) => consumed.add(c));
      element.setAttribute("data-news-theme", "full-width");
      startSection("columns").nodes.push(columns);
      current = null;
      return true;
    };
    let leadBelowDate = false;
    const rowSpacers = (count) => {
      for (let n = 0; n < count; n += 1) sections.push({ kind: "spacer", style: "spacer", nodes: [] });
      if (count) current = null;
    };
    let rowEnds = 0;
    components.forEach((component) => {
      var _a;
      if (consumed.has(component)) return;
      rowSpacers(rowEnds);
      rowEnds = Number(component.getAttribute("data-row-end") || 0);
      const isFirst = current === title;
      if (componentStyle) {
        extraStyle = componentStyle(component) || "";
        if (current && current !== title && current.extra !== extraStyle) current = null;
      }
      if (keep && component.matches(keep)) {
        if (component.getAttribute("data-keep") === "section") {
          const keptStyle = [
            component.getAttribute("data-section-style"),
            STD_DRAFT_IMPORT && extraStyle === "col-8-centre" ? extraStyle : ""
          ].filter(Boolean).join(", ");
          const kept = startSection("kept", keptStyle || void 0);
          kept.nodes.push(component);
          if (component.hasAttribute("data-section-props")) {
            kept.props = JSON.parse(component.getAttribute("data-section-props"));
          }
          component.removeAttribute("data-section-style");
          component.removeAttribute("data-section-props");
          lastKept = sections[sections.length - 1];
          current = null;
          return;
        }
        if (component.getAttribute("data-keep") === "nodes") {
          const style2 = component.getAttribute("data-section-style") || void 0;
          if (component.hasAttribute("data-std-spacer") && style2) {
            sections.push({
              kind: "spacer",
              style: style2,
              nodes: [],
              keepSpacer: true,
              spacePx: Number(component.getAttribute("data-std-spacer")) || 0
            });
            current = null;
            return;
          }
          startSection(component.children.length || !style2 ? "kept" : "spacer", style2).nodes.push(...component.children);
          current = null;
          return;
        }
        if (component.getAttribute("data-keep") === "join" && lastKept) {
          lastKept.nodes.push(component);
          return;
        }
        if (!current || !current.kind.startsWith("body")) startSection("body");
        current.nodes.push(component);
        return;
      }
      if (component.matches(".c-largeheadline") && (!isFirst || component.hasAttribute("data-spacer")) && !text3(component) && !component.querySelector("img, picture, video, iframe, [data-asset-path]") && (!component.closest('[class*="col-sm-"], [class*="col-md-"]') || !STD_DRAFT_IMPORT && component.hasAttribute("data-spacer-wide") && ((_a = component.closest(".row").parentElement.closest(".row")) == null ? void 0 : _a.querySelectorAll(':scope > [class*="col-"]').length) === 1)) {
        const wide = !STD_DRAFT_IMPORT && component.hasAttribute("data-spacer-wide") ? ", wide" : "";
        const anchor = STD_DRAFT_IMPORT ? component.getAttribute("data-anchor") : null;
        sections.push(__spreadValues({
          kind: "spacer",
          style: separatorNext ? `${separatorNext}, spacer${wide}` : `spacer${wide}`,
          nodes: []
        }, anchor ? { anchor } : {}));
        separatorNext = false;
        current = null;
        return;
      }
      if (component.matches(".c-autocarousel")) {
        if (STD_DRAFT_IMPORT) {
          const ambient = stdReviewPage(doc) && [...component.querySelectorAll("[data-asset-path]")].some((el) => !el.getAttribute("data-asset-path").startsWith("/content/dam/"));
          if (!component.querySelector("img") && !ambient) return;
          const slides = component.querySelectorAll(".carouselslide:not(.slick-cloned)");
          const colour = slides.length <= 1 ? ["btn-gray", "btn-blue", "btn-purple"].find((c) => component.querySelector(`.curatedcta a.${c}`)) : "";
          startSection("hero", colour || void 0).nodes.push(component);
          return;
        }
        const hero = heroSlide(component, doc);
        if (!hero) return;
        startSection("hero").props = hero.props;
        current.nodes.push(hero.block);
        current = null;
        return;
      }
      if (component.matches(".c-standalone-image")) {
        const nodes2 = imageNodes(component, doc);
        if (!nodes2.length) return;
        const img = component.querySelector("img");
        const link2 = img && img.closest("a[href]");
        if (link2 && component.contains(link2)) {
          const a = doc.createElement("a");
          a.setAttribute("href", newTabHref(link2, absoluteAsset(link2.getAttribute("href"))));
          a.textContent = (img.getAttribute("alt") || "").trim() || a.getAttribute("href");
          const p = doc.createElement("p");
          p.append(a);
          nodes2.splice(1, 0, p);
          const style2 = ["image-link", link2.closest(".text-center") ? "center" : ""].filter(Boolean).join(", ");
          startSection("image", style2).nodes.push(...nodes2);
          current = null;
          return;
        }
        const columnStyle2 = imageColumnStyle(component);
        if (isFirst && !component.closest(".colctrl")) leadBelowDate = true;
        if (isFirst || columnStyle2) {
          startSection(isFirst ? "lead" : "image", columnStyle2 || void 0).nodes.push(...nodes2);
          current = null;
          return;
        }
        if (!current || !current.kind.startsWith("body")) startSection("body");
        current.nodes.push(...nodes2);
        return;
      }
      if (component.matches(".c-section-separator, .sectionseparator")) {
        const row = component.closest(".colctrl");
        const inRow = row && !text3(row) && !row.querySelector("img, [data-asset-path], iframe, form, table");
        separatorNext = inRow ? "separator, separator-row" : "separator";
        if (STD_DRAFT_IMPORT && !component.closest(".container")) separatorNext += ", separator-full";
        current = null;
        return;
      }
      if (component.matches(".c-customizeable")) {
        if (!component.querySelector(".item img")) return;
        const section = startSection("cards");
        const heading = component.querySelector("h2");
        if (heading && text3(heading)) {
          const h2 = doc.createElement("h2");
          h2.textContent = text3(heading);
          if (stdProductPage(doc) && heading.classList.contains("border-bottom-gold")) {
            const u = doc.createElement("u");
            u.append(...h2.childNodes);
            h2.append(u);
          }
          section.nodes.push(h2);
          heading.remove();
        }
        section.nodes.push(component);
        current = null;
        return;
      }
      if (component.matches(".c-largeheadline") && headlineVideo(component) && !consumed.has(headlineVideo(component))) {
        const video = headlineVideo(component);
        if (videoRowColumns(video)) {
          consumed.add(video);
          return;
        }
      }
      if (component.matches(".c-standalone-video")) {
        if (!component.querySelector("[data-asset-path], iframe[src]")) return;
        if (videoRowColumns(component)) return;
        const textAside = videoTextAside(component);
        const textColumns = textAside && videoTextColumns(component, textAside, doc);
        if (textColumns) {
          consumed.add(textAside.closest(COMPONENTS) || textAside);
          element.setAttribute("data-news-theme", "full-width");
          startSection("columns").nodes.push(textColumns);
          current = null;
          return;
        }
        const columnStyle2 = imageColumnStyle(component);
        if (columnStyle2) {
          startSection("video", columnStyle2).nodes.push(component);
          current = null;
          return;
        }
        if (!current || current.kind !== "body") startSection("body");
        current.nodes.push(component);
        return;
      }
      if (component.matches(".c-largeheadline[data-page-title]")) {
        const lines = headlineNodes(component, doc);
        const firstCopy = lines.findIndex((line) => line.copyLine);
        const head = firstCopy < 0 ? lines : lines.slice(0, firstCopy);
        const titleLines = head.filter((line) => !line.headingLevel);
        if (titleLines.length) {
          const others = [
            ...head.filter((line) => line.headingLevel).map((line) => rename(line, line.headingLevel)),
            ...firstCopy < 0 ? [] : lines.slice(firstCopy)
          ];
          const styles = headlineStyles(component);
          const section = isFirst ? title : startSection("headline", styles || void 0);
          if (isFirst && styles) title.style = [title.style, styles].filter(Boolean).join(", ");
          section.nodes.push(titleHeading(titleLines, doc), ...others);
          current = null;
          return;
        }
      }
      if (isFirst && !hasTitle && component.matches(".c-largeheadline") && component.querySelector('[class*="fontsize-2vw"]') && text3(component)) {
        const lines = headlineNodes(component, doc);
        if (lines.length) {
          const heading = rename(lines[0], "h1");
          heading.querySelectorAll("strong, em").forEach(unwrap);
          startSection("headline", "headline-2vw").nodes.push(heading, ...lines.slice(1));
          current = null;
          return;
        }
      }
      if (isFirst && !hasTitle && component.matches(".c-rich-text-editor")) {
        const heading = richTextTitle(component, doc);
        if (heading) {
          startSection("headline", "h1-21").nodes.push(heading);
          current = null;
        }
      }
      const partlyCentred = component.matches(".c-largeheadline") && [...component.querySelectorAll(".line")].some((line) => text3(line) && centredLine(line));
      if (component.matches(".c-largeheadline") && (headlineStyles(component) || partlyCentred)) {
        const nodes2 = headlineNodes(component, doc);
        if (!nodes2.length) return;
        const box = boxStyles(component);
        const runs = [];
        nodes2.forEach((node) => {
          const centred2 = !!node.centredLine;
          if (!runs.length || runs[runs.length - 1].centred !== centred2) {
            runs.push({ centred: centred2, nodes: [] });
          }
          runs[runs.length - 1].nodes.push(node);
        });
        runs.forEach((run) => {
          const style2 = [box, run.centred ? "center" : ""].filter(Boolean).join(", ");
          startSection("headline", style2 || void 0).nodes.push(...run.nodes);
        });
        current = null;
        return;
      }
      const ctaOffset = component.closest('[class*="aem-GridColumn--offset--default--"]');
      const ctaCentred = ctaOffset && !/aem-GridColumn--offset--default--0\b/.test(ctaOffset.className);
      if (component.matches(".c-curatedcta") && !ctaCentred) {
        const nodes2 = buttonNodes(component, doc);
        if (!nodes2.length) return;
        if (!current || current.kind !== "cta") startSection("cta", "cta-inset");
        current.nodes.push(...nodes2);
        return;
      }
      if (component.matches(".c-curatedcta, .buttonset")) {
        const nodes2 = buttonNodes(component, doc);
        if (!nodes2.length) return;
        const offset = component.closest('[class*="aem-GridColumn--offset--default--"]');
        const centred2 = offset && !/aem-GridColumn--offset--default--0\b/.test(offset.className) || current && current.kind.startsWith("center");
        if (centred2) {
          if (!current || !current.kind.startsWith("center")) startSection("center", "center");
        } else if (!current || !current.kind.startsWith("body")) {
          startSection("body");
        }
        current.nodes.push(...nodes2);
        return;
      }
      const {
        nodes,
        centred,
        right,
        size
      } = component.matches(".c-rich-text-editor") ? richTextNodes(component, doc) : { nodes: headlineNodes(component, doc), centred: false };
      const align = centred && "center" || right && "right" || "";
      if (!nodes.length) return;
      nodes.forEach((node) => {
        const copyStyle = node.copyStyle !== void 0 ? node.copyStyle : size;
        const extra = node.headingStyle ? [node.headingStyle] : [copyStyle || "", node.boldBody ? "bold-body" : ""].filter(Boolean);
        const styles = [align, ...extra].filter(Boolean);
        const kind = [align || "body", ...extra].join(" ");
        let h3Font = null;
        if (node.tagName === "H3" || node.tagName === "H2" && node.serifHeading) {
          h3Font = node.serifHeading ? "serif" : "futura";
        }
        const otherH3Font = h3Font && current && current.h3Font && current.h3Font !== h3Font;
        if (!current || current.kind !== kind || otherH3Font) {
          startSection(kind, styles.join(", ") || void 0);
        }
        if (h3Font) {
          if (h3Font === "serif" && current.h3Font !== "serif") {
            current.style = [current.style, "h-serif"].filter(Boolean).join(", ");
          }
          current.h3Font = h3Font;
        }
        current.nodes.push(node);
      });
    });
    extraStyle = "";
    const disclaimers = [...doc.querySelectorAll(".c-disclaimer")].filter((el) => !el.querySelector("#publishedDate") && !el.parentElement.closest(".c-disclaimer") && text3(el));
    const disclaimerNodes = footnoteList(disclaimers.flatMap((disclaimer) => {
      const box = doc.createElement("div");
      box.innerHTML = disclaimer.innerHTML;
      cleanRichText(box, { wholeParagraphs: true });
      return blockNodes(box, doc);
    }), doc);
    const disclaimerStyle = disclaimerNodes.converted ? "disclaimer, references-spaced" : "disclaimer";
    rowSpacers(rowEnds);
    if (disclaimerNodes.length) startSection("disclaimer", disclaimerStyle).nodes.push(...disclaimerNodes);
    if (separatorNext) {
      sections.push({ kind: "spacer", style: `${separatorNext}, spacer`, nodes: [] });
    }
    const opensWithHeadline = sections.some((section) => section.kind === "headline");
    if (spacer && (title.nodes.some((node) => node.tagName === "H1") || opensWithHeadline) && !leadBelowDate) {
      sections.splice(sections.indexOf(title) + 1, 0, { kind: "spacer", style: "spacer", nodes: [] });
    }
    const SIZES = ["", "large", "xlarge", "xxlarge"];
    for (let i = 0; i < sections.length; i += 1) {
      let n = 1;
      while (sections[i].kind === "spacer" && sections[i].style === "spacer" && !sections[i].keepSpacer && sections[i + n] && sections[i + n].kind === "spacer" && sections[i + n].style === "spacer" && !sections[i + n].keepSpacer && n < 4) n += 1;
      if (n > 1) {
        const anchors = sections.slice(i, i + n).map((sec) => sec.anchor).filter(Boolean);
        if (anchors.length) sections[i].anchor = anchors.join(", ");
        sections.splice(i + 1, n - 1);
        sections[i].style = `spacer, ${SIZES[n - 1]}`;
      }
    }
    if (stdText) stdFragmentText(sections);
    if (STD_DRAFT_IMPORT) stdDropSpacers(sections);
    if (STD_DRAFT_IMPORT) sizeBandSpacers(sections);
    const out = [];
    sections.filter((section) => section.nodes.length || section.kind === "spacer").forEach((section, i) => {
      if (i > 0) out.push(doc.createElement("hr"));
      out.push(...section.nodes);
      const MARKS = STD_DRAFT_IMPORT ? ["data-btn-style", "data-section-style"] : ["data-btn-style"];
      const markSelector = MARKS.map((m) => `[${m}]`).join(", ");
      const marked = section.nodes.flatMap((node) => node.nodeType === 1 ? [...node.matches(markSelector) ? [node] : [], ...node.querySelectorAll(markSelector)] : []);
      const markStyles = marked.flatMap((el) => MARKS.map((m) => el.getAttribute(m)).filter(Boolean));
      [...new Set(markStyles)].forEach((style2) => {
        if (STD_DRAFT_IMPORT && (section.style || "").split(", ").includes(style2)) return;
        section.style = [section.style, style2].filter(Boolean).join(", ");
      });
      if (STD_DRAFT_IMPORT && !section.keepSpacer) {
        const labels = marked.filter((el) => el.getAttribute("data-section-style") === "body-font-bold");
        section.style = stdSectionStyle(section, labels) || void 0;
      }
      marked.forEach((el) => MARKS.forEach((m) => el.removeAttribute(m)));
      section.nodes.forEach((node) => {
        if (node.nodeType === 1) node.removeAttribute("data-keep");
      });
      const props = section.props || {};
      if (section.style || section.anchor || Object.keys(props).length) {
        out.push(WebImporter.Blocks.createBlock(doc, {
          name: "Section Metadata",
          cells: __spreadValues(__spreadValues(__spreadValues({}, section.style ? { style: section.style } : {}), props), section.anchor ? { anchor: section.anchor } : {})
        }));
      }
    });
    element.replaceChildren(...out);
  }

  // tools/importer/parsers/hero-image-slide.js
  function copyImage(source, document) {
    const img = document.createElement("img");
    img.setAttribute("src", source.getAttribute("src"));
    img.setAttribute("alt", source.getAttribute("alt") || "");
    return img;
  }
  function clean2(text5) {
    return (text5 || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function headline(overlay, document) {
    const out = [];
    const headings = [...overlay.querySelectorAll("h1, h2, h3, h4, h5, h6")];
    const lineEls = [...overlay.querySelectorAll(".line")];
    let lines = headings.length ? headings : [...overlay.querySelectorAll(".line, p")];
    const product = STD_DRAFT_IMPORT && stdProductPage(document);
    if (headings.length && lineEls.length && product) {
      lines = lineEls.flatMap((line) => {
        const parts = [...line.querySelectorAll("h1, h2, h3, h4, h5, h6, p")].filter((el) => !el.parentElement.closest("h1, h2, h3, h4, h5, h6, p"));
        return parts.length ? parts : [line];
      });
    } else if (!headings.length && lineEls.length && product && stdReviewPage(document)) {
      lines = lineEls.flatMap((line) => {
        const parts = [...line.querySelectorAll("p")].filter((el) => !el.parentElement.closest("p"));
        return parts.length ? parts : [line];
      });
    } else if (headings.length && lineEls.length) {
      lines = lineEls.map((line) => line.querySelector("h1, h2, h3, h4, h5, h6") || line);
    } else if (STD_DRAFT_IMPORT && headings.length) {
      lines = [...overlay.querySelectorAll("h1, h2, h3, h4, h5, h6, p")].filter((el) => !el.parentElement.closest("h1, h2, h3, h4, h5, h6, p") && !el.closest(".curatedcta, .buttonset, .c-curatedcta") && !(el.tagName === "P" && el.querySelector("a") && clean2(el.textContent) === clean2(el.querySelector("a").textContent)));
    }
    lines.forEach((line) => {
      if (!clean2(line.textContent)) return;
      const el = document.createElement(/^H[1-6]$/.test(line.tagName) ? line.tagName.toLowerCase() : "p");
      const box = document.createElement("div");
      box.innerHTML = line.innerHTML;
      if (STD_DRAFT_IMPORT) sizeBrackets(box);
      if (product) tagStdColours(box, { gold: true });
      if (product && el.tagName === "H1") {
        const STEPS = ["1-25", "1-5", "1-75", "2", "2-5"];
        const off = (step2, f) => Math.abs(Math.log(Number(step2.replace("-", ".")) / f));
        const step = (f) => STEPS.reduce((x, y) => off(y, f) < off(x, f) ? y : x);
        let sized = /\[\[size-/.test(box.textContent);
        const walker = document.createTreeWalker(box, 4);
        for (let t = walker.nextNode(); t; t = walker.nextNode()) {
          t.nodeValue = t.nodeValue.replace(/\[\[text-(\d+(?:-\d+)?)\]/g, (all, n) => {
            sized = true;
            return `[[text-${step(2 * Number(n.replace("-", ".")))}]`;
          });
        }
        if (!sized) {
          box.prepend(document.createTextNode("[[text-2]"));
          box.append(document.createTextNode("]"));
        }
      }
      if (product && el.tagName === "P" && !box.querySelector(".urw-egyptienne") && !line.closest(".largeheadline, .c-largeheadline")) {
        const squash = (v) => v.replace(/\[\[[^\][]*\]|\]/g, "").replace(/[\s\u00a0]+/g, "");
        const bold = [...box.querySelectorAll("span.futura-bold, b")].filter((b) => !b.parentElement.closest("span.futura-bold, b"));
        if (squash(bold.map((b) => b.textContent).join("")) !== squash(box.textContent)) {
          box.prepend(document.createTextNode("[[body-font]"));
          box.append(document.createTextNode("]"));
        }
      }
      box.querySelectorAll("span.futura-bold, b").forEach((span) => {
        const strong = document.createElement("strong");
        while (span.firstChild) strong.append(span.firstChild);
        span.replaceWith(strong);
      });
      box.querySelectorAll("span").forEach((span) => span.replaceWith(...span.childNodes));
      box.querySelectorAll("a").forEach((a) => {
        if (!(a.getAttribute("href") || "").trim()) a.replaceWith(...a.childNodes);
      });
      box.querySelectorAll("strong strong").forEach((s) => s.replaceWith(...s.childNodes));
      box.querySelectorAll("*").forEach((node) => {
        [...node.attributes].forEach((attr) => {
          if (!(node.tagName === "A" && attr.name === "href")) node.removeAttribute(attr.name);
        });
      });
      while (box.firstChild && box.firstChild.nodeType === 3 && !box.firstChild.textContent.trim()) box.firstChild.remove();
      while (box.lastChild && box.lastChild.nodeType === 3 && !box.lastChild.textContent.trim()) box.lastChild.remove();
      while (box.firstChild) el.append(box.firstChild);
      out.push(el);
    });
    return out;
  }
  function xfSlideCopy(slide, overlay, document) {
    if (overlay && clean2(overlay.textContent)) return [];
    const xf = slide.querySelector(".experienceFragment-ef") || slide.querySelector(".experienceFragment-ef-mobile");
    const texts = xf ? [...xf.querySelectorAll(".c-rich-text-editor")] : [];
    const LEVEL = {
      H1: 2,
      H2: 1.75,
      H3: 1.5,
      H4: 1.25
    };
    const STEPS = ["1-25", "1-5", "1-75", "2", "2-5"];
    const step = (factor) => STEPS.reduce((x, y) => Math.abs(Math.log(Number(y.replace("-", ".")) / factor)) < Math.abs(Math.log(Number(x.replace("-", ".")) / factor)) ? y : x);
    const sized = (line) => {
      if (!LEVEL[line.tagName]) return;
      const walker = document.createTreeWalker(line, 4);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        const m = t.nodeValue.match(/\[\[text-(\d+(?:-\d+)?)\]/);
        if (m) {
          t.nodeValue = t.nodeValue.replace(m[0], `[[text-${step(LEVEL[line.tagName] * Number(m[1].replace("-", ".")))}]`);
          return;
        }
      }
      line.prepend(document.createTextNode(`[[text-${step(LEVEL[line.tagName])}]`));
      line.append(document.createTextNode("]"));
    };
    return texts.flatMap((rich) => headline(rich, document)).map((line) => {
      sized(line);
      if (!/^H[23]$/.test(line.tagName)) return line;
      const bold = [...line.querySelectorAll("strong")].map((b) => b.textContent).join("");
      const plain = clean2(line.textContent.replace(/\[\[[^\][]+\]|\]/g, ""));
      if (clean2(bold.replace(/\[\[[^\][]+\]|\]/g, "")) === plain) return line;
      line.querySelectorAll("strong").forEach((b) => {
        b.prepend(document.createTextNode("[[std-sans]"));
        b.append(document.createTextNode("]"));
      });
      line.prepend(document.createTextNode("[[serif]"));
      line.append(document.createTextNode("]"));
      return line;
    });
  }
  function measuredTextTop(slide, overlay, { top, left, right, padTop }) {
    const doc = overlay.ownerDocument;
    const box = slide.getBoundingClientRect();
    const view = doc.defaultView;
    if (box.height && view && view.getComputedStyle(overlay).position === "absolute") {
      const walker = doc.createTreeWalker(overlay, 4);
      const tops = [];
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (t.nodeValue.trim()) {
          const range = doc.createRange();
          range.selectNodeContents(t);
          const rect = range.getBoundingClientRect();
          if (rect.height > 0) tops.push(rect.top);
        }
      }
      const at = tops.length ? (Math.min(...tops) - box.top) / box.height * 100 : -1;
      if (at >= 0 && at <= 100) return Math.round(at * 10) / 10;
    }
    const img = slide.querySelector(".experienceFragment-ef img") || slide.querySelector("img");
    const w = img && (img.naturalWidth || Number(img.getAttribute("width"))) || 1440;
    const h = img && (img.naturalHeight || Number(img.getAttribute("height"))) || 488;
    const width = 100 - (left || 0) - (right || 0);
    return Math.round(((top || 0) + padTop * width * w / (100 * h)) * 10) / 10;
  }
  function percent(style2, re) {
    const m = style2.match(re);
    return m ? String(parseFloat(m[1])).replace(".", "-") : null;
  }
  function parse5(element, context) {
    var _a;
    const { document } = context;
    const slides = [...element.querySelectorAll(".carouselslide:not(.slick-cloned)")];
    if (STD_DRAFT_IMPORT && slides.length > 1 && !element.hasAttribute("data-std-slide")) {
      const settings = element.querySelector(".slider-wrapper") || element;
      const styles = ["carousel"];
      if (settings.getAttribute("data-autoplay") === "true") styles.push("autoplay");
      if (settings.getAttribute("data-transition") === "true") styles.push("fade");
      const out = [document.createElement("hr")];
      slides.forEach((one) => {
        const holder = document.createElement("div");
        const single = document.createElement("div");
        single.setAttribute("data-std-slide", "");
        single.append(one.cloneNode(true));
        holder.append(single);
        parse5(single, context);
        const colour = ["btn-gray", "btn-blue", "btn-purple"].find((c) => one.querySelector(`.curatedcta a.${c}`));
        const own = colour ? [...styles, colour] : styles;
        out.push(...holder.childNodes, WebImporter.Blocks.createBlock(document, {
          name: "Section Metadata",
          cells: { style: own.join(", ") }
        }), document.createElement("hr"));
      });
      element.replaceWith(...out);
      return;
    }
    const slide = element.querySelector(".carouselslide:not(.slick-cloned)") || element;
    const desktop = slide.querySelector(".experienceFragment-ef img");
    const mobile = slide.querySelector(".experienceFragment-ef-mobile img");
    const overlay = slide.querySelector(".overlayparsys");
    let first = desktop || mobile || slide.querySelector("img");
    let ambient = "";
    if (!first && stdReviewPage(document)) {
      const link2 = [...slide.querySelectorAll('table a[href*=".m3u8"]')].map((a) => a.getAttribute("href").match(/\/is\/content\/(.+?)\.m3u8/)).find(Boolean);
      const path = ((_a = slide.querySelector("[data-asset-path]")) == null ? void 0 : _a.getAttribute("data-asset-path")) || (link2 ? decodeURIComponent(link2[1]) : "");
      if (path && !path.startsWith("/content/dam/")) {
        const base = "https://media-assets.stryker.com/is";
        ambient = `${base}/content/${path}.m3u8?poster=${base}/image/${path}?fit=constrain,1&wid=909&hei=511`;
        first = document.createElement("img");
        first.setAttribute("src", `${base}/image/${path}?$max_width_1440$`);
        first.setAttribute("alt", "");
      }
    }
    if (!first) return;
    if (stdProductPage(document) && productSlide(slide, overlay)) {
      const copy = introCopy(overlay);
      overlay.querySelectorAll(".curatedcta a.btn[href]").forEach((btn) => {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        const a = document.createElement("a");
        a.setAttribute("href", btn.getAttribute("href"));
        a.textContent = clean2(btn.textContent);
        if (btn.classList.contains("btn-gold")) {
          const em = document.createElement("em");
          em.append(a);
          strong.append(em);
        } else strong.append(a);
        p.append(strong);
        copy.push(p);
      });
      element.replaceWith(WebImporter.Blocks.createBlock(document, {
        name: "Hero Corp (page-hero, no-rule, mobile-below)",
        cells: [[copy], [copyImage(desktop || first, document)]]
      }));
      return;
    }
    const variants = ["image-slide"];
    const cells = [[copyImage(first, document)]];
    if (desktop && mobile) cells.push([copyImage(mobile, document)]);
    if (overlay) {
      const lines = headline(overlay, document);
      overlay.querySelectorAll(".curatedcta a.btn[href]").forEach((btn) => {
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        const a = document.createElement("a");
        a.setAttribute("href", btn.getAttribute("href"));
        a.textContent = clean2(btn.textContent);
        if (STD_DRAFT_IMPORT && btn.classList.contains("btn-gold")) {
          const em = document.createElement("em");
          em.append(a);
          strong.append(em);
        } else strong.append(a);
        p.append(strong);
        lines.push(p);
      });
      if (lines.length) cells.push([lines]);
      const style2 = overlay.getAttribute("style") || "";
      const top = percent(style2, /top:\s*(\d+(?:\.\d+)?)%/i);
      const left = percent(style2, /margin-left:\s*(\d+(?:\.\d+)?)%/i);
      const right = percent(style2, /width:\s*calc\(\s*100%\s*-\s*[\d.]+%\s*-\s*(\d+(?:\.\d+)?)%\s*\)/i);
      if (top !== null) variants.push(`top-${top}`);
      if (left !== null) variants.push(`left-${left}`);
      if (right !== null) variants.push(`right-${right}`);
      const sized = overlay.querySelector('[class*="fontsize-"][class*="vw"]');
      const size = sized && sized.className.match(/fontsize-(\d+)(?:-(5))?-?vw/);
      if (size) variants.push(size[2] ? `size-${size[1]}-5` : `size-${size[1]}`);
      if (overlay.classList.contains("mobile_Bottom")) variants.push("text-below");
      if (overlay.querySelector(".has-background.bg-white")) variants.push("white-box");
      if (overlay.querySelector(".has-background.bg-blue")) variants.push("blue-box");
      const gold2 = overlay.querySelector(".has-background.bg-gold");
      if (gold2) {
        variants.push("gold-box");
        const margin = parseFloat(percent(gold2.getAttribute("style") || "", /margin-right:\s*(\d+(?:\.\d+)?)%/i) || "0");
        if (margin) {
          const l = parseFloat((left || "0").replace("-", "."));
          const r = parseFloat((right || "0").replace("-", "."));
          const inset = Math.round((r + (100 - l - r) * margin / 100) * 10) / 10;
          const i = variants.findIndex((v) => v.startsWith("right-"));
          const token = `right-${String(inset).replace(".", "-")}`;
          if (i >= 0) variants[i] = token;
          else variants.push(token);
        }
      }
    }
    if (STD_DRAFT_IMPORT && overlay) {
      const style2 = overlay.getAttribute("style") || "";
      const num = (re) => {
        const m = style2.match(re);
        return m ? parseFloat(m[1]) : null;
      };
      const padded = stdProductPage(document) && overlay.querySelector('.largeheadline[style*="padding-left"]');
      const inset = padded ? parseFloat(((padded.getAttribute("style") || "").match(/padding-left:\s*(\d+(?:\.\d+)?)%/i) || [])[1] || "0") : 0;
      const paddedTop = stdProductPage(document) && overlay.querySelector('.largeheadline[style*="padding-top"]');
      const padTop = paddedTop ? parseFloat(((paddedTop.getAttribute("style") || "").match(/padding-top:\s*(\d+(?:\.\d+)?)%/i) || [])[1] || "0") : 0;
      const top = num(/top:\s*(\d+(?:\.\d+)?)%/i);
      const left = num(/margin-left:\s*(\d+(?:\.\d+)?)%/i);
      const right = num(/width:\s*calc\(\s*100%\s*-\s*[\d.]+%\s*-\s*(\d+(?:\.\d+)?)%\s*\)/i);
      const buttonTop = stdProductPage(document) && overlay.hasAttribute("data-std-text-top") ? Number(overlay.getAttribute("data-std-text-top")) : null;
      let textTop = padTop > 0 ? measuredTextTop(slide, overlay, {
        top,
        left,
        right,
        padTop
      }) : null;
      if (buttonTop !== null) textTop = buttonTop;
      const options = slideOptions({
        left,
        right,
        top: textTop !== null ? textTop : top,
        overlay,
        headline: overlay.querySelector(".c-largeheadline") || overlay,
        inset
      });
      const colours = new Set(options.map((o) => (o.match(/^(?:title|subline)-(.+)$/) || [])[1]).filter(Boolean));
      if (options.some((o) => /^box-(blue|dark|purple-gradient|blue-gradient)$/.test(o))) colours.add("white");
      const copy = cells[cells.length - 1];
      if (copy && Array.isArray(copy[0])) dropColourTags(copy[0], colours);
      const lead = stdReviewPage(document) ? xfSlideCopy(slide, overlay, document) : [];
      if (lead.length) {
        cells.push([lead]);
        const placed = [
          "text-left",
          "text-right",
          "text-wide",
          "text-top",
          "text-upper",
          "text-middle",
          "text-lower",
          "mobile-below",
          "mobile-above"
        ];
        options.splice(0, options.length, ...options.filter((o) => !placed.includes(o)), "text-right", "text-top", "mobile-above");
      }
      const video = slideVideo(slide) || ambient;
      if (video) {
        const a = document.createElement("a");
        a.setAttribute("href", video);
        a.textContent = video;
        cells.unshift([a]);
        options.push("video-background");
      }
      const stripe = takeStripe(element);
      if (stripe) options.push(stripe);
      variants.splice(1, variants.length - 1, ...options);
    }
    element.replaceWith(WebImporter.Blocks.createBlock(document, {
      name: `Hero Corp (${variants.join(", ")})`,
      cells
    }));
  }

  // tools/importer/event-calendar-std-import.js
  function sitePath(aemPath) {
    const path = String(aemPath || "").replace(/^\/content\/stryker/, "").replace(/\.html?$/, "");
    return path.split("/").map((s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).join("/");
  }
  function eventCalendarBlocks(main, doc) {
    main.querySelectorAll(".c-event").forEach((component) => {
      const sp = component.querySelector("[data-sp]");
      const from = component.closest(".event") || component;
      if (!sp) {
        from.remove();
        return;
      }
      const parts = [];
      const title = component.querySelector(".title-container h2");
      if (title && title.textContent.trim()) {
        const h2 = doc.createElement("h2");
        h2.textContent = title.textContent.trim();
        h2.setAttribute("data-keep", "section");
        parts.push(h2);
      }
      const block = WebImporter.Blocks.createBlock(doc, {
        name: "Event Calendar",
        cells: [["Folder", sitePath(sp.getAttribute("data-sp"))]]
      });
      block.setAttribute("data-std-table", "");
      block.setAttribute("data-keep", "section");
      parts.push(block);
      from.replaceWith(...parts);
    });
  }

  // tools/importer/transformers/long-page-detail-corp-components.js
  var COMPONENT = '[class^="c-"], [class*=" c-"]';
  var UNIT = `[data-keep], ${COMPONENT}, .buttonset, table`;
  var PARSED = ".c-resourcesanddownload, .c-customizeable, .c-autocarousel";
  var STD_BACKGROUNDS = /* @__PURE__ */ new Set([
    "white",
    "gold",
    "light-gray",
    "lighter-gray",
    "gray",
    "dark-gray",
    "black",
    "blue",
    "purple",
    "teal",
    "orange",
    "golden-gradient",
    "gray-gradient",
    "dark-blue-gradient",
    "dark-purple-gradient",
    "dark-teal-gradient",
    "dark-orange-gradient"
  ]);
  function colourStyle(el) {
    const m = (el.className || "").match(/\bbg-([a-z-]+)\b/);
    if (!m) return "";
    const bg = m[1];
    if (STD_DRAFT_IMPORT && STD_BACKGROUNDS.has(bg)) return bg === "white" ? "" : `bg-${bg}`;
    if (/^(gold|golden-gradient|yellow)$/.test(bg)) return "gold";
    if (bg === "gray-gradient") return "gray-gradient";
    if (bg === "purple") return "purple";
    if (bg === "dark-purple-gradient") return "purple-gradient";
    if (/^(light-gray|gray|grey|light-gray-gradient)$/.test(bg)) return "light-gray";
    if (/^(blue|navy)$/.test(bg)) return "blue";
    if (/^(dark|dark-gray|black)$/.test(bg) || /^dark-.*-gradient$/.test(bg)) return "dark";
    return "";
  }
  function contentUnits(container) {
    const units = [...container.querySelectorAll(UNIT)].filter((el) => {
      const outer = el.parentElement.closest(UNIT);
      return !outer || outer === container || !container.contains(outer);
    });
    if (!units.length && container.matches(COMPONENT)) return [container];
    return units;
  }
  function tagPanelCopy(nodes, doc, h) {
    const product = stdReviewPage(doc);
    if (product) {
      nodes.filter((n) => n.nodeType === 1 && /^H[1-6]$/.test(n.tagName) && (n.serifHeading || n.headingStyle === "h2-1-5")).forEach((n) => h.tagCopy(n, [
        n.headingStyle === "h2-1-5" ? "text-1-5" : "",
        n.serifHeading ? "serif" : ""
      ].filter(Boolean).join(","), doc));
    }
    nodes.filter((n) => n.nodeType === 1 && typeof n.copyStyle === "string" && n.copyStyle && !(product && /^H[1-6]$/.test(n.tagName))).forEach((n) => {
      const own = n.copyStyle.split(",").map((s) => s.trim());
      const size = own.find((s) => s.startsWith("p-") && /\d/.test(s[2]));
      const tags2 = [size ? `text-${size.slice(2)}` : "", own.includes("serif") ? "serif" : ""].filter(Boolean);
      if (tags2.length) h.tagCopy(n, tags2.join(","), doc);
    });
  }
  function inlineSectionStyle(unit, doc, h) {
    const parts = (unit.getAttribute("data-section-style") || "").split(",").map((s) => s.trim());
    const size = parts.find((s) => /^p-\d/.test(s));
    const serif = parts.includes("serif");
    if (!size && !serif) return;
    [...unit.querySelectorAll("td > p, td > ul, td > ol, div > p, div > ul, div > ol")].filter((n) => typeof n.copyStyle === "string").forEach((n) => {
      const own = n.copyStyle.split(",").map((s) => s.trim());
      const tags2 = [size && own.includes(size) ? `text-${size.slice(2)}` : "", serif && own.includes("serif") ? "serif" : ""].filter(Boolean);
      if (!tags2.length) return;
      h.tagCopy(n, tags2.join(","), doc);
    });
    unit.removeAttribute("data-section-style");
  }
  function unitNodes(unit, doc, h) {
    if (unit.matches(PARSED)) return [unit];
    if (unit.hasAttribute("data-keep")) {
      const nodes = unit.getAttribute("data-keep") === "nodes" ? [...unit.children] : [unit];
      if (unit.getAttribute("data-keep") === "section") inlineSectionStyle(unit, doc, h);
      unit.removeAttribute("data-keep");
      return nodes;
    }
    const box = doc.createElement("div");
    box.append(unit.cloneNode(true));
    return h.cellNodes(box, doc);
  }
  function contentNodes(container, doc, h) {
    return contentUnits(container).flatMap((unit) => unitNodes(unit, doc, h));
  }
  function keepNodes(doc, nodes, style2) {
    const box = doc.createElement("div");
    box.setAttribute("data-keep", "nodes");
    if (style2) box.setAttribute("data-section-style", style2);
    box.append(...nodes);
    return box;
  }
  function keepBlock(block, from) {
    block.setAttribute("data-keep", "section");
    const end = from && from.getAttribute("data-row-end");
    if (end) block.setAttribute("data-row-end", end);
    return block;
  }
  var headingLevel = (node) => node.nodeType === 1 && /^H[1-6]$/.test(node.tagName) ? Number(node.tagName[1]) : 0;
  function tabs(main, doc, h) {
    main.querySelectorAll(".c-tabs").forEach((component) => {
      const labels = [...component.querySelectorAll(".tabs-nav a.tab-link")].map((a) => h.text(a));
      const panels = [...component.querySelectorAll(".tabs-content > .tab-content")];
      if (!panels.length) return;
      const contents = panels.map((panel) => contentNodes(panel, doc, h));
      const deepest = Math.max(0, ...contents.flat().map(headingLevel));
      const level = Math.min(6, Math.max(2, deepest + 1));
      const nodes = [];
      const panelSections = [];
      contents.forEach((content, i) => {
        if (!content.length) return;
        const heading = doc.createElement(`h${level}`);
        heading.textContent = labels[i] || `Tab ${i + 1}`;
        nodes.push(heading, ...content);
        panelSections.push([heading, ...content]);
      });
      if (!nodes.length) return;
      if (STD_DRAFT_IMPORT) {
        if (stdProductPage(doc)) contents.forEach((content) => tagPanelCopy(content, doc, h));
        const style3 = ["tab-panel", component.hasAttribute("data-image-aside") ? "image-aside" : ""].filter(Boolean).join(", ");
        (component.closest(".tabs") || component).replaceWith(...panelSections.map((panel) => keepNodes(doc, panel, style3)));
        return;
      }
      const style2 = component.hasAttribute("data-image-aside") ? "tabbed, image-aside" : "tabbed";
      (component.closest(".tabs") || component).replaceWith(keepNodes(doc, nodes, style2));
    });
  }
  function plateColumns(main, doc, h) {
    main.querySelectorAll(".colctrl").forEach((colctrl) => {
      const row = colctrl.querySelector(":scope > .row");
      const cols = row ? [...row.children].filter((c) => h.text(c) || c.querySelector("img")) : [];
      const plate = (col) => {
        const groups = col.querySelectorAll(".panel-group");
        const panels = groups.length === 1 ? groups[0].querySelectorAll(":scope > .panel") : [];
        return panels.length === 1 && !!panels[0].querySelector(".panel-collapse.in, .panel-collapse.show") && !!col.querySelector(".c-standalone-image img") && !col.querySelector(".colctrl");
      };
      if (cols.length < 2 || !cols.every(plate)) return;
      cols.forEach((col) => {
        const group = col.querySelector(".panel-group");
        const title = doc.createElement("h4");
        title.textContent = h.text(group.querySelector(".panel-title"));
        const body = [...group.querySelectorAll(".panel-body .c-rich-text-editor")];
        const target = group.closest(".accordion") || group.closest(".c-accordion") || group;
        target.replaceWith(h.richText(doc, [title]), ...body);
      });
      colctrl.setAttribute("data-columns", "");
    });
  }
  function accordionsInColumns(main, doc, h) {
    if (stdProductPage(doc)) plateColumns(main, doc, h);
    main.querySelectorAll(".panel-group").forEach((group) => {
      const col = group.closest('[class*="col-sm-"], [class*="col-md-"]');
      const row = col && col.parentElement;
      const filled = (c) => h.text(c) || c.querySelector("img, iframe, [data-asset-path], form, table");
      if (!row || [...row.children].filter((c) => c !== col && filled(c)).length === 0) return;
      const colctrl = row.closest(".colctrl");
      if (!colctrl) return;
      const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className) ? colctrl.parentElement : colctrl;
      const cols = [...row.children];
      if (cols.length === 2 && cols[1] === col && /\bcol-sm-4\b/.test(cols[0].className) && cols[0].querySelector("img") && !h.text(cols[0])) {
        const tabSet = colctrl.closest(".c-tabs");
        if (tabSet) tabSet.setAttribute("data-image-aside", "");
      }
      wrapper.replaceWith(...cols.flatMap((c) => [...c.children]));
    });
  }
  function blockCells(table) {
    return [...table.querySelectorAll(":scope > tbody > tr, :scope > tr")].slice(1).flatMap((tr) => [...tr.children].flatMap((td) => [...td.childNodes]));
  }
  function accordionOptions(panels) {
    const open = panels.every((p) => p.querySelector(".panel-collapse.in, .panel-collapse.show"));
    const gray = panels.every((p) => [...p.querySelectorAll(".has-background.bg-light-gray")].some((b) => b.querySelector("ul, ol")));
    return [open ? "open" : "", gray ? "gray-list" : ""].filter(Boolean).join(", ");
  }
  function accordions(main, doc, h) {
    main.querySelectorAll(".panel-group").forEach((group) => {
      const panels = [...group.querySelectorAll(":scope > .panel")].filter((p) => p.querySelector(".panel-title"));
      if (!panels.length) return;
      const options = accordionOptions(panels);
      const name = options ? `Accordion (${options})` : "Accordion";
      const items = panels.map((panel) => ({
        label: h.text(panel.querySelector(".panel-title")),
        body: contentNodes(panel.querySelector(".panel-body") || panel, doc, h)
      }));
      items.forEach(({ body }) => tagPanelCopy(body, doc, h));
      const target = group.closest(".c-accordion") || group;
      const subheading = STD_DRAFT_IMPORT && [...target.querySelectorAll(".component-subheading")].find((el) => !el.closest(".panel") && h.text(el));
      const title = subheading ? doc.createElement("h3") : null;
      if (title) {
        const bold = doc.createElement("strong");
        bold.textContent = h.text(subheading);
        title.append(bold);
      }
      const keepWithTitle = (block2) => {
        if (!title) return [block2];
        title.setAttribute("data-keep", "section");
        block2.setAttribute("data-keep", "join");
        return [title, block2];
      };
      const nested = items.some(({ body }) => body.some((n) => n.nodeType === 1 && (n.matches("table") || n.querySelector("table"))));
      if (nested && target.closest(".tab-content")) {
        items.forEach((item) => {
          item.body = item.body.flatMap((n) => n.nodeType === 1 && n.matches("table") ? blockCells(n) : [n]);
        });
        if (items.some(({ body }) => body.some((n) => n.nodeType === 1 && n.matches("table")))) return;
        const rows2 = items.map(({ label, body }) => {
          const p = doc.createElement("p");
          p.textContent = label;
          return [p, body];
        });
        const block2 = WebImporter.Blocks.createBlock(doc, { name, cells: rows2 });
        target.replaceWith(...keepWithTitle(keepBlock(block2, target)));
        return;
      }
      if (nested) {
        if (title) target.before(keepNodes(doc, [title]));
        const style2 = STD_DRAFT_IMPORT && options.split(", ").includes("open") ? "accordion-panel, accordion-open" : "accordion-panel";
        items.forEach(({ label, body }) => {
          const heading = doc.createElement("h4");
          heading.textContent = label;
          target.before(keepNodes(doc, [heading, ...body], style2));
        });
        target.remove();
        return;
      }
      const rows = items.map(({ label, body }) => {
        const p = doc.createElement("p");
        p.textContent = label;
        return [p, body];
      });
      const block = WebImporter.Blocks.createBlock(doc, { name, cells: rows });
      target.replaceWith(...keepWithTitle(keepBlock(block, target)));
    });
  }
  function headingId(label) {
    return label.toLowerCase().replace(/[^0-9a-z]/gi, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  }
  function navigationBars(main, doc, h) {
    main.querySelectorAll(".c-navigation-bar").forEach((component) => {
      const rows = [...component.querySelectorAll(".nav-wrap a.anchor")].map((a) => h.text(a)).filter(Boolean).map((label) => {
        const p = doc.createElement("p");
        p.textContent = label;
        const a = doc.createElement("a");
        a.href = `#${headingId(label)}`;
        a.textContent = label;
        return [p, a];
      });
      if (!rows.length) {
        component.remove();
        return;
      }
      (component.closest(".navigationbar") || component).replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name: "Sticky Nav", cells: rows })));
    });
  }
  function reviewBandSections(component, colour, doc, h) {
    const product = stdProductPage(doc);
    const lines = product ? [...component.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li")].filter((el) => el.textContent.trim()) : [];
    const centred = lines.length > 0 && lines.every((el) => el.closest('[style*="text-align: center"], [style*="text-align:center"], .text-center'));
    const contained = product && component.hasAttribute("data-std-contained");
    const box = contained ? (SECTION_OPTIONS.aliases[colour] || [colour]).filter((o) => o !== "full-bleed").join(", ") : colour;
    const style2 = [box, contained ? "" : "full-bleed", centred ? "text-center" : ""].filter(Boolean).join(", ");
    const out = [];
    let run = [];
    let runStyle = style2;
    const flush = () => {
      if (product) tagPanelCopy(run, doc, h);
      if (run.length) out.push(keepNodes(doc, run, runStyle));
      run = [];
      runStyle = style2;
    };
    contentUnits(component).forEach((unit) => {
      const keep = unit.getAttribute("data-keep");
      const flex = product && keep === "section" && /\bflex\b/.test(unit.getAttribute("data-section-style") || "");
      if (keep === "nodes" && unit.hasAttribute("data-section-style")) {
        flush();
        unit.setAttribute("data-section-style", `${style2}, ${unit.getAttribute("data-section-style")}`);
        out.push(unit);
      } else if (flex) {
        flush();
        runStyle = `${style2}, ${unit.getAttribute("data-section-style")}`;
        unit.removeAttribute("data-section-style");
        run.push(...unitNodes(unit, doc, h));
      } else if (runStyle !== style2 && keep === "join") {
        run.push(...unitNodes(unit, doc, h));
      } else {
        if (runStyle !== style2) flush();
        run.push(...unitNodes(unit, doc, h));
      }
    });
    flush();
    return out;
  }
  function bandSections(component, colour, doc, h) {
    const style2 = [colour, "full-bleed"].filter(Boolean).join(", ");
    const out = [];
    let run = [];
    let extras = [];
    let centred = true;
    const CENTRED = '[style*="text-align: center"], [style*="text-align:center"], .text-center';
    const flush = () => {
      const styles = [style2, ...centred && run.length ? ["center", ...new Set(extras)] : []];
      if (run.length) out.push(keepNodes(doc, run, styles.filter(Boolean).join(", ")));
      run = [];
      extras = [];
      centred = true;
    };
    contentUnits(component).forEach((unit) => {
      if (unit.getAttribute("data-keep") === "nodes" && unit.hasAttribute("data-section-style")) {
        flush();
        unit.setAttribute("data-section-style", `${style2}, ${unit.getAttribute("data-section-style")}`);
        out.push(unit);
        return;
      }
      const rowStyle = (unit.getAttribute("data-section-style") || "").split(",").map((s) => s.trim());
      const blocks2 = unit.matches(".c-rich-text-editor") ? [...unit.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li")].filter((el) => h.text(el)) : [];
      if (unit.matches(".c-rich-text-editor")) {
        if (!blocks2.every((el) => el.closest(CENTRED))) centred = false;
      } else if (!rowStyle.includes("center") && unit.getAttribute("data-centred") !== "true") centred = false;
      const nodes = unitNodes(unit, doc, h);
      nodes.forEach((n) => {
        if (n.headingStyle) extras.push(n.headingStyle);
        if (n.nodeType === 1 && /^H[2-3]$/.test(n.tagName) && n.serifHeading) extras.push("h-serif");
      });
      run.push(...nodes);
    });
    flush();
    return out;
  }
  function fullBleedPanels(main, doc, h) {
    main.querySelectorAll(".c-full-bleed-panel").forEach((component) => {
      const colour = colourStyle(component);
      const out = STD_DRAFT_IMPORT ? reviewBandSections(component, colour, doc, h) : bandSections(component, colour, doc, h);
      if (!out.length && /^(bg-)?gold$/.test(colour) && !h.text(component)) {
        const bar = keepNodes(doc, [], "gold-bar");
        const end = component.getAttribute("data-row-end");
        if (end) bar.setAttribute("data-row-end", end);
        out.push(bar);
      }
      if (!out.length) return;
      const space = stdProductPage(doc) && component.getAttribute("data-std-space-after");
      if (space) {
        const spacer = keepNodes(doc, [], "spacer");
        spacer.setAttribute("data-std-spacer", space);
        out.push(spacer);
      }
      (component.closest(".fullbleedpanel") || component).replaceWith(...out);
    });
  }
  var PANEL_BOX_COLOURS = {
    white: "box-white",
    gold: "box-gold",
    orange: "box-dark-gold",
    "light-gray": "box-gray",
    "lighter-gray": "box-pale-gray",
    gray: "box-mid-gray",
    black: "box-black",
    "golden-gradient": "box-gold-gradient",
    "gray-gradient": "box-gray-gradient",
    "dark-orange-gradient": "box-orange-gradient",
    blue: "box-blue",
    "dark-blue-gradient": "box-blue-gradient",
    "dark-teal-gradient": "box-teal-gradient",
    teal: "box-teal",
    purple: "box-purple",
    "dark-gray": "box-dark",
    "dark-purple-gradient": "box-purple-gradient"
  };
  var PANEL_SPACE_STEPS = [[0, "space-none"], [3, "space-s"], [5, ""], [10, "space-l"]];
  function panelOptions(box, component) {
    const bg = (box.className.match(/\bbg-([a-z-]+)/) || [])[1] || "";
    const shadow = box.classList.contains("dimensional-box");
    const colour = PANEL_BOX_COLOURS[bg] || (shadow ? "box-white" : "");
    if (!colour || colour === "box-white" && !shadow) return "";
    let gradient = "";
    if (colour.endsWith("-gradient") && box.classList.contains("inverse")) {
      gradient = box.classList.contains("top-to-bottom") ? "gradient-up" : "gradient-reverse";
    }
    const values = ["top", "right", "bottom", "left"].map((side) => (box.getAttribute("style") || "").match(new RegExp(`padding-${side}\\s*:\\s*([\\d.]+)%`))).filter(Boolean).map((m) => Number(m[1])).sort((a, b) => a - b);
    let space = "space-s";
    if (values.length) {
      const median = values[Math.floor(values.length / 2)];
      const steps = stdProductPage(box.ownerDocument) && median > 0 ? PANEL_SPACE_STEPS.filter(([v]) => v > 0) : PANEL_SPACE_STEPS;
      [, space] = steps.reduce((best, step) => Math.abs(step[0] - median) < Math.abs(best[0] - median) ? step : best);
    }
    const items = [...component.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li")].filter((el) => el.textContent.trim());
    const centred = items.length > 0 && items.every((el) => !!el.closest('.text-center, [style*="text-align: center"], [style*="text-align:center"]'));
    return [colour, shadow ? "shadow" : "", gradient, space, centred ? "text-center" : ""].filter(Boolean).join(", ");
  }
  var PANEL_SIZE_TAGS = {
    "p-1-25": "text-1-25",
    "p-1-5": "text-1-5",
    "p-1-75": "text-1-75",
    "p-2": "text-2",
    "p-2-5": "text-2-5",
    disclaimer: "text-0-8",
    "h2-0-8": "text-0-8",
    "h2-1-5": "text-1-5",
    "h1-1-25": "text-1-25"
  };
  function panelCopy(cellNodes2, options, doc, h, component) {
    const parts = (style2) => (style2 || "").split(",").map((x) => x.trim()).filter(Boolean);
    const squash = (value) => value.replace(/\[\[[^\][]+\]|\]/g, "").replace(/[\s\u00a0]+/g, "");
    const nodes = [];
    cellNodes2.forEach((n) => {
      const inline2 = n.nodeType === 3 || n.nodeType === 1 && n.matches("a, b, br, em, i, span, strong, sub, sup, u");
      if (!inline2) {
        nodes.push(n);
        return;
      }
      let last = nodes[nodes.length - 1];
      if (!last || !last.panelParagraph) {
        if (n.nodeType === 3 && !n.textContent.trim()) return;
        last = doc.createElement("p");
        last.panelParagraph = true;
        last.copyStyle = n.copyStyle;
        nodes.push(last);
      }
      last.append(n);
    });
    const sources = new Map([...component.querySelectorAll("p, h1, h2, h3, h4, h5, h6")].map((el) => [squash(el.textContent), el]));
    const STEPS = [[0.8, "text-0-8"], [1.25, "text-1-25"], [1.5, "text-1-5"], [1.75, "text-1-75"], [2, "text-2"], [2.5, "text-2-5"]];
    const sizeOf = (el) => {
      const factor = [...el.querySelectorAll('[class*="fontsize-"]')].filter((span) => squash(span.textContent) === squash(el.textContent)).map((span) => span.className.match(/fontsize-(\d+)(?:-(\d+))?em/) || []).filter((m) => m[1]).reduce((f, m) => f * (m[1] === "8" && !m[2] ? 0.8 : Number(`${m[1]}.${m[2] || 0}`)), 1);
      if (Math.abs(factor - 1) < 0.05) return "";
      const off = ([step]) => Math.abs(Math.log(step / factor));
      return STEPS.reduce((a, b) => off(b) < off(a) ? b : a)[1];
    };
    const serifPlain = (el) => {
      const walker = el.ownerDocument.createTreeWalker(el, 4);
      let plain = 0;
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        if (squash(t.nodeValue) && !t.parentElement.closest(".futura-bold, b, strong") && !(stdReviewPage(el.ownerDocument) && t.parentElement.closest("sup, sub"))) {
          if (!t.parentElement.closest(".urw-egyptienne")) return false;
          plain += 1;
        }
      }
      return plain > 0;
    };
    const TOKENS = /(\[\[[^\][]+\]|\])/;
    const SIZE = /^text-\d/;
    const tagRuns = (el, size, serif) => {
      if (!size && !serif) return;
      el.normalize();
      const hasTags = el.textContent.includes("[[");
      const hasBold = [...el.querySelectorAll("strong, b")].some((b) => b.textContent.trim());
      if (!hasTags && !(serif && hasBold)) {
        if (!el.firstChild) return;
        el.firstChild.before(doc.createTextNode(`[[${[size, serif ? "serif" : ""].filter(Boolean).join(",")}]`));
        el.lastChild.after(doc.createTextNode("]"));
        return;
      }
      const walker = doc.createTreeWalker(el, 4);
      const texts = [];
      for (let t = walker.nextNode(); t; t = walker.nextNode()) texts.push(t);
      const open = [];
      texts.forEach((t) => {
        const b = t.parentElement.closest("strong, b");
        const inBold = !!b && el.contains(b);
        t.nodeValue = t.nodeValue.split(TOKENS).map((x, i) => {
          if (i % 2 === 1) {
            if (x === "]") open.pop();
            else open.push(x.slice(2, -1).split(",").map((c) => c.trim()));
            return x;
          }
          if (!x.trim()) return x;
          const has = (test) => open.some((tags3) => tags3.some(test));
          const tags2 = [
            size && !has((c) => SIZE.test(c)) ? size : "",
            serif && !inBold && !has((c) => c === "serif") ? "serif" : ""
          ].filter(Boolean);
          return tags2.length ? `[[${tags2.join(",")}]${x}]` : x;
        }).join("");
      });
    };
    nodes.filter((n) => n.nodeType === 1).forEach((n) => {
      const heading = /^H\d$/.test(n.tagName);
      const style2 = heading ? parts(n.headingStyle) : parts(n.copyStyle);
      const src = sources.get(squash(n.textContent));
      const size = src && sizeOf(src) || style2.map((x) => PANEL_SIZE_TAGS[x]).find(Boolean) || "";
      const serif = (heading ? n.serifHeading : style2.includes("serif")) || !!src && serifPlain(src);
      if (n.matches("ul, ol")) {
        if (size || serif) h.tagCopy(n, [size, serif ? "serif" : ""].filter(Boolean).join(","), doc);
      } else tagRuns(n, size, serif);
    });
    if (!/\bbox-(blue|teal|purple|dark|blue-gradient|purple-gradient)\b/.test(options)) return nodes;
    nodes.forEach((n) => {
      const walker = doc.createTreeWalker(n, 4);
      for (let t = walker.nextNode(); t; t = walker.nextNode()) {
        t.nodeValue = t.nodeValue.replace(/\[\[([^\][]+)\]/g, (all, raw) => {
          const kept = raw.split(",").map((c) => c.trim()).filter((c) => c !== "color-white");
          return `[[${kept.length ? kept.join(",") : "panel-text"}]`;
        });
      }
    });
    return nodes;
  }
  function textBoxes(main, doc, h) {
    main.querySelectorAll(".c-rich-text-editor").forEach((component) => {
      if (component.closest(".pDiv, .panel-group, .c-full-bleed-panel, .c-tabs, [data-keep]")) return;
      const box = component.querySelector(":scope > .dimensional-box, :scope > .has-background, :scope > div > .dimensional-box");
      if (!box || !h.text(box)) return;
      const col = component.closest('[class*="col-sm-"], [class*="col-md-"]');
      const row = col && col.parentElement;
      if (row && [...row.children].filter((c) => c !== col && h.text(c)).length) return;
      const links = [...box.querySelectorAll("a[href]")];
      if (stdProductPage(doc) && links.length === 1 && h.text(links[0]) === h.text(box)) {
        const p = doc.createElement("p");
        if (box.querySelector('[style*="text-align: center"], [style*="text-align:center"]')) p.setAttribute("style", "text-align: center;");
        const bold = doc.createElement("strong");
        const a = doc.createElement("a");
        a.setAttribute("href", links[0].getAttribute("href"));
        a.textContent = h.text(links[0]).replace(/\[\[[^\][]*\]|\]/g, "").trim();
        bold.append(a);
        p.append(bold);
        const plain = doc.createElement("div");
        plain.append(p);
        box.replaceWith(plain);
        return;
      }
      let variant = "";
      if (STD_DRAFT_IMPORT) {
        variant = panelOptions(box, component);
        if (!variant) return;
      } else if (box.classList.contains("dimensional-box")) variant = "left";
      else if (box.classList.contains("bg-golden-gradient")) variant = "gold-gradient";
      else {
        const colour = colourStyle(box);
        variant = {
          gold: "gold",
          "light-gray": "gray",
          dark: "dark",
          blue: "blue"
        }[colour] || "";
        if (!variant) return;
      }
      let nodes = contentNodes(component, doc, h);
      if (!nodes.length) return;
      if (STD_DRAFT_IMPORT) nodes = panelCopy(nodes, variant, doc, h, component);
      const halves = row && [...row.children].filter((c) => /\bcol-(sm|md)-6\b/.test(c.className));
      if (stdProductPage(doc) && halves && halves.length === 2 && row.children.length === 2) {
        const first = halves[0] === col;
        const cells = first ? [nodes, ""] : ["", nodes];
        const name2 = `Columns (columns-50-50, ${variant}${first ? ", box-first" : ""})`;
        const block = WebImporter.Blocks.createBlock(doc, { name: name2, cells: [cells] });
        (col.closest(".colctrl") || component).replaceWith(keepBlock(block));
        return;
      }
      if (!STD_DRAFT_IMPORT) tagPanelCopy(nodes, doc, h);
      const name = variant ? `Panel (${variant})` : "Panel";
      (component.closest(".text") || component).replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name, cells: [[nodes]] })));
    });
  }
  function groupLists(main, doc, h) {
    main.querySelectorAll(".c-grouplist").forEach((component) => {
      const title = component.querySelector(":scope > h2");
      const cells = [...component.querySelectorAll(".list-container")].map((group) => {
        const nodes = [];
        const heading = group.querySelector("h3");
        if (heading && h.text(heading)) {
          const h3 = doc.createElement("h3");
          h3.textContent = h.text(heading);
          nodes.push(h3);
        }
        const ul = doc.createElement("ul");
        group.querySelectorAll("li a[href]").forEach((link2) => {
          const li = doc.createElement("li");
          const a = doc.createElement("a");
          a.href = link2.getAttribute("href");
          a.textContent = h.text(link2);
          li.append(a);
          ul.append(li);
        });
        if (ul.children.length) nodes.push(ul);
        return nodes;
      }).filter((nodes) => nodes.length);
      if (!cells.length) return;
      const out = [];
      if (title && h.text(title)) {
        const h2 = doc.createElement("h2");
        h2.textContent = h.text(title);
        out.push(h.richText(doc, [h2]));
      }
      out.push(keepBlock(WebImporter.Blocks.createBlock(doc, { name: "Columns (columns-50-50, link-groups)", cells: [cells] })));
      (component.closest(".grouplist") || component).replaceWith(...out);
    });
  }
  function fastFacts(main, doc, h) {
    if (STD_DRAFT_IMPORT) {
      main.querySelectorAll(".c-fastfacts").forEach((component) => {
        const items = [...component.querySelectorAll(".c-fastfacts-item")].map((item) => [item.querySelector(".c-fastfacts-number"), item.querySelector(".c-fastfacts-text")]).filter(([n]) => n && h.text(n));
        if (!items.length) return;
        const title = component.querySelector(".c-fastfacts-title");
        const out = [];
        if (title && h.text(title)) {
          const h2 = doc.createElement("h2");
          h2.textContent = h.text(title);
          out.push(h.richText(doc, [h2]));
        }
        const cells = items.map(([n, t]) => [n.textContent.trim(), t ? t.textContent.trim() : ""]);
        const options = [items.length !== 3 ? `cols-${Math.min(items.length, 6)}` : "", "inline"].filter(Boolean);
        const from = component.closest(".fastfacts") || component;
        out.push(keepBlock(WebImporter.Blocks.createBlock(doc, { name: `Statistics (${options.join(", ")})`, cells }), from));
        from.replaceWith(...out);
      });
    }
    main.querySelectorAll(".c-fastfacts").forEach((component) => {
      const nodes = [...component.querySelectorAll("h2, h3, h4, p, li")].filter((el) => h.text(el) && !el.querySelector("h2, h3, h4, p, li")).map((el) => {
        const copy = doc.createElement(el.matches(".c-fastfacts-title") ? "h2" : "p");
        copy.textContent = h.text(el);
        return copy;
      });
      if (!nodes.length) {
        component.remove();
        return;
      }
      (component.closest(".fastfacts") || component).replaceWith(h.richText(doc, nodes));
    });
  }
  function pageHeroes(main, doc, h) {
    main.querySelectorAll(STD_DRAFT_IMPORT ? ".c-page-hero, .c-hero" : ".c-page-hero").forEach((component) => {
      const columnNodes = (col) => [...col.querySelectorAll("h1, h2, p, img")].flatMap((el) => {
        var _a;
        if (el.matches("img")) {
          const source = el.closest("picture") && el.closest("picture").querySelector("source[srcset]");
          const img = doc.createElement("img");
          img.setAttribute("src", source ? source.getAttribute("srcset").split(/\s+/)[0] : el.getAttribute("src"));
          img.setAttribute("alt", el.getAttribute("alt") || "");
          const p = doc.createElement("p");
          p.append(img);
          return [p];
        }
        if (!h.text(el)) return [];
        const copy = doc.createElement(el.tagName.toLowerCase());
        const gold2 = /^(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))$/i.test(((_a = ((el.getAttribute("style") || "").match(/color\s*:\s*([^;]+)/i) || [])[1]) == null ? void 0 : _a.trim()) || "");
        if (el.matches("h1")) {
          const strong = doc.createElement("strong");
          strong.textContent = h.text(el);
          copy.append(doc.createTextNode(gold2 ? "[[text-2][[color-gold]" : "[[text-2]"), strong, doc.createTextNode(gold2 ? "]]" : "]"));
        } else if (el.matches("h2")) {
          copy.textContent = `[[text-1-75,serif]${h.text(el)}]`;
        } else copy.textContent = gold2 ? `[[color-gold]${h.text(el)}]` : h.text(el);
        return [copy];
      });
      const cols = [...component.querySelectorAll('.row > [class*="col-"]')].filter((col) => h.text(col) || col.querySelector("img"));
      if (STD_DRAFT_IMPORT) {
        const copy = [];
        const pics = [];
        cols.forEach((col) => col.querySelectorAll("h1, h2, p, img").forEach((el) => {
          if (el.matches("img")) {
            const source = el.closest("picture") && el.closest("picture").querySelector("source[srcset]");
            const img = doc.createElement("img");
            img.setAttribute("src", source ? source.getAttribute("srcset").split(/\s+/)[0] : el.getAttribute("src"));
            img.setAttribute("alt", el.getAttribute("alt") || "");
            pics.push(img);
            return;
          }
          if (!h.text(el) || el.parentElement && el.parentElement.closest("h1, h2")) return;
          let tag = "p";
          if (el.matches("h1, p.title")) tag = "h1";
          else if (el.matches("h2, p.subhead")) tag = "h2";
          if (tag === "h1" && copy.some((n) => n.tagName === "H1")) return;
          const node = doc.createElement(tag);
          const styled = el.matches('[style*="color"]') ? el : el.querySelector('[style*="color"]');
          const black = styled && /#000\b|#000000|rgba?\(\s*0\s*,\s*0\s*,\s*0\s*[,)]/i.test(styled.getAttribute("style") || "");
          const titleGold = tag === "h1" && !black;
          if (tag === "h1") {
            const strong = doc.createElement("strong");
            if (titleGold) {
              const em = doc.createElement("em");
              em.textContent = h.text(el);
              strong.append(em);
            } else strong.textContent = h.text(el);
            node.append(strong);
          } else node.textContent = h.text(el);
          copy.push(node);
        }));
        if (!copy.length && !pics.length) return;
        const options = ["page-hero"];
        if (!pics.length) options.push("no-image");
        if (!component.querySelector(".border-bottom-gold")) options.push("no-rule");
        const rows = [[copy]];
        if (pics.length) rows.push([pics[0]]);
        const block = keepBlock(WebImporter.Blocks.createBlock(doc, { name: `Hero Corp (${options.join(", ")})`, cells: rows }));
        (component.closest(".pagehero, .hero") || component).replaceWith(block);
        return;
      }
      const cells = cols.map(columnNodes).filter((nodes) => nodes.length);
      if (!cells.length) return;
      const out = cells.length === 2 ? [keepBlock(WebImporter.Blocks.createBlock(doc, { name: "Columns (columns-50-50)", cells: [cells] }))] : [h.richText(doc, cells.flat())];
      if (component.querySelector(".border-bottom-gold")) {
        const rule = doc.createElement("div");
        rule.className = "sectionseparator";
        out.push(rule);
      }
      (component.closest(".pagehero") || component).replaceWith(...out);
    });
  }
  function engagementCtas(main, doc, h) {
    main.querySelectorAll(".c-engagementcta").forEach((component) => {
      const nodes = [];
      const desc = component.querySelector(".m-c-subheading-description");
      if (desc && h.text(desc)) {
        [...desc.children].filter((el) => h.text(el)).forEach((el) => nodes.push(el.cloneNode(true)));
      }
      component.querySelectorAll(".btn-container a[href]").forEach((link2) => {
        const img = link2.querySelector("img");
        const label = h.text(link2) || img && (img.getAttribute("alt") || "").trim() || link2.getAttribute("href");
        const a = doc.createElement("a");
        a.href = link2.getAttribute("href");
        a.textContent = label;
        const strong = doc.createElement("strong");
        strong.append(a);
        const p = doc.createElement("p");
        p.append(strong);
        nodes.push(p);
      });
      if (!nodes.length) return;
      (component.closest(".engagementcta") || component).replaceWith(h.richText(doc, nodes));
    });
  }
  function hotspotsOf(path) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open("GET", `https://media-assets.stryker.com/is/image/${encodeURI(path)}?req=set,json`, false);
      xhr.send();
      if (xhr.status !== 200) return [];
      const text5 = xhr.responseText;
      const { item } = JSON.parse(text5.slice(text5.indexOf("{"), text5.lastIndexOf("}") + 1)).set || {};
      const areas = item && item.map && [].concat(item.map.area || []);
      if (!areas || !Number(item.dx) || !Number(item.dy)) return [];
      const pct = (v, of) => Math.round(v / of * 1e3) / 10;
      return areas.map((area) => {
        const c = String(area.coords || "").split(",").map(Number);
        const xs = c.filter((_, i) => i % 2 === 0);
        const ys = c.filter((_, i) => i % 2 === 1);
        if (!xs.length || !area.href) return null;
        return {
          label: area.alt || "",
          x: pct((Math.min(...xs) + Math.max(...xs)) / 2, Number(item.dx)),
          y: pct((Math.min(...ys) + Math.max(...ys)) / 2, Number(item.dy)),
          href: area.href
        };
      }).filter(Boolean);
    } catch (e) {
      return [];
    }
  }
  function imageMap(path) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open("GET", `https://media-assets.stryker.com/is/image/${path}?req=set,json`, false);
      xhr.send();
      if (xhr.status !== 200) return null;
      const body = xhr.responseText;
      const json = body.slice(body.indexOf("(") + 1, body.lastIndexOf(")")).replace(/,\s*"[^"]*"\s*$/, "");
      const { item } = JSON.parse(json).set;
      const areas = item.map && item.map.area;
      const list = areas && (Array.isArray(areas) ? areas : [areas]);
      if (!list || !list.length || !Number(item.dx) || !Number(item.dy)) return null;
      return { width: Number(item.dx), height: Number(item.dy), areas: list };
    } catch (e) {
      return null;
    }
  }
  function hotspotLabel(alt) {
    const text5 = (alt || "").trim();
    const letter = text5.match(/\b([A-Z])$/);
    if (letter) return letter[1];
    const number = text5.match(/(\d+)$/);
    return number ? String.fromCharCode(64 + Number(number[1])) : text5;
  }
  function productNames(component, main) {
    const names = {};
    const nodes = [...main.querySelectorAll("p, .interactivemedia")];
    nodes.slice(nodes.indexOf(component) + 1).filter((el) => el.matches("p")).forEach((p) => {
      const m = p.textContent.replace(/\s+/g, " ").trim().match(/^([A-Z])\.\s+(.+)$/);
      if (m && !names[m[1]]) [, , names[m[1]]] = m;
    });
    return names;
  }
  function hotspotRow(area, map, names, doc) {
    const coords = String(area.coords || "").split(",").map(Number);
    const xs = coords.filter((_, i) => i % 2 === 0);
    const ys = coords.filter((_, i) => i % 2 === 1);
    if (!area.href || !xs.length || xs.some(Number.isNaN) || ys.some(Number.isNaN)) return null;
    const percent2 = (v, size) => `${Math.round((Math.min(...v) + Math.max(...v)) / 2 / size * 1e4) / 100}%`;
    const label = hotspotLabel(area.alt);
    const a = doc.createElement("a");
    a.href = area.href.replace(/^\/content\/stryker(?=\/)/, "");
    a.textContent = names[label] || label;
    return [label, `${percent2(xs, map.width)}, ${percent2(ys, map.height)}`, a];
  }
  var hotspotBlocksOf = /* @__PURE__ */ new WeakMap();
  function interactiveImages(main, doc) {
    main.querySelectorAll(".interactivemedia").forEach((component) => {
      const asset = component.querySelector("[data-asset-path]");
      const path = asset && asset.getAttribute("data-asset-path");
      if (!path) {
        component.remove();
        return;
      }
      const spots = STD_DRAFT_IMPORT ? hotspotsOf(path) : [];
      if (spots.length) {
        const image2 = doc.createElement("a");
        image2.href = `https://media-assets.stryker.com/is/image/${encodeURI(path)}?$max_width_1440$`;
        image2.textContent = image2.href;
        const rows2 = [[image2], ...spots.map((s) => {
          const a = doc.createElement("a");
          a.href = s.href;
          a.textContent = s.label ? `${s.label}` : s.href;
          return [s.label, `${s.x}, ${s.y}`, a];
        })];
        const block = WebImporter.Blocks.createBlock(doc, { name: "Interactive Image", cells: rows2 });
        block.setAttribute("data-std-table", "");
        component.replaceWith(keepBlock(block, component));
        return;
      }
      const img = doc.createElement("img");
      img.setAttribute("src", `https://media-assets.stryker.com/is/image/${path}${STD_DRAFT_IMPORT ? "" : "?$max_width_1440$"}`);
      img.setAttribute("alt", "");
      const box = doc.createElement("div");
      box.className = "c-standalone-image";
      box.append(img);
      const map = imageMap(path);
      const names = map ? productNames(component, main) : {};
      const rows = map ? map.areas.map((area) => hotspotRow(area, map, names, doc)).filter(Boolean) : [];
      if (rows.length) {
        hotspotBlocksOf.set(box, WebImporter.Blocks.createBlock(doc, {
          name: "Image Hotspots Corp",
          cells: [[img.cloneNode()], ...rows]
        }));
      }
      component.replaceWith(box);
    });
  }
  function hotspotBlocks(main) {
    main.querySelectorAll(".c-standalone-image").forEach((box) => {
      const block = hotspotBlocksOf.get(box);
      if (block) box.replaceWith(keepBlock(block, box));
    });
  }
  var STAT_COLOURS = {
    "255,181,0": "gold",
    "175,109,4": "gold",
    "28,86,135": "navy",
    "133,69,138": "purple",
    "76,125,122": "teal",
    "255,255,255": "white"
  };
  var TEXT_COLOURS = {
    "255,181,0": "gold",
    "28,86,135": "blue",
    "133,69,138": "purple",
    "76,125,122": "teal",
    "255,255,255": "white"
  };
  var rgbOf = (el) => {
    var _a;
    return (_a = (el && el.getAttribute("style") || "").replace(/\s/g, "").match(/color:rgba?\((\d+,\d+,\d+)/i)) == null ? void 0 : _a[1];
  };
  function statFigure(widget) {
    const end = widget.getAttribute("data-numbercounter-end-number") || "";
    const type = widget.getAttribute("data-numbercounter-number-type");
    const currency = widget.getAttribute("data-numbercounter-currency-type") || "";
    if (type === "3") return `${end}%`;
    if (type === "2") return `${currency}${end}`;
    return end;
  }
  var COUNTER_COLOURS = [
    [/^(?:#85458a|rgb\(\s*133\s*,\s*69\s*,\s*138\s*\))$/i, "purple"],
    [/^(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))$/i, "gold"],
    [/^(?:#4c7d7a|rgb\(\s*76\s*,\s*125\s*,\s*122\s*\))$/i, "teal"],
    [/^(?:#1c5687|rgb\(\s*28\s*,\s*86\s*,\s*135\s*\))$/i, "navy"]
  ];
  function counterFigure(widget) {
    const end = widget.getAttribute("data-numbercounter-end-number") || "";
    const type = widget.getAttribute("data-numbercounter-number-type");
    const currency = widget.getAttribute("data-numbercounter-currency-type") || "";
    if (!end) return "";
    if (type === "3") return `${end}%`;
    if (type === "2") return `${currency}${end}`;
    return end;
  }
  function statLine(line, doc) {
    const p = doc.createElement("p");
    const classes = [line, ...line.querySelectorAll("span[class]")].flatMap((s) => [...s.classList]);
    const tags2 = [];
    const vw = classes.map((c) => c.match(/^fontsize-(\d+(?:-\d+)?)-?vw$/)).find(Boolean);
    const em = classes.map((c) => c.match(/^fontsize-(\d+(?:-\d+)?)em$/)).find(Boolean);
    if (vw) tags2.push(`size-${vw[1]}-vw`);
    else if (em) tags2.push(`text-${em[1]}`);
    if (classes.includes("urw-egyptienne")) tags2.push("serif");
    const bold = classes.includes("futura-bold");
    const coloured = [line, ...line.querySelectorAll('[style*="color"]')].find((el) => rgbOf(el));
    const colour = TEXT_COLOURS[rgbOf(coloured)];
    if (colour) tags2.push(`color-${colour}`);
    const copy = line.cloneNode(true);
    copy.querySelectorAll("sup span").forEach((s) => s.replaceWith(...s.childNodes));
    const sups = [...copy.querySelectorAll("sup")];
    sups.forEach((s) => s.remove());
    const text5 = copy.textContent.replace(/\s+/g, " ").trim();
    if (!text5) return null;
    const run = doc.createTextNode(tags2.length ? `[[${tags2.join(",")}]${text5}]` : text5);
    const inRun = stdProductPage(doc) && sups.length;
    const nodes = inRun && tags2.length ? [doc.createTextNode(`[[${tags2.join(",")}]${text5}`), ...sups, doc.createTextNode("]")] : [run];
    const after = inRun ? [] : sups;
    if (inRun && !tags2.length) nodes.push(...sups);
    if (bold) {
      const strong = doc.createElement("strong");
      strong.append(...nodes);
      p.append(strong, ...after);
    } else p.append(...nodes, ...after);
    return p;
  }
  function statCell(component, doc) {
    const widget = component.querySelector('[data-widget="numbercounter"]');
    const number = widget.querySelector(".numbercounter-number");
    const value = doc.createElement("p");
    value.textContent = statFigure(widget);
    const label = [...widget.children].find((el) => !el.querySelector(".numbercounter-number") && el.textContent.trim());
    const lines = label ? [...label.children].filter((c) => c.textContent.trim()) : [];
    const desc = (lines.length ? lines : [label].filter(Boolean)).map((l) => statLine(l, doc)).filter(Boolean);
    const vw = (number.className.match(/fontsize-(\d+(?:-\d+)?)-?vw/) || [])[1];
    return {
      value,
      desc,
      colour: STAT_COLOURS[rgbOf(number)] || "gold",
      size: vw ? Number(vw.replace("-", ".")) : 0,
      centred: !!widget.querySelector(".text-center")
    };
  }
  function statRowLine(source, doc, base = 1) {
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    const whole = squash(source.textContent);
    const factor = [...source.querySelectorAll('[class*="fontsize-"]')].filter((span) => squash(span.textContent) === whole).map((span) => span.className.match(/\bfontsize-(\d+)(?:-(\d+))?em\b/) || []).filter((m) => m[1]).reduce((f, m) => f * (m[1] === "8" && !m[2] ? 0.8 : Number(`${m[1]}.${m[2] || 0}`)), 1);
    const STEPS = [[0.8, "text-0-8"], [1, ""], [1.25, "text-1-25"], [1.5, "text-1-5"], [1.75, "text-1-75"], [2, "text-2"], [2.5, "text-2-5"]];
    const off = ([step]) => Math.abs(Math.log(step / (factor / base)));
    const size = STEPS.reduce((x, y) => off(y) < off(x) ? y : x)[1];
    const serif = [...source.querySelectorAll(".urw-egyptienne")].some((span) => squash(span.textContent) === whole);
    const line = doc.createElement("p");
    line.append(...source.cloneNode(true).childNodes);
    line.querySelectorAll("span.futura-bold, b").forEach((span) => {
      const strong = doc.createElement("strong");
      strong.append(...span.childNodes);
      span.replaceWith(strong);
    });
    line.querySelectorAll("span").forEach((span) => span.replaceWith(...span.childNodes));
    line.querySelectorAll("*").forEach((el) => [...el.attributes].forEach((at) => {
      if (!(el.tagName === "A" && at.name === "href")) el.removeAttribute(at.name);
    }));
    const tag = [size, serif ? "serif" : ""].filter(Boolean).join(",");
    if (tag && line.firstChild) {
      line.prepend(doc.createTextNode(`[[${tag}]`));
      line.append(doc.createTextNode("]"));
    }
    return line;
  }
  function statisticsRow(row, columns, doc) {
    const paragraphs = (parts) => parts.flatMap((pt) => {
      const ps = [...pt.querySelectorAll("p")].filter((p) => p.textContent.trim());
      return ps.length ? ps : [pt].filter((x) => x.textContent.trim());
    });
    const stats = columns.map((ps) => {
      const at = ps.findIndex((pt) => pt.matches(".numbercounter"));
      const stat = statCell(ps[at], doc);
      const after = paragraphs(ps.slice(at + 1));
      const unit = after.length && after[0].textContent.trim().split(/\s+/).length <= 3 ? [after.shift()] : [];
      const line = (base) => (p) => statRowLine(p, doc, base);
      return __spreadProps(__spreadValues({}, stat), {
        before: paragraphs(ps.slice(0, at)).map(line(1.5)),
        unit: unit.map(line(1.5)),
        rest: after.map(line(1))
      });
    });
    const colours = [...new Set(stats.map((st) => st.colour))];
    const options = [];
    if (stats.length !== 3) options.push(`cols-${Math.min(stats.length, 6)}`);
    if (colours.length === 1 && colours[0] !== "gold") options.push(`stat-${colours[0]}`);
    const sizes = stats.map((st) => st.size).filter(Boolean);
    const size = sizes.length ? sizes.sort((x, y) => x - y)[Math.floor(sizes.length / 2)] : 5;
    if (size <= 4) options.push("stat-s");
    else if (size >= 6.5) options.push("stat-l");
    if (stats.some((st) => st.centred)) options.push("text-center");
    const cells = stats.map((st) => {
      const number = doc.createElement("div");
      number.append(...st.before, st.value, ...st.unit);
      const desc = doc.createElement("div");
      desc.append(...st.rest.length ? st.rest : st.desc);
      const keyword = colours.length > 1 ? [st.colour === "white" ? "gold" : st.colour] : [];
      return [...keyword, number, desc];
    });
    const name = options.length ? `Statistics (${options.join(", ")})` : "Statistics";
    const from = row.closest('[class^="cols"]') || row;
    from.replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name, cells }), from));
  }
  function typedStatistics(main, doc) {
    const NUMBER = /^[<>+~]?[$€£]?\d[\d.,]*\s*[%+KMBx]*$/;
    const LEVEL = { H2: 1.75, H3: 1.5, H4: 1.25 };
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    const factorOf = (el) => [...el.querySelectorAll('[class*="fontsize-"]')].filter((span) => squash(span.textContent) === squash(el.textContent)).map((span) => span.className.match(/\bfontsize-(\d+)(?:-(\d+))?em\b/) || []).filter((m) => m[1]).reduce((f, m) => f * Number(`${m[1]}.${m[2] || 0}`), 1);
    const colourOf2 = (el) => {
      const view = doc.defaultView;
      let rgb = "";
      for (let n = el; n && !rgb; n = n.parentElement) rgb = rgbOf(n) || "";
      if (!rgb && view) rgb = view.getComputedStyle(el).color.replace(/[^\d,]/g, "");
      return STAT_COLOURS[rgb] || "gold";
    };
    main.querySelectorAll(".colctrl").forEach((row) => {
      if (!row.isConnected || row.closest("[data-keep]")) return;
      const columns = [...row.querySelectorAll(':scope > .row > [class*="col-"]')].filter((col) => col.textContent.trim() || col.querySelector("img"));
      if (columns.length < 2) return;
      const stats = columns.map((col) => {
        const texts = [...col.querySelectorAll(".c-rich-text-editor")].filter((c) => c.textContent.trim());
        if (texts.length !== 1 || col.querySelector("img, video, iframe, .numbercounter")) return null;
        const lines = [...texts[0].querySelectorAll("p, h2, h3, h4")].filter((p) => p.textContent.trim() && !p.parentElement.closest("p, h2, h3, h4"));
        const headed = lines[0] && lines[0].tagName !== "P" && NUMBER.test(lines[0].textContent.replace(/\[\[[^\][]*\]|\]/g, "").trim());
        const ps = headed ? lines : lines.filter((p) => p.tagName === "P");
        const [first, ...rest] = ps;
        const raw = first ? first.textContent : "";
        const tagged = (raw.match(/\[\[color-([a-z-]+)\]/) || [])[1];
        const figure = raw.replace(/\[\[[^\][]*\]|\]/g, "").trim();
        if (!figure || !NUMBER.test(figure) || !rest.length || !first.querySelector(".futura-bold, b, strong")) return null;
        const factor = factorOf(first) * (LEVEL[first.tagName] || 1);
        if (factor < 2.5 || rest.some((p) => p.tagName !== "P")) return null;
        const value = doc.createElement("p");
        value.textContent = figure;
        return {
          value,
          rest: rest.map((p) => statRowLine(p, doc, 1)),
          colour: (tagged && Object.values(STAT_COLOURS).includes(tagged) ? tagged : "") || colourOf2([...first.querySelectorAll("*")].pop() || first),
          // the number's share of the 1440px page width (14px base text)
          size: factor * 14 * 100 / 1440
        };
      });
      if (stats.some((st) => !st)) return;
      const colours = [...new Set(stats.map((st) => st.colour))];
      const options = [];
      if (stats.length !== 3) options.push(`cols-${Math.min(stats.length, 6)}`);
      if (colours.length === 1 && colours[0] !== "gold") options.push(`stat-${colours[0]}`);
      const size = stats.map((st) => st.size).sort((x, y) => x - y)[Math.floor(stats.length / 2)];
      if (size <= 4) options.push("stat-s");
      else if (size >= 6.5) options.push("stat-l");
      const cells = stats.map((st) => {
        const number = doc.createElement("div");
        number.append(st.value);
        const desc = doc.createElement("div");
        desc.append(...st.rest);
        const keyword = colours.length > 1 ? [st.colour] : [];
        return [...keyword, number, desc];
      });
      const name = options.length ? `Statistics (${options.join(", ")})` : "Statistics";
      const from = row.closest('[class^="cols"]') || row;
      from.replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name, cells }), from));
    });
  }
  function statisticsBlocks(main, doc) {
    const done = /* @__PURE__ */ new Set();
    main.querySelectorAll(".numbercounter").forEach((component) => {
      if (done.has(component) || !component.querySelector('[data-widget="numbercounter"]')) return;
      const row = component.closest(".colctrl");
      const parts = row ? [...row.querySelectorAll(':scope > .row > [class*="col-"] > .row > *')] : [component];
      const counters = parts.filter((p) => p.matches(".numbercounter"));
      const others = parts.filter((p) => !p.matches(".numbercounter") && p.textContent.trim());
      if (row && others.length && stdReviewPage(doc)) {
        const columns = [...row.querySelectorAll(':scope > .row > [class*="col-"]')].map((col) => [...col.querySelectorAll(":scope > .row > *")]).filter((ps) => ps.some((pt) => pt.textContent.trim()));
        if (columns.length >= 2 && columns.every((ps) => ps.filter((pt) => pt.matches(".numbercounter")).length === 1)) {
          counters.forEach((c) => done.add(c));
          statisticsRow(row, columns, doc);
          return;
        }
      }
      if (row && (others.length || counters.length < 2)) return;
      counters.forEach((c) => done.add(c));
      const stats = counters.map((c) => statCell(c, doc));
      const colours = [...new Set(stats.map((s) => s.colour))];
      const options = [];
      if (counters.length !== 3) options.push(`cols-${Math.min(counters.length, 6)}`);
      if (colours.length === 1 && colours[0] !== "gold") options.push(`stat-${colours[0]}`);
      const sizes = stats.map((s) => s.size).filter(Boolean);
      const size = sizes.length ? sizes.sort((a, b) => a - b)[Math.floor(sizes.length / 2)] : 5;
      if (size <= 4) options.push("stat-s");
      else if (size >= 6.5) options.push("stat-l");
      if (stats.some((s) => s.centred)) options.push("text-center");
      const cells = stats.map((s) => {
        const desc = doc.createElement("div");
        desc.append(...s.desc);
        const keyword = colours.length > 1 ? [s.colour === "white" ? "gold" : s.colour] : [];
        return [...keyword, s.value, desc];
      });
      const name = options.length ? `Statistics (${options.join(", ")})` : "Statistics";
      const from = row ? row.closest('[class^="cols"]') || row : component;
      from.replaceWith(keepBlock(WebImporter.Blocks.createBlock(doc, { name, cells }), from));
    });
  }
  var WIDGET_VARIANTS = [
    [/medical-information-request/, "medical-information-request"],
    [/mapbox|coverage|map\b/, "map"],
    [/calculator|surfaces-rental/, "calculator"]
  ];
  function widgetBlock(doc, variant, href) {
    const a = doc.createElement("a");
    a.setAttribute("href", href);
    a.textContent = href;
    return keepBlock(WebImporter.Blocks.createBlock(doc, { name: `Widget (${variant})`, cells: [[a]] }));
  }
  function microApps(main, doc) {
    main.querySelectorAll(".c-remoteComponent").forEach((component) => {
      const value = (component.querySelector(".hdnSelComp") || {}).value || component.querySelector(".hdnSelComp") && component.querySelector(".hdnSelComp").getAttribute("value") || "";
      const raw = value.split("|")[1];
      if (!raw) return;
      let url;
      try {
        url = new URL(raw.trim());
      } catch (e) {
        return;
      }
      url.host = "microapp.stryker.com";
      const hit = WIDGET_VARIANTS.find(([re]) => re.test(url.pathname.toLowerCase()));
      const from = component.closest(".remotecomponent") || component;
      from.replaceWith(widgetBlock(doc, hit ? hit[1] : "product-explorer", url.href));
    });
    main.querySelectorAll(".c-cventComponent").forEach((component) => {
      const box = component.querySelector("[data-calendar-id]");
      if (!box) return;
      const href = `https://www.cvent.com/c/calendar/${box.getAttribute("data-calendar-id")}?widget=${box.getAttribute("data-widget-id") || ""}`;
      (component.closest(".cventcomponent") || component).replaceWith(widgetBlock(doc, "cvent", href));
    });
  }
  var hexOf2 = (rgba) => {
    const m = String(rgba).match(/(\d+)\D+(\d+)\D+(\d+)/);
    return m ? `#${m.slice(1, 4).map((c) => Number(c).toString(16).padStart(2, "0")).join("")}` : "";
  };
  function chartBlock(component, doc) {
    const value = (cls) => {
      const input = component.querySelector(`input.${cls}`);
      return input ? (input.value || input.getAttribute("value") || "").trim() : "";
    };
    const pie = component.matches('[data-widget="pie-chart"]');
    const rows = [];
    const title = value("chartTitle");
    if (title) {
      const cell = doc.createElement("div");
      if (/<p[\s>]/.test(title)) {
        const parsed = new DOMParser().parseFromString(title, "text/html");
        [...parsed.body.querySelectorAll("span")].reverse().forEach((span) => {
          const size = (span.className.match(/\bfontsize-(\d+(?:-\d+)?)em\b/) || [])[1];
          const tags2 = [size ? `text-${size}` : "", /\burw-egyptienne\b/.test(span.className) ? "serif" : ""].filter(Boolean);
          const inner = [...span.childNodes];
          if (/\bfutura-bold\b/.test(span.className)) {
            const strong = doc.createElement("strong");
            strong.append(...inner);
            span.replaceWith(strong);
            return;
          }
          if (tags2.length) span.replaceWith(doc.createTextNode(`[[${tags2.join(",")}]`), ...inner, doc.createTextNode("]"));
          else span.replaceWith(...inner);
        });
        cell.append(...parsed.body.childNodes);
      } else {
        const p = doc.createElement("p");
        p.textContent = title;
        cell.append(p);
      }
      rows.push([cell]);
    }
    [...component.querySelectorAll("select option")].forEach((option) => {
      const raw = option.textContent.trim();
      const parts = pie ? raw.split(/\s*\+\s*/) : raw.split("|");
      const label = pie ? parts[0] : parts[1];
      const colour = hexOf2(pie ? parts[2] : parts[0]);
      if (label === void 0) return;
      rows.push([label.trim(), option.getAttribute("value") || "", colour]);
    });
    if (!pie && value("yAxisTitle")) rows.push(["Axis title", value("yAxisTitle")]);
    if (!pie && value("maxValue")) rows.push(["Axis maximum", value("maxValue")]);
    let type = value("chartType").toLowerCase() === "bar" ? "bar" : "column";
    if (pie) type = "pie";
    const options = [type];
    if (!pie && value("dataLabelDisplay") === "true") options.push("data-labels");
    return WebImporter.Blocks.createBlock(doc, { name: `Chart (${options.join(", ")})`, cells: rows });
  }
  function charts(main, doc) {
    main.querySelectorAll('.c-animated-bar-chart, [data-widget="pie-chart"]').forEach((component) => {
      if (!component.querySelector("select option")) return;
      const from = component.closest(".animatedbarchart, .pieChart") || component;
      const block = chartBlock(component, doc);
      block.setAttribute("data-std-table", "");
      from.replaceWith(keepBlock(block, from));
    });
  }
  function dmSetImages(path) {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open("GET", `https://media-assets.stryker.com/is/image/${path}?req=set,json`, false);
      xhr.send();
      if (xhr.status !== 200) return [];
      const text5 = xhr.responseText;
      const json = JSON.parse(text5.slice(text5.indexOf("{"), text5.lastIndexOf("}") + 1));
      return [].concat(json.set && json.set.item || []).map((item) => item.i && item.i.n).filter(Boolean);
    } catch (e) {
      return [];
    }
  }
  function mediaGalleries(main, doc) {
    main.querySelectorAll(".mixedmediagallery").forEach((component) => {
      const asset = component.querySelector("[data-asset-path]");
      const path = asset && asset.getAttribute("data-asset-path");
      if (!path) {
        component.remove();
        return;
      }
      const type = (asset.getAttribute("data-asset-type") || "").toLowerCase();
      const link2 = (name) => {
        const a = doc.createElement("a");
        a.href = `https://media-assets.stryker.com/is/image/${name.replace(/ /g, "%20")}`;
        a.textContent = a.href;
        return a;
      };
      const images = dmSetImages(path);
      const rows = (images.length ? images : [path]).map((name) => [link2(name)]);
      const block = WebImporter.Blocks.createBlock(doc, {
        name: type === "spinset" ? "Media Gallery (spin-set)" : "Media Gallery",
        cells: rows
      });
      block.setAttribute("data-std-table", "");
      component.replaceWith(keepBlock(block, component));
    });
  }
  function newsLists(main, doc) {
    main.querySelectorAll(".c-newsandannouncements").forEach((component) => {
      const canonical = doc.querySelector('link[rel="canonical"]');
      let folder = "";
      try {
        folder = new URL(canonical ? canonical.href : doc.location.href).pathname.replace(/\/index\.html$/, "").replace(/\.html$/, "");
      } catch (e) {
        folder = "";
      }
      if (!folder) return;
      const labels = [...component.querySelectorAll(".tab-link")].map((t) => t.textContent.trim());
      const rows = [["Folder", folder]];
      if (labels[0]) rows.push(["All", labels[0]]);
      labels.slice(1).forEach((label) => rows.push(["Tab", label, label]));
      const dates = !!component.querySelector(".news h5");
      const block = WebImporter.Blocks.createBlock(doc, {
        name: dates ? "News List (show-dates)" : "News List",
        cells: rows
      });
      block.setAttribute("data-std-table", "");
      const from = component.closest(".newsandannouncements") || component;
      from.replaceWith(keepBlock(block, from));
    });
  }
  function counterRows(main, doc, h) {
    main.querySelectorAll(".colctrl").forEach((colctrl) => {
      const row = colctrl.querySelector(":scope > .row");
      const cols = row ? [...row.children].filter((el) => /\bcol-(xs|sm|md)-\d+/.test(el.className)) : [];
      const filled = cols.filter((col) => h.text(col) || col.querySelector("img, iframe, [data-widget]"));
      const counters = filled.map((col) => col.querySelectorAll(".numbercounter"));
      if (!filled.length || counters.some((list) => list.length !== 1)) return;
      if (filled.some((col, i) => h.text(col) !== h.text(counters[i][0]))) return;
      const rows = filled.map((col) => {
        const widget = col.querySelector('[data-widget="numbercounter"]');
        const number = widget && widget.querySelector(".numbercounter-number");
        const colour = number && /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(number.getAttribute("style") || "");
        const keyword = colour ? (COUNTER_COLOURS.find(([re]) => re.test(colour[1].trim())) || [])[1] : "";
        const label = widget && [...widget.children].find((el) => !el.querySelector(".numbercounter-number") && h.text(el));
        const desc = doc.createElement("p");
        if (label) {
          const source = label.querySelector('[class*="fontsize-"]') || label.querySelector('[style*="text-align"]') || label;
          [...source.cloneNode(true).childNodes].forEach((n) => {
            if (n.nodeType === 1 && n.matches(".futura-bold")) {
              const strong = doc.createElement("strong");
              strong.textContent = h.text(n);
              desc.append(strong);
            } else if (n.nodeType === 1 && n.matches("br")) desc.append(doc.createElement("br"));
            else if (n.textContent.trim()) desc.append(doc.createTextNode(n.textContent.trim()));
          });
        }
        return [keyword || "purple", widget ? counterFigure(widget) : "", desc];
      });
      const block = WebImporter.Blocks.createBlock(doc, {
        name: `Statistics (count-up, cols-${rows.length})`,
        cells: rows
      });
      block.setAttribute("data-centred", "true");
      const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className) ? colctrl.parentElement : colctrl;
      wrapper.replaceWith(keepBlock(block, wrapper));
    });
  }
  function numberCounters(main, doc, h) {
    if (STD_DRAFT_IMPORT) newsLists(main, doc);
    if (STD_DRAFT_IMPORT) mediaGalleries(main, doc);
    if (STD_DRAFT_IMPORT) microApps(main, doc);
    if (STD_DRAFT_IMPORT) statisticsBlocks(main, doc);
    if (stdProductPage(doc)) typedStatistics(main, doc);
    if (STD_DRAFT_IMPORT) charts(main, doc);
    if (!STD_DRAFT_IMPORT) counterRows(main, doc, h);
    main.querySelectorAll(".numbercounter").forEach((component) => {
      const widget = component.querySelector('[data-widget="numbercounter"]');
      if (!widget) return;
      const end = widget.getAttribute("data-numbercounter-end-number") || "";
      const type = widget.getAttribute("data-numbercounter-number-type");
      const currency = widget.getAttribute("data-numbercounter-currency-type") || "";
      let figure = end;
      if (type === "3") figure = `${end}%`;
      else if (type === "2") figure = `${currency}${end}`;
      const VW = /\bfontsize-(\d+(?:-\d+)?)-?vw\b/;
      const p = doc.createElement("p");
      p.setAttribute("style", "text-align: center;");
      const number = widget.querySelector(".numbercounter-number");
      if (end) {
        const bold = doc.createElement("span");
        bold.className = "futura-bold";
        const coloured = doc.createElement("span");
        const colour = number && /(?:^|;)\s*color\s*:\s*([^;]+)/i.exec(number.getAttribute("style") || "");
        if (colour) coloured.setAttribute("style", `color: ${colour[1].trim()};`);
        coloured.textContent = figure;
        bold.append(coloured);
        const size = number && (VW.exec(number.className) || [])[1];
        p.append(...size ? [doc.createTextNode(`[[headline-${size}]`), bold, doc.createTextNode("]")] : [bold]);
      }
      const label = [...widget.children].find((el) => !el.querySelector(".numbercounter-number") && h.text(el));
      if (label) {
        if (p.childNodes.length) p.append(doc.createElement("br"));
        const sized = label.querySelector('[class*="fontsize-"]');
        const size = sized && (VW.exec(sized.className) || [])[1];
        const source = sized && size ? sized : label.querySelector('[style*="text-align"]') || label;
        const nodes = [...source.cloneNode(true).childNodes];
        const serif = STD_DRAFT_IMPORT && !!source.closest(".urw-egyptienne");
        nodes.forEach((n, i) => {
          if (n.nodeType !== 3 || !n.textContent.trim()) return;
          nodes[i] = doc.createTextNode(`[[${serif ? "serif" : "body-font"}]${n.textContent.trim()}]`);
        });
        p.append(...size ? [doc.createTextNode(`[[headline-${size}]`), ...nodes, doc.createTextNode("]")] : nodes);
      }
      if (p.childNodes.length) component.replaceWith(h.richText(doc, [p]));
    });
  }
  var WHITE = /^(?:#fff|#ffffff|white|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))$/i;
  var BLACK = /^(?:#000|#000000|black|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))$/i;
  var COLOURED_BOX = '.has-background:not(.bg-white), .c-full-bleed-panel[class*="bg-"]';
  function reviewWhiteText(main, doc, h) {
    main.querySelectorAll('[style*="color"]').forEach((el) => {
      const m = (el.getAttribute("style") || "").match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
      if (!m || !WHITE.test(m[1].trim()) || !el.closest(COLOURED_BOX) || !h.text(el)) return;
      if (el.parentElement.closest('[style*="color"]') && WHITE.test((el.parentElement.closest('[style*="color"]').getAttribute("style") || "").replace(/.*color\s*:\s*([^;]+).*/i, "$1").trim())) return;
      const own = el.cloneNode(true);
      own.querySelectorAll('[style*="color"]').forEach((c) => {
        const colour = ((c.getAttribute("style") || "").match(/(?:^|;)\s*color\s*:\s*([^;]+)/i) || [])[1];
        if (colour && !WHITE.test(colour.trim()) && !BLACK.test(colour.trim())) c.remove();
      });
      if (!h.text(own)) return;
      el.prepend(doc.createTextNode("[[color-white]"));
      el.append(doc.createTextNode("]"));
      el.setAttribute("data-white-tag", "");
    });
  }
  function whiteText(main, doc, h) {
    if (STD_DRAFT_IMPORT) {
      reviewWhiteText(main, doc, h);
      return;
    }
    main.querySelectorAll('[style*="color"]').forEach((el) => {
      const m = (el.getAttribute("style") || "").match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
      if (!m || !WHITE.test(m[1].trim()) || !el.closest(COLOURED_BOX) || !h.text(el)) return;
      const own = el.cloneNode(true);
      own.querySelectorAll('[style*="color"]').forEach((c) => {
        const colour = ((c.getAttribute("style") || "").match(/(?:^|;)\s*color\s*:\s*([^;]+)/i) || [])[1];
        if (colour && BLACK.test(colour.trim())) c.remove();
      });
      if (!h.text(own)) return;
      if (el.parentElement.closest('[style*="color"]') && WHITE.test((el.parentElement.closest('[style*="color"]').getAttribute("style") || "").replace(/.*color\s*:\s*([^;]+).*/i, "$1").trim())) return;
      el.prepend(doc.createTextNode("[[color-white]"));
      el.append(doc.createTextNode("]"));
      el.setAttribute("data-white-tag", "");
      el.querySelectorAll('[style*="color"]').forEach((c) => {
        const colour = ((c.getAttribute("style") || "").match(/(?:^|;)\s*color\s*:\s*([^;]+)/i) || [])[1];
        if (!colour || !BLACK.test(colour.trim()) || !h.text(c)) return;
        if (c.parentElement.closest('[style*="color"]') !== el) return;
        c.prepend(doc.createTextNode("[[color-black]"));
        c.append(doc.createTextNode("]"));
      });
    });
  }
  function eventCalendars(main, doc) {
    if (STD_DRAFT_IMPORT) {
      eventCalendarBlocks(main, doc);
      return;
    }
    main.querySelectorAll(".c-event").forEach((component) => (component.closest(".event") || component).remove());
  }
  function convertBeforeRows(main, doc, h) {
    fastFacts(main, doc, h);
    whiteText(main, doc, h);
    interactiveImages(main, doc);
    numberCounters(main, doc, h);
    accordionsInColumns(main, doc, h);
    eventCalendars(main, doc);
    pageHeroes(main, doc, h);
    engagementCtas(main, doc, h);
    groupLists(main, doc, h);
  }
  function convertAfterRows(main, doc, h) {
    hotspotBlocks(main);
    navigationBars(main, doc, h);
    accordions(main, doc, h);
    textBoxes(main, doc, h);
    tabs(main, doc, h);
    fullBleedPanels(main, doc, h);
  }

  // tools/importer/long-page-detail-corp-xf-slots.js
  var long_page_detail_corp_xf_slots_default = {
    "/us/en/communications/systems/-isuite-experience/connected-or-operating-system.html": {
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master": "cols:1",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master": "cols2_2_3_1_3:2",
      "/content/experience-fragments/stryker/endoscopy/en/systems/connected_or/surgical-workflow/master": ""
    },
    "/us/en/communications/systems/-isuite-experience/procare-services.html": {
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master": "cols2_2_3_1_3:2",
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master": "cols:1"
    },
    "/us/en/communications/systems/-isuite-experience/room-design.html": {
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master": "cols2_2_3_1_3:2",
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master": "cols:1"
    },
    "/us/en/endoscopy/products/1788-platform/general-surgery.html": {
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master": "cols2_2_3_1_3:2",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master": "cols:1"
    },
    "/us/en/endoscopy/products/1788-platform/thoracic.html": {
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master": "cols2_2_3_1_3:2",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master": "cols:1"
    },
    "/us/en/endoscopy/products/1788-platform/urology.html": {
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master": "cols2_2_3_1_3:2",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master": "cols:1"
    },
    "/us/en/endoscopy/products/thermaclear.html": {
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master": "cols2_2_3_1_3:2",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master": "cols:1"
    },
    "/us/en/joint-replacement/systems/Mako_SmartRobotics_Overview.html": {
      "/content/experience-fragments/stryker/joint-replacement/en/systems/mako_smartrobotics_o/global-statistics/master": "",
      "/content/experience-fragments/stryker/joint-replacement/en/training_and_educati/stryker_training_aca/sta-callout-and-signup-invite/master": ""
    }
  };

  // tools/importer/xf-fragment-path.js
  var XF_ROOT = "/content/experience-fragments/";
  var FRAGMENTS_ROOT = "/us/en/fragments/";
  function xfKey(xf) {
    return String(xf || "").replace(/^https?:\/\/[^/]+/i, "").replace(/[?#].*$/, "").replace(/\.html$/i, "");
  }
  function xfToFragmentPath(xf) {
    const key = xfKey(xf);
    if (!key.startsWith(XF_ROOT)) return null;
    const segments = key.slice(XF_ROOT.length).split("/").map((s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")).filter(Boolean);
    return segments.length ? `${FRAGMENTS_ROOT}${segments.join("/")}` : null;
  }

  // tools/importer/long-page-detail-corp-xf.js
  var long_page_detail_corp_xf_default = {
    "/us/en/about/corporate-responsibility/overview.html": ["/content/experience-fragments/stryker/corporate/en/corporate_responsibi/overview/our-corporate-responsibility-commitments/master"],
    "/us/en/communications/systems/-isuite-experience/connected-or-operating-system.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master",
      "/content/experience-fragments/stryker/endoscopy/en/systems/connected_or/surgical-workflow/master"
    ],
    "/us/en/communications/systems/-isuite-experience/procare-services.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master"
    ],
    "/us/en/communications/systems/-isuite-experience/room-design.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master"
    ],
    "/us/en/endoscopy/products/1788-platform/general-surgery.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master"
    ],
    "/us/en/endoscopy/products/1788-platform/thoracic.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master"
    ],
    "/us/en/endoscopy/products/1788-platform/urology.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master"
    ],
    "/us/en/endoscopy/products/thermaclear.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master"
    ],
    "/us/en/joint-replacement/systems/Mako_SmartRobotics_Overview.html": [
      "/content/experience-fragments/stryker/joint-replacement/en/systems/mako_smartrobotics_o/global-statistics/master",
      "/content/experience-fragments/stryker/joint-replacement/en/training_and_educati/stryker_training_aca/sta-callout-and-signup-invite/master"
    ],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/b2-glenoid-critical-assessment---virtual-implantation-using-blue.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/b2-glenoid-critical-assessment---virtual-implantation-using-blue/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/b2-glenoid-critical-assessment---virtual-implantation-using-blue0.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/b2-glenoid-critical-assessment---virtual-implantation-using-blue0/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/blueprint--complex-case-debate--pre-operative-planning-and-decis.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--complex-case-debate--pre-operative-planning-and-decis/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/blueprint--complex-case-debate--pre-operative-planning-for-an-au.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--complex-case-debate--pre-operative-planning-for-an-au/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/blueprint--plan-optimization-for-a-b2-deformity-featuring-dr--sh.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--plan-optimization-for-a-b2-deformity-featuring-dr--sh/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/blueprint--the-experts--perspective.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--the-experts--perspective/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/blueprint--tutorial-using-aequalis--perform--with-gilles-walch--.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--tutorial-using-aequalis--perform--with-gilles-walch--/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/clinical-corner-series---dr--jay-keener-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series---dr--jay-keener/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/clinical-use-of-blueprint--on-a-b3-glenoid---part-1-case-plannin.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-use-of-blueprint--on-a-b3-glenoid---part-1-case-plannin/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/clinical-use-of-blueprint--on-a-b3-glenoid---part-2-surgery-and-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-use-of-blueprint--on-a-b3-glenoid---part-2-surgery-and-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/clinical-use-of-blueprint--on-a-b3-glenoid---parts-1---2---armod.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-use-of-blueprint--on-a-b3-glenoid---parts-1---2---armod/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/how-blueprint-works---from-ct-to-3d.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/how-blueprint-works---from-ct-to-3d/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/pre-operative-planning---virtual-surgery--augmented-anatomic-com.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/pre-operative-planning---virtual-surgery--augmented-anatomic-com/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/primary-anatomic-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/primary-anatomic/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/primary-reversed-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/primary-reversed/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/shoulder-arthroplasty-featuring-blueprint--aequalis--perform--sh.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-blueprint--aequalis--perform--sh/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/shoulder-arthroplasty-featuring-blueprint--aequalis--perform-sho.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-blueprint--aequalis--perform-sho/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/blueprint/shoulder-arthroplasty-featuring-blueprint--planning---surgery---.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-blueprint--planning---surgery---/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/humeral-fracture-management/fractures-about-the-prosthesis--glenoid-and-humerus--what-do-you.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/fractures-about-the-prosthesis--glenoid-and-humerus--what-do-you/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/humeral-fracture-management/nail--plate--or-arthroplasty--clinical-decisions-for-proximal-hu.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/nail--plate--or-arthroplasty--clinical-decisions-for-proximal-hu/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/3d-virtual-planning-for-a-severely-retroverted-glenoid-with-bren.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/3d-virtual-planning-for-a-severely-retroverted-glenoid-with-bren/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/abcs-of-the-gilles-walch-classification--asap-meeting-2020.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/abcs-of-the-gilles-walch-classification--asap-meeting-2020/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/aequalis-trade--shoulder-system-extraction-instrument-overview.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/aequalis-trade--shoulder-system-extraction-instrument-overview/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/anatomic-total-shoulder-arthroplasty-live-streamed-from-midwest-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/anatomic-total-shoulder-arthroplasty-live-streamed-from-midwest-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/approach--alternative-retractor-uses-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--alternative-retractor-uses/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/approach--back-table-set-up-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--back-table-set-up/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/approach--mayo-stand-set-up-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--mayo-stand-set-up/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/approach--operating-room-set-up-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--operating-room-set-up/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/approach--or-staff-roles---responsibilities.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--or-staff-rules---responsibilities/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/approach--patient-positioning.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--patient-positioning/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/approach--staff-positioning.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--staff-positioning/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/approach--sterile-prep-and-draping.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--sterile-prep-and-draping/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/approach--tips-and-pearls.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--tips-and-pearls/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/are-you-kidding--the-only-solution-is-revising-to-a-reverse-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/are-you-kidding--the-only-solution-is-revising-to-a-reverse/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/ases-shoulder-arthroplasty--exposure--humerus-and-glenoid.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/ases-shoulder-arthroplasty--exposure--humerus-and-glenoid/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/b2--is-bone-grafting-still-an-option--dr--keener---asap-meeting-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/b2--is-bone-grafting-still-an-option--dr--keener---asap-meeting-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/b2-glenoid-critical-assessment---virtual-implantation-using-blue.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/b2-glenoid-critical-assessment---virtual-implantation-using-blue0/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/b2-glenoid-critical-assessment---virtual-implantation-using-blue0.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/b2-glenoid-critical-assessment---virtual-implantation-using-blue/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/bio-rsa-for-a2-glenoid-erosion-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/bio-rsa-for-a2-glenoid-erosion/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/blueprint--complex-case-debate--pre-operative-planning-and-decis.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--complex-case-debate--pre-operative-planning-and-decis/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/blueprint--complex-case-debate--pre-operative-planning-for-an-au.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--complex-case-debate--pre-operative-planning-for-an-au/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/blueprint--plan-optimization-for-a-b2-deformity-featuring-dr--sh.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--plan-optimization-for-a-b2-deformity-featuring-dr--sh/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/blueprint--the-experts--perspective.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--the-experts--perspective/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/blueprint--tutorial-using-aequalis--perform--with-gilles-walch--.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/blueprint--tutorial-using-aequalis--perform--with-gilles-walch--/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/bone-preserving-tsa-with-simpliciti--and-perform---featuring-dr-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/bone-preserving-tsa-with-simpliciti--and-perform---featuring-dr-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series---dr--george-athwal-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--dr--george-athwal/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series---dr--jay-keener-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--dr--jay-keener/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series---dr--keith-m--baumgarten-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--dr--keith-m--baumgarten/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series---dr--r--sean-churchill-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series---dr--r--sean-churchill/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series---dr--robert-tashjian-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--dr--robert-tashjian/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series--dr--brent-morris.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--dr--brent-morris/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series--dr--greg-nicholson.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--dr--greg-nicholson/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series--pascal-boileau--md--phd.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--pascal-boileau--md--phd/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series--what-i-ve-learned---dr--gilles-walch.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--what-i-ve-learned---dr--gilles-walch/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series-dr-gilles-walch.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--what-i-ve-learned---dr--gilles-walch/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series-dr-r-sean-churchill-tornier-simpliciti.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series--dr--r--sean-churchill--tornier-simplicit/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-use-of-blueprint--on-a-b3-glenoid---part-1-case-plannin.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-use-of-blueprint--on-a-b3-glenoid---part-1-case-plannin/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-use-of-blueprint--on-a-b3-glenoid---part-2-surgery-and-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-use-of-blueprint--on-a-b3-glenoid---part-2-surgery-and-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-use-of-blueprint--on-a-b3-glenoid---parts-1---2---armod.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-use-of-blueprint--on-a-b3-glenoid---parts-1---2---armod/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/dr--moen-delto-pectoral-technique-surgical-video-approach--.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/dr--moen-delto-pectoral-technique-surgical-video-approach-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/fractures-about-the-prosthesis--glenoid-and-humerus--what-do-you.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/fractures-about-the-prosthesis--glenoid-and-humerus--what-do-you/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/glenoid-morphology--how-does-it-affect-my-plan--how-important-is.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/glenoid-morphology--how-does-it-affect-my-plan--how-important-is/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/how-blueprint-works---from-ct-to-3d.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/how-blueprint-works---from-ct-to-3d/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/humeral-osteotomy-technique.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/humeral-osteotomy-technique/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/introducing-blueprint--mixed-reality.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/introducing-blueprint--mixed-reality/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/making-sense-of-all-our-measures---inclination--version--subluxa.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/making-sense-of-all-our-measures---inclination--version--subluxa/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/my-10-tips-and-tricks-to-glenoid-exposure-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/my-10-tips-and-tricks-to-glenoid-exposure-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/nail--plate--or-arthroplasty--clinical-decisions-for-proximal-hu.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/nail--plate--or-arthroplasty--clinical-decisions-for-proximal-hu/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/pre-operative-planning---virtual-surgery--augmented-anatomic-com.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/pre-operative-planning---virtual-surgery--augmented-anatomic-com/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/primary-anatomic-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/primary-anatomic/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/primary-reversed-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/primary-reversed/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/primary-reversed.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/primary-reversed/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/revision--glenoid-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/revision--glenoid-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/revision--humerus--.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/revision--humerus-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/revision-arthroplasty-5-humeral-tips-to-remember-featuring-aequa.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/revision-arthroplasty-5-humeral-tips-to-remember-featuring-aequa/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/shoulder-arthroplasty-featuring-blueprint--aequalis--perform--sh.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-blueprint--aequalis--perform--sh/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/shoulder-arthroplasty-featuring-blueprint--aequalis--perform-sho.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-blueprint--aequalis--perform-sho/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/shoulder-arthroplasty-featuring-blueprint--planning---surgery---.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-blueprint--planning---surgery---/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/shoulder-arthroplasty-featuring-perform---reamer-instrument-asse.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-perform---reamer-instrument-asse/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/shoulder-arthroplasty-featuring-perform-reversed--surgical-video.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-perform-reversed--surgical-video/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/shoulder-arthroplasty-featuring-simpliciti--simpliciti--user-exp.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-simpliciti--simpliciti--user-exp/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/shoulder-arthroplasty-featuring-the-aequalis-ascend--flex---gill.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-the-aequalis-ascend--flex---gill/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/shoulder-revision-tools-and-techniques--glenoid-implants.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-revision-tools-and-techniques--glenoid-implants/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/shoulder-revision-tools-and-techniques--humeral-implants.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-revision-tools-and-techniques--humeral-implants/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/simpliciti--shoulder-system-patient-testimonial---richard.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/simpliciti--shoulder-system-patient-testimonial---richard/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/simpliciti--shoulder-system-patient-testimonial-video---john-b.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/simpliciti--shoulder-system-patient-testimonial-video---john-b/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/simpliciti--shoulder-system-patient-testimonial-video---tommie-h.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/simpliciti--shoulder-system-patient-testimonial-video---tommie-h/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/simpliciti--shoulder-system-surgical-case---armodios-hatzidakis-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/simpliciti--shoulder-system-surgical-case---armodios-hatzidakis-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/surgeon-interview-with-dr--george-athwal--bone-preserving-tsa-us.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/surgeon-interview-with-dr--george-athwal--bone-preserving-tsa-us0/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/surgeon-interview-with-dr--george-athwal--bone-preserving-tsa-us0.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/surgeon-interview-with-dr--george-athwal--bone-preserving-tsa-us/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/surgical-exposure-for-treating-walch-b3-glenoids-with-augmented-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/surgical-exposure-for-treating-walch-b3-glenoids-with-augmented-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/tips---pearls--use-of-niceloop-trade--non-absorbable-braided-sut.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/tips---pearls--use-of-niceloop-trade--non-absorbable-braided-sut/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/treating-walch-b3-glenoids-with-augmented-reverse-tsas-by-dr--ge.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/treating-walch-b3-glenoids-with-augmented-reverse-tsas-by-dr--ge/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/what-s-new-with-the-b2-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/what-s-new-with-the-b2/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/approach--alternative-retractor-uses-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--alternative-retractor-uses/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/approach--back-table-set-up-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--back-table-set-up/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/approach--mayo-stand-set-up-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--mayo-stand-set-up/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/approach--operating-room-set-up-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--operating-room-set-up/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/approach--or-staff-rules---responsibilities-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--or-staff-rules---responsibilities/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/approach--patient-positioning.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--patient-positioning/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/approach--staff-positioning.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--staff-positioning/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/approach--sterile-prep-and-draping.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--sterile-prep-and-draping/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/approach--tips-and-pearls.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/approach--tips-and-pearls/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/ases-shoulder-arthroplasty--exposure--humerus-and-glenoid.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/ases-shoulder-arthroplasty--exposure--humerus-and-glenoid/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/dr--moen-delto-pectoral-technique-surgical-video-approach--.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/dr--moen-delto-pectoral-technique-surgical-video-approach-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/shoulder-arthroplasty-featuring-the-aequalis-ascend--flex--rever0.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-the-aequalis-ascend--flex--rever0/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/shoulder-arthroplasty-featuring-the-aequalis-ascend--flex--rever1.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/shoulder-arthroplasty-featuring-the-aequalis-ascend--flex--rever1/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/surgical-exposure-for-treating-walch-b3-glenoids-with-augmented-.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/surgical-exposure-for-treating-walch-b3-glenoids-with-augmented-/master"],
    "/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-exposure/treating-walch-b3-glenoids-with-augmented-reverse-tsas-by-dr--ge.html": ["/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/treating-walch-b3-glenoids-with-augmented-reverse-tsas-by-dr--ge/master"]
  };

  // tools/importer/product-detail-xf.js
  var product_detail_xf_default = {
    "/us/en/acute-care/products/arise-1000-ex.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/bari-10a.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/barimatt-plus.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/bedside-stands.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/comfortgel-se.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/comfortgel.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/cub.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/eye-surgery.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/fluoroscopy-stretcher.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/gynnie.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/ibed-wireless.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master"
    ],
    "/us/en/acute-care/products/intouch.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/isoair.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      null,
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/isoflex-lal.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/isoflex-se.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/isolibrium.html": [
      "/content/experience-fragments/stryker/acute-care/en/products/isolibrium_770039638/hotspot/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/isotour.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/ld-304.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/michael-graves-with-stryker.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/mv3.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/nara-bassinet.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/prime-series.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/prime-tc.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/primex-x-ray.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/procuity-icu.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/procuity.html": [
      "/content/experience-fragments/stryker/acute-care/en/products/analytics/analytics-cta/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/proform.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/s3.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/side-seating.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/sofcare-chair-cushion.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/sofcare-overlay.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/spr-plus.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/stretcher-chairs.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/surgistool.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/symmetry-plus.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/transport.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/tru-fit.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/trurize.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/ultracomfort--se.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/unity-furniture.html": [
      "/content/experience-fragments/stryker/acute-care/en/products/unity_furniture/sleeper-bench/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/lead-gen-social/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"
    ],
    "/us/en/acute-care/products/vocera-analytics.html": [
      "/content/experience-fragments/stryker/acute-care/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/acute_care/vocera/vocera-resources-links/master"
    ],
    "/us/en/communications/products/Fortress-wall-system.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/accend-surgical-light.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/berchtold-led-f-gen.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/connected-or-ip.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/connected-or-lite.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/customized-suspension-solutions.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/equipment-management-accessories.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/hospital-status.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/isuite-diagnostic-4k-large-monitor-systems.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/isuite-ehr-connectivity.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/isuite-live-video.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/isuite-media-management.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/nurse-documentation-stations.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/oculan.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/operon-accessories.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/operon-d770.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/operon-d830.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/operon-d860.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/or-renovation-services.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/project-services.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/room-cameras.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/s-series-equipment-management-system.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/slx-surgical-light.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/sterile-control--.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/strykecam-4k.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/surgical-monitor-mounting.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/teletom.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/universal-device-connection.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/universal-display-mount.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/visum-blade-led.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/visum-led-ii.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/wall-control.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/wall-control/sirca-exam-light.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/communications/products/wall-mounted-lcd-displays.html": [
      "/content/experience-fragments/stryker/communications/en/contact_information/header/master",
      "/content/experience-fragments/stryker/communications/en/contact_information/contact/master"
    ],
    "/us/en/craniomaxillofacial/products/pediatric-mandibular-distractor.html": [
      "/content/experience-fragments/stryker/craniomaxillofacial/en/products/pediatric-mandibular-distractor/master"
    ],
    "/us/en/craniomaxillofacial/products/sternalplate.html": [
      "/content/experience-fragments/stryker/craniomaxillofacial/en/products/sternal_plate/count-on-us/count-on-us-v2",
      "/content/experience-fragments/stryker/craniomaxillofacial/en/products/sternal_plate/pull-out-force/pull-out-force-v2",
      "/content/experience-fragments/stryker/craniomaxillofacial/en/products/sternal_plate/related-products/master"
    ],
    "/us/en/craniomaxillofacial/products/tmj-concepts.html": [
      "/content/experience-fragments/stryker/craniomaxillofacial/en/products/tmj-concepts/master"
    ],
    "/us/en/emergency-care/products/code-stat.html": [
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/data-professional-services.html": [
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master"
    ],
    "/us/en/emergency-care/products/evacuation-chair.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/heartsine-samaritan-pad-360p.html": [
      "/content/experience-fragments/stryker/emergency-care/en/homepage/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master"
    ],
    "/us/en/emergency-care/products/heartsine-samaritan-pad-450p.html": [
      "/content/experience-fragments/stryker/emergency-care/en/homepage/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master"
    ],
    "/us/en/emergency-care/products/lifelink-central.html": [
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/lifenet-care.html": [
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/lifenet-system.html": [
      "/content/experience-fragments/stryker/emergency-care/en/data_solutions/professional-services/master",
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/lifepak-1000-defibrillator.html": [
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/lifepak-15.html": [
      "/content/experience-fragments/stryker/emergency-care/en/homepage/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/lifepak-35.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_35/product_page/intuitive-clinically-advanced-proven/master",
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/lifepak-cr2.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_cr2/callout/master",
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/lithium-ion-battery.html": [
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/lucas-3.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/lucas/lucas-clinical-evidence/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/lucas/lucas-product-specifications/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/lucas/sidebar-links/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/mcgrath-mac-ems.html": [
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/mx-pro-bariatric-transport.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/performance-load.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/performance-pro-xt.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/power-load.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/homepage/social-icons/master"
    ],
    "/us/en/emergency-care/products/power-pro-2.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/pp2/sem/master1",
      "/content/experience-fragments/stryker/emergency-care/en/products/pp2/sem/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/pp2/sem/master2",
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/tech-support-and-procare",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/stair-pro.html": [
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/xpedition-powered-stair-chair.html": [
      "/content/experience-fragments/stryker/emergency-care/en/homepage/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master"
    ],
    "/us/en/emergency-care/products/xpr-restraints.html": [
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/emergency-care/products/xps-siderails.html": [
      "/content/experience-fragments/stryker/emergency-care/en/lead_gen_form/social-icons/master",
      "/content/experience-fragments/stryker/emergency-care/en/products/us/services_and_support/services-and-support/master",
      "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"
    ],
    "/us/en/endoscopy/products/10-0-mm-laparoscopic-instruments.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/1488-hd-3-chip-camera-system.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/1588-aim-camera-system.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/1588-aim-laproscopes.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/1588-sterilization-trays.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/1688-camera-head-with-4k-image-resolution0.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/1788-platform.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/4k-32--surgical-display.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/4k-32--surgical-monitor-.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/5-0-mm-laparoscopic-instruments.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/5-0-mm-sliding-lock-graspers.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/ahto-pump.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/aim-4k-autoclavable-camera.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/arthroscopic-instrument-trays.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/breisky-adapt-and-deaver-adapt.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/connected-or-hub0.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/cystoscope-hardware.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/cystoscope-instrumentation.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/dermacell.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/eikon-lt-adapt-se.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/eikon-lt.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/flexible-instruments.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/gynecologic-laparscopy-instruments.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/hardware.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/ideal-eyes-hd-autocalvable-eyepiece-arthroscopes.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/insufflator-accessories.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/iris-u-kits.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/l-11-light-source-and-auto-light-technology0.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/l10-aim-light-source.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/laparoscope-accessories.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/laparoscopic-instrument-accessories.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/laparoscopic-instrument-trays.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/laser-cystoscope-system.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/microcart.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/molli.html": [
      "/content/experience-fragments/stryker/endoscopy/en/products/molli/molli-marker/master",
      "/content/experience-fragments/stryker/endoscopy/en/products/molli/white-paper/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/or-control--device-voice-.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/photonguide-and-photonguide-adapt.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/pinpoint.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/pneumoclear.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/pneumosurexl.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/precision-ac.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/precision-ideal-eyes-hd-autocalvable-c-mount-arthorscopes.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/precision-ideal-eyes-hd-autoclavable-laparoscopes.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/precision-light-source.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/printers.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/pump-accessories.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/reposable-electro-surgical-tips.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/resectoscope-accessories.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/resectoscope.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/rev360-22-24-fr-resection-products.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/rev360-ideal-eyes-autocalvable-hysteroscopes.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/rev360-kits.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/rev360-semi-flexible-instrumentation.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/semi-rigid-autoclavable-uretroscopes.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/serfas.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/shavers.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/soloassist-ii-robotic-scope-holder.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/spy-elite.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/spy-phi.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/sterilization-trays.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/strykeflow2-pump.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/suction-irrigation-tips.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/suction-irrigation.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/synk-wireless-platform.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/thermedx-fluidsmart-fluid-management-system.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/ureteroscope-accessories.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/urology-gynecology-sterilization-trays.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/video-carts.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/vip-package.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/endoscopy/products/visual-urethrotome.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    "/us/en/interventional-spine/campaign/mild-procedure.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/campaigns/mild/body-copy/master"
    ],
    "/us/en/interventional-spine/campaign/vertebral-compression-fractures.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/campaigns/vertebral_compressio/signs-of-a-vcf/master"
    ],
    "/us/en/interventional-spine/products/bone-cements-and-mixer-and-delivery-systems.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/interventional-spine/products/dekompressor-disc-removal-system.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/interventional-spine/products/ivas-elite-balloon-system.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/interventional-spine/products/mild-procedure.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/interventional-spine/products/multigen2-rf-generator-and-venom-cannula-and-electrode-system.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/interventional-spine/products/omnicurve-curved-balloon-system.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/interventional-spine/products/optablate-bone-tumor-ablation-system.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/interventional-spine/products/optablate-bvn.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/interventional-spine/products/spinejack-system.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/interventional-spine/products/vcf-accessories.html": [
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/social-icons/master",
      "/content/experience-fragments/stryker/interventional-spine/en/business_unit_page/footer-links/master"
    ],
    "/us/en/joint-replacement/products/Insignia.html": [
      "/content/experience-fragments/stryker/joint-replacement/en/products/insignia/size-specific-collar/master",
      "/content/experience-fragments/stryker/joint-replacement/en/products/insignia/instrumentation/master"
    ],
    "/us/en/neurovascular/products/axs-catalyst--6.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/axs-catalyst-6/master"
    ],
    "/us/en/neurovascular/products/axs-catalyst-5.html": [
      "/content/experience-fragments/stryker/neurovascular/en/kb---axs-catalyst-5/axs-5-v2"
    ],
    "/us/en/neurovascular/products/axs-catalyst-7.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/axs-catalyst-7/master"
    ],
    "/us/en/neurovascular/products/axs-infinity-ls.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/axs-infinity-ls/master"
    ],
    "/us/en/neurovascular/products/axs-infinity-plus.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/axs-infinity-plus/body"
    ],
    "/us/en/neurovascular/products/axs-lift.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/axs-lift-intracranial-base-catheter/master",
      "/content/experience-fragments/stryker/neurovascular/en/products/axs-lift-intracranial-base-catheter/2-in-1",
      "/content/experience-fragments/stryker/neurovascular/en/products/axs-lift-intracranial-base-catheter/axs-lift-anatomy"
    ],
    "/us/en/neurovascular/products/axs-offset.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/axs-offset/master"
    ],
    "/us/en/neurovascular/products/broadway-system.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/broadway-system/master"
    ],
    "/us/en/neurovascular/products/excelsior--1018--microcatheter.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/excelsior-1018/master"
    ],
    "/us/en/neurovascular/products/excelsior--sl-10--microcatheter.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/excelsior-sl-10/master"
    ],
    "/us/en/neurovascular/products/excelsior--xt-17-microcatheter.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/excelsior-xt-17/master"
    ],
    "/us/en/neurovascular/products/excelsior--xt-27--microcatheter.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/excelsior-xt-27/master"
    ],
    "/us/en/neurovascular/products/flowgate2--balloon-guide-catheter.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/flowgate2/flowgate2us"
    ],
    "/us/en/neurovascular/products/guider-softip-xf.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/guider-softip-xf/master"
    ],
    "/us/en/neurovascular/products/inzone-detachment-system.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/inzone-hero/inzone-hero-us"
    ],
    "/us/en/neurovascular/products/merci-balloon-guide-catheter.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/merci-balloon-guide-catheter/master"
    ],
    "/us/en/neurovascular/products/neuroform-ez-stent-system.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/neuroform-ez/master"
    ],
    "/us/en/neurovascular/products/surpass-evolve.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/surpass-evolve/master"
    ],
    "/us/en/neurovascular/products/surpass-streamline-flow-diverter.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/surpass-streamline/master"
    ],
    "/us/en/neurovascular/products/synchro-select-guidewires.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/synchro-select-guidewires/master"
    ],
    "/us/en/neurovascular/products/target--360-detachable-coils.html": [
      null
    ],
    "/us/en/neurovascular/products/target--3d-detachable-coils.html": [
      null
    ],
    "/us/en/neurovascular/products/target-helical-detachable-coils.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/target-helical-detachable-coils/master"
    ],
    "/us/en/neurovascular/products/trak-21.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/trevo-trak-21/master"
    ],
    "/us/en/neurovascular/products/transend--guidewires.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/transend/master"
    ],
    "/us/en/neurovascular/products/transform-occlusion-balloon-catheter.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/transform/master"
    ],
    "/us/en/neurovascular/products/trevo--xp-provue-retriever-.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/trevo-xp/master"
    ],
    "/us/en/neurovascular/products/wingspan-stent-system.html": [
      "/content/experience-fragments/stryker/neurovascular/en/products/wingspan-stent-system/master"
    ],
    "/us/en/nse/products/bone-vac/bone-dust-viability.html": [
      "/content/experience-fragments/stryker/neurosurgical/en/products/bone_vac/bone_dust_viability/bone-dust-viability-chart/master"
    ],
    "/us/en/nse/products/qosmic-led-headlight.html": [
      "/content/experience-fragments/stryker/neurosurgical/en/products/qosmic_led_headlight/a-new-stratosphere-of-quality/master"
    ],
    "/us/en/nse/products/sonopet-iq.html": [
      "/content/experience-fragments/stryker/neurosurgical/en/products/sonopet_iq/header/master",
      "/content/experience-fragments/stryker/neurosurgical/en/products/sonopet_iq/rapid-readiness-image-labels/master",
      "/content/experience-fragments/stryker/neurosurgical/en/products/sonopet_iq/right-sized-for-mis/master"
    ],
    "/us/en/orthopaedic-instruments/products/npseal.html": [
      "/content/experience-fragments/stryker/orthopaedic-instruments/en/products/npseal/the-power-of-npwt/master",
      "/content/experience-fragments/stryker/orthopaedic-instruments/en/products/npseal/incisions/simple-design-in-a-slim-footprint",
      "/content/experience-fragments/stryker/orthopaedic-instruments/en/products/npseal/effective-care-doesn-t-have-to-be-complicated/master",
      "/content/experience-fragments/stryker/orthopaedic-instruments/en/products/npseal/simple-design/master"
    ],
    "/us/en/peripheral-vascular/products/artix-thrombectomy-system.html": [
      "/content/experience-fragments/stryker/peripheral_vascular/en/contact/social-media/master"
    ],
    "/us/en/peripheral-vascular/products/clottriever-system.html": [
      "/content/experience-fragments/stryker/peripheral_vascular/en/contact/social-media/master"
    ],
    "/us/en/peripheral-vascular/products/flowtriever-system.html": [
      "/content/experience-fragments/stryker/peripheral_vascular/en/contact/social-media/master"
    ],
    "/us/en/sage/products/hygh-tec.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-air-pump.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-airtap-lc.html": [
      "/content/experience-fragments/stryker/sage/en/products/airtap_lc/did-you-know/master",
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-airtap-xxl.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-airtap.html": [
      "/content/experience-fragments/stryker/sage/en/products/prevalon_airtap/did-you-know/master",
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-barrier-cream-cloths.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-bath-cloths.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-chg-cloths.html": [
      "/content/experience-fragments/stryker/sage/en/products/sage_2_chlorhexidine/features/features-2",
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-foot-and-leg-stabilizer-wedge.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-halfmats.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-heel-protector-i.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-heel-protector-ii.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-heel-protector-iii.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-heel-protector-or.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-incontinence-clean-up-cloths.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-m--microclimate-body-pads.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-m-care.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-mats.html": [
      "/content/experience-fragments/stryker/sage/en/products/prevalon_mats/did-you-know/master",
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-multi-position-mats.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-nose-to-toes.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-oral-hygiene-systems-for-non-ventilated-patients.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-oral-hygiene-systems-for-ventilated-patients.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-oral-hygiene-tools.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-oral-solutions-and-moisturizers.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-primafit.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-primofit.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-rinse-free-shampoo-caps.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-self-oral-care.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-sps.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-tap-1-0.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-tap-2-0.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-tap-lc.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-tap-xl-xxl.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/sage/products/sage-traptex.html": [
      "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master",
      "/content/experience-fragments/stryker/sage/en/footer/footer/master"
    ],
    "/us/en/smart-care/products/ambient-monitoring.html": [
      "/content/experience-fragments/stryker/smart_care/en/products/us/ambient_monitoring/tabs-content/master",
      "/content/experience-fragments/stryker/smart_care/en/products/us/ambient_monitoring/tabs-content/master1",
      "/content/experience-fragments/stryker/smart_care/en/products/us/ambient_monitoring/tabs-content/master2",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master"
    ],
    "/us/en/smart-care/products/sync-badge.html": [
      "/content/experience-fragments/stryker/smart_care/en/products/us/sync_badge/interpreter-callout/master",
      "/content/experience-fragments/stryker/acute-care/en/services/proassure/proassure-cta/master",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/acute_care/vocera/vocera-resources-links/master"
    ],
    "/us/en/smart-care/products/virtual-monitoring.html": [
      "/content/experience-fragments/stryker/smart_care/en/products/us/ambient_monitoring/tabs-content/master",
      "/content/experience-fragments/stryker/smart_care/en/products/us/ambient_monitoring/tabs-content/master1",
      "/content/experience-fragments/stryker/smart_care/en/products/us/ambient_monitoring/tabs-content/master2",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master"
    ],
    "/us/en/smart-care/products/virtual-nursing.html": [
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master"
    ],
    "/us/en/smart-care/products/vocera-accessories.html": [
      "/content/experience-fragments/stryker/acute-care/en/services/proassure/proassure-cta/master",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/acute_care/vocera/vocera-resources-links/master"
    ],
    "/us/en/smart-care/products/vocera-collaboration-suite.html": [
      "/content/experience-fragments/stryker/acute-care/en/services/proassure/proassure-cta/master",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/acute_care/vocera/vocera-resources-links/master"
    ],
    "/us/en/smart-care/products/vocera-ease.html": [
      "/content/experience-fragments/stryker/acute-care/en/services/proassure/proassure-cta/master",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/acute_care/vocera/vocera-resources-links/master"
    ],
    "/us/en/smart-care/products/vocera-edge.html": [
      "/content/experience-fragments/stryker/acute-care/en/services/proassure/proassure-cta/master",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/acute_care/vocera/vocera-resources-links/master"
    ],
    "/us/en/smart-care/products/vocera-engage.html": [
      "/content/experience-fragments/stryker/acute-care/en/services/proassure/proassure-cta/master",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/acute_care/vocera/vocera-resources-links/master"
    ],
    "/us/en/smart-care/products/vocera-smartbadge.html": [
      "/content/experience-fragments/stryker/acute-care/en/services/proassure/proassure-cta/master",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/acute_care/vocera/vocera-resources-links/master"
    ],
    "/us/en/smart-care/products/vocera-vina.html": [
      "/content/experience-fragments/stryker/acute-care/en/services/proassure/proassure-cta/master",
      "/content/experience-fragments/stryker/smart_care/en/business_unit/form_sidebar/quick-links/master",
      "/content/experience-fragments/stryker/acute-care/en/business_unit/acute_care/vocera/vocera-resources-links/master"
    ],
    "/us/en/spine/systems/niagara.html": [
      "/content/experience-fragments/stryker/spine/en/products/now_sold_by_vb_spine/now-sold-by-vb-spine/master"
    ],
    "/us/en/sports-medicine/products/2-0-knot-pusher-suture-cutter-and-slotted-cannula-set.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/Adaptable-Arm-Positioner.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/sm-test/sm-test"
    ],
    "/us/en/sports-medicine/products/All-inside-meniscal-repair-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/AlphaVent-hard-body-screw-in-anchor-platform.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/AlphaVent_Knotless.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/FlowPort-Touch-cannula-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/GraftJacket-Now-Ultra-Thick.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/Iconix-HA-plus.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/Iconix-Knotless.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/ProCinch-adjustable-suspensory-fixation-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/allosource-tissue-bank.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/big-dog.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/biosteon-intraline-ha-plla-composite-anchors.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/champion-shoulder-instrumentation-set.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/champion-sliders.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/champion-slingshot-single-portal-suture-passing-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/champion-suture-passer.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/cinchlock-ss-and-cinchlock-flex-knotless-anchor-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/cobra.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/conquest-manual-instruments.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/crossblade-series-cutters.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/crossblade-xl-diamond-burs.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/crossfire-2-integrated-resection-and-energy-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/crossflow-integrated-arthroscopy-pump.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/crossflow-tubing.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/cutter-cannula-set.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/dri-lok-cannula.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/flosteady-select.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/flosteady-tubing.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/formula-series-cutters-and-burs.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/formula-shaver-handpieces.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/g--force-tenodesis-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/gateway.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/gravity.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/hip-check.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/iconix-all-suture-anchor.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/iconix-speed.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/injector-ii-capsule-closure.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/inspace.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/products/InSpace/verma-quote/master",
      "/content/experience-fragments/stryker/sports-medicine/en/products/InSpace/shorter-op-time/master",
      "/content/experience-fragments/stryker/sports-medicine/en/products/InSpace/pain-relief/master",
      "/content/experience-fragments/stryker/sports-medicine/en/products/InSpace/safe-and-effective/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/knotilus-knotless-anchor-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/knotilus-plus.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/microfx-osteochondral-drilling-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/nano-tack-peek-anchor.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/nanopass-suture-management-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/nanotack-tt.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/omega.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/peek-intraline.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/peek-zip-anchor.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/phoenix-microfracture-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/pivot-complete-hip-arthroscopy-access-and-instrumentation-kit.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/pivot-guardian-distraction-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/portal-entry-kit.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/reelx-stt-reelx-knotless-peek-anchor.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/samurai-blade.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/serfas-energy-platform.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/sharpshooter-inside-out-meniscal-repair-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/slingshot-capsule-restoration-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/slot-meniscal-transplantation-set.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/speed.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/sportsuite-vision.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/header---waitlist",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/suture-and-tape-offerings.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/tps-small-joint-series-cutters-and-burs.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/transport-and-flowport-cannulas.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/twinloop-flex-anchor-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/versitomic-flexible-reaming-system.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/sports-medicine/products/versitomic-isi.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/surgical-technologies/products/cactus-controlled-substance-waste-management-system.html": [
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/quick-links/master",
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/resources/master"
    ],
    "/us/en/surgical-technologies/products/neptune-s.html": [
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/quick-links/master",
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/resources/master"
    ],
    "/us/en/surgical-technologies/products/neptune-waste-management-system.html": [
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/quick-links/master",
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/resources/master"
    ],
    "/us/en/surgical-technologies/products/photonblade-3-se.html": [
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/quick-links/master",
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/resources/master"
    ],
    "/us/en/surgical-technologies/products/procedural-oxygen-mask.html": [
      "/content/experience-fragments/stryker/surgical-technologies/en/products/procedural_oxygen_ma/page-body/master"
    ],
    "/us/en/surgical-technologies/products/safeair-smoke-evacuation.html": [
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/quick-links/master",
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/resources/master"
    ],
    "/us/en/surgical-technologies/products/surgicount-safety-sponge-system.html": [
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/quick-links/master",
      "/content/experience-fragments/stryker/surgical-technologies/en/footer_contact/resources/master"
    ],
    "/us/en/sustainability/products/Conference.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/ReprocessedSoundStar.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/acunav.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/agilis.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/covidien-kendall.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/ensite-x.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/ep-sustainability.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/harmonic.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/inquiry.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/ivus.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/masimo-lncs.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/myosure.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/nellcor-oximax.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/quality.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/rd-set.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/save-simply-philips-ecg.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/save-simply-sage-prevalon-mats.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/sss-impact.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/sss-impact/Supplychain.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ],
    "/us/en/sustainability/products/viewflex.html": [
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"
    ]
  };

  // tools/importer/review-pages-xf.js
  var review_pages_xf_default = {
    "/us/en/joint-replacement/systems/Mako_SmartRobotics_Overview.html": [
      "/content/experience-fragments/stryker/joint-replacement/en/systems/mako_smartrobotics_o/global-statistics/master",
      "/content/experience-fragments/stryker/joint-replacement/en/training_and_educati/stryker_training_aca/sta-callout-and-signup-invite/master"
    ],
    "/us/en/communications/systems/-isuite-experience/connected-or-operating-system.html": [],
    "/us/en/sports-medicine/procedures/complex-instability.html": [
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/header/master",
      "/content/experience-fragments/stryker/sports-medicine/en/contact_information/contact/master"
    ],
    "/us/en/portfolios/medical-surgical-equipment/integration-and-connectivity/or-integration/rise.html": [
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/header/master",
      "/content/experience-fragments/stryker/endoscopy/en/contact_information/contact/master"
    ],
    // stryker.com news features (template news-detail), reviewed as the standard pages are
    "/us/en/about/news/features/a-humbling-exchange.html": [],
    "/us/en/about/news/2022/features/sparking-curiosity-at-stryker-s-second-annual-de-i-summit.html": [],
    "/us/en/about/news/features/a-winning-spirit.html": [
      "/content/experience-fragments/stryker/corporate/en/about/news/features/a_winning_spirit/a-winning-spirit/master"
    ],
    "/us/en/about/news/features/innovation-inspired-by-insights--the-next-generation--first-comp.html": [
      "/content/experience-fragments/stryker/corporate/en/about/news/features/innovation_inspired_/text/body-copy-2/master",
      "/content/experience-fragments/stryker/corporate/en/about/news/features/innovation_inspired_/text/body-copy-1/master"
    ],
    "/us/en/about/news/features/stryker-donates-22-500-emergency-relief-bed-kits-to-project-c-u-.html": [
      "/content/experience-fragments/stryker/corporate/en/about/news/features/stryker_donates_22_5/text/text/master"
    ]
  };

  // tools/importer/product-detail-slide-xf.js
  var product_detail_slide_xf_default = {
    "/us/en/acute-care/products/arise-1000-ex.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/arise_1000_ex/hero/master", null]
    ],
    "/us/en/acute-care/products/bari-10a.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/bari10a/hero/master", null]
    ],
    "/us/en/acute-care/products/barimatt-plus.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/barimatt_plus/hero/master", null]
    ],
    "/us/en/acute-care/products/bedside-stands.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/bedside_stands/hero-desktop/master", null]
    ],
    "/us/en/acute-care/products/comfortgel-se.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/comfortgel_se/hero/master", null]
    ],
    "/us/en/acute-care/products/comfortgel.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/comfortgel_1033612095/hero/master", null]
    ],
    "/us/en/acute-care/products/cub.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/cub_2002854361/hero/master", null]
    ],
    "/us/en/acute-care/products/eye-surgery.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/eyesurgery/hero/master", null]
    ],
    "/us/en/acute-care/products/fluoroscopy-stretcher.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/fluoroscopy_682225560/hero/master", null]
    ],
    "/us/en/acute-care/products/gynnie.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/gynnie_296930044/hero/master", null]
    ],
    "/us/en/acute-care/products/ibed-wireless.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/connected_solutions/hero-/master", "/content/experience-fragments/stryker/acute-care/en/products/connected_solutions/hero-/hero-mobile"]
    ],
    "/us/en/acute-care/products/intouch.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/intouch_176844626/hero/master", null]
    ],
    "/us/en/acute-care/products/isoair.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/isoair/master", null]
    ],
    "/us/en/acute-care/products/isoflex-lal.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/isoflex_lal/hero/master", null]
    ],
    "/us/en/acute-care/products/isoflex-se.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/isoflex_se/hero/master", null]
    ],
    "/us/en/acute-care/products/isolibrium.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/isolibrium_770039638/hero/master", null]
    ],
    "/us/en/acute-care/products/isotour.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/isotour_124925642/hero/master", null]
    ],
    "/us/en/acute-care/products/ld-304.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/ld304_1664320189/hero/master", null]
    ],
    "/us/en/acute-care/products/michael-graves-with-stryker.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/michael_graves/hero/master", null]
    ],
    "/us/en/acute-care/products/mv3.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/mv3_927218581/hero/master", null]
    ],
    "/us/en/acute-care/products/nara-bassinet.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/nara_2117989796/hero/master", null]
    ],
    "/us/en/acute-care/products/prime-series.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/prime_series/hero/master", "/content/experience-fragments/stryker/acute-care/en/products/prime_series/hero/hero-mobile"]
    ],
    "/us/en/acute-care/products/prime-tc.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/prime_tc/hero/master", null]
    ],
    "/us/en/acute-care/products/primex-x-ray.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/prime_x_ray/hero/master", null]
    ],
    "/us/en/acute-care/products/procuity-icu.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/procuity/zm-x--hero-desktop/master", "/content/experience-fragments/stryker/acute-care/en/products/procuity/zm-x--hero-desktop/zm-x--hero-mobile"]
    ],
    "/us/en/acute-care/products/procuity.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/procuity/hero-desktop/master", "/content/experience-fragments/stryker/acute-care/en/products/procuity/hero-desktop/le-x----z-x--hero-mobile"]
    ],
    "/us/en/acute-care/products/proform.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/proform_2029112971/hero/master", null]
    ],
    "/us/en/acute-care/products/s3.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/s3/hero/master", null]
    ],
    "/us/en/acute-care/products/side-seating.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/side_seating/hero/master", null]
    ],
    "/us/en/acute-care/products/sofcare-chair-cushion.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/sofcare_chair_cushio/hero/master", null]
    ],
    "/us/en/acute-care/products/sofcare-overlay.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/sofcare_overlay/hero/master", null]
    ],
    "/us/en/acute-care/products/spr-plus.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/spr_plus/hero/master", null]
    ],
    "/us/en/acute-care/products/stretcher-chairs.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/stretcher_chair/hero/master", null]
    ],
    "/us/en/acute-care/products/surgistool.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/surgistool_chair/hero/master", null]
    ],
    "/us/en/acute-care/products/symmetry-plus.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/symmetry_plus/hero/master", null]
    ],
    "/us/en/acute-care/products/transport.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/transport_843230611/hero/master", null]
    ],
    "/us/en/acute-care/products/tru-fit.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/tru_fit/hero/master", null]
    ],
    "/us/en/acute-care/products/trurize.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/trurize_1491731121/hero/master", null]
    ],
    "/us/en/acute-care/products/ultracomfort--se.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/ultracomfort_se/hero/master", null]
    ],
    "/us/en/acute-care/products/unity-furniture.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/unity_furniture/hero/master", null]
    ],
    "/us/en/communications/products/oculan.html": [
      ["/content/experience-fragments/stryker/communications/en/products/oculan/master", "/content/experience-fragments/stryker/communications/en/products/oculan/oculan-mobile"]
    ],
    "/us/en/communications/products/operon-d860.html": [
      ["/content/experience-fragments/stryker/communications/en/products/operon-d860/hero", "/content/experience-fragments/stryker/communications/en/products/operon-d860/hero---mobile"]
    ],
    "/us/en/communications/products/strykecam-4k.html": [
      ["/content/experience-fragments/stryker/communications/en/products/strykecam-hd/hero", "/content/experience-fragments/stryker/communications/en/products/strykecam-hd/hero---mobile"]
    ],
    "/us/en/communications/systems/-isuite-experience/connected-or-operating-system.html": [
      ["/content/experience-fragments/stryker/communications/en/systems/isuite_experience/connected-or/master", null]
    ],
    "/us/en/craniomaxillofacial/products/sternalplate.html": [
      ["/content/experience-fragments/stryker/craniomaxillofacial/en/products/sternal_plate/carousel-test/carousel-test-desktop-2", "/content/experience-fragments/stryker/craniomaxillofacial/en/products/sternal_plate/carousel-test/carousel-test-mobile"],
      ["/content/experience-fragments/stryker/craniomaxillofacial/en/products/sternal_plate/pull-out-force/carousel-test-desktop", "/content/experience-fragments/stryker/craniomaxillofacial/en/products/sternal_plate/pull-out-force/carousel-test-mobile"]
    ],
    "/us/en/craniomaxillofacial/products/titanium-palatal-splints.html": [
      ["/content/experience-fragments/stryker/craniomaxillofacial/en/products/titanium_palatal_spl/carousel/carousel-video/master", "/content/experience-fragments/stryker/craniomaxillofacial/en/products/titanium_palatal_spl/carousel/carousel-video/mobile"]
    ],
    "/us/en/emergency-care/products/code-stat.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/code_stat/hero/master", null],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/code_stat/full-width-image/master", null]
    ],
    "/us/en/emergency-care/products/data-professional-services.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/data_professional_se/hero/master", null]
    ],
    "/us/en/emergency-care/products/evacuation-chair.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/evacuation_chair/hero/master", null]
    ],
    "/us/en/emergency-care/products/heartsine-samaritan-pad-360p.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/heartsine_samaritan__1358105743/hero/master", null],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/heartsine_samaritan__1358105743/full-width-image/master", null]
    ],
    "/us/en/emergency-care/products/heartsine-samaritan-pad-450p.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/heartsine_samaritan_/hero/master", null],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/heartsine_samaritan_/full-width-image/master", null]
    ],
    "/us/en/emergency-care/products/lifelink-central.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifelink_central/hero/master", null]
    ],
    "/us/en/emergency-care/products/lifenet-care.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/lifenet_care/hero/master", null]
    ],
    "/us/en/emergency-care/products/lifenet-system.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifenet_system/hero/master", null]
    ],
    "/us/en/emergency-care/products/lifepak-1000-defibrillator.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_1000_defibri/hero/master", null],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_1000_defibri/full-width-image/master", null]
    ],
    "/us/en/emergency-care/products/lifepak-15.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_15/hero/hero-v4", null],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_15/full-width-image/full-width-v4", null],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_15/full-width-image/quote-v4", null]
    ],
    "/us/en/emergency-care/products/lifepak-35.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_35/hero/master", null],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_35/product_page/quotes/master", "/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_35/product_page/quotes/master-mobile"],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_35/product_page/quotes/hospital-workflow", "/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_35/product_page/quotes/minimal-mobile"],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_35/product_page/quotes/navigation", "/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_35/product_page/quotes/navigation-mobile"]
    ],
    "/us/en/emergency-care/products/lifepak-cr2.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_cr2/hero/master", "/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_cr2/hero/master"],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_cr2/lifestyle-photos/master", "/content/experience-fragments/stryker/emergency-care/en/products/us/lifepak_cr2/lifestyle-photos/lifestyle-collage-mobile"]
    ],
    "/us/en/emergency-care/products/lithium-ion-battery.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lithium_ion/hero/master", null]
    ],
    "/us/en/emergency-care/products/lucas-3.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/lucas_3/hero/master", "/content/experience-fragments/stryker/emergency-care/en/products/us/lucas_3/hero/hero-mobile"]
    ],
    "/us/en/emergency-care/products/mcgrath-mac-ems.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/mcgrath_mac_ems/hero/master", null]
    ],
    "/us/en/emergency-care/products/mx-pro-bariatric-transport.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/mx_pro_bariatric/hero/master", null]
    ],
    "/us/en/emergency-care/products/performance-load.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/performance_load/hero/master", null]
    ],
    "/us/en/emergency-care/products/performance-pro-xt.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/performance_pro_xt/hero/master", null]
    ],
    "/us/en/emergency-care/products/power-pro-2.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/pp2/hero/master", null]
    ],
    "/us/en/emergency-care/products/stair-pro.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/stair_pro/hero/master", null]
    ],
    "/us/en/emergency-care/products/xpedition-powered-stair-chair.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/xpedition/image/header", null],
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/xpedition/image/master", null]
    ],
    "/us/en/emergency-care/products/xpr-restraints.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/xpr/hero/master1", null]
    ],
    "/us/en/emergency-care/products/xps-siderails.html": [
      ["/content/experience-fragments/stryker/emergency-care/en/products/us/xps_siderails/hero/master", null]
    ],
    "/us/en/endoscopy/products/1788-platform.html": [
      ["/content/experience-fragments/stryker/endoscopy/en/products/_1788_platform/hero-image/master", "/content/experience-fragments/stryker/endoscopy/en/products/_1788_platform/hero-image/mobile"]
    ],
    "/us/en/endoscopy/products/molli.html": [
      ["/content/experience-fragments/stryker/endoscopy/en/products/molli/hero/master", "/content/experience-fragments/stryker/endoscopy/en/products/molli/hero/hero---mobile"]
    ],
    "/us/en/endoscopy/products/spy-phi.html": [
      ["/content/experience-fragments/stryker/endoscopy/en/products/spy_phi/hero/master", "/content/experience-fragments/stryker/endoscopy/en/products/spy_phi/hero/hero---mobile"]
    ],
    "/us/en/foot-and-ankle/products/augment.html": [
      ["/content/experience-fragments/stryker/foot-and-ankle/en/products/augment/carousel-slide-desktop/master", null],
      ["/content/experience-fragments/stryker/foot-and-ankle/en/products/augment/carousel-slide-desktop/master", null],
      ["/content/experience-fragments/stryker/foot-and-ankle/en/products/augment/carousel-slide-desktop/master", null],
      ["/content/experience-fragments/stryker/foot-and-ankle/en/products/augment/carousel-slide-desktop/master", null]
    ],
    "/us/en/foot-and-ankle/products/prostep.html": [
      ["/content/experience-fragments/stryker/foot-and-ankle/en/products/prostep/master", null]
    ],
    "/us/en/joint-replacement/products/Insignia.html": [
      ["/content/experience-fragments/stryker/joint-replacement/en/products/insignia/insignia_carousel/carousel---desktop/master", "/content/experience-fragments/stryker/joint-replacement/en/products/insignia/insignia_carousel/carousel---desktop/mobile-hero"]
    ],
    "/us/en/joint-replacement/products/Triathlon_Revision.html": [
      ["/content/experience-fragments/stryker/joint-replacement/en/products/triathlon_revision/hero/master", "/content/experience-fragments/stryker/joint-replacement/en/products/triathlon_revision/hero/mobile"]
    ],
    "/us/en/joint-replacement/products/accolade-ii.html": [
      ["/content/experience-fragments/stryker/joint-replacement/en/products/accolade-ii/clinical-performance-carousel-1", null],
      ["/content/experience-fragments/stryker/joint-replacement/en/products/accolade-ii/clinical-performance-carousel-2", null],
      ["/content/experience-fragments/stryker/joint-replacement/en/products/accolade-ii/clinical-performance-carousel-3", null],
      ["/content/experience-fragments/stryker/joint-replacement/en/products/accolade-ii/clinical-performance-carousel-4", null],
      ["/content/experience-fragments/stryker/joint-replacement/en/products/accolade-ii/clinical-performance-carousel-5", null]
    ],
    "/us/en/joint-replacement/products/gmrs.html": [
      ["/content/experience-fragments/stryker/joint-replacement/en/products/gmrs-hero/master", "/content/experience-fragments/stryker/joint-replacement/en/products/gmrs-hero/mobile"]
    ],
    "/us/en/joint-replacement/products/triathlon-hinge.html": [
      ["/content/experience-fragments/stryker/joint-replacement/en/products/traithlon_hinge/hero/master", "/content/experience-fragments/stryker/joint-replacement/en/products/traithlon_hinge/hero/mobile"]
    ],
    "/us/en/joint-replacement/products/triathlon-ts.html": [
      ["/content/experience-fragments/stryker/joint-replacement/en/products/triathlon_ts/gmrs-hero/v2", "/content/experience-fragments/stryker/joint-replacement/en/products/triathlon_ts/gmrs-hero/mobile"]
    ],
    "/us/en/joint-replacement/systems/Mako_SmartRobotics_Overview.html": [
      ["/content/experience-fragments/stryker/joint-replacement/en/systems/mako_smartrobotics_o/mako-means-more-hero/master", "/content/experience-fragments/stryker/joint-replacement/en/systems/mako_smartrobotics_o/mako-means-more-hero/mobile"]
    ],
    "/us/en/nse/products/core-2-console.html": [
      ["/content/experience-fragments/stryker/neurosurgical/en/products/core_2_console/core-2-console-header/master", "/content/experience-fragments/stryker/neurosurgical/en/products/core_2_console/core-2-console-header/core-2-console-header-1---mobile"],
      ["/content/experience-fragments/stryker/neurosurgical/en/products/core_2_console/core-2-console-header/core-2-console-header-3", "/content/experience-fragments/stryker/neurosurgical/en/products/core_2_console/core-2-console-header/core-2-console-header-30"],
      ["/content/experience-fragments/stryker/neurosurgical/en/products/core_2_console/core-2-console-header/core-2-console-header-2", "/content/experience-fragments/stryker/neurosurgical/en/products/core_2_console/core-2-console-header/core-2-console-header-2---mobile"]
    ],
    "/us/en/nse/products/qosmic-led-headlight.html": [
      ["/content/experience-fragments/stryker/neurosurgical/en/products/qosmic_led_headlight/carousel/master", null]
    ],
    "/us/en/nse/products/sonopet-iq.html": [
      ["/content/experience-fragments/stryker/neurosurgical/en/products/sonopet_iq/pulse-control-carousel/master", null],
      ["/content/experience-fragments/stryker/neurosurgical/en/products/sonopet_iq/lap-tip-carousel-video/master", null],
      ["/content/experience-fragments/stryker/neurosurgical/en/products/sonopet_iq/right-sized-for-mis/carousel---desktop", "/content/experience-fragments/stryker/neurosurgical/en/products/sonopet_iq/right-sized-for-mis/carousel---mobile"]
    ],
    "/us/en/nse/products/spine-guidance-software-copilot.html": [
      ["/content/experience-fragments/stryker/neurosurgical/en/products/copilot/copilot-carousel/master", null]
    ],
    "/us/en/orthopaedic-instruments/products/System-9-Power-Tools.html": [
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/system_9/hero-banner/master", "/content/experience-fragments/stryker/orthopaedic-instruments/en/products/system_9/hero-banner/mobile"]
    ],
    "/us/en/orthopaedic-instruments/products/bpx.html": [
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/bpx/desktop-hero/master", null],
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/bpx/your-grip-your-way-desktop/master", null]
    ],
    "/us/en/orthopaedic-instruments/products/cd-nxt.html": [
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/cd_nxt/hero-ambient-video/master", "/content/experience-fragments/stryker/orthopaedic-instruments/en/products/cd_nxt/hero-ambient-video/mobile"]
    ],
    "/us/en/orthopaedic-instruments/products/npseal.html": [
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/npseal/portable-healing-carousel/master", "/content/experience-fragments/stryker/orthopaedic-instruments/en/products/npseal/portable-healing-carousel/master1"]
    ],
    "/us/en/orthopaedic-instruments/products/steri-shield-8.html": [
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/steri_shield_8/carousel/master", "/content/experience-fragments/stryker/orthopaedic-instruments/en/products/steri_shield_8/carousel/mobile"],
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/steri_shield_8/lightest-stryker-helmet/master", null],
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/steri_shield_8/the-toga/master", null]
    ],
    "/us/en/orthopaedic-instruments/products/tpx-hd.html": [
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/tpx_hd/total-joint-and-trauma-hero/master", null],
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/tpx_hd/foot-and-ankle-hero/master", null],
      ["/content/experience-fragments/stryker/orthopaedic-instruments/en/products/tpx_hd/oral-and-maxillofacial/master", null]
    ],
    "/us/en/portfolios/medical-surgical-equipment/integration-and-connectivity/or-integration/rise.html": [
      ["/content/experience-fragments/stryker/corporate/en/portfolios/medical_and_surgical/integration_and_conn/or_integration/rise/hero---desktop/master", "/content/experience-fragments/stryker/corporate/en/portfolios/medical_and_surgical/integration_and_conn/or_integration/rise/hero---desktop/hero---mobile"]
    ],
    "/us/en/sage/products/hygh-tec.html": [
      ["/content/experience-fragments/stryker/sage/en/products/hygh_tec/hero/master", null]
    ],
    "/us/en/sage/products/sage-air-pump.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_air_pump/hero/master", null]
    ],
    "/us/en/sage/products/sage-airtap-lc.html": [
      ["/content/experience-fragments/stryker/sage/en/products/airtap_lc/hero/master", null]
    ],
    "/us/en/sage/products/sage-airtap-xxl.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_airtap_xxl/hero/master", null]
    ],
    "/us/en/sage/products/sage-airtap.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_airtap/hero/master", null]
    ],
    "/us/en/sage/products/sage-barrier-cream-cloths.html": [
      ["/content/experience-fragments/stryker/sage/en/products/comfort_shield_barri/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-bath-cloths.html": [
      ["/content/experience-fragments/stryker/sage/en/products/sage_bath_cloths/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-chg-cloths.html": [
      ["/content/experience-fragments/stryker/sage/en/products/sage_2_chlorhexidine/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-foot-and-leg-stabilizer-wedge.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_foot_and_le/hero/master", null]
    ],
    "/us/en/sage/products/sage-halfmats.html": [
      ["/content/experience-fragments/stryker/sage/en/products/halfmats/hero/master", null]
    ],
    "/us/en/sage/products/sage-heel-protector-i.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_heel_protec/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-heel-protector-ii.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_heel_protec_1531116922/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-heel-protector-iii.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_heel_protec_1409719329/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-heel-protector-or.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_heel_protec_1686015655/hero/master", null]
    ],
    "/us/en/sage/products/sage-incontinence-clean-up-cloths.html": [
      ["/content/experience-fragments/stryker/sage/en/products/incontinence_clean_u/hero/master", null]
    ],
    "/us/en/sage/products/sage-m--microclimate-body-pads.html": [
      ["/content/experience-fragments/stryker/sage/en/products/sage_m2_microclimate/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-m-care.html": [
      ["/content/experience-fragments/stryker/sage/en/products/m_care/hero/master", null]
    ],
    "/us/en/sage/products/sage-mats.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_mats/hero/master", null]
    ],
    "/us/en/sage/products/sage-multi-position-mats.html": [
      ["/content/experience-fragments/stryker/sage/en/products/mp_mats/hero/master", null]
    ],
    "/us/en/sage/products/sage-nose-to-toes.html": [
      ["/content/experience-fragments/stryker/sage/en/products/nose_to_toes/hero/master", null]
    ],
    "/us/en/sage/products/sage-oral-hygiene-systems-for-non-ventilated-patients.html": [
      ["/content/experience-fragments/stryker/sage/en/products/sage_oral_hygiene_sy/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-oral-hygiene-systems-for-ventilated-patients.html": [
      ["/content/experience-fragments/stryker/sage/en/products/oral_care_ventilator/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-oral-hygiene-tools.html": [
      ["/content/experience-fragments/stryker/sage/en/products/oral_hygiene_tools/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-oral-solutions-and-moisturizers.html": [
      ["/content/experience-fragments/stryker/sage/en/products/oral_solutions_and_m/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-primafit.html": [
      ["/content/experience-fragments/stryker/sage/en/products/sage_primafit_extern/hero/master", null]
    ],
    "/us/en/sage/products/sage-primofit.html": [
      ["/content/experience-fragments/stryker/sage/en/products/sage_primofit_extern/hero/master", null]
    ],
    "/us/en/sage/products/sage-rinse-free-shampoo-caps.html": [
      ["/content/experience-fragments/stryker/sage/en/products/sage_rinse_free_sham/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-self-oral-care.html": [
      ["/content/experience-fragments/stryker/sage/en/products/self_oral_care/hero/master", null],
      ["/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/master", "/content/experience-fragments/stryker/sage/en/business_unit/homecare-callout/carousel-option-mobile"]
    ],
    "/us/en/sage/products/sage-sps.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_sps/hero/master", null]
    ],
    "/us/en/sage/products/sage-tap-1-0.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_tap_1_0/hero/master", null]
    ],
    "/us/en/sage/products/sage-tap-2-0.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_tap_2_0/hero/master", null]
    ],
    "/us/en/sage/products/sage-tap-lc.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_tap_lc/hero/master", null]
    ],
    "/us/en/sage/products/sage-tap-xl-xxl.html": [
      ["/content/experience-fragments/stryker/sage/en/products/prevalon_tap_xl_xxl/hero/master", null]
    ],
    "/us/en/sage/products/sage-traptex.html": [
      ["/content/experience-fragments/stryker/sage/en/products/traptex_plumbing/hero/master", null]
    ],
    "/us/en/smart-care/products/ambient-monitoring.html": [
      ["/content/experience-fragments/stryker/smart_care/en/products/us/ambient_monitoring/hero/master", "/content/experience-fragments/stryker/smart_care/en/products/us/ambient_monitoring/hero/master"]
    ],
    "/us/en/smart-care/products/sync-badge.html": [
      ["/content/experience-fragments/stryker/acute-care/en/products/sync_badge/hero/master", "/content/experience-fragments/stryker/acute-care/en/products/sync_badge/hero/hero-mobile"]
    ],
    "/us/en/smart-care/products/virtual-monitoring.html": [
      ["/content/experience-fragments/stryker/smart_care/en/products/us/virtual_monitoring/hero/master", "/content/experience-fragments/stryker/smart_care/en/products/us/virtual_monitoring/hero/master"]
    ],
    "/us/en/smart-care/products/virtual-nursing.html": [
      ["/content/experience-fragments/stryker/smart_care/en/products/us/virtual_nursing/hero/master", null]
    ],
    "/us/en/sports-medicine/procedures/complex-instability.html": [
      ["/content/experience-fragments/stryker/sports-medicine/en/procedures/complex_instability_/hero-1/master", "/content/experience-fragments/stryker/sports-medicine/en/procedures/complex_instability_/hero-1/hero-1-mobile"],
      ["/content/experience-fragments/stryker/sports-medicine/en/procedures/complex_instability_/hero-1/hero-2", "/content/experience-fragments/stryker/sports-medicine/en/procedures/complex_instability_/hero-1/hero-2-mobile"],
      ["/content/experience-fragments/stryker/sports-medicine/en/procedures/complex_instability_/hero-1/hero-3", "/content/experience-fragments/stryker/sports-medicine/en/procedures/complex_instability_/hero-1/hero-3-mobile"]
    ],
    "/us/en/sports-medicine/products/ProCinch-adjustable-suspensory-fixation-system.html": [
      ["/content/experience-fragments/stryker/sports-medicine/en/products/procinch/procinch-family-overview/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/procinch/procinch-st-rt/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/procinch/procinch-open-loop/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/procinch/procinch-no-button/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/procinch/slotted-buttons/master", null]
    ],
    "/us/en/sports-medicine/products/iconix-all-suture-anchor.html": [
      ["/content/experience-fragments/stryker/sports-medicine/en/products/iconix_517328090/Iconix/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/iconix_517328090/iconix-intellibraid-technology-slide/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/iconix_517328090/iconix-indication-locations/master", null]
    ],
    "/us/en/sports-medicine/products/inspace.html": [
      ["/content/experience-fragments/stryker/sports-medicine/en/products/InSpace/InSpace-balloon-implant/master1", "/content/experience-fragments/stryker/sports-medicine/en/products/InSpace/InSpace-balloon-implant/master"],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/InSpace/patient-testimonials/master", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/inspace_carousel_and/hero-image/mobile"],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/InSpace/jbjs-banner/master", "/content/experience-fragments/stryker/sports-medicine/en/products/InSpace/jbjs-banner/master"]
    ],
    "/us/en/sports-medicine/products/pivot-guardian-distraction-system.html": [
      ["/content/experience-fragments/stryker/sports-medicine/en/products/pivot_guardian/total-hip-system/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/pivot_guardian/pivot-guardian-distraction-hip-system/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/pivot_guardian/pivot-guardian-direct-system/master", null]
    ],
    "/us/en/sports-medicine/products/sportsuite-vision.html": [
      ["/content/experience-fragments/stryker/sports-medicine/en/products/ssv/hero/master", "/content/experience-fragments/stryker/sports-medicine/en/products/ssv/hero/hero---mobile"]
    ],
    "/us/en/sports-medicine/products/versitomic-flexible-reaming-system.html": [
      ["/content/experience-fragments/stryker/sports-medicine/en/products/versitomic_flexible_/hero-image-3/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/versitomic_flexible_/hero-image-2/master", null],
      ["/content/experience-fragments/stryker/sports-medicine/en/products/versitomic_flexible_/hero-image-1/master", null]
    ],
    "/us/en/surgical-technologies/products/procedural-oxygen-mask.html": [
      ["/content/experience-fragments/stryker/surgical-technologies/en/products/procedural_oxygen_ma/header-carousel/master", null]
    ],
    "/us/en/trauma-and-extremities/products/Pangea.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/pangea/ambient-video-banner/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/pangea/ambient-video-banner/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/T2-Alpha-Humeral-Nail.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/T2-Alpha-Humerus/T2-Alpha-Humerus/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/T2-Alpha-Humerus/T2-Alpha-Humerus/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/blueprint.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/blueprint/us/hero_images/ambient-video/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/blueprint/us/hero_images/ambient-video/master"]
    ],
    "/us/en/trauma-and-extremities/products/gamma4.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/gamma4/ambient-video-banner/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/gamma4/ambient-video-banner/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/hoffmann-compact.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/hoffmann_compact/hoffmann-compact/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/hoffmann_compact/hoffmann-compact/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/pangea-femur-reconstruction.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/pangea-frs/ambient-video-banner/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/pangea-frs/ambient-video-banner/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/pro-pelvis.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/pro_pelvis/pro-pelvis/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/pro_pelvis/pro-pelvis/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/shoulder-id.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/shoulder_id/ambient-video/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/shoulder_id/ambient-video/master"]
    ],
    "/us/en/trauma-and-extremities/products/t2-alpha-femur-antegrade-gt-pf.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/t2_alpha_femur_anteg_1690556205/t2-alpha-femur-antegrade/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/t2_alpha_femur_anteg_1690556205/t2-alpha-femur-antegrade/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/t2-alpha-femur-retrograde.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/t2_alpha_femur_retro_1938167867/t2-alpha-femur-retrograde/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/t2_alpha_femur_retro_1938167867/t2-alpha-femur-retrograde/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/t2-alpha-tibia.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/t2_alpha_tibia/t2-alpha-tibia/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/t2_alpha_tibia/t2-alpha-tibia/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/tornier-hrs.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/tornier_hrs_max/carousel/master", null]
    ],
    "/us/en/trauma-and-extremities/products/tornier-pyrocarbon-humeral-head.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/tornier_pyrocarbon/carousel-image/master", null]
    ],
    "/us/en/trauma-and-extremities/products/variax-2-clavicle-plating-system.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/variax_2_clavicle/hero-banner/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/variax_2_clavicle/hero-banner/mobile"]
    ],
    "/us/en/trauma-and-extremities/products/variax-2-distal-radius-and-distal-ulna.html": [
      ["/content/experience-fragments/stryker/trauma-and-extremities/en/products/variax_2_distal_radi/hero-banner/master", "/content/experience-fragments/stryker/trauma-and-extremities/en/products/variax_2_distal_radi/hero-banner/mobile"]
    ],
    // the news features reviewed as the standard pages (review-pages-xf.js), from the same export
    "/us/en/about/news/2022/features/sparking-curiosity-at-stryker-s-second-annual-de-i-summit.html": [
      ["/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/sparking_curiosity_a/hero-image/master", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/sparking_curiosity_a/hero-image/mobile"],
      ["/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/advancing_healthcare/join-our-talent-network/join-our-talent-network-v2-desktop1", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/advancing_healthcare/join-our-talent-network/join-our-talent-network-v2-mobile1"]
    ],
    "/us/en/about/news/features/a-winning-spirit.html": [
      ["/content/experience-fragments/stryker/corporate/en/about/news/features/a_winning_spirit/hero-image/master", null]
    ],
    "/us/en/about/news/features/innovation-inspired-by-insights--the-next-generation--first-comp.html": [
      ["/content/experience-fragments/stryker/corporate/en/about/news/features/innovation_inspired_/carousel/carousel---procuity-featured-article---desktop/master", null]
    ],
    "/us/en/about/news/features/stryker-donates-22-500-emergency-relief-bed-kits-to-project-c-u-.html": [
      ["/content/experience-fragments/stryker/corporate/en/about/news/features/stryker_donates_22_5/carousel---stryker-donates-22-500-emergency-relief-bed-kits-to-p/master", "/content/experience-fragments/stryker/corporate/en/about/news/features/stryker_donates_22_5/carousel---stryker-donates-22-500-emergency-relief-bed-kits-to-p0/master"]
    ]
  };

  // tools/importer/transformers/long-page-detail-corp-sections.js
  var TEMPLATES = ["long-page-detail-corp", "long-page-detail-corp-fragments"];
  var STD_TABLE = "table[data-std-table]";
  var SOURCE_REDIRECTS = {
    "/us/en/surgical-technologies/products/surgicount-safety-sponge-system/surgicount-index/badge-request---contact-us.html": "/us/en/surgical-technologies/products/surgicount-safety-sponge-system.html"
  };
  var UNPUBLISHED_XFS = /* @__PURE__ */ new Set([
    "/content/experience-fragments/stryker/endoscopy/en/systems/connected_or/surgical-workflow/master",
    "/content/experience-fragments/stryker/corporate/en/training_and_educati/wright_meded_vlc/upper_extremities/clinical-corner-series---dr--jay-keener/master"
  ]);
  var MAPPED_XFS = new Set(Object.values(long_page_detail_corp_xf_default).flat());
  function fragmentPath(xf) {
    return MAPPED_XFS.has(xf) && !UNPUBLISHED_XFS.has(xf) ? xfToFragmentPath(xf) : null;
  }
  function markBlankBeforeButtons(document) {
    const blank = (p) => p && p.tagName === "P" && !p.textContent.replace(/\u00a0/g, " ").trim() && !p.querySelector("img, picture, iframe");
    document.querySelectorAll(".buttonset").forEach((set) => {
      const prev = set.previousElementSibling;
      const box = prev && prev.matches(".text, .parbase") && prev.querySelector(".c-rich-text-editor > div");
      if (box && blank(box.lastElementChild)) set.setAttribute("data-blank-before", "");
    });
  }
  function keepHeadlineBlankLines(document) {
    const blank = (node) => !(node.textContent || "").replace(/\u00a0/g, " ").trim() && !(node.nodeType === 1 && node.querySelector("img, picture, iframe"));
    const textBeside = (node, dir) => {
      for (let n = node[dir]; n; n = n[dir]) {
        if (!blank(n)) return true;
      }
      return false;
    };
    document.querySelectorAll(".c-largeheadline .line p").forEach((p) => {
      if (!blank(p) || !textBeside(p, "nextSibling")) return;
      const breaks = textBeside(p, "previousSibling") ? 2 : 1;
      p.replaceWith(...Array.from({ length: breaks }, () => document.createElement("br")));
    });
  }
  var BLANK_LINE_PAGES = /* @__PURE__ */ new Set([
    "/us/en/training-and-education/orthopaedics/joint-replacement/Mako_surgeon_campaign.html",
    // the blank lines around the climate goals and under "Stryker locations*"
    "/us/en/about/corporate-responsibility/environmental-programs.html"
  ]);
  function reviewBlankLineSpacers(document, url) {
    if (!BLANK_LINE_PAGES.has(new URL(url).pathname)) return;
    const blank = (node) => node.nodeType !== 1 || node.tagName === "P" && !node.textContent.replace(/\u00a0/g, " ").trim() && !node.querySelector("img, picture, iframe");
    document.querySelectorAll(".text.parbase > .c-rich-text-editor > div").forEach((box) => {
      const component = box.parentElement.parentElement;
      if (component.closest(".c-tabs, .panel, .c-accordion")) return;
      const items = [];
      [...box.childNodes].forEach((node) => {
        const prev = items[items.length - 1];
        if (node.nodeType === 1 && blank(node)) {
          if (items.length) items.push(null);
        } else if (prev) prev.push(node);
        else if (!blank(node) || items.length) items.push([node]);
      });
      if (!items.includes(null)) return;
      const parts = items.filter(Boolean);
      box.replaceChildren(...parts[0]);
      let last = component;
      items.slice(items.indexOf(parts[0]) + 1).forEach((item) => {
        if (!item) {
          const spacer = document.createElement("div");
          spacer.className = "largeheadline";
          const headline2 = document.createElement("div");
          headline2.className = "c-largeheadline page-section container";
          spacer.append(headline2);
          last.after(spacer);
          last = spacer;
          return;
        }
        if (!item.some((node) => !blank(node))) return;
        const copy = component.cloneNode(true);
        copy.querySelector(".c-rich-text-editor > div").replaceChildren(...item);
        last.after(copy);
        last = copy;
      });
    });
  }
  function blankLineSpacers(document, url) {
    if (STD_DRAFT_IMPORT) {
      reviewBlankLineSpacers(document, url);
      return;
    }
    const listed = BLANK_LINE_PAGES.has(new URL(url).pathname);
    const blank = (node) => node.nodeType !== 1 || node.tagName === "P" && !node.textContent.replace(/\u00a0/g, " ").trim() && !node.querySelector("img, picture, iframe");
    const inBlock = (component) => {
      const row = component.closest(".colctrl .row");
      return !!row && row.querySelectorAll(':scope > [class*="col-"]').length > 1;
    };
    document.querySelectorAll(".text.parbase > .c-rich-text-editor > div").forEach((box) => {
      const component = box.parentElement.parentElement;
      if (component.closest(".c-tabs, .panel, .c-accordion")) return;
      if (!listed && inBlock(component)) return;
      const items = [];
      [...box.childNodes].forEach((node) => {
        const prev = items[items.length - 1];
        if (node.nodeType === 1 && blank(node)) {
          if (items.length) items.push(null);
        } else if (prev) prev.push(node);
        else if (!blank(node) || items.length) items.push([node]);
      });
      if (!listed) {
        while (items.length && items[items.length - 1] === null) items.pop();
      }
      const lastP = [...box.children].filter((el) => el.tagName === "P").pop();
      if (listed && lastP && lastP === box.lastElementChild && items.length && items[items.length - 1]) {
        const tail = [...lastP.childNodes];
        const nbsp = tail.length > 1 && tail[tail.length - 1].nodeType === 3 && tail[tail.length - 1].textContent.includes("\xA0") && !tail[tail.length - 1].textContent.replace(/\u00a0/g, " ").trim();
        if (nbsp && tail[tail.length - 2].nodeName === "BR") {
          tail[tail.length - 1].remove();
          tail[tail.length - 2].remove();
          items.push(null);
        }
      }
      const boxStyle = box.getAttribute("style") || "";
      const pct = (prop) => Number((new RegExp(`(?:^|;)\\s*${prop}:\\s*(\\d+(?:\\.\\d+)?)%`).exec(boxStyle) || [])[1] || 0);
      const wideSpacer = () => {
        const spacer = document.createElement("div");
        spacer.className = "largeheadline";
        const headline2 = document.createElement("div");
        headline2.className = "c-largeheadline page-section container";
        headline2.setAttribute("data-spacer-wide", "");
        spacer.append(headline2);
        return spacer;
      };
      const plain = listed || !box.matches(".has-background, .dimensional-box") && !component.closest(".c-autocarousel, .overlayparsys, .pDiv, .fullWidthImageHero, .c-full-bleed-panel");
      if (plain && pct("padding-top") >= 2) component.before(wideSpacer());
      if (plain && pct("margin-bottom") >= 2) {
        component.setAttribute("data-wide-after", "");
      }
      if (!items.includes(null)) {
        if (component.hasAttribute("data-wide-after")) component.after(wideSpacer());
        return;
      }
      const parts = items.filter(Boolean);
      box.replaceChildren(...parts[0]);
      let last = component;
      items.slice(items.indexOf(parts[0]) + 1).forEach((item) => {
        if (!item) {
          const spacer = document.createElement("div");
          spacer.className = "largeheadline";
          const headline2 = document.createElement("div");
          headline2.className = "c-largeheadline page-section container";
          spacer.append(headline2);
          last.after(spacer);
          last = spacer;
          return;
        }
        if (!item.some((node) => !blank(node))) return;
        const copy = component.cloneNode(true);
        copy.querySelector(".c-rich-text-editor > div").replaceChildren(...item);
        last.after(copy);
        last = copy;
      });
      if (component.hasAttribute("data-wide-after")) {
        const spacer = document.createElement("div");
        spacer.className = "largeheadline";
        const headline2 = document.createElement("div");
        headline2.className = "c-largeheadline page-section container";
        headline2.setAttribute("data-spacer-wide", "");
        spacer.append(headline2);
        last.after(spacer);
      }
    });
  }
  function edsLinkPaths(main) {
    main.querySelectorAll('a[href^="/"]').forEach((a) => {
      const href = a.getAttribute("href");
      if (href.startsWith("//") || href.startsWith("/content/")) return;
      const [, path, suffix = ""] = href.match(/^([^?#]*)([?#].*)?$/);
      const slash = path.length > 1 && path.endsWith("/") ? "/" : "";
      const bare = path.replace(/\/$/, "");
      if (!bare) return;
      const clean3 = WebImporter.FileUtils.sanitizePath(bare);
      if (clean3 && clean3 !== bare) a.setAttribute("href", `${clean3}${slash}${suffix}`);
    });
  }
  var CENTRED_COLUMN = ":is(.aem-GridColumn--default--10, .aem-GridColumn--default--11).aem-GridColumn--offset--default--1";
  var NARROW_COLUMN = ".aem-GridColumn--default--8.aem-GridColumn--offset--default--2";
  function columnStyle(component) {
    if (component.closest(CENTRED_COLUMN)) return "column-10-12";
    if (STD_DRAFT_IMPORT && component.closest(NARROW_COLUMN)) return "col-8-centre";
    const col = component.matches(".c-largeheadline") && component.querySelector(".has-background:not(.bg-white)") && component.closest('[class*="col-sm-8"]');
    const row = col && col.parentElement;
    const empty = (c) => !c.textContent.trim() && !c.querySelector("img, iframe, [data-asset-path]");
    if (row && [...row.children].every((c) => c === col || empty(c))) {
      return "column-8-12";
    }
    return "";
  }
  function text4(el) {
    return (el.textContent || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  }
  function sourcePath(payload) {
    try {
      return new URL(payload.params.originalURL).pathname;
    } catch (e) {
      return "";
    }
  }
  function richText(doc, nodes) {
    const box = doc.createElement("div");
    box.className = "c-rich-text-editor";
    const inner = doc.createElement("div");
    inner.append(...nodes);
    box.append(inner);
    return box;
  }
  function rowColumns(colctrl) {
    const row = colctrl.querySelector(":scope > .row");
    return row ? [...row.children].filter((el) => /\bcol-(xs|sm|md)-\d+/.test(el.className)) : [];
  }
  function slotSignature(slot) {
    const colctrl = slot.closest(".colctrl");
    if (!colctrl) return "";
    const row = (colctrl.parentElement.className.match(/\bcols[\w-]*/) || [""])[0].replace(/-/g, "_");
    const column = rowColumns(colctrl).findIndex((col) => col.contains(slot)) + 1;
    return `${row}:${column}`;
  }
  function fragmentBlock(doc, path) {
    const a = doc.createElement("a");
    a.href = path;
    a.textContent = path;
    return WebImporter.Blocks.createBlock(doc, { name: "Fragment", cells: [[a]] });
  }
  var STD_REVIEW_FRAGMENTS = "/drafts/astha/pages/fragments/";
  var REVIEW_FRAGMENTS_V2 = [
    "/mako_smartrobotics_o/global-statistics/master",
    "/lifepak_35/product_page/intuitive-clinically-advanced-proven/master",
    "/emergency-care/en/business_unit/footer/master",
    // 2026-11-27: the slides' media-only fragments (their image or video, as on stryker.com) next
    // to the review documents that held a whole slide
    "/isolibrium_770039638/hero/master",
    "/lifepak_35/hero/master",
    "/lifepak_35/product_page/quotes/master",
    "/lifepak_35/product_page/quotes/hospital-workflow",
    "/lifepak_35/product_page/quotes/navigation",
    "/tpx_hd/total-joint-and-trauma-hero/master",
    "/tpx_hd/foot-and-ankle-hero/master",
    "/tpx_hd/oral-and-maxillofacial/master",
    "/pangea/ambient-video-banner/master",
    "/mako_smartrobotics_o/mako-means-more-hero/master",
    "/isuite_experience/connected-or/master",
    "/or_integration/rise/hero---desktop/master"
  ];
  function reviewFragmentPath(xf) {
    const path = xfToFragmentPath(xf);
    const v2 = REVIEW_FRAGMENTS_V2.some((end) => (xf || "").endsWith(end));
    const review = path && path.replace(/^\/us\/en\/fragments\//, STD_REVIEW_FRAGMENTS);
    if (!review || !v2) return review;
    return /\/master$/.test(review) ? review.replace(/\/master$/, "-v2/master") : `${review}-v2`;
  }
  var MEDIA_LINK = /\/is\/(image|content)\/|\.(m3u8|mp4)(\?|$)/i;
  function isMediaRow(row) {
    const cell = row.cells && row.cells.length === 1 ? row.cells[0] : null;
    if (!cell || cell.querySelector("h1, h2, h3, h4, h5, h6")) return false;
    const media = cell.querySelector("img, picture") || [...cell.querySelectorAll("a[href]")].some((a) => MEDIA_LINK.test(a.getAttribute("href")));
    const words = cell.textContent.replace(/https?:\/\/\S+/g, " ").trim().split(/\s+/).filter(Boolean);
    return !!media && words.length < 25;
  }
  function slideFragments(main, document, page2) {
    const done = (document.documentElement.getAttribute("data-std-media-slides") || "").split("|");
    const slides = product_detail_slide_xf_default[page2] && product_detail_slide_xf_default[page2].filter(([desktop]) => !done.includes(desktop));
    if (!slides) return "";
    const heroes3 = [...main.querySelectorAll("table")].filter((t) => /^hero corp\b/i.test(t.rows[0] && t.rows[0].textContent.trim() || ""));
    if (heroes3.length !== slides.length) {
      return `${heroes3.length} Hero (corp) blocks for ${slides.length} slide XFs: slides left inline`;
    }
    const link2 = (xf) => {
      const a = document.createElement("a");
      a.setAttribute("href", reviewFragmentPath(xf));
      a.textContent = reviewFragmentPath(xf);
      return a;
    };
    heroes3.forEach((table, i) => {
      const [desktop, mobile] = slides[i];
      const media = [...table.rows].slice(1).filter(isMediaRow);
      if (media[0]) media[0].cells[0].replaceChildren(link2(desktop));
      if (mobile && media[1]) media[1].cells[0].replaceChildren(link2(mobile));
      if (mobile && media[0] && !media[1]) {
        const row = media[0].cloneNode(false);
        const cell = media[0].cells[0].cloneNode(false);
        cell.append(link2(mobile));
        row.append(cell);
        media[0].after(row);
      }
    });
    return "";
  }
  function markPlainBoldCells(document) {
    if (!stdProductPage(document)) return;
    const squash = (v) => (v || "").replace(/[\s\u00a0]+/g, "");
    document.querySelectorAll('.colctrl [class*="col-"] .c-rich-text-editor p').forEach((p) => {
      const bolds = [...p.querySelectorAll("b")].filter((b2) => !b2.parentElement.closest("b"));
      if (bolds.length !== 1 || !squash(p.textContent)) return;
      const [b] = bolds;
      if (squash(b.textContent) !== squash(p.textContent)) return;
      if (b.closest(".futura-bold") || b.querySelector(".futura-bold") || p.querySelector("a, img")) return;
      if (/\[\[/.test(b.textContent)) return;
      b.before(document.createTextNode("[[body-font]"));
      b.after(document.createTextNode("]"));
    });
  }
  function markHairlineBoxes(document) {
    if (!stdProductPage(document)) return;
    const view = document.defaultView;
    document.querySelectorAll(".c-rich-text-editor > .has-background").forEach((box) => {
      if (box.textContent.trim() || box.querySelector("img, iframe, video, table, form, hr")) return;
      const r = box.getBoundingClientRect();
      const bg = view ? view.getComputedStyle(box).backgroundColor : "";
      if (r.width < 100 || r.height > 2 || !bg || /^rgba\(0, 0, 0, 0\)$|^rgb\(255, 255, 255\)$/.test(bg)) return;
      const separator = document.createElement("div");
      separator.className = "sectionseparator";
      const rule = document.createElement("hr");
      rule.className = "c-section-separator section-separator";
      separator.append(rule);
      (box.closest(".text") || box.closest(".c-rich-text-editor")).replaceWith(separator);
    });
  }
  function markBandGaps(document) {
    if (!stdProductPage(document)) return;
    const bands = [...document.querySelectorAll(".c-full-bleed-panel")].filter((b) => !b.parentElement.closest(".c-full-bleed-panel") && b.getBoundingClientRect().height > 0);
    if (!bands.length) return;
    const skip = "header, footer, .g-header, .g-footer, script, style, noscript, .modal";
    const tops = [];
    const walker = document.createTreeWalker(document.body, 4);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (t.nodeValue.trim() && !t.parentElement.closest(skip)) {
        const range = document.createRange();
        range.selectNodeContents(t);
        const r = range.getBoundingClientRect();
        if (r.height > 0 && r.width > 0) tops.push({ top: r.top, el: t.parentElement });
      }
    }
    const view = document.defaultView;
    const drawn = (el) => {
      if (!view) return false;
      const cs = view.getComputedStyle(el);
      const bg = cs.backgroundColor;
      return bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent" && bg !== "rgb(255, 255, 255)" || cs.backgroundImage !== "none" || cs.boxShadow !== "none" || parseFloat(cs.borderTopWidth) > 0;
    };
    document.querySelectorAll('main *, [role="main"] *, body > div *').forEach((el) => {
      if (!(el.matches("img, video, iframe, .c-full-bleed-panel") || drawn(el)) || el.closest(skip)) return;
      const r = el.getBoundingClientRect();
      const media = el.matches("img, video, iframe") && el.offsetParent !== null;
      if (r.height > 0 && r.width > 0 || media) tops.push({ top: r.top, el });
    });
    bands.forEach((band) => {
      const { bottom } = band.getBoundingClientRect();
      const below = tops.filter((t) => t.top >= bottom - 2 && !band.contains(t.el));
      if (!below.length) return;
      const gap = Math.round(Math.min(...below.map((t) => t.top)) - bottom);
      if (gap >= 15) band.setAttribute("data-std-space-after", String(gap));
    });
  }
  function dropEmptySections(main) {
    const doc = main.ownerDocument;
    let prev = null;
    main.querySelectorAll("hr").forEach((hr) => {
      if (!prev) {
        prev = hr;
        return;
      }
      const range = doc.createRange();
      range.setStartAfter(prev);
      range.setEndBefore(hr);
      const between = range.cloneContents();
      const empty = !between.textContent.trim() && !between.querySelector("img, picture, video, iframe, table, a, [data-keep]");
      if (empty) hr.remove();
      else prev = hr;
    });
  }
  function productFragments(main, doc, xfs) {
    const slots = [...main.querySelectorAll(".experiencefragment")].filter((slot) => !slot.parentElement.closest(".experiencefragment"));
    if (!xfs || slots.length !== xfs.length) return false;
    slots.forEach((slot, i) => {
      const path = xfs[i] && reviewFragmentPath(xfs[i]);
      const empty = !text4(slot) && !slot.querySelector("img, [data-asset-path], iframe");
      if (!path || empty) {
        slot.remove();
        return;
      }
      const block = fragmentBlock(doc, path);
      block.setAttribute("data-keep", "section");
      slot.replaceWith(block);
    });
    return true;
  }
  function buildingBlockRows(main, doc) {
    const width = (el) => Number((el.className.match(/\baem-GridColumn--default--(\d+)\b/) || [])[1]) || 12;
    const isBlock = (el) => el && el.nodeType === 1 && el.matches(".buildingblock");
    const parents = new Set([...main.querySelectorAll(".buildingblock")].map((b) => b.parentElement));
    parents.forEach((parent) => {
      const kids = [...parent.children];
      let i = 0;
      while (i < kids.length) {
        let j = i;
        let sum = 0;
        const run = [];
        while (j < kids.length && isBlock(kids[j]) && width(kids[j]) < 12 && sum + width(kids[j]) <= 12) {
          sum += width(kids[j]);
          run.push(kids[j]);
          j += 1;
        }
        if (run.length > 1) {
          const cols = doc.createElement("div");
          cols.className = `cols${run.length}`;
          const colctrl = doc.createElement("div");
          colctrl.className = "colctrl";
          const row = doc.createElement("div");
          row.className = "row";
          run.forEach((b) => {
            const col = doc.createElement("div");
            col.className = `col-xs-12 col-sm-${width(b)}`;
            col.append(...b.childNodes);
            row.append(col);
          });
          colctrl.append(row);
          cols.append(colctrl);
          run[0].replaceWith(cols);
          run.slice(1).forEach((b) => b.remove());
        }
        i = j > i ? j : i + 1;
      }
    });
  }
  function missingXfs(main, doc, xfs, matched) {
    const missing = xfs.filter((xf) => !matched.has(xf) && fragmentPath(xf));
    if (!missing.length) return;
    const form = main.querySelector(".c-marketo-form");
    const row = form && form.closest(".colctrl");
    const wrapper = row && row.parentElement && /\bcols/.test(row.parentElement.className) ? row.parentElement : row;
    missing.forEach((xf) => {
      const isBand = /\/contact_information\/header\/master$/.test(xf);
      const isAside = /\/contact_information\/contact\/master$/.test(xf);
      if (!wrapper || !isBand && !isAside) {
        main.ownerDocument.body.setAttribute("data-xf-unresolved", String(xfs.length));
        return;
      }
      const block = fragmentBlock(doc, fragmentPath(xf));
      block.setAttribute("data-keep", "section");
      if (isAside) {
        wrapper.after(block);
        return;
      }
      const title = wrapper.previousElementSibling;
      (title && text4(title) ? title : wrapper).before(block);
    });
  }
  function experienceFragments(main, doc, xfs, slots) {
    const filled = [...main.querySelectorAll(".experiencefragment")].filter((slot) => !slot.parentElement.closest(".experiencefragment")).filter((slot) => {
      if (text4(slot) || slot.querySelector("img, [data-asset-path], iframe")) return true;
      slot.remove();
      return false;
    });
    if (!filled.length) {
      missingXfs(main, doc, xfs, /* @__PURE__ */ new Set());
      return;
    }
    const seen = /* @__PURE__ */ new Set();
    const matched = /* @__PURE__ */ new Set();
    filled.forEach((slot) => {
      let xf = xfs.length === 1 ? xfs[0] : null;
      if (!xf && slots) {
        const signature = slotSignature(slot);
        xf = Object.keys(slots).find((key) => slots[key] === signature && !matched.has(key)) || Object.keys(slots).find((key) => slots[key] === signature) || null;
      }
      if (xf) matched.add(xf);
      if (!xf) {
        main.ownerDocument.body.setAttribute("data-xf-unresolved", String(xfs.length));
        return;
      }
      if (seen.has(xf)) {
        slot.remove();
        return;
      }
      seen.add(xf);
      const path = fragmentPath(xf);
      if (!path) return;
      const block = fragmentBlock(doc, path);
      block.setAttribute("data-keep", "section");
      slot.replaceWith(block);
    });
    missingXfs(main, doc, xfs, matched);
  }
  function sectionTitles(main, doc) {
    main.querySelectorAll(".c-section-title, .c-title").forEach((title) => {
      const nodes = [];
      const heading = title.querySelector("h2");
      if (heading && text4(heading)) {
        const h2 = doc.createElement("h2");
        const u = doc.createElement("u");
        u.textContent = text4(heading);
        h2.append(u);
        nodes.push(h2);
      }
      const container = title.querySelector(".title-container") || title;
      [...container.children].filter((el) => el !== heading && text4(el)).forEach((el) => {
        nodes.push(el.cloneNode(true));
      });
      if (!nodes.length) {
        const spacer = doc.createElement("div");
        spacer.className = "c-largeheadline";
        const label = STD_DRAFT_IMPORT && (title.getAttribute("data-title") || "").trim();
        if (label) spacer.setAttribute("data-anchor", label.toLowerCase().replace(/[^0-9a-z]/gi, "-").replace(/-+/g, "-").replace(/^-|-$/g, ""));
        title.replaceWith(spacer);
        return;
      }
      title.replaceWith(richText(doc, nodes));
    });
  }
  function downloadTitles(main, doc) {
    main.querySelectorAll(".c-resourcesanddownload").forEach((downloads) => {
      const title = downloads.querySelector(".title-container :is(h2, h3, h4)");
      if (!title || !text4(title)) return;
      const h2 = doc.createElement("h2");
      const u = doc.createElement("u");
      u.textContent = text4(title);
      h2.append(u);
      (downloads.closest(".resourcesanddownload") || downloads).before(richText(doc, [h2]));
      title.remove();
    });
  }
  function videoCaptions(main, doc) {
    main.querySelectorAll(".c-standalone-video").forEach((video) => {
      const caption = video.querySelector(".desc-content");
      if (!caption) return;
      if (text4(caption)) {
        const copy = caption.cloneNode(true);
        (video.closest(".standalonevideo") || video).after(richText(doc, [...copy.childNodes]));
      }
      caption.remove();
    });
  }
  function localNav(main, doc) {
    const nav = main.querySelector(".localpagenavigation nav");
    if (!nav) return null;
    const parent = nav.querySelector("a.parent-node");
    const links = [...nav.querySelectorAll("ul.links > li > a[href]")];
    const more = [...nav.querySelectorAll("ul.hidden-links > li > a[href]")];
    const border = nav.classList.contains("nav-border-bottom");
    const widget = nav.closest('[data-widget="local-page-nav"]') || nav.parentElement;
    const firstItem = stdProductPage(doc) && nav.closest(".localpagenavigation").classList.contains("first-item");
    const topLine = STD_DRAFT_IMPORT && !firstItem && !!(widget && widget.querySelector(".margin-hr.rule-separator"));
    nav.closest(".localpagenavigation").remove();
    if (!parent && !links.length && !more.length) return null;
    const link2 = (source) => {
      const a = doc.createElement("a");
      a.href = source.getAttribute("href");
      a.textContent = text4(source);
      return a;
    };
    const list = (sources) => {
      const ul = doc.createElement("ul");
      sources.forEach((source) => {
        const li = doc.createElement("li");
        li.append(link2(source));
        ul.append(li);
      });
      return ul;
    };
    const rows = [[parent ? link2(parent) : ""], [list(links)]];
    if (more.length) rows.push([list(more)]);
    const options = [border ? "border" : "", topLine ? "top-line" : ""].filter(Boolean);
    return WebImporter.Blocks.createBlock(doc, {
      name: options.length ? `Local Nav Corp (${options.join(", ")})` : "Local Nav Corp",
      cells: rows
    });
  }
  function marketoBlock(container, doc) {
    const form = container.querySelector("form[data-marketo-form-id]");
    if (!form) return null;
    const cells = [
      ["Base URL", form.getAttribute("data-marketo-base-url") || ""],
      ["Munchkin ID", form.getAttribute("data-marketo-munchkin-id") || ""],
      ["Form ID", form.getAttribute("data-marketo-form-id") || ""]
    ];
    return WebImporter.Blocks.createBlock(doc, { name: "Marketo Form", cells });
  }
  var CELL_COMPONENTS = [
    ".c-rich-text-editor",
    ".c-standalone-image",
    ".c-standalone-video",
    ".c-largeheadline",
    ".c-curatedcta",
    ".buttonset",
    "table"
  ].join(", ");
  var CELL_BOXES = {
    "golden-gradient": "box-gold-gradient",
    "gray-gradient": "box-gray-gradient",
    "dark-purple-gradient": "box-dark-purple-gradient",
    "dark-teal-gradient": "box-dark-teal-gradient",
    "dark-blue-gradient": "box-dark-blue-gradient",
    "dark-orange-gradient": "box-dark-orange-gradient"
  };
  var SOLID_BOXES = {
    orange: "box-orange",
    blue: "box-blue",
    teal: "box-teal",
    purple: "box-purple"
  };
  function markTitleBars(columns, colctrl) {
    columns.forEach((col) => {
      const parts = [...col.querySelectorAll(CELL_COMPONENTS)].filter((c) => c.closest(".colctrl") === colctrl && !c.parentElement.closest(CELL_COMPONENTS));
      parts.forEach((c, i) => {
        if (!c.matches(".c-rich-text-editor") || i === parts.length - 1) return;
        const box = c.querySelector(":scope > .has-background");
        const name = box && (/\bbg-([a-z]+)\b/.exec(box.className) || [])[1];
        if (SOLID_BOXES[name]) c.setAttribute("data-box-tag", SOLID_BOXES[name]);
      });
    });
  }
  function headlineBoxTag(component) {
    if (!component.closest('[class*="col-sm-"], [class*="col-md-"]')) return "";
    const box = component.querySelector('.has-background[class*="-gradient"]') || (component.matches(".has-background") ? component : null);
    const name = box && (/\bbg-([a-z-]+-gradient)\b/.exec(box.className) || [])[1];
    return CELL_BOXES[name] || "";
  }
  function linkedImage(component) {
    const img = component.querySelector("img");
    const link2 = img && img.closest("a[href]");
    return link2 && component.contains(link2) ? link2 : null;
  }
  function stackRow(columns) {
    return columns.length === 4 && columns.every((col) => !/\bcol-xs-([1-9]|1[01])\b/.test(col.className));
  }
  function mediaTextRow(columns) {
    const media = "img, iframe, video, [data-asset-path]";
    const isMedia = (col) => !text4(col) && !!col.querySelector(media);
    const isText = (col) => !!text4(col) && !col.querySelector(media);
    const isEmpty = (col) => !text4(col) && !col.querySelector(media);
    const pair = columns.some((col, i) => i % 2 === 0 && isMedia(col) && !!columns[i + 1] && isText(columns[i + 1]));
    return pair && columns.every((col, i) => isEmpty(col) || (i % 2 ? isText(col) : isMedia(col)));
  }
  var BOX_COLOURS = {
    "light-gray": "gray",
    blue: "blue",
    gold: "gold",
    purple: "purple",
    teal: "teal",
    "dark-gray": "dark",
    "dark-blue-gradient": "dark-blue-gradient",
    "dark-purple-gradient": "dark-purple-gradient"
  };
  var BOX_COLOURS_STD = __spreadProps(__spreadValues({}, BOX_COLOURS), {
    gray: "mid-gray",
    "lighter-gray": "pale-gray",
    orange: "dark-gold",
    black: "black",
    "golden-gradient": "gold-gradient",
    "gray-gradient": "gray-gradient",
    "dark-teal-gradient": "teal-gradient",
    "dark-orange-gradient": "orange-gradient"
  });
  var boxColours = () => STD_DRAFT_IMPORT ? BOX_COLOURS_STD : BOX_COLOURS;
  var BOX_VARIANTS = /* @__PURE__ */ new Set([
    "gray-last",
    "gray-2",
    "gray-all",
    "boxed-all",
    "blue-all",
    "gold-lead",
    "dark-lead",
    "purple-last",
    "gold-first",
    "boxed-last",
    "gray-lead"
  ]);
  var REVIEW_BOX_VARIANTS = /* @__PURE__ */ new Set(["gray-2", "gold-lead", "dark-lead", "gray-lead"]);
  var SPACE_STEPS = [[0, "space-none"], [3, "space-s"], [5, ""], [10, "space-l"]];
  function spaceStep(boxes) {
    const values = boxes.flatMap((b) => ["top", "right", "bottom", "left"].map((side) => (b.getAttribute("style") || "").match(new RegExp(`padding-${side}\\s*:\\s*([\\d.]+)%`))).filter(Boolean).map((m) => Number(m[1])));
    if (!values.length) return "";
    const sorted = [...values].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const steps = stdProductPage(boxes[0].ownerDocument) && median > 0 ? SPACE_STEPS.filter(([v]) => v > 0) : SPACE_STEPS;
    return steps.reduce((best, step) => Math.abs(step[0] - median) < Math.abs(best[0] - median) ? step : best)[1];
  }
  var IMAGE_BORDERS = {
    gray: "image-border",
    teal: "image-border-teal",
    black: "image-border-black",
    blue: "image-border-teal"
  };
  function smallImages(columns) {
    const images = columns.map((col) => col.querySelector(".c-standalone-image img")).filter(Boolean);
    if (!images.length || images.length !== columns.length) return false;
    return images.every((img, i) => {
      const { width } = img.getBoundingClientRect();
      const room = columns[i].getBoundingClientRect().width - 30;
      return width > 0 && room > 0 && width < room * 0.85;
    });
  }
  function valignMiddle(columns) {
    if (columns.length !== 2) return false;
    const imageOf = (col) => [...col.querySelectorAll(".c-standalone-image img, img")].find((img) => img.getBoundingClientRect().height > 0);
    const images = columns.map(imageOf);
    const at = images.findIndex(Boolean);
    if (at < 0 || images.filter(Boolean).length !== 1) return false;
    const textCol = columns[1 - at];
    if (textCol.querySelector("img") || !text4(textCol)) return false;
    const lines = [];
    const walker = textCol.ownerDocument.createTreeWalker(
      textCol,
      4
      /* NodeFilter.SHOW_TEXT */
    );
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeValue.trim() && !/^:(start-[a-z0-9-]+|end):$|^\[\[|^\]$/.test(node.nodeValue.trim())) {
        const range = textCol.ownerDocument.createRange();
        range.selectNodeContents(node);
        const rect = range.getBoundingClientRect();
        if (rect.height > 0) lines.push({ getBoundingClientRect: () => rect });
      }
    }
    if (!lines.length) return false;
    const ib = images[at].getBoundingClientRect();
    const cb = columns[at].getBoundingClientRect();
    const tb = textCol.getBoundingClientRect();
    const sameRow = cb.top < tb.bottom && tb.top < cb.bottom && Math.abs(cb.left - tb.left) > 50;
    if (!sameRow || ib.height < 80) return false;
    const top = Math.min(...lines.map((el) => el.getBoundingClientRect().top));
    const bottom = Math.max(...lines.map((el) => el.getBoundingClientRect().bottom));
    const height = bottom - top;
    const offset = (top + bottom) / 2 - (ib.top + ib.bottom) / 2;
    return height < ib.height * 0.8 && top - ib.top > ib.height * 0.12 && Math.abs(offset) < ib.height * 0.15;
  }
  function markCentredRows(document) {
    if (!STD_DRAFT_IMPORT) return;
    document.querySelectorAll(".colctrl").forEach((colctrl) => {
      const filled = rowColumns(colctrl).filter((col) => text4(col) || col.querySelector("img"));
      if (valignMiddle(filled)) colctrl.setAttribute("data-std-valign", "middle");
    });
  }
  function imageBorder(columns) {
    const colours = columns.flatMap((col) => [...col.querySelectorAll('.c-standalone-image img[class*="bor-"]')].map((img) => (img.className.match(/\bbor-([a-z]+)/) || [])[1]));
    const counts = {};
    colours.forEach((c) => {
      counts[c] = (counts[c] || 0) + 1;
    });
    const main = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    return IMAGE_BORDERS[main] || "";
  }
  function cellBox(col) {
    const row = col.closest(".colctrl");
    const boxes = [...col.querySelectorAll(".has-background:not(.bg-white), .dimensional-box")].filter((b) => b.closest(".colctrl") === row && text4(b)).filter((b) => !b.parentElement.closest(".has-background:not(.bg-white), .dimensional-box"));
    if (!boxes.length) return null;
    const colourOf2 = (b) => {
      const bg = (b.className.match(/\bbg-([a-z-]+)/) || [])[1];
      if (b.classList.contains("dimensional-box") && (!bg || bg === "white")) return "boxed";
      return boxColours()[bg] || "";
    };
    const colours = [...new Set(boxes.map(colourOf2))];
    if (colours.length !== 1 || !colours[0]) return { colour: "", kind: "" };
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    const boxed = squash(boxes.map((b) => b.textContent).join(""));
    if (boxed === squash(col.textContent)) return { colour: colours[0], kind: "whole", boxes };
    const first = [...col.querySelectorAll(CELL_COMPONENTS)].filter((c) => !c.parentElement.closest(CELL_COMPONENTS) && text4(c))[0];
    if (boxes.length === 1 && first && first.contains(boxes[0])) return { colour: colours[0], kind: "lead", boxes };
    return { colour: "", kind: "" };
  }
  function reviewBoxVariant(columns) {
    const boxes = columns.map(cellBox);
    const used = boxes.filter(Boolean);
    if (!used.length) return "";
    const colours = [...new Set(used.map((b) => b.colour))];
    const kinds = [...new Set(used.map((b) => b.kind))];
    if (colours.length !== 1 || !colours[0] || kinds.length !== 1) return "";
    const textCols = columns.filter((col) => text4(col));
    const colour = colours[0] === "boxed" ? ["box-white", "shadow"] : [`box-${colours[0]}`];
    const space = spaceStep(used.flatMap((b) => b.boxes || []));
    const standard = (cell) => [...colour, cell, space].filter(Boolean).join(", ");
    if (kinds[0] === "lead" && used.length === textCols.length) {
      const multi = used.length === 1 && used[0].boxes.length === 1 && used[0].boxes[0].querySelectorAll("p, h1, h2, h3, h4, h5, h6, li").length > 1;
      if (multi && stdProductPage(columns[0].ownerDocument)) {
        const at = boxes.findIndex(Boolean);
        used[0].boxes[0].closest(CELL_COMPONENTS).setAttribute("data-box-end", "");
        return [...colour, at === 0 && columns.length > 1 ? "box-first" : "", space, "box-end"].filter(Boolean).join(", ");
      }
      if (colours[0] === "boxed" && stdProductPage(columns[0].ownerDocument)) return "white-lead";
      const lead = `${colours[0]}-lead`;
      return REVIEW_BOX_VARIANTS.has(lead) ? lead : "";
    }
    const last = columns[columns.length - 1];
    if (kinds[0] === "lead" && used.length === 1 && boxes[columns.length - 1] && last.querySelector(".c-standalone-video, .c-standalone-image, [data-asset-path]")) {
      return standard("");
    }
    if (kinds[0] === "whole") {
      if (used.length > 1 && used.length === textCols.length) return standard("box-all");
      if (used.length === 1) {
        const i = boxes.findIndex(Boolean);
        if (i === columns.length - 1) return standard("");
        if (i === 0) return standard("box-first");
        const middle = `${colours[0]}-${i + 1}`;
        return REVIEW_BOX_VARIANTS.has(middle) ? middle : "";
      }
    }
    return "";
  }
  function boxVariant(columns) {
    if (STD_DRAFT_IMPORT) return reviewBoxVariant(columns);
    const boxes = columns.map(cellBox);
    const used = boxes.filter(Boolean);
    if (!used.length) return "";
    const colours = [...new Set(used.map((b) => b.colour))];
    const kinds = [...new Set(used.map((b) => b.kind))];
    if (colours.length !== 1 || !colours[0] || kinds.length !== 1) return "";
    const textCols = columns.filter((col) => text4(col));
    let name = "";
    if (kinds[0] === "lead" && used.length === textCols.length) name = `${colours[0]}-lead`;
    const last = columns[columns.length - 1];
    if (kinds[0] === "lead" && used.length === 1 && boxes[columns.length - 1] && last.querySelector(".c-standalone-video, .c-standalone-image, [data-asset-path]")) {
      name = `${colours[0]}-last`;
    }
    if (kinds[0] === "whole") {
      const padded = used.length === 1 && textCols.length === 1 && columns.length > 1 && columns.some((col) => !text4(col) && !col.querySelector("img, [data-asset-path], iframe"));
      if ((used.length > 1 || padded) && used.length === textCols.length) name = `${colours[0]}-all`;
      else if (used.length === 1) {
        const i = boxes.findIndex(Boolean);
        if (i === columns.length - 1) name = `${colours[0]}-last`;
        else if (i === 0) name = `${colours[0]}-first`;
        else name = `${colours[0]}-${i + 1}`;
      }
    }
    return BOX_VARIANTS.has(name) ? name : "";
  }
  function reviewCellNodes(col, doc) {
    const out = [];
    [...col.querySelectorAll(`${CELL_COMPONENTS}, .sectionseparator`)].filter((c) => !c.parentElement.closest(CELL_COMPONENTS)).forEach((c) => {
      if (c.matches(".sectionseparator")) {
        if (!c.classList.contains("aem-GridColumn--default--hide")) out.push(doc.createElement("hr"));
      } else if (c.matches(".c-rich-text-editor")) {
        out.push(...richTextNodes(c, doc).nodes);
        if (c.hasAttribute("data-box-end")) out.push(doc.createElement("hr"));
      } else if (c.matches(".c-standalone-image")) {
        const nodes = imageNodes(c, doc);
        const link2 = linkedImage(c);
        if (link2 && nodes.length) {
          const a = doc.createElement("a");
          a.setAttribute("href", newTabHref(link2, absoluteAsset(link2.getAttribute("href"))));
          a.textContent = link2.querySelector("img").getAttribute("alt") || text4(link2) || a.getAttribute("href");
          const p = doc.createElement("p");
          p.append(a);
          nodes.splice(1, 0, p);
        }
        out.push(...nodes);
      } else if (c.matches(".c-standalone-video")) {
        const a = videoLink(c, doc);
        if (a) {
          const p = doc.createElement("p");
          p.append(a);
          out.push(p);
        }
      } else if (c.matches(".c-largeheadline")) {
        const lines = headlineNodes(c, doc);
        if (c.hasAttribute("data-page-title") && lines.length) {
          out.push(titleHeading(lines, doc));
        } else out.push(...lines);
      } else if (c.matches(".c-curatedcta, .buttonset")) out.push(...buttonNodes(c, doc));
      else out.push(c);
    });
    const isLine = (n) => n && n.nodeType === 1 && n.tagName === "HR";
    while (isLine(out[0])) out.shift();
    while (isLine(out[out.length - 1])) out.pop();
    return out.filter((n, k) => !(isLine(n) && isLine(out[k - 1])));
  }
  function cellNodes(col, doc) {
    if (STD_DRAFT_IMPORT) return reviewCellNodes(col, doc);
    const out = [];
    [...col.querySelectorAll(CELL_COMPONENTS)].filter((c) => !c.parentElement.closest(CELL_COMPONENTS)).forEach((c) => {
      if (c.matches(".c-rich-text-editor")) {
        const { nodes } = richTextNodes(c, doc);
        const tag = c.getAttribute("data-box-tag");
        if (tag && nodes.length === 1 && nodes[0].tagName === "P") nodes[0].boxTag = tag;
        out.push(...nodes);
      } else if (c.matches(".c-standalone-image")) {
        const nodes = imageNodes(c, doc);
        const link2 = linkedImage(c);
        if (link2 && nodes.length) {
          const a = doc.createElement("a");
          a.setAttribute("href", newTabHref(link2, absoluteAsset(link2.getAttribute("href"))));
          a.textContent = link2.querySelector("img").getAttribute("alt") || text4(link2) || a.getAttribute("href");
          const p = doc.createElement("p");
          p.append(a);
          nodes.splice(1, 0, p);
        }
        out.push(...nodes);
      } else if (c.matches(".c-standalone-video")) {
        const a = videoLink(c, doc);
        if (a) {
          const p = doc.createElement("p");
          p.append(a);
          out.push(p);
        }
      } else if (c.matches(".c-largeheadline")) {
        const lines = headlineNodes(c, doc);
        const box = headlineBoxTag(c);
        if (c.hasAttribute("data-page-title") && lines.length) {
          out.push(titleHeading(lines, doc));
        } else if (box && lines.length) {
          const p = doc.createElement("p");
          lines.forEach((line, i) => {
            if (i) p.append(doc.createElement("br"));
            p.append(...line.childNodes);
          });
          p.prepend(doc.createTextNode(`[[${box}]`));
          p.append(doc.createTextNode("]"));
          out.push(p);
        } else out.push(...lines);
      } else if (c.matches(".c-curatedcta, .buttonset")) out.push(...buttonNodes(c, doc));
      else out.push(c);
    });
    return out;
  }
  function reviewCentredColumn(col) {
    const centred = (el) => !!el.closest('.text-center, [style*="text-align: center"], [style*="text-align:center"]');
    const images = [...col.querySelectorAll(".c-standalone-image img")];
    const paragraphs = [...col.querySelectorAll(".c-rich-text-editor :is(p, h1, h2, h3, h4, h5, h6, li), .c-standalone-image .title-content :is(h2, h3, h4, h5), .c-largeheadline .line")].filter((el) => text4(el));
    const items = [...images, ...paragraphs];
    return items.length > 0 && items.every(centred);
  }
  function centredColumn(col) {
    if (STD_DRAFT_IMPORT) return reviewCentredColumn(col);
    const CENTRED = '.text-center, [style*="text-align: center"], [style*="text-align:center"]';
    const centred = (el) => !!el.closest(CENTRED) || el.matches(".line") && !!el.querySelector(CENTRED) && [...el.querySelectorAll(":scope > *")].every((c) => c.matches(CENTRED));
    const images = [...col.querySelectorAll(".c-standalone-image img")];
    const paragraphs = [...col.querySelectorAll(".c-rich-text-editor :is(p, h1, h2, h3, h4, h5, h6, li), .c-standalone-image .title-content :is(h2, h3, h4, h5), .c-largeheadline .line")].filter((el) => text4(el));
    const items = [...images, ...paragraphs];
    return items.length > 0 && items.every(centred);
  }
  function paddedColumn(col, colctrl) {
    const parts = [...col.querySelectorAll(CELL_COMPONENTS)].filter((c) => c.closest(".colctrl") === colctrl && text4(c));
    const last = parts[parts.length - 1];
    const box = last && last.matches(".c-rich-text-editor") && last.querySelector(":scope > div");
    return !!box && /padding-bottom:\s*5%/.test(box.getAttribute("style") || "");
  }
  function dropWholeTag(n, tag) {
    const texts = [];
    const walk = (node) => node.childNodes.forEach((c) => {
      if (c.nodeType === 3) texts.push(c);
      else if (c.nodeType === 1 && !(n.matches("li") && c.matches("ul, ol"))) walk(c);
    });
    walk(n);
    const open = `[[${tag}]`;
    const onlyTags = (value) => !value.replace(/\[\[[a-z0-9,-]+\]/g, "").trim();
    let first = null;
    let at = -1;
    texts.every((t) => {
      at = t.nodeValue.indexOf(open);
      if (at >= 0) {
        first = onlyTags(t.nodeValue.slice(0, at)) ? t : null;
        return false;
      }
      return onlyTags(t.nodeValue);
    });
    const last = [...texts].reverse().find((t) => t.nodeValue.trim());
    if (!first || !last.nodeValue.trimEnd().endsWith("]")) return;
    if (first === last && first.nodeValue.trimEnd().length <= at + open.length) return;
    first.nodeValue = first.nodeValue.slice(0, at) + first.nodeValue.slice(at + open.length);
    const end = last.nodeValue.lastIndexOf("]");
    last.nodeValue = last.nodeValue.slice(0, end) + last.nodeValue.slice(end + 1);
  }
  function rightColumn(col) {
    const RIGHT = '[style*="text-align: right"], [style*="text-align:right"], .text-right';
    const blocks2 = [...col.querySelectorAll(".c-rich-text-editor :is(p, h1, h2, h3, h4, h5, h6, li)")].filter((el) => text4(el));
    return blocks2.length > 0 && blocks2.every((el) => !!el.closest(RIGHT));
  }
  function borderedImages(columns, colctrl) {
    const firsts = columns.map((col) => [...col.querySelectorAll(".c-standalone-image")].find((c) => c.closest(".colctrl") === colctrl && c.querySelector("img"))).filter(Boolean);
    return firsts.length > 0 && firsts.every((c) => c.hasAttribute("data-image-border"));
  }
  function sizeTag(copyStyle) {
    const size = (copyStyle || "").split(",").map((s) => s.trim()).find((s) => /^p-\d/.test(s));
    return size ? `text-${size.slice(2)}` : "";
  }
  function tagCopy(n, tag, doc) {
    const wrap2 = (first, last) => {
      if (first.nodeType === 3 && first.textContent.trimStart().startsWith(`[[${tag}]`)) return;
      first.before(doc.createTextNode(`[[${tag}]`));
      last.after(doc.createTextNode("]"));
    };
    if (!n.matches("ul, ol")) {
      if (n.firstChild) wrap2(n.firstChild, n.lastChild);
      return;
    }
    n.querySelectorAll("li").forEach((li) => {
      const paragraphs = li.querySelectorAll(":scope > p");
      if (paragraphs.length) {
        paragraphs.forEach((p) => {
          if (p.firstChild) wrap2(p.firstChild, p.lastChild);
        });
        return;
      }
      const inline2 = [];
      for (let c = li.firstChild; c && !(c.nodeType === 1 && c.matches("ul, ol")); c = c.nextSibling) inline2.push(c);
      if (inline2.some((c) => c.textContent.trim())) wrap2(inline2[0], inline2[inline2.length - 1]);
    });
  }
  function reviewRowCopyStyle(cells, doc) {
    const copy = cells.flat().filter((n) => n.nodeType === 1 && n.copyStyle !== void 0 && n.copyStyle !== null && !/^H\d$/.test(n.tagName));
    const serif = (style2) => (style2 || "").split(",").map((x) => x.trim()).includes("serif");
    if (STD_DRAFT_IMPORT) {
      copy.filter((n) => sizeTag(n.copyStyle) || serif(n.copyStyle)).forEach((n) => tagCopy(n, [sizeTag(n.copyStyle), serif(n.copyStyle) ? "serif" : ""].filter(Boolean).join(","), doc));
      const product = stdProductPage(doc);
      cells.flat().filter((n) => n.nodeType === 1 && /^H[1-3]$/.test(n.tagName) && (n.stdHeadingSize || product && n.serifHeading)).forEach((n) => tagCopy(n, [n.stdHeadingSize || "", product && n.serifHeading ? "serif" : ""].filter(Boolean).join(","), doc));
      if (product) {
        copy.filter((n) => (n.copyStyle || "").split(",").map((x) => x.trim()).includes("disclaimer")).forEach((n) => tagCopy(n, "text-0-8", doc));
      }
      const rest = new Set(copy.flatMap((n) => (n.copyStyle || "").split(",").map((x) => x.trim())).filter((x) => x && x !== "serif" && !/^p-\d/.test(x) && !(product && x === "disclaimer")));
      return [...rest].join(", ");
    }
    const weight = {};
    copy.forEach((n) => {
      weight[n.copyStyle] = (weight[n.copyStyle] || 0) + text4(n).length;
    });
    let dominant = Object.keys(weight).sort((a, b) => weight[b] - weight[a])[0] || "";
    if (sizeTag(dominant) && copy.some((n) => !sizeTag(n.copyStyle))) {
      dominant = dominant.split(",").map((s) => s.trim()).filter((s) => !/^p-\d/.test(s)).join(", ");
    }
    copy.filter((n) => sizeTag(n.copyStyle) && sizeTag(n.copyStyle) !== sizeTag(dominant)).forEach((n) => tagCopy(n, [sizeTag(n.copyStyle), serif(n.copyStyle) && !serif(dominant) ? "serif" : ""].filter(Boolean).join(","), doc));
    const parts = dominant.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.includes("serif") && !parts.some((s) => sizeTag(s))) return ["p-1", ...parts].join(", ");
    return dominant;
  }
  function rowCopyStyle(cells, doc) {
    if (STD_DRAFT_IMPORT) return reviewRowCopyStyle(cells, doc);
    const copy = cells.flat().filter((n) => n.nodeType === 1 && n.copyStyle !== void 0 && n.copyStyle !== null && !/^H\d$/.test(n.tagName));
    const serif = (style2) => (style2 || "").split(",").map((x) => x.trim()).includes("serif");
    if (STD_DRAFT_IMPORT) {
      copy.filter((n) => sizeTag(n.copyStyle) || serif(n.copyStyle)).forEach((n) => tagCopy(n, [sizeTag(n.copyStyle), serif(n.copyStyle) ? "serif" : ""].filter(Boolean).join(","), doc));
      const product = stdProductPage(doc);
      cells.flat().filter((n) => n.nodeType === 1 && /^H[1-3]$/.test(n.tagName) && (n.stdHeadingSize || product && n.serifHeading)).forEach((n) => tagCopy(n, [n.stdHeadingSize || "", product && n.serifHeading ? "serif" : ""].filter(Boolean).join(","), doc));
      if (product) {
        copy.filter((n) => (n.copyStyle || "").split(",").map((x) => x.trim()).includes("disclaimer")).forEach((n) => tagCopy(n, "text-0-8", doc));
      }
      const rest = new Set(copy.flatMap((n) => (n.copyStyle || "").split(",").map((x) => x.trim())).filter((x) => x && x !== "serif" && !/^p-\d/.test(x) && !(product && x === "disclaimer")));
      return [...rest].join(", ");
    }
    const weight = {};
    copy.forEach((n) => {
      weight[n.copyStyle] = (weight[n.copyStyle] || 0) + text4(n).length;
    });
    let dominant = Object.keys(weight).sort((a, b) => weight[b] - weight[a])[0] || "";
    const relative = (style2) => sizeTag(style2) === "text-1-25";
    const ownTags = (n) => !sizeTag(n.copyStyle) || relative(n.copyStyle) && !relative(dominant);
    if (sizeTag(dominant) && copy.some(ownTags)) {
      dominant = dominant.split(",").map((s) => s.trim()).filter((s) => !/^p-\d/.test(s)).join(", ");
    }
    copy.filter((n) => relative(n.copyStyle)).forEach((n) => {
      dropWholeTag(n, "text-1-25");
    });
    copy.filter((n) => sizeTag(n.copyStyle) && sizeTag(n.copyStyle) !== sizeTag(dominant)).forEach((n) => tagCopy(n, [sizeTag(n.copyStyle), serif(n.copyStyle) && !serif(dominant) ? "serif" : ""].filter(Boolean).join(","), doc));
    const parts = dominant.split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.includes("serif") && !parts.some((s) => sizeTag(s))) return ["p-1", ...parts].join(", ");
    return dominant;
  }
  var COLUMN_VARIANTS = {
    "8,4": "columns-67-33",
    "4,8": "columns-33-67",
    "6,6": "columns-50-50",
    "4,4,4": "columns-3-cols",
    "3,3,3,3": "columns-4-cols"
  };
  function columnWidth(col) {
    const m = col.className.match(/\bcol-sm-(\d+)/) || col.className.match(/\bcol-md-(\d+)/);
    return m ? Number(m[1]) : 12;
  }
  function desktopWidth(col) {
    const m = col.className.match(/\bcol-md-(\d+)/) || col.className.match(/\bcol-sm-(\d+)/);
    return m ? Number(m[1]) : 12;
  }
  function markRowEnds(main) {
    const COMPONENT2 = '[class^="c-"], [class*=" c-"]';
    const hasContent = (el) => text4(el) || el.querySelector("img, iframe, [data-asset-path]");
    main.querySelectorAll(".colctrl").forEach((colctrl) => {
      const row = colctrl.querySelector(":scope > .row");
      const all = row ? [...row.children] : [];
      const cols = all.filter(hasContent);
      if (cols.length !== 1 || all.length > 2) return;
      const units = [...cols[0].querySelectorAll(`.colctrl, ${COMPONENT2}`)].filter((el) => {
        const outer = el.parentElement.closest(`.colctrl, ${COMPONENT2}`);
        return (!outer || outer === colctrl) && (text4(el) || el.querySelector("img, iframe, [data-asset-path]") || el.matches('.c-full-bleed-panel[class*="bg-"]'));
      });
      const last = units[units.length - 1];
      if (!last) return;
      const unit = last.matches(".colctrl") && last.parentElement && /\bcols/.test(last.parentElement.className) ? last.parentElement : last;
      unit.setAttribute("data-row-end", String(Number(unit.getAttribute("data-row-end") || 0) + 1));
    });
    const mark = (el) => el.setAttribute("data-row-end", String(Number(el.getAttribute("data-row-end") || 0) + 1));
    main.querySelectorAll(".colctrl").forEach((colctrl) => {
      if (hasContent(colctrl) || colctrl.querySelector(".c-section-separator, .sectionseparator, hr")) return;
      const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className) ? colctrl.parentElement : colctrl;
      let prev = wrapper.previousElementSibling;
      while (prev && !hasContent(prev)) prev = prev.previousElementSibling;
      if (!prev) return;
      if (/\bcols/.test(prev.className) && prev.querySelector(":scope > .colctrl")) {
        mark(prev);
        return;
      }
      const parts = [...prev.querySelectorAll(COMPONENT2)].filter((el) => !el.parentElement.closest(COMPONENT2) && hasContent(el));
      const last = parts[parts.length - 1] || (prev.matches(COMPONENT2) ? prev : null);
      if (last) mark(last);
    });
  }
  var TILE_MEDIA = 'img, picture, video, iframe, a[href*="/is/content/"], a[href*="/is/image/"], a[href*="youtube.com/"], a[href*="youtu.be/"]';
  var TILE_VIDEO = 'a[href*="/is/content/"], a[href*="youtube.com/"], a[href*="youtu.be/"]';
  var nodeText = (n) => (n.textContent || "").trim();
  var holdsMedia = (n) => n.nodeType === 1 && (n.matches(TILE_MEDIA) || !!n.querySelector(TILE_MEDIA));
  var isTileMedia = (n) => holdsMedia(n) && [...n.querySelectorAll("a")].every((a) => a.matches(TILE_MEDIA)) && !n.querySelector("h1, h2, h3, h4, h5, h6, ul, ol") && (n.matches(TILE_MEDIA) || n.children.length === 1);
  var tileParts = (nodes) => nodes.filter((n) => nodeText(n) || holdsMedia(n));
  var unitOf = (nodes) => {
    const kinds = tileParts(nodes).map((n) => isTileMedia(n) ? "m" : "t");
    return kinds.filter((k, i) => k !== kinds[i - 1]).join("");
  };
  var hrefOf = (n) => {
    const a = n.nodeType === 1 && (n.matches("a[href]") ? n : n.querySelector("a[href]"));
    return a ? a.getAttribute("href").split("#")[0] : "";
  };
  var TILE_KEEP = new RegExp("^(box-(?!all$|first$|last$)[a-z-]+|shadow|space-[a-z]+|image-border(-[a-z]+)?|text-center|image-centre)$");
  var TILE_NOT = /-lead$|^box-first$|^left-border-bottom$/;
  var CARD_COLOUR_LABELS = {
    gray: "Light grey",
    dark: "Dark grey",
    "dark-blue-gradient": "Blue gradient",
    "dark-purple-gradient": "Purple gradient",
    "mid-gray": "Mid grey",
    "pale-gray": "Pale grey",
    "gray-gradient": "Grey gradient",
    "teal-gradient": "Dark teal gradient",
    "orange-gradient": "Dark orange gradient"
  };
  var cardColourLabel = (c) => CARD_COLOUR_LABELS[c] || c.replace(/-/g, " ").replace(/^./, (x) => x.toUpperCase());
  function dropLineBoxes(nodes, colour) {
    nodes.filter((n) => n.nodeType === 1).forEach((n) => {
      [...n.matches("p, h1, h2, h3, h4, h5, h6, li") ? [n] : [], ...n.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li")].forEach((line) => {
        var _a, _b;
        if (((_a = line.firstChild) == null ? void 0 : _a.nodeType) === 3 && line.firstChild.nodeValue === `[[box-${colour}]` && ((_b = line.lastChild) == null ? void 0 : _b.nodeType) === 3 && line.lastChild.nodeValue === "]") {
          line.firstChild.remove();
          line.lastChild.remove();
        }
      });
    });
  }
  function tileCards(cells, variant, doc, colours = []) {
    if (cells.some((c) => c.some((n) => n.nodeType === 1 && (n.matches("table") || n.querySelector("table"))))) return null;
    const filled = cells.filter((c) => tileParts(c).length);
    const units = filled.map(unitOf);
    const names = variant.split(", ").filter(Boolean);
    const boxed = names.some((v) => v.startsWith("box-") && v !== "box-first") && (cells.length !== 2 || names.includes("box-all"));
    const same = units.length > 0 && units.every((u) => u === units[0]);
    if (!same || filled.length < 3 && !(filled.length === 2 && boxed)) return null;
    if (!/^t?m?t?$/.test(units[0]) || names.some((v) => TILE_NOT.test(v))) return null;
    if (stdProductPage(doc) && units[0] === "t" && cells.length === 4) return null;
    const filledColours = cells.map((c, i) => tileParts(c).length ? colours[i] || "" : null).filter((c) => c !== null);
    const perCard = filledColours.length === filled.length && filledColours.every(Boolean) && new Set(filledColours).size > 1;
    const rows = filled.map((nodes, i) => {
      if (perCard) dropLineBoxes(nodes, filledColours[i]);
      const parts = tileParts(nodes);
      const at = parts.findIndex(isTileMedia);
      if (at < 0) return [parts];
      const media = parts[at];
      const next = parts[at + 1];
      let rest = parts.filter((n) => n !== media);
      const others = rest.filter((n) => n !== next).map(hrefOf).filter(Boolean);
      if (next && next.nodeType === 1 && hrefOf(next) && !next.querySelector("strong, u") && others.includes(hrefOf(next))) {
        rest = rest.filter((n) => n !== next);
      }
      return [[media], rest];
    });
    const textCards = rows.every((r) => r.length === 1);
    const video = units[0].includes("m") && filled.every((c) => c.some((n) => n.nodeType === 1 && (n.matches(TILE_VIDEO) || !!n.querySelector(TILE_VIDEO))));
    const perRow = { 2: "two-up", 3: "three-up" }[cells.length] || "";
    const imageOnly = units[0] === "m" || names.includes("media-pair") && rows.every((r) => r.length === 2 && r[1].length === 1 && hrefOf(r[1][0]) && nodeText(r[1][0]) === nodeText(r[1][0].querySelector("a") || r[1][0]));
    const options = [
      textCards ? "text" : "",
      video ? "video" : "",
      perRow,
      ...names.filter((v) => TILE_KEEP.test(v)),
      units[0].startsWith("tm") ? "title-above" : "",
      imageOnly ? "no-text" : ""
    ].filter(Boolean);
    const cardRows = perCard ? rows.map((r, i) => [cardColourLabel(filledColours[i]), ...r]) : rows;
    const named2 = options.map((o) => o.replace(/^box-dark-(blue|purple)-gradient$/, "box-$1-gradient"));
    return WebImporter.Blocks.createBlock(doc, {
      name: named2.length ? `Cards Corp (${named2.join(", ")})` : "Cards Corp",
      cells: cardRows
    });
  }
  function xfGridRows(main, doc, selector = ".experiencefragment .aem-Grid") {
    const num = (el, re) => Number(((el.className || "").match(re) || [])[1]) || 0;
    const filled = (el) => !!text4(el) || !!el.querySelector("img, [data-asset-path], iframe");
    [...main.querySelectorAll(selector)].forEach((grid) => {
      if (grid.closest("header, footer, .modal, .colctrl")) return;
      const n = num(grid, /\baem-Grid--(\d+)\b/) || 12;
      const rows = [];
      let row = null;
      [...grid.children].filter((el) => el.classList.contains("aem-GridColumn") && !el.classList.contains("aem-GridColumn--default--hide")).forEach((item) => {
        const span = num(item, /\baem-GridColumn--default--(\d+)\b/) || n;
        const offset = n < 12 ? 0 : num(item, /\baem-GridColumn--offset--default--(\d+)\b/);
        const newline = /\baem-GridColumn--default--newline\b/.test(item.className);
        if (row && !newline && row.used + offset + span <= n) {
          row.items.push([span, item]);
          row.used += offset + span;
        } else {
          row = { used: offset + span, lead: offset, items: [[span, item]] };
          rows.push(row);
        }
      });
      rows.forEach((r) => {
        const spanSum = r.items.reduce((sum, [span]) => sum + span, 0);
        const centred = r.lead > 0 && r.lead * 2 + spanSum === n;
        const base = centred ? spanSum : n;
        const only = r.items[0][1];
        const lone = stdProductPage(doc) && r.items.length === 1 && r.items[0][0] < n && (!!only.querySelector('.c-rich-text-editor .has-background[class*="bg-"]') || r.items[0][0] * 2 <= n && only.matches(".standaloneimage") && !text4(only));
        if (lone) {
          const rest = doc.createElement("div");
          rest.className = `aem-GridColumn aem-GridColumn--default--${n - r.items[0][0]}`;
          r.items[0][1].after(rest);
          r.items.push([n - r.items[0][0], rest]);
        }
        const cells = lone ? r.items : r.items.filter(([, item]) => filled(item));
        if (cells.length < 2 || cells.some(([, item]) => item.querySelector(".colctrl"))) return;
        if (stdProductPage(doc) && cells.every(([, item]) => !text4(item) && item.querySelector("a[href] img"))) return;
        const colctrl = doc.createElement("div");
        colctrl.className = "colctrl";
        if (centred && n === 12 && spanSum === 8) colctrl.classList.add("aem-GridColumn--default--8", "aem-GridColumn--offset--default--2");
        const inner = doc.createElement("div");
        inner.className = "row";
        colctrl.append(inner);
        cells[0][1].before(colctrl);
        cells.forEach(([span, item]) => {
          const col = doc.createElement("div");
          const twelfths = Math.round(span * 12 / base);
          col.className = `col-sm-${twelfths} col-md-${twelfths}`;
          const phone = num(item, /\baem-GridColumn--phone--(\d+)\b/);
          if (stdProductPage(doc) && phone) col.className += ` col-xs-${phone}`;
          col.append(item);
          inner.append(col);
        });
      });
    });
  }
  function reviewColumnRows(main, doc) {
    [...main.querySelectorAll(".colctrl")].reverse().forEach((colctrl) => {
      const all = rowColumns(colctrl);
      const filled = all.filter((col) => text4(col) || col.querySelector("img, [data-asset-path], iframe, form, table"));
      const middle = stdProductPage(doc) && all.length === 3 && filled.length === 1 && filled[0] === all[1];
      const columns = !middle && filled.length && filled.length < all.length && all.length >= 3 ? all : filled;
      if (middle) {
        filled[0].querySelectorAll(".c-rich-text-editor p, .c-largeheadline .line").forEach((el) => {
          el.setAttribute("style", `${el.getAttribute("style") || ""}; text-align: center;`.replace(/^; /, ""));
        });
      }
      const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className) ? colctrl.parentElement : colctrl;
      const widths = all.map(columnWidth).join(",");
      const halves = { "6,6": "columns-50-50", "4,8": "columns-33-67", "8,4": "columns-67-33" }[widths];
      if (stdProductPage(doc) && all.length === 2 && filled.length === 1 && (widths === "6,6" || halves && filled[0].querySelector('.c-rich-text-editor .has-background[class*="bg-"]'))) {
        const box = filled[0].querySelector('.c-largeheadline .has-background[class*="bg-"]') || widths !== "6,6" && filled[0].querySelector('.c-rich-text-editor .has-background[class*="bg-"]');
        const colour = box && { "bg-gold": "box-gold", "bg-light-gray": "box-gray" }[[...box.classList].find((c) => /^bg-/.test(c))];
        if (colour) {
          const nodes = cellNodes(filled[0], doc);
          rowCopyStyle([nodes], doc);
          const cells2 = all.map((col) => col === filled[0] ? nodes : "");
          const first = all[0] === filled[0];
          const block2 = WebImporter.Blocks.createBlock(doc, {
            name: `Columns (${halves}, ${colour}${first ? ", box-first" : ""})`,
            cells: [cells2]
          });
          block2.setAttribute("data-keep", "section");
          wrapper.replaceWith(block2);
          return;
        }
      }
      if (stdProductPage(doc) && all.length === 2 && filled[0] === all[0] && filled.length === 1 && columnWidth(all[0]) <= 4 && !text4(filled[0]) && filled[0].querySelector(".c-standalone-image img")) {
        const nodes = cellNodes(filled[0], doc);
        const linked2 = [...filled[0].querySelectorAll(".c-standalone-image")].some(linkedImage);
        const border = imageBorder(all);
        const block2 = WebImporter.Blocks.createBlock(doc, {
          name: `Columns (columns-33-67${linked2 ? ", media-pair" : ""}${border ? `, ${border}` : ""})`,
          cells: [[nodes, ""]]
        });
        block2.setAttribute("data-keep", "section");
        wrapper.replaceWith(block2);
        return;
      }
      if (columns.length < 2) return;
      const form = marketoBlock(colctrl, doc);
      if (form) {
        form.setAttribute("data-keep", "section");
        const asides = [...colctrl.querySelectorAll("table")].filter((t) => t.getAttribute("data-keep"));
        asides.forEach((t) => t.setAttribute("data-keep", "join"));
        const box = (nodes) => {
          const div = doc.createElement("div");
          div.setAttribute("data-keep", "join");
          div.append(...nodes);
          return div;
        };
        const at = columns.findIndex((col) => col.querySelector(".c-marketo-form"));
        if (STD_DRAFT_IMPORT && at >= 0) {
          const ratio = { 8: "flex-67-33", 4: "flex-33-67" }[columnWidth(columns[0])];
          const side = [];
          const formColumn = (col) => {
            let top = col.querySelector(".c-marketo-form");
            while (top.parentElement && top.parentElement !== col && !top.parentElement.matches(".row")) {
              top = top.parentElement;
            }
            const items = top.parentElement ? [...top.parentElement.children] : [top];
            return items.flatMap((item) => {
              if (item === top) return [form];
              const holder = doc.createElement("div");
              holder.append(item.cloneNode(true));
              const nodes = cellNodes(holder, doc);
              if (!nodes.length) return [];
              side.push(nodes);
              return [box(nodes)];
            });
          };
          const parts2 = columns.map((col, i) => {
            if (i === at) return stdProductPage(doc) ? formColumn(col) : [form];
            if (col.querySelector("table[data-keep]")) return asides.filter((t) => col.contains(t));
            const nodes = cellNodes(col, doc);
            if (nodes.length) side.push(nodes);
            return nodes.length ? [box(nodes)] : [];
          }).flat();
          const copy = rowCopyStyle(side, doc);
          form.setAttribute("data-keep", "join");
          parts2[0].setAttribute("data-keep", "section");
          parts2[0].setAttribute("data-section-style", ["flex", ratio, copy].filter(Boolean).join(", "));
          wrapper.replaceWith(...parts2);
          return;
        }
        const others = columns.filter((col) => !col.querySelector(".c-marketo-form") && !col.querySelector("table[data-keep]")).map((col) => cellNodes(col, doc)).filter((nodes) => nodes.length).map(box);
        wrapper.replaceWith(form, ...asides, ...others);
        return;
      }
      if (STD_DRAFT_IMPORT && colctrl.querySelector(STD_TABLE)) {
        const box = (nodes) => {
          const div = doc.createElement("div");
          div.setAttribute("data-keep", "join");
          div.append(...nodes);
          return div;
        };
        const perColumn = columns.map((col) => {
          const out = [];
          let run = [];
          cellNodes(col, doc).forEach((n) => {
            if (n.nodeType === 1 && n.matches(STD_TABLE)) {
              if (run.length) out.push(box(run));
              run = [];
              n.setAttribute("data-keep", "join");
              out.push(n);
            } else run.push(n);
          });
          if (run.length) out.push(box(run));
          return out;
        }).filter((p) => p.length);
        const parts2 = perColumn.flat();
        if (parts2.length) {
          const ratio = { 8: "flex-67-33", 4: "flex-33-67" }[columnWidth(columns[0])];
          const narrow = ratio === "flex-67-33" ? perColumn[perColumn.length - 1] : perColumn[0];
          const side = perColumn.every((p) => p.length === 1) || ratio && perColumn.length === 2 && narrow.length === 1;
          parts2[0].setAttribute("data-keep", "section");
          if (side) parts2[0].setAttribute("data-section-style", ["flex", ratio].filter(Boolean).join(", "));
          if (wrapper.hasAttribute("data-row-end")) parts2[0].setAttribute("data-row-end", wrapper.getAttribute("data-row-end"));
          wrapper.replaceWith(...parts2);
          return;
        }
      }
      const severalBoxes = columns.some((col) => ((cellBox(col) || {}).boxes || []).length > 1);
      if (stdProductPage(doc) && columns.length === 2 && (!boxVariant(columns) || severalBoxes)) {
        const boxOf = (c) => c.querySelector(":scope > .dimensional-box, :scope > .has-background, :scope > div > .dimensional-box");
        const squash = (v) => (v || "").replace(/[\s\u00a0]+/g, "");
        const texts = columns.map((col) => [...col.querySelectorAll(".c-rich-text-editor")].filter((c) => c.closest(".colctrl") === colctrl && !c.parentElement.closest(".c-rich-text-editor") && text4(c)).map((c) => ({ c, box: boxOf(c) })).map((t) => __spreadProps(__spreadValues({}, t), { variant: t.box ? panelOptions(t.box, t.c) : "" })));
        const onlyBoxes = (i) => texts[i].length > 0 && texts[i].every((t) => t.variant) && squash(texts[i].map((t) => t.c.textContent).join("")) === squash(columns[i].textContent);
        const at = [0, 1].find((i) => onlyBoxes(i) && !texts[1 - i].some((t) => t.variant));
        if (at !== void 0) {
          const panels = texts[at].map(({ c, variant: variant2 }) => {
            const holder = doc.createElement("div");
            holder.append(c.cloneNode(true));
            const nodes = cellNodes(holder, doc);
            rowCopyStyle([nodes], doc);
            nodes.filter((n) => n.nodeType === 1 && /^H[1-6]$/.test(n.tagName) && n.querySelector("strong")).forEach((h) => {
              const walker = doc.createTreeWalker(h, 4);
              const runs = [];
              for (let t = walker.nextNode(); t; t = walker.nextNode()) {
                if (!t.parentElement.closest("strong") && t.nodeValue.replace(/\[\[[^\]]*\]|\]/g, "").trim()) runs.push(t);
              }
              runs.forEach((t) => {
                const m = t.nodeValue.match(/^(\s*(?:\[\[[^\]]*\])*)([\s\S]*?)(\]*\s*)$/);
                if (!m || !m[2].trim()) return;
                t.nodeValue = `${m[1]}[[serif]${m[2]}]${m[3]}`;
              });
            });
            const block2 = WebImporter.Blocks.createBlock(doc, { name: `Panel (${variant2})`, cells: [[nodes]] });
            block2.setAttribute("data-keep", "join");
            return block2;
          });
          const otherNodes = cellNodes(columns[1 - at], doc);
          rowCopyStyle([otherNodes], doc);
          const other = doc.createElement("div");
          other.setAttribute("data-keep", "join");
          other.append(...otherNodes);
          const parts2 = at === 0 ? [...panels, other] : [other, ...panels];
          const ratio = { 8: "flex-67-33", 4: "flex-33-67" }[columnWidth(columns[0])];
          parts2[0].setAttribute("data-keep", "section");
          parts2[0].setAttribute("data-section-style", ["flex", ratio].filter(Boolean).join(", "));
          if (wrapper.hasAttribute("data-row-end")) parts2[0].setAttribute("data-row-end", wrapper.getAttribute("data-row-end"));
          wrapper.replaceWith(...parts2);
          return;
        }
      }
      const key = columns.map(columnWidth).join(",");
      const linked = filled.some((col) => [...col.querySelectorAll(".c-standalone-image")].some(linkedImage));
      const boxes = boxVariant(columns);
      const lineBoxed = /* @__PURE__ */ new Set();
      if (!boxes && STD_DRAFT_IMPORT) {
        columns.flatMap((col) => [...col.querySelectorAll(".has-background:not(.bg-white)")]).filter((b) => b.closest(".colctrl") === colctrl && text4(b) && !b.parentElement.closest(".has-background:not(.bg-white), .dimensional-box")).forEach((b) => {
          const colour = boxColours()[(b.className.match(/\bbg-([a-z-]+)/) || [])[1]];
          if (!colour) return;
          const lines = b.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li").length ? b.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li") : b.querySelectorAll(".line");
          lines.forEach((line) => {
            if (!text4(line) || line.parentElement.closest("p, h1, h2, h3, h4, h5, h6, li")) return;
            const into = line.matches(".line") && line.querySelector(":scope > div") ? line.querySelector(":scope > div") : line;
            into.prepend(doc.createTextNode(`[[box-${colour}]`));
            into.append(doc.createTextNode("]"));
          });
          lineBoxed.add(b);
        });
      }
      if (!boxes) {
        colctrl.querySelectorAll("[data-white-tag]").forEach((el) => {
          const inBox = el.closest(".has-background:not(.bg-white), .dimensional-box, .c-full-bleed-panel");
          if (!inBox || inBox.matches(".c-full-bleed-panel") || inBox.closest(".colctrl") !== colctrl) return;
          if (lineBoxed.has(inBox)) return;
          if (el.firstChild && el.firstChild.nodeValue === "[[color-white]") el.firstChild.remove();
          if (el.lastChild && el.lastChild.nodeValue === "]") el.lastChild.remove();
          el.removeAttribute("data-white-tag");
        });
      }
      const parts = columns.length === 2 ? [...columns[0].querySelectorAll(`${CELL_COMPONENTS}, .sectionseparator`)].filter((c) => c.closest(".colctrl") === colctrl && (text4(c) || c.matches(".sectionseparator"))) : [];
      const firstRule = parts.length > 1 && parts[parts.length - 1].matches(".sectionseparator");
      const centred = filled.every(centredColumn);
      let layout = COLUMN_VARIANTS[key] || COLUMN_VARIANTS[columns.map(desktopWidth).join(",")];
      if (!layout && stdProductPage(doc) && columns.length === 2) {
        const first = desktopWidth(columns[0]);
        layout = { 4: "columns-33-67", 6: "columns-50-50", 8: "columns-67-33" }[[4, 6, 8].reduce((x, y) => Math.abs(y - first) < Math.abs(x - first) ? y : x)];
      }
      const variant = [
        layout,
        linked ? "media-pair" : "",
        stackRow(columns) ? "stack" : "",
        boxes,
        imageBorder(columns),
        centred ? "text-center" : "",
        firstRule ? "left-border-bottom" : "",
        // (product pages: the row's image columns; an icon beside its text, Sage CHG cloths' 25+)
        stdProductPage(doc) && smallImages(filled.filter((col) => col.querySelector(".c-standalone-image img"))) ? "image-centre" : "",
        stdProductPage(doc) && colctrl.getAttribute("data-std-valign") === "middle" ? "valign-middle" : ""
      ].filter(Boolean).join(", ");
      const cells = columns.map((col) => cellNodes(col, doc));
      const style2 = rowCopyStyle(cells, doc);
      const colours = STD_DRAFT_IMPORT && !boxes ? columns.map((col) => {
        const box = cellBox(col);
        return box && box.kind === "whole" && box.colour !== "boxed" ? box.colour : "";
      }) : [];
      const block = STD_DRAFT_IMPORT && !colctrl.hasAttribute("data-columns") && tileCards(cells, variant, doc, colours) || WebImporter.Blocks.createBlock(doc, {
        name: variant ? `Columns (${variant})` : "Columns",
        cells: [cells]
      });
      block.setAttribute("data-keep", "section");
      if (style2) block.setAttribute("data-section-style", style2);
      if (wrapper.hasAttribute("data-row-end")) block.setAttribute("data-row-end", wrapper.getAttribute("data-row-end"));
      wrapper.replaceWith(block);
    });
    [...main.querySelectorAll(".c-marketo-form")].forEach((component) => {
      const form = marketoBlock(component, doc);
      if (!form) return;
      form.setAttribute("data-keep", "section");
      (component.closest(".marketoform") || component).replaceWith(form);
    });
  }
  function columnRows(main, doc) {
    if (STD_DRAFT_IMPORT) {
      reviewColumnRows(main, doc);
      return;
    }
    [...main.querySelectorAll(".colctrl")].reverse().forEach((colctrl) => {
      const all = rowColumns(colctrl);
      const filled = all.filter((col) => text4(col) || col.querySelector("img, [data-asset-path], iframe, form, table"));
      const columns = filled.length && filled.length < all.length && all.length >= 3 ? all : filled;
      if (columns.length < 2) return;
      const wrapper = colctrl.parentElement && /\bcols/.test(colctrl.parentElement.className) ? colctrl.parentElement : colctrl;
      const form = marketoBlock(colctrl, doc);
      if (form) {
        form.setAttribute("data-keep", "section");
        const asides = [...colctrl.querySelectorAll("table")].filter((t) => t.getAttribute("data-keep"));
        asides.forEach((t) => t.setAttribute("data-keep", "join"));
        const others = columns.filter((col) => !col.querySelector(".c-marketo-form") && !col.querySelector("table[data-keep]")).map((col) => cellNodes(col, doc)).filter((nodes) => nodes.length).map((nodes) => {
          const box = doc.createElement("div");
          box.setAttribute("data-keep", "join");
          box.append(...nodes);
          return box;
        });
        wrapper.replaceWith(form, ...asides, ...others);
        return;
      }
      const key = columns.map(columnWidth).join(",");
      const linkedImages = filled.flatMap((col) => [...col.querySelectorAll(".c-standalone-image")].filter((c) => linkedImage(c)));
      const linked = linkedImages.length > 0;
      const captioned = linkedImages.some((c) => [...c.querySelectorAll(".c-standalone-image-content > p.u-white-space-pre")].some((caption) => text4(caption)));
      const boxes = boxVariant(columns);
      if (!boxes) markTitleBars(columns, colctrl);
      if (!boxes) {
        colctrl.querySelectorAll("[data-white-tag]").forEach((el) => {
          const inBox = el.closest(".has-background:not(.bg-white), .dimensional-box, .c-full-bleed-panel");
          if (!inBox || inBox.matches(".c-full-bleed-panel") || inBox.closest(".colctrl") !== colctrl) return;
          const headline2 = el.closest(".c-largeheadline");
          if (headline2 && headlineBoxTag(headline2) || el.closest("[data-box-tag]")) return;
          if (el.firstChild && el.firstChild.nodeValue === "[[color-white]") el.firstChild.remove();
          if (el.lastChild && el.lastChild.nodeValue === "]") el.lastChild.remove();
          el.removeAttribute("data-white-tag");
        });
      }
      const parts = columns.length === 2 ? [...columns[0].querySelectorAll(`${CELL_COMPONENTS}, .sectionseparator`)].filter((c) => c.closest(".colctrl") === colctrl && (text4(c) || c.matches(".sectionseparator"))) : [];
      const firstRule = parts.length > 1 && parts[parts.length - 1].matches(".sectionseparator");
      const variant = [
        COLUMN_VARIANTS[key],
        linked ? "media-pair" : "",
        captioned ? "image-captions" : "",
        stackRow(columns) ? "stack" : "",
        stackRow(columns) && mediaTextRow(columns) ? "media-text" : "",
        boxes,
        firstRule ? "left-border-bottom" : "",
        filled.length > 1 && rightColumn(columns[columns.length - 1]) && !rightColumn(columns[0]) ? "right-last" : "",
        borderedImages(columns, colctrl) ? "image-border" : ""
      ].filter(Boolean).join(", ");
      const centred = !captioned && filled.every(centredColumn);
      const padded = filled.every((col) => paddedColumn(col, colctrl));
      const cells = columns.map((col) => cellNodes(col, doc));
      const style2 = [rowCopyStyle(cells, doc), centred ? "center" : "", padded ? "cell-padding" : ""].filter(Boolean).join(", ");
      cells.flat().filter((n) => n.boxTag).forEach((n) => {
        const closing = (t) => t.nodeType === 3 && !t.textContent.split("]").join("").trim();
        let last = n.lastChild;
        while (last && closing(last)) last = last.previousSibling;
        while (last && last.nodeType === 1 && last.nodeName !== "BR" && last.lastChild) last = last.lastChild;
        if (last && last.nodeName === "BR") last.after(doc.createElement("br"));
        n.prepend(doc.createTextNode(`[[${n.boxTag}]`));
        n.append(doc.createTextNode("]"));
      });
      const block = WebImporter.Blocks.createBlock(doc, {
        name: variant ? `Columns (${variant})` : "Columns",
        cells: [cells]
      });
      block.setAttribute("data-keep", "section");
      if (style2) block.setAttribute("data-section-style", style2);
      if (wrapper.hasAttribute("data-row-end")) block.setAttribute("data-row-end", wrapper.getAttribute("data-row-end"));
      wrapper.replaceWith(block);
    });
    [...main.querySelectorAll(".c-marketo-form")].forEach((component) => {
      const form = marketoBlock(component, doc);
      if (!form) return;
      form.setAttribute("data-keep", "section");
      (component.closest(".marketoform") || component).replaceWith(form);
    });
  }
  function tableCellNodes(td, doc) {
    const cell = td.cloneNode(true);
    cell.querySelectorAll(".cell-mobile-title").forEach((el) => el.remove());
    cell.querySelectorAll(".cell-content").forEach((el) => el.replaceWith(...el.childNodes));
    if (!text4(cell)) return [];
    cell.querySelectorAll("a[href]").forEach((a) => {
      a.setAttribute("href", newTabHref(a, absoluteAsset(a.getAttribute("href"))));
    });
    const div = doc.createElement("div");
    div.append(...cell.childNodes);
    return [div];
  }
  function headerRow(tr) {
    const cells = [...tr.children].filter((c) => /^T[HD]$/.test(c.tagName));
    if (cells.some((c) => c.tagName === "TH" && text4(c))) return true;
    const filled = cells.filter((c) => text4(c));
    const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
    return filled.length > 0 && filled.every((c) => squash([...c.querySelectorAll("b, strong")].filter((b) => !b.parentElement.closest("b, strong")).map((b) => b.textContent).join("")) === squash(c.textContent));
  }
  function dataTables(main, doc) {
    main.querySelectorAll(".c-patenttables, .c-table").forEach((component) => {
      if (!component.isConnected || component.parentElement.closest(".c-patenttables, .c-table")) return;
      const table = component.querySelector("table");
      const trs = table ? [...table.querySelectorAll("tr")].filter((tr) => text4(tr)) : [];
      if (!trs.length) return;
      const header = headerRow(trs[0]);
      if (header) {
        trs[0].querySelectorAll("b, strong").forEach((b) => b.replaceWith(...b.childNodes));
      }
      const sheet = component.matches(".c-patenttables");
      const options = [
        header ? "" : "no-header",
        sheet || component.matches(".mobile-enabled") ? "mobile-stacked" : "",
        sheet ? "sheet" : ""
      ].filter(Boolean);
      let rows = trs.map((tr) => [...tr.children].filter((c) => /^T[HD]$/.test(c.tagName)).map((td) => tableCellNodes(td, doc)));
      const width = Math.max(...rows.map((r) => r.length));
      const used = [...Array(width).keys()].filter((i) => rows.some((r) => r[i] && r[i].length));
      rows = rows.map((r) => used.map((i) => r[i] || []));
      const block = WebImporter.Blocks.createBlock(doc, {
        name: options.length ? `Table (${options.join(", ")})` : "Table",
        cells: rows
      });
      block.setAttribute("data-std-table", "");
      block.setAttribute("data-keep", "body");
      const subheading = component.querySelector(".component-subheading");
      const parts = [block];
      if (subheading && text4(subheading)) {
        const h3 = doc.createElement("h3");
        h3.textContent = text4(subheading);
        h3.setAttribute("data-keep", "body");
        parts.unshift(h3);
      }
      (component.closest(".table.parbase, .patenttables") || component).replaceWith(...parts);
    });
  }
  function tableRows(table) {
    return [...table.querySelectorAll(":scope > tbody > tr, :scope > tr")];
  }
  var MEDIA = 'img, picture, video, iframe, [data-asset-path], a[href*="/is/content/"], a[href*="/is/image/"]';
  var isMediaCell = (td) => !td.textContent.trim() || td.querySelector(MEDIA) && [...td.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li")].every((el) => el.querySelector(MEDIA) || !text4(el));
  function gridRows(main) {
    const isColumns = (el) => el && el.matches('table[data-keep="section"]') && /^Columns\b/.test(text4(tableRows(el)[0] || el));
    const empty = (el) => !text4(el) && !el.querySelector(`${MEDIA}, table, form, hr, .sectionseparator`) && !el.matches("[data-keep], .sectionseparator, hr");
    const next = (el) => {
      let n = el.nextElementSibling;
      while (n && empty(n)) n = n.nextElementSibling;
      return n;
    };
    const cellsOf = (table) => tableRows(table).slice(1).map((tr) => [...tr.children]);
    const textOnly = (td) => !td.querySelector(MEDIA);
    const sameBlock = (x, y) => isColumns(y) && text4(tableRows(y)[0]) === text4(tableRows(x)[0]);
    const takeEnd = (into, from) => {
      if (from.hasAttribute("data-row-end")) into.setAttribute("data-row-end", from.getAttribute("data-row-end"));
      else into.removeAttribute("data-row-end");
    };
    const blocks2 = () => [...main.querySelectorAll('table[data-keep="section"]')].filter(isColumns);
    blocks2().forEach((first) => {
      const b = next(first);
      if (!first.isConnected || !sameBlock(first, b)) return;
      const [rowA] = cellsOf(first);
      const rowsB = cellsOf(b);
      const pair = cellsOf(first).length === 1 && rowsB.length === 1 && rowsB[0].length === rowA.length;
      const images = rowA.every(isMediaCell) && rowA.some((td) => td.querySelector(MEDIA));
      if (!pair || !images || !rowsB[0].every(textOnly)) return;
      rowA.forEach((td, i) => td.append(...rowsB[0][i].childNodes));
      const style2 = b.getAttribute("data-section-style");
      if (style2) first.setAttribute("data-section-style", style2);
      else first.removeAttribute("data-section-style");
      takeEnd(first, b);
      b.remove();
    });
    blocks2().forEach((first) => {
      if (!first.isConnected) return;
      const width = cellsOf(first)[0].length;
      let b = next(first);
      while (sameBlock(first, b) && cellsOf(b).every((r) => r.length === width) && (first.getAttribute("data-section-style") || "") === (b.getAttribute("data-section-style") || "")) {
        const body = tableRows(first)[0].parentElement;
        tableRows(b).slice(1).forEach((tr) => body.append(tr));
        takeEnd(first, b);
        const after = next(b);
        b.remove();
        b = after;
      }
    });
  }
  function banners(main, doc) {
    main.querySelectorAll(".pDiv, .fullWidthImageHero").forEach((banner) => {
      const box = banner.querySelector(".textBoxId");
      const img = banner.querySelector(".imgBoxId img");
      if (!box || !img || !text4(box)) return;
      const source = banner.querySelector(".imgBoxId source[srcset]");
      const src = source ? source.getAttribute("srcset").split(/\s+/)[0] : img.getAttribute("src");
      const subheads = [...box.querySelectorAll(".c-largeheadline .line h2")].map((h2) => text4(h2)).filter(Boolean);
      const heroRows = heroTextRows(heroText(box, doc));
      if (!heroRows.rows.length) return;
      const untag = (value) => value.replace(/\[\[[a-z0-9,-]+\]/g, "").split("]").join("").trim();
      heroRows.rows.flat(2).flatMap((cell) => cell.querySelectorAll ? [cell, ...cell.querySelectorAll("p, h2")] : []).filter((p) => ["P", "H2"].includes(p.tagName) && subheads.includes(untag(p.textContent))).forEach((p) => {
        p.prepend(doc.createTextNode("[[text-1-75]"));
        p.append(doc.createTextNode("]"));
      });
      if (box.querySelector("h1")) main.setAttribute("data-banner-title", "");
      const asset = (url) => (url || "").split("?")[0];
      const rows = [[heroImage(img, doc, src)]];
      if (source && asset(img.getAttribute("src")) !== asset(src)) rows.push([heroImage(img, doc)]);
      const block = WebImporter.Blocks.createBlock(doc, {
        name: "Hero Corp (banner)",
        cells: [...rows, ...heroRows.rows]
      });
      block.setAttribute("data-keep", "section");
      const props = {};
      const cols = Number((/\bcol-sm-(\d+)\b/.exec(box.className) || [])[1] || 12);
      if (cols < 12) props["Text width"] = String(Math.round(cols / 12 * 100));
      const row = box.querySelector(":scope > div > .colctrl > .row, :scope > .colctrl > .row");
      if (row) {
        const rowCols = [...row.children].filter((el) => /\bcol-sm-\d+/.test(el.className));
        const width = (el) => Number((/\bcol-sm-(\d+)\b/.exec(el.className) || [])[1] || 12);
        const firstText = rowCols.findIndex((el) => text4(el));
        const alone = rowCols.slice(firstText + 1).every((el) => !text4(el));
        if (firstText >= 0 && rowCols.length > 1 && alone) {
          const before = rowCols.slice(0, firstText).reduce((sum, el) => sum + width(el), 0);
          const share = (n) => String(Math.round(n / 12 * cols * 100 / 12));
          if (before) props["Text position"] = `0, ${share(before)}, 0`;
          const textBox = rowCols[firstText].querySelector(".c-rich-text-editor > div");
          const padRight = Number((/padding-right:\s*(\d+(?:\.\d+)?)%/.exec(textBox ? textBox.getAttribute("style") || "" : "") || [])[1] || 0);
          const colShare = width(rowCols[firstText]) / 12 * (1 - padRight / 100);
          props["Text width"] = String(Math.round(colShare * cols * 100 / 12));
        }
      }
      if (heroRows.box) props["Text box"] = heroRows.box;
      if (Object.keys(props).length) block.setAttribute("data-section-props", JSON.stringify(props));
      if (banner.querySelector(".imgBoxId.bg-shadow")) block.setAttribute("data-section-style", "shadow");
      banner.replaceWith(block);
    });
  }
  function fullWidthImages(main, doc) {
    main.querySelectorAll(".imgBoxId.full-width-img").forEach((box) => {
      var _a, _b;
      const img = box.querySelector("img");
      if (!img) return;
      const desktop = ((_b = (_a = box.querySelector("source[srcset]") || {}).getAttribute) == null ? void 0 : _b.call(_a, "srcset")) || img.getAttribute("src");
      const phone = img.getAttribute("src");
      const alt = img.getAttribute("alt") || "";
      const sources = [.../* @__PURE__ */ new Set([desktop, phone])].filter(Boolean);
      if (stdReviewPage(doc)) {
        box.replaceWith(...sources.map((src, i) => {
          const one = doc.createElement("div");
          one.setAttribute("data-keep", "nodes");
          const device = ["desktop-only", "mobile-only"][i];
          one.setAttribute("data-section-style", sources.length > 1 ? `full-width-image, ${device}` : "full-width-image");
          const p = doc.createElement("p");
          const image2 = doc.createElement("img");
          image2.setAttribute("src", src);
          image2.setAttribute("alt", alt);
          p.append(image2);
          one.append(p);
          return one;
        }));
        return;
      }
      const holder = doc.createElement("div");
      holder.setAttribute("data-keep", "nodes");
      holder.setAttribute("data-section-style", box.classList.contains("bg-shadow") ? "full-width-image, shadow" : "full-width-image");
      sources.forEach((src) => {
        const p = doc.createElement("p");
        const image2 = doc.createElement("img");
        image2.setAttribute("src", src);
        image2.setAttribute("alt", alt);
        p.append(image2);
        holder.append(p);
      });
      box.replaceWith(holder);
    });
  }
  function renameTo(el, tag, doc) {
    if (el.tagName.toLowerCase() === tag) return el;
    const out = doc.createElement(tag);
    out.append(...el.childNodes);
    el.replaceWith(out);
    return out;
  }
  function sizeTagged(el, tag, doc) {
    el.prepend(doc.createTextNode(`[[${tag}]`));
    el.append(doc.createTextNode("]"));
    return el;
  }
  var TITLE_SIZES = ["1-25", "1-5", "1-75", "2", "2-5"];
  function reviewTitleFromHeading(heading, doc) {
    const level = heading.tagName;
    const h1 = renameTo(heading, "h1", doc);
    const spans = [...h1.querySelectorAll('[class*="fontsize-"]')].filter((span) => text4(span) === text4(h1));
    let size = spans.map((span) => (/\bfontsize-([\d-]+)em\b/.exec(span.className) || [])[1]).find((n) => TITLE_SIZES.includes(n));
    if (size && stdReviewPage(doc)) {
      const factor = spans.map((span) => /\bfontsize-(\d+)(?:-(\d+))?em\b/.exec(span.className) || []).filter((m) => m[1]).reduce((f, m) => f * Number(`${m[1]}.${m[2] || 0}`), 1);
      const off = (n) => Math.abs(Math.log(Number(n.replace("-", ".")) / factor));
      size = TITLE_SIZES.reduce((x, y) => off(y) < off(x) ? y : x);
    }
    const h4Enlarged = level === "H4" && size === "2-5";
    if (size) spans.forEach((span) => span.classList.remove(...[...span.classList].filter((c) => c.startsWith("fontsize-"))));
    if (h4Enlarged) spans[0].classList.add("fontsize-h4-2-5");
    if (/^H[4-6]$/.test(level) && !h1.querySelector(".futura-bold, b, strong")) {
      const bold = doc.createElement("span");
      bold.className = "futura-bold";
      bold.append(...h1.childNodes);
      h1.append(bold);
    }
    if (size && !h4Enlarged) sizeTagged(h1, `text-${size}`, doc);
    return h1;
  }
  function titleFromHeading(heading, doc) {
    if (STD_DRAFT_IMPORT) return reviewTitleFromHeading(heading, doc);
    const level = heading.tagName;
    const h1 = renameTo(heading, "h1", doc);
    const spans = [...h1.querySelectorAll('[class*="fontsize-"]')].filter((span) => text4(span) === text4(h1));
    let size = spans.map((span) => (/\bfontsize-([\d-]+)em\b/.exec(span.className) || [])[1]).find((n) => TITLE_SIZES.includes(n));
    if (size && stdReviewPage(doc)) {
      const factor = spans.map((span) => /\bfontsize-(\d+)(?:-(\d+))?em\b/.exec(span.className) || []).filter((m) => m[1]).reduce((f, m) => f * Number(`${m[1]}.${m[2] || 0}`), 1);
      const off = (n) => Math.abs(Math.log(Number(n.replace("-", ".")) / factor));
      size = TITLE_SIZES.reduce((x, y) => off(y) < off(x) ? y : x);
    }
    const h4Enlarged = level === "H4" && size === "2-5";
    if (size) spans.forEach((span) => span.classList.remove(...[...span.classList].filter((c) => c.startsWith("fontsize-"))));
    if (h4Enlarged) spans[0].classList.add("fontsize-h4-2-5");
    if (/^H[4-6]$/.test(level) && !h1.querySelector(".futura-bold, b, strong")) {
      const bold = doc.createElement("span");
      bold.className = "futura-bold";
      bold.append(...h1.childNodes);
      h1.append(bold);
    }
    if (size && !h4Enlarged) sizeTagged(h1, `text-${size}`, doc);
    if (!size && level === "H2") {
      const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
      const bold = [...h1.querySelectorAll(".futura-bold, b, strong")].filter((b) => !b.parentElement.closest(".futura-bold, b, strong"));
      const serif = squash(bold.map((b) => b.textContent).join("")) !== squash(h1.textContent);
      sizeTagged(h1, serif ? "text-1-75,serif" : "text-1-75", doc);
    }
    return h1;
  }
  var assetName = (src) => ((src || "").match(/\/is\/(?:image|content)\/([^?#]+)/) || [])[1] || "";
  function iconSources(main) {
    const names = /* @__PURE__ */ new Set();
    main.querySelectorAll('.standaloneimage[class*="aem-GridColumn--default--"]').forEach((col) => {
      const grid = col.parentElement && col.parentElement.className.match(/\baem-Grid--default--(\d+)\b/);
      const width = col.className.match(/\baem-GridColumn--default--(\d+)\b/);
      let beside = col.nextElementSibling && col.nextElementSibling.matches(".text, .largeheadline") && text4(col.nextElementSibling);
      let share = grid && width ? Number(width[1]) / Number(grid[1]) : 1;
      const block = col.parentElement && col.parentElement.parentElement;
      if (!beside && grid && width && block && block.matches(".buildingblock")) {
        const outer = block.parentElement && block.parentElement.className.match(/\baem-Grid--default--(\d+)\b/);
        const blockWidth = block.className.match(/\baem-GridColumn--default--(\d+)\b/);
        if (outer && blockWidth) share *= Number(blockWidth[1]) / Number(outer[1]);
        beside = block.nextElementSibling && text4(block.nextElementSibling);
      }
      if (!grid || !width || !beside || share * 4 > 1) return;
      col.querySelectorAll("img").forEach((img) => names.add(assetName(img.getAttribute("src"))));
    });
    names.delete("");
    return names;
  }
  function iconBlocks(root, icons, doc) {
    root.querySelectorAll("table").forEach((table) => {
      const trs = [...table.querySelectorAll(":scope > tbody > tr, :scope > tr")];
      const head = trs[0] && trs[0].firstElementChild;
      const m = head && head.textContent.trim().match(/^(Cards Corp|Columns)(?: \((.*)\))?$/);
      if (!m) return;
      const names = [...table.querySelectorAll("img")].map((img) => assetName(img.getAttribute("src"))).concat([...table.querySelectorAll("a[href]")].map((a) => assetName(a.getAttribute("href"))).filter((n) => n && !/\.(?:m3u8|mp4)$/.test(n)));
      if (!names.length || !names.every((n) => icons.has(n))) return;
      const media = (n) => {
        var _a;
        return n.nodeType === 1 && (n.matches("img, picture") || !!n.querySelector("img, picture") || n.matches("a[href], p") && icons.has(assetName((_a = n.matches("a") ? n : n.querySelector("a[href]")) == null ? void 0 : _a.getAttribute("href"))));
      };
      const units = [];
      trs.slice(1).forEach((tr) => {
        const cells2 = [...tr.children];
        if (m[1] === "Cards Corp" && cells2.length === 2) {
          units.push({ row: units.length, nodes: [...cells2[0].childNodes, ...cells2[1].childNodes] });
          return;
        }
        if (m[1] === "Columns" && cells2.length === 2 && [...cells2[0].childNodes].some(media) && ![...cells2[1].childNodes].some(media)) {
          const nodes = [...cells2[0].childNodes];
          const at = nodes.findIndex(media);
          const row2 = units.length ? units[units.length - 1].row + 1 : 0;
          units.push({
            row: row2,
            nodes: [nodes[at], ...nodes.filter((n, k) => k !== at), ...cells2[1].childNodes]
          });
          return;
        }
        const row = units.length ? units[units.length - 1].row + 1 : 0;
        cells2.forEach((cell) => {
          const nodes = [...cell.childNodes];
          const at = nodes.findIndex(media);
          if (at < 0) return;
          units.push({ row, nodes: [nodes[at], ...nodes.filter((n, k) => k !== at)] });
        });
      });
      if (!units.length) return;
      const perRow = m[1] === "Cards Corp" ? { "two-up": 2, "three-up": 3 }[(m[2] || "").split(", ").find((v) => /-up$/.test(v))] || 3 : 0;
      const grouped = [];
      units.forEach((unit, i) => {
        const at = perRow ? Math.floor(i / perRow) : unit.row;
        (grouped[at] = grouped[at] || []).push(unit.nodes);
      });
      const rows = grouped.filter(Boolean);
      const cells = rows.every((r) => r.length === 1) ? rows.map(([nodes]) => [[nodes[0]], nodes.slice(1)]) : rows.map((r) => r.map((nodes) => {
        const [icon, ...rest] = nodes;
        const paragraph = (inline2) => {
          const p = doc.createElement("p");
          p.append(...inline2);
          return p;
        };
        const block = (n) => n.nodeType === 1 && /^(P|H[1-6]|UL|OL|DIV|TABLE)$/.test(n.tagName);
        const filled = (list) => list.some((n) => n.nodeType === 1 || n.textContent.trim());
        const out = [block(icon) ? icon : paragraph([icon])];
        let run = [];
        rest.forEach((n) => {
          if (block(n)) {
            if (filled(run)) out.push(paragraph(run));
            run = [];
            out.push(n);
          } else run.push(n);
        });
        if (filled(run)) out.push(paragraph(run));
        return out;
      }));
      table.replaceWith(WebImporter.Blocks.createBlock(doc, { name: "Columns (icon-text)", cells }));
    });
  }
  function dropDamVideos(main) {
    main.querySelectorAll(".c-standalone-video").forEach((video) => {
      const asset = video.querySelector("[data-asset-path]");
      if (asset && asset.getAttribute("data-asset-path").startsWith("/content/dam/")) {
        (video.closest(".standalonevideo") || video).remove();
      }
    });
  }
  var SHOW_TEXT = 4;
  function spaceUrlColons(main, doc) {
    const walker = doc.createTreeWalker(main, SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (/\S:https?:\/\//.test(node.textContent)) {
        node.textContent = node.textContent.replace(/(\S):(https?:\/\/)/g, "$1: $2");
      }
    }
  }
  function formsWithAside(main) {
    [...main.querySelectorAll("table")].forEach((table) => {
      const head = table.querySelector("tr");
      const name = text4(head);
      if (!/^marketo form\b/i.test(name)) return;
      let next = table.nextElementSibling;
      while (next && next.tagName !== "TABLE" && next.tagName !== "HR" && !text4(next)) next = next.nextElementSibling;
      const link2 = next && next.tagName === "TABLE" && /^fragment$/i.test(text4(next.querySelector("tr"))) && next.querySelector("a[href]");
      if (!link2 || !/\/contact-information\/contact\/master$/.test(link2.getAttribute("href"))) return;
      const m = name.match(/^([^(]+?)\s*(?:\((.*)\))?$/);
      const list = (m[2] || "").split(",").map((v) => v.trim()).filter(Boolean);
      if (!list.includes("with-aside")) list.push("with-aside");
      head.firstElementChild.textContent = `${m[1]} (${list.join(", ")})`;
    });
  }
  function transform2(hookName, element, payload) {
    if (hookName !== "beforeTransform") return;
    if (STD_DRAFT_IMPORT) {
      element.querySelectorAll(".overlayparsys").forEach((overlay) => {
        const box = overlay.querySelector('.has-background[class*="bg-"]');
        const bg = box && [...box.classList].find((c) => /^bg-/.test(c));
        if (bg) overlay.setAttribute("data-std-box", bg);
      });
    }
    if (!payload || !payload.template || !TEMPLATES.includes(payload.template.name)) return;
    const doc = element.ownerDocument;
    const main = doc.querySelector('[role="main"]') || element;
    const path = sourcePath(payload);
    const productXf = stdProductPage(doc) && payload.template.name === "long-page-detail-corp-fragments";
    main.querySelectorAll("a[href]").forEach((a) => {
      const href = a.getAttribute("href").replace(/^https:\/\/www\.stryker\.com/, "");
      if (SOURCE_REDIRECTS[href]) a.setAttribute("href", SOURCE_REDIRECTS[href]);
    });
    main.querySelectorAll(".hero-space").forEach((el) => el.remove());
    if (!STD_DRAFT_IMPORT) {
      main.querySelectorAll('.c-standalone-image img[class*="bor-"]').forEach((img) => {
        img.closest(".c-standalone-image").setAttribute("data-image-border", "");
      });
    }
    if (stdReviewPage(doc)) {
      const STEPS = ["8", "1-25", "1-5", "1-75", "2", "2-5"];
      main.querySelectorAll('span[style*="font-size"]').forEach((span) => {
        const m = (span.getAttribute("style") || "").match(/font-size:\s*(\d+(?:\.\d+)?)px/i);
        if (!m) return;
        const factor = Number(m[1]) / 14;
        const off = (n) => Math.abs(Math.log((n === "8" ? 0.8 : Number(n.replace("-", "."))) / factor));
        const step = STEPS.reduce((x, y) => off(y) < off(x) ? y : x);
        if (Math.abs(factor - 1) > 0.1) span.classList.add(`fontsize-${step}em`);
      });
    }
    dropDamVideos(main);
    if (!STD_DRAFT_IMPORT) banners(main, doc);
    main.querySelectorAll(".fullWidthImageHero").forEach((el) => el.setAttribute("data-keep", "section"));
    fullWidthImages(main, doc);
    spaceUrlColons(main, doc);
    const nav = localNav(main, doc);
    if (nav && !STD_DRAFT_IMPORT) {
      const COMPONENT2 = '[class^="c-"], [class*=" c-"]';
      const first = [...main.querySelectorAll(COMPONENT2)].find((c) => !c.parentElement.closest(COMPONENT2));
      const empty = first && first.matches(".c-largeheadline") && !text4(first) && !first.querySelector("img, picture, video, iframe, [data-asset-path]");
      if (empty) first.setAttribute("data-spacer", "");
    }
    const pageXfs = product_detail_xf_default[path] || (STD_REVIEW_IMPORT ? review_pages_xf_default[path] : void 0);
    if (!(stdProductPage(doc) && productFragments(main, doc, pageXfs))) {
      experienceFragments(main, doc, long_page_detail_corp_xf_default[path] || [], long_page_detail_corp_xf_slots_default[path]);
    }
    sectionTitles(main, doc);
    downloadTitles(main, doc);
    videoCaptions(main, doc);
    if (STD_DRAFT_IMPORT) dataTables(main, doc);
    const hasTitle = productXf || !!(main.querySelector(".h1-title h1") && text4(main.querySelector(".h1-title h1"))) || !!main.querySelector(".fullWidthImageHero h1, .c-autocarousel h1") || main.hasAttribute("data-banner-title");
    main.removeAttribute("data-banner-title");
    const isFragment = payload.template.name === "long-page-detail-corp-fragments";
    let firstTitle = !hasTitle && !isFragment && [...main.querySelectorAll(".c-largeheadline, .c-rich-text-editor :is(h1, h2, h3, h4, h5, h6)")].find((el) => text4(el) && !el.closest(".h1-title"));
    const firstHeadline = firstTitle && firstTitle.matches(".c-largeheadline") ? firstTitle : null;
    if (firstTitle && !firstHeadline) firstTitle = titleFromHeading(firstTitle, doc);
    const slideTitle = stdProductPage(doc) ? [...main.querySelectorAll(".c-autocarousel .c-rich-text-editor h1")].find((x) => text4(x) && !x.closest(".slick-cloned")) : null;
    main.querySelectorAll(".c-rich-text-editor h1").forEach((h) => {
      if (h === firstTitle || h === slideTitle) return;
      const squash = (value) => value.replace(/[\s\u00a0]+/g, "");
      const bold = [...h.querySelectorAll(".futura-bold, b, strong")].filter((b) => !b.parentElement.closest(".futura-bold, b, strong"));
      const serif = squash(bold.map((b) => b.textContent).join("")) !== squash(h.textContent);
      const big = [...h.querySelectorAll(".fontsize-1-75em")].filter((s) => !s.parentElement.closest(".fontsize-1-75em"));
      const statement = squash(big.map((s) => s.textContent).join("")) === squash(h.textContent);
      const tag = [statement ? "text-3-5" : "text-2", serif ? "serif" : ""].filter(Boolean).join(",");
      if (statement) big.forEach((span) => span.classList.remove("fontsize-1-75em"));
      sizeTagged(renameTo(h, statement ? "p" : "h2", doc), tag, doc);
    });
    if (firstHeadline) {
      firstHeadline.setAttribute("data-page-title", "");
      firstHeadline.querySelectorAll("b").forEach((b) => {
        if (!b.closest(".futura-bold") && !b.querySelector(".futura-bold")) b.replaceWith(...b.childNodes);
      });
    }
    const icons = stdProductPage(doc) ? iconSources(main) : null;
    const helpers = {
      cellNodes,
      richText,
      text: text4,
      tagCopy
    };
    if (stdProductPage(doc) && product_detail_slide_xf_default[path]) {
      const slides = [...main.querySelectorAll(".carouselslide")].filter((s) => !s.closest(".slick-cloned") && !s.classList.contains("slick-cloned"));
      slides.forEach((slide, i) => {
        const pair = product_detail_slide_xf_default[path][i];
        const overlay = slide.querySelector(".overlayparsys");
        if (!pair || !pair[1] || slide.closest(".c-autocarousel") || overlay && text4(overlay)) return;
        const kept = (xf, style2) => {
          const a = doc.createElement("a");
          a.setAttribute("href", reviewFragmentPath(xf));
          a.textContent = reviewFragmentPath(xf);
          const box = doc.createElement("div");
          box.setAttribute("data-keep", "nodes");
          box.setAttribute("data-section-style", style2);
          box.append(WebImporter.Blocks.createBlock(doc, { name: "Fragment", cells: [[a]] }));
          return box;
        };
        slide.replaceWith(kept(pair[0], "desktop-only"), kept(pair[1], "mobile-only"));
        const done = doc.documentElement.getAttribute("data-std-media-slides");
        doc.documentElement.setAttribute("data-std-media-slides", [done, pair[0]].filter(Boolean).join("|"));
      });
    }
    if (isFragment && !STD_DRAFT_IMPORT) buildingBlockRows(main, doc);
    convertBeforeRows(main, doc, helpers);
    markRowEnds(main);
    if (stdProductPage(doc)) {
      main.querySelectorAll(".standaloneimage").forEach((col) => {
        const img = col.querySelector("img");
        const name = img && (assetName(img.getAttribute("src")) || assetName(img.getAttribute("data-src")));
        if (name && /(^|\/)vertical-separator$/i.test(name)) col.remove();
      });
      main.querySelectorAll(".sectionseparator.aem-GridColumn--default--hide").forEach((el) => el.remove());
    }
    if (STD_DRAFT_IMPORT) xfGridRows(main, doc, productXf ? ".aem-Grid" : void 0);
    columnRows(main, doc);
    gridRows(main);
    convertAfterRows(main, doc, helpers);
    main.querySelectorAll('[data-row-end]:not([data-keep], [class^="c-"], [class*=" c-"])').forEach((wrapper) => {
      const parts = [...wrapper.querySelectorAll('[data-keep], [class^="c-"], [class*=" c-"]')].filter((el) => !el.parentElement.closest('[data-keep], [class^="c-"], [class*=" c-"]') && (text4(el) || el.querySelector("img, iframe, [data-asset-path]")));
      const last = parts[parts.length - 1];
      if (last) {
        const count = Number(wrapper.getAttribute("data-row-end")) + Number(last.getAttribute("data-row-end") || 0);
        last.setAttribute("data-row-end", String(count));
      }
      wrapper.removeAttribute("data-row-end");
    });
    buildArticle(element, {
      keep: ".c-resourcesanddownload, [data-keep]",
      spacer: false,
      componentStyle: columnStyle,
      // review build of the shared fragments: Text style sizes, icon rows side by side
      stdText: STD_DRAFT_IMPORT && payload.template.name === "long-page-detail-corp-fragments"
    });
    if (icons && icons.size) iconBlocks(element, icons, doc);
    if (!STD_DRAFT_IMPORT) formsWithAside(element);
    if (nav) element.prepend(nav, doc.createElement("hr"));
  }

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
  function transform3(hookName, element, payload) {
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
            const text5 = span.textContent.replace(/ /g, " ").trim();
            if (!text5) return;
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
        const text5 = span.textContent.replace(/ /g, " ").trim();
        if (!text5) return;
        const strong = element.ownerDocument.createElement("strong");
        const em = element.ownerDocument.createElement("em");
        em.textContent = text5;
        strong.appendChild(em);
        let target = span;
        let parent = span.parentElement;
        while (parent && (parent.tagName === "B" || parent.tagName === "STRONG" || parent.classList && parent.classList.contains("futura-bold")) && parent.textContent.replace(/ /g, " ").trim() === text5) {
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

  // tools/importer/procare-tile.js
  var TILE = ".c-cross-promotional-tile";
  function procareUnit(document, pageUrl = "") {
    const tile = document.querySelector(TILE);
    if (!tile || !tile.querySelector(".c-procare-tile")) return "";
    const link2 = tile.querySelector(".c-procare-tile-info a.btn[href]");
    const m = link2 && link2.getAttribute("href").match(/\/us\/en\/([^/]+)\/services\/procare/i);
    if (m) return m[1].toLowerCase();
    let path = "";
    try {
      path = new URL(pageUrl).pathname;
    } catch (e) {
      path = "";
    }
    const own = path.match(/^\/us\/en\/([^/]+)\//);
    return own && tile.querySelector(".c-procare-tile-contact") ? own[1].toLowerCase() : "";
  }

  // tools/importer/transformers/patients-stryker-dm-images.js
  function detectDynamicMediaUrl(urlStr) {
    let u;
    try {
      u = new URL(urlStr, "https://x/");
    } catch (e) {
      return false;
    }
    if (u.pathname.startsWith("/is/image/")) {
      return "scene7";
    }
    if (/^delivery-p\d+-e\d+\.adobeaemcloud\.com$/.test(u.hostname) && u.pathname.startsWith("/adobe/assets/urn:")) {
      return "dm-openapi";
    }
    return false;
  }
  var LINKED_DM_INLINE_WRAPPER_TAGS = /* @__PURE__ */ new Set(["PICTURE"]);
  var LINKED_DM_WRAPPER_SIBLING_TAGS = /* @__PURE__ */ new Set(["SOURCE"]);
  function findLinkedDmCarrier(img) {
    if (!img || !img.parentElement) return null;
    let node = img;
    let parent = img.parentElement;
    while (parent && LINKED_DM_INLINE_WRAPPER_TAGS.has(parent.tagName)) {
      let foundNode = false;
      for (const child of parent.children) {
        if (child === node) {
          foundNode = true;
        } else if (!LINKED_DM_WRAPPER_SIBLING_TAGS.has(child.tagName)) {
          return null;
        }
      }
      if (!foundNode) return null;
      node = parent;
      parent = parent.parentElement;
    }
    if (!parent || parent.tagName !== "A") return null;
    if (parent.children.length !== 1 || parent.children[0] !== node) return null;
    if (parent.textContent.trim() !== "") return null;
    return parent;
  }
  function altToLinkText(alt, src) {
    return alt || src;
  }
  function transform4(hookName, element, payload) {
    if (hookName !== "afterTransform") return;
    const doc = element.ownerDocument;
    element.querySelectorAll("img").forEach((img) => {
      const src = img.getAttribute("src") || "";
      if (!detectDynamicMediaUrl(src)) return;
      const alt = img.getAttribute("alt") || "";
      const linkedAnchor = findLinkedDmCarrier(img);
      if (linkedAnchor) {
        linkedAnchor.setAttribute("title", src);
        linkedAnchor.textContent = altToLinkText(alt, src);
        return;
      }
      const parent = img.parentElement;
      if (parent && parent.tagName === "A") {
        console.warn("DM image inside mixed-content anchor, skipped:", src);
        return;
      }
      const a = doc.createElement("a");
      a.href = src;
      a.textContent = altToLinkText(alt, src);
      img.replaceWith(a);
    });
  }

  // tools/importer/transformers/long-page-detail-corp-semantic.js
  var TYPO_STYLES = /* @__PURE__ */ new Set([
    "p-1",
    "p-1-25",
    "p-1-5",
    "p-1-75",
    "p-2",
    "p-2-5",
    "p-3-5",
    "serif",
    "h-serif",
    "h2-1-5",
    "h3-1-25",
    "h4-2-5",
    "bold-body"
  ]);
  var INLINE2 = /^(A|B|BR|DEL|EM|I|S|SPAN|STRONG|SUB|SUP|U)$/;
  var TAG_RE = /\[\[([^\][]+)\]([^\][]*)\]/g;
  var BRACKET_RE = /\[\[([^\][]+)\]|\[|\]/g;
  function parseTags(raw) {
    const names = raw.split(",").map((n) => n.trim());
    return names.every((n) => /^[\w-]+$/.test(n)) ? names : [];
  }
  function containerOf2(node) {
    let el = node.parentElement;
    while (el && INLINE2.test(el.tagName) && el.parentElement) el = el.parentElement;
    return el;
  }
  function textNodes(doc, container) {
    const out = [];
    const w = doc.createTreeWalker(container, 4);
    while (w.nextNode()) if (containerOf2(w.currentNode) === container) out.push(w.currentNode);
    return out;
  }
  function tagSpan(doc, tags2, ...content) {
    const span = doc.createElement("span");
    span.dataset.tag = tags2.join(" ");
    span.append(...content);
    return span;
  }
  function replaceInText(doc, node) {
    const text5 = node.nodeValue;
    const parts = [];
    let last = 0;
    [...text5.matchAll(TAG_RE)].forEach((m) => {
      const tags2 = parseTags(m[1]);
      if (!tags2.length) return;
      parts.push(text5.slice(last, m.index), tagSpan(doc, tags2, m[2]));
      last = m.index + m[0].length;
    });
    if (!last) return;
    parts.push(text5.slice(last));
    node.replaceWith(...parts.filter((p) => p !== ""));
  }
  function removeIfEmpty(node, container) {
    let cur = node;
    while (cur && cur !== container && !cur.textContent && !(cur.querySelector && cur.querySelector("br, img"))) {
      const parent = cur.parentNode;
      cur.remove();
      cur = parent;
    }
  }
  function wrapMultiNode(doc, container) {
    const open = [];
    let found;
    textNodes(doc, container).some((node) => [...node.nodeValue.matchAll(BRACKET_RE)].some((m) => {
      if (m[0] !== "]") {
        open.push({ node, m });
        return false;
      }
      const opener = open.pop();
      if (!opener || !opener.m[1] || opener.node === node) return false;
      const tags3 = parseTags(opener.m[1]);
      if (!tags3.length) return false;
      found = {
        openNode: opener.node,
        open: opener.m,
        closeNode: node,
        closeIndex: m.index,
        tags: tags3
      };
      return true;
    }));
    if (!found) return false;
    const {
      openNode,
      closeNode,
      closeIndex,
      tags: tags2
    } = found;
    const text5 = openNode.nodeValue;
    const range = doc.createRange();
    range.setStart(openNode, found.open.index + found.open[0].length);
    range.setEnd(closeNode, closeIndex);
    const span = tagSpan(doc, tags2, range.extractContents());
    range.insertNode(span);
    openNode.nodeValue = text5.slice(0, found.open.index);
    closeNode.nodeValue = closeNode.nodeValue.slice(1);
    removeIfEmpty(openNode, container);
    removeIfEmpty(closeNode, container);
    return true;
  }
  function tagsToSpans(doc, main) {
    const containers = /* @__PURE__ */ new Set();
    const w = doc.createTreeWalker(main, 4);
    while (w.nextNode()) if (w.currentNode.nodeValue.includes("[[")) containers.add(containerOf2(w.currentNode));
    containers.forEach((c) => {
      textNodes(doc, c).filter((n) => n.nodeValue.includes("[[")).forEach((n) => replaceInText(doc, n));
      while (wrapMultiNode(doc, c)) ;
    });
  }
  var tagsOf = (el) => (el.dataset.tag || "").split(" ").filter(Boolean);
  var norm = (t) => t.replace(/\s+/g, " ").trim();
  var spansIn = (el) => [...el.querySelectorAll("span[data-tag]")];
  function unwrap2(el) {
    el.replaceWith(...el.childNodes);
  }
  function rename2(doc, el, tag) {
    const out = doc.createElement(tag);
    out.append(...el.childNodes);
    el.replaceWith(out);
    return out;
  }
  function headlineSize(tags2) {
    const t = tags2.find((n) => /^headline-\d/.test(n));
    return t ? Number(t.slice(9).replace("-", ".")) : 0;
  }
  function lineInfo(el) {
    const spans = spansIn(el);
    const size = Math.max(0, ...spans.map((s) => headlineSize(tagsOf(s))));
    const serif = spans.some((s) => tagsOf(s).includes("serif"));
    const bold = !!el.querySelector("strong, b") && norm([...el.querySelectorAll("strong, b")].map((b) => b.textContent).join("")) === norm(el.textContent);
    return { size, serif, bold };
  }
  function wrapChildren(doc, node, tag) {
    const w = doc.createElement(tag);
    w.append(...node.childNodes);
    node.append(w);
    return w;
  }
  function gold(doc, span) {
    const inBold = span.closest("strong, b");
    const hasBold = span.querySelector("strong, b");
    if (!inBold && !hasBold) wrapChildren(doc, span, "strong");
    if (!span.closest("em, i")) {
      const em = doc.createElement("em");
      span.before(em);
      em.append(span);
    }
  }
  function serifInHeading(doc, span) {
    if (span.closest("strong, b, em, i")) return;
    const runs = [];
    let run = [];
    [...span.childNodes].forEach((n) => {
      const isGold = n.nodeType === 1 && (n.matches("em, i, strong, b") || !!n.querySelector("strong, b, em, i") || n.matches("span[data-tag]") && tagsOf(n).some((t) => t === "color-gold"));
      if (isGold) {
        if (run.length) runs.push(run);
        run = [];
      } else run.push(n);
    });
    if (run.length) runs.push(run);
    runs.forEach((r) => {
      if (!norm(r.map((n) => n.textContent).join(""))) return;
      const em = doc.createElement("em");
      r[0].before(em);
      em.append(...r);
    });
  }
  function sectionsOf(main) {
    const out = [];
    let cur = { nodes: [], meta: null };
    [...main.children].forEach((el) => {
      var _a;
      if (el.tagName === "HR") {
        out.push(cur);
        cur = { nodes: [], meta: null, hr: el };
        return;
      }
      const head = el.tagName === "TABLE" && norm(((_a = el.querySelector("tr")) == null ? void 0 : _a.textContent) || "");
      if (head && /^section metadata$/i.test(head)) cur.meta = el;
      else cur.nodes.push(el);
    });
    out.push(cur);
    return out;
  }
  function metaRow(meta, key) {
    if (!meta) return null;
    return [...meta.querySelectorAll("tr")].find((tr) => {
      var _a;
      return norm(((_a = tr.children[0]) == null ? void 0 : _a.textContent) || "").toLowerCase() === key;
    });
  }
  function styleOf(section) {
    const row = metaRow(section.meta, "style");
    return row ? row.children[1].textContent.split(",").map((s) => s.trim()).filter(Boolean) : [];
  }
  function setStyle(section, styles) {
    const row = metaRow(section.meta, "style");
    if (!row) return;
    if (styles.length) {
      row.children[1].textContent = styles.join(", ");
      return;
    }
    row.remove();
    if (section.meta.querySelectorAll("tr").length <= 1) {
      section.meta.remove();
      section.meta = null;
    }
  }
  function headlineLine(doc, el, ctx) {
    const { size, serif, bold } = lineInfo(el);
    let tag = "p";
    if (el.tagName === "H1") {
      tag = "h1";
      if (bold && !serif) ctx.title = true;
    } else if (size >= 4.75) tag = "h5";
    else if (size >= 3.75 && serif) tag = "h2";
    else if (size >= 2.75 && serif) tag = "h3";
    else if (size >= 2.25 && serif) tag = "h4";
    else if (size >= 1.75 && !serif) tag = "h2";
    else if (size >= 2.75) ctx.warn.push(`large headline line ${size}vw Futura: "${norm(el.textContent).slice(0, 40)}"`);
    const line = tag === el.tagName.toLowerCase() ? el : rename2(doc, el, tag);
    if ((tag === "h2" || tag === "h3") && serif) {
      spansIn(line).forEach((s) => unwrap2(s));
      if (!line.querySelector(":scope > em:only-child")) wrapChildren(doc, line, "em");
    }
    return line;
  }
  function addTheme(main, theme) {
    const themes = (main.getAttribute("data-semantic-theme") || "").split(",").map((t) => t.trim()).filter(Boolean);
    if (!themes.includes(theme)) themes.push(theme);
    main.setAttribute("data-semantic-theme", themes.join(", "));
  }
  function largeHeadlines(doc, main, warn) {
    sectionsOf(main).forEach((section) => {
      const styles = styleOf(section);
      const isBox = styles.includes("headline-box");
      if (styles.includes("h4-2-5") && !isBox) {
        addTheme(main, "thank-you-large");
        return;
      }
      const lines = section.nodes.filter((n) => /^(P|H[1-6])$/.test(n.tagName) && n.querySelector('span[data-tag^="headline-"], span[data-tag*=" headline-"]'));
      if (!isBox && lines.some((n) => n.tagName === "H1")) {
        addTheme(main, "large-headlines");
        return;
      }
      if (!lines.length || !isBox) return;
      const ctx = { title: false, warn };
      lines.forEach((n) => headlineLine(doc, n, ctx));
      addTheme(main, "large-headlines");
    });
  }
  var PAGE_THEMES = [
    [/\/care-settings\/asc\//i, "asc"],
    [/\/clinical\/clout(\.html)?$/i, "clout"]
  ];
  var PAGE_SPACERS = [
    [/\/care-settings\/asc\/build-your-asc(\.html)?$/i, [
      ["Phase 1", "spacer"]
      // above the phase boxes: 59px (49px on phones)
    ]]
  ];
  function pageSpacers(doc, main, url) {
    var _a;
    const list = ((_a = PAGE_SPACERS.find(([re]) => re.test(url))) == null ? void 0 : _a[1]) || [];
    list.forEach(([text5, style2]) => {
      var _a2;
      const textOf = (n) => n.tagName === "TABLE" ? norm([...n.querySelectorAll("tr")].slice(1).map((r) => r.textContent).join(" ")) : norm(n.textContent);
      const node = [...main.children].find((n) => textOf(n).startsWith(text5));
      if (!node) return;
      const meta = doc.createElement("table");
      const head = doc.createElement("tr");
      const th = doc.createElement("th");
      th.setAttribute("colspan", "2");
      th.textContent = "Section Metadata";
      head.append(th);
      const row = doc.createElement("tr");
      ["style", style2].forEach((v) => {
        const td = doc.createElement("td");
        td.textContent = v;
        row.append(td);
      });
      meta.append(head, row);
      if (((_a2 = node.previousElementSibling) == null ? void 0 : _a2.tagName) === "HR") node.before(meta, doc.createElement("hr"));
      else node.before(doc.createElement("hr"), meta, doc.createElement("hr"));
    });
  }
  function dominantSize(el) {
    var _a, _b;
    const by = /* @__PURE__ */ new Map();
    const w = el.ownerDocument.createTreeWalker(el, 4);
    while (w.nextNode()) {
      const n = w.currentNode;
      const len = norm(n.textContent).length;
      if (len) {
        let size = 0;
        for (let p = n.parentElement; p && p !== el.parentElement && !size; p = p.parentElement) {
          if ((_a = p.dataset) == null ? void 0 : _a.tag) size = Math.max(0, ...tagsOf(p).map((t) => /^headline-\d/.test(t) ? headlineSize([t]) : 0));
        }
        by.set(size, (by.get(size) || 0) + len);
      }
    }
    return ((_b = [...by.entries()].sort((a, b) => b[1] - a[1])[0]) == null ? void 0 : _b[0]) || 0;
  }
  function splitBySize(doc, p) {
    const brs = [...p.querySelectorAll("br")].filter((b) => {
      for (let el = b.parentElement; el !== p; el = el.parentElement) {
        if (!/^(SPAN|STRONG|B|EM|I)$/.test(el.tagName)) return false;
      }
      return true;
    });
    const br = brs.find((b) => {
      const r2 = doc.createRange();
      r2.setStart(p, 0);
      r2.setEndBefore(b);
      const head = doc.createElement("p");
      head.append(r2.cloneContents());
      const tail = doc.createElement("p");
      r2.setStartAfter(b);
      r2.setEnd(p, p.childNodes.length);
      tail.append(r2.cloneContents());
      return norm(head.textContent) && norm(tail.textContent) && dominantSize(head) !== dominantSize(tail);
    });
    if (!br) return [p];
    const r = doc.createRange();
    r.setStart(p, 0);
    r.setEndBefore(br);
    const first = doc.createElement("p");
    first.append(r.extractContents());
    br.remove();
    p.before(first);
    return [first, ...splitBySize(doc, p)];
  }
  function ascHeadlines(doc, main) {
    sectionsOf(main).forEach((section) => {
      const styles = styleOf(section);
      if (styles.includes("headline-box") || !styles.includes("full-bleed")) return;
      const lines = section.nodes.filter((n) => n.tagName === "P" && n.querySelector('span[data-tag^="headline-"], span[data-tag*=" headline-"]'));
      lines.flatMap((p) => splitBySize(doc, p)).forEach((p) => {
        var _a;
        const size = dominantSize(p);
        const serif = spansIn(p).some((s) => tagsOf(s).includes("serif"));
        let tag = "p";
        if (size >= 4.75) tag = "h5";
        else if (size >= 2.75) tag = "h3";
        else if (size >= 2.25) tag = "h4";
        else if (size >= 1.75) tag = "h2";
        if (tag === "p") return;
        const h = rename2(doc, p, tag);
        while (((_a = h.firstChild) == null ? void 0 : _a.nodeName) === "BR") h.firstChild.remove();
        if (tag === "h3" && serif) wrapChildren(doc, h, "em");
      });
    });
  }
  function wholeSize(el) {
    const spans = spansIn(el).filter((s2) => tagsOf(s2).some((t) => /^text-\d/.test(t)));
    const s = spans.find((sp) => norm(sp.textContent) === norm(el.textContent));
    return s ? tagsOf(s).find((t) => /^text-\d/.test(t)) : "";
  }
  function addVariant(table, variant) {
    const cell = table.querySelector("tr > th, tr > td");
    const name = norm(cell.textContent);
    const m = name.match(/^([^(]+?)\s*(?:\((.*)\))?$/);
    const opts = (m[2] || "").split(",").map((o) => o.trim()).filter(Boolean);
    if (!opts.includes(variant)) opts.push(variant);
    cell.textContent = `${m[1]} (${opts.join(", ")})`;
  }
  var blockName = (table) => {
    var _a;
    return norm(((_a = table.querySelector("tr")) == null ? void 0 : _a.textContent) || "").toLowerCase();
  };
  var blocksNamed = (main, re) => [...main.querySelectorAll("table")].filter((t) => re.test(blockName(t)));
  var tagSize = (t) => {
    const m = t.match(/^(headline|text)-(\d+)(?:-(\d+))?$/);
    return m ? Number(`${m[2]}.${m[3] || 0}`) : 0;
  };
  var lineSize = (el) => Math.max(0, ...spansIn(el).flatMap((s) => tagsOf(s).map(tagSize)));
  var hasTag = (el, re) => spansIn(el).some((s) => tagsOf(s).some((t) => re.test(t)));
  var fullyBold = (el) => !!norm(el.textContent) && norm([...el.querySelectorAll("strong, b")].map((b) => b.textContent).join("")) === norm(el.textContent);
  var linkLine = (el) => {
    const links = el.querySelectorAll("a");
    return links.length === 1 && !!norm(el.textContent) && norm(links[0].textContent) === norm(el.textContent);
  };
  function metaTableOf(doc, main, table) {
    const section = sectionsOf(main).find((s) => s.nodes.includes(table));
    if (!section) return null;
    if (section.meta) return section.meta;
    const meta = doc.createElement("table");
    const head = doc.createElement("tr");
    const th = doc.createElement("th");
    th.setAttribute("colspan", "2");
    th.textContent = "Section Metadata";
    head.append(th);
    meta.append(head);
    const last = section.nodes[section.nodes.length - 1];
    last.after(meta);
    section.meta = meta;
    return meta;
  }
  function setMetaRow(doc, meta, key, value) {
    const row = metaRow(meta, key.toLowerCase());
    if (row) {
      row.children[1].textContent = value;
      return;
    }
    const tr = doc.createElement("tr");
    [key, value].forEach((v) => {
      const td = doc.createElement("td");
      td.textContent = v;
      tr.append(td);
    });
    meta.append(tr);
  }
  function heroes(doc, main) {
    blocksNamed(main, /^hero corp\b/).forEach((table) => {
      var _a, _b, _c;
      const rows = [...table.querySelectorAll(":scope > tbody > tr, :scope > tr")];
      if (rows.length < 2) return;
      const isImage = (c) => {
        const a = c.querySelector("a");
        return !!a && norm(c.textContent) === norm(a.textContent) && /\/is\/image\//.test(a.getAttribute("href") || "");
      };
      const cells = rows.slice(1).map((r) => r.lastElementChild).filter((c) => c && norm(c.textContent) && !isImage(c));
      if (!cells.length) return;
      cells.forEach((c) => {
        if ([...c.children].some((n) => /^(P|H[1-6])$/.test(n.tagName))) return;
        const p = doc.createElement("p");
        p.append(...c.childNodes);
        c.append(p);
      });
      const lines = cells.flatMap((c) => [...c.children]).filter((n) => /^(P|H[1-6])$/.test(n.tagName) && norm(n.textContent));
      const sized = lines.filter((l) => hasTag(l, /^(headline|text)-\d/));
      const max = sized.length ? Math.max(...sized.map(lineSize)) : 0;
      const ownSize = (s) => Math.max(0, ...tagsOf(s).map(tagSize));
      sized.filter((l) => lineSize(l) >= max - 0.5).forEach((l) => {
        const spans = spansIn(l);
        const big = spans.findIndex((s) => ownSize(s) >= max - 0.5);
        const small = spans.find((s, i) => i > big && !spans[big].contains(s) && ownSize(s) && ownSize(s) < max - 0.5 && !spansIn(s).some((x) => ownSize(x) >= max - 0.5) && norm(s.textContent).split(" ").length >= 2);
        if (big < 0 || !small) return;
        const range = doc.createRange();
        range.setStartBefore(small);
        range.setEnd(l, l.childNodes.length);
        const rest = doc.createElement("p");
        rest.append(range.extractContents());
        if (norm(rest.textContent)) {
          l.after(rest);
          lines.splice(lines.indexOf(l) + 1, 0, rest);
        }
      });
      if (max >= 2) {
        const first = sized.findIndex((l) => lineSize(l) >= max - 0.5);
        const title = [];
        const big = (l) => lineSize(l) >= max - 0.5;
        for (let i = lines.indexOf(sized[first]); i < lines.length && big(lines[i]); i += 1) {
          title.push(lines[i]);
        }
        if (!title.length) title.push(sized[first]);
        const otherH1 = [...main.querySelectorAll("h1")].some((h) => !title.includes(h));
        const h1 = doc.createElement(otherH1 ? "h2" : "h1");
        title.forEach((l, i) => {
          if (i) h1.append(doc.createElement("br"));
          h1.append(...l.childNodes);
        });
        const fromHeading = /^H\d$/.test(title[0].tagName);
        title[0].replaceWith(h1);
        title.slice(1).forEach((l) => l.remove());
        while (h1.firstChild && (h1.firstChild.nodeName === "BR" || h1.firstChild.nodeType === 3 && !h1.firstChild.textContent.trim())) h1.firstChild.remove();
        while (h1.lastChild && (h1.lastChild.nodeName === "BR" || h1.lastChild.nodeType === 3 && !h1.lastChild.textContent.trim())) h1.lastChild.remove();
        const rendered = (n) => {
          let emSize = 0;
          for (let el = n.parentElement; el && el !== h1.parentElement; el = el.parentElement) {
            const list = tagsOf(el).filter((x) => tagSize(x)).reverse();
            for (let i = 0; i < list.length; i += 1) {
              if (/^headline-/.test(list[i])) return [(emSize || 1) * tagSize(list[i]), false];
              emSize = Math.max(emSize, tagSize(list[i]));
            }
          }
          return [emSize || 1, true];
        };
        const sizes = [];
        const w = doc.createTreeWalker(h1, 4);
        while (w.nextNode()) if (w.currentNode.nodeValue.trim()) sizes.push(rendered(w.currentNode));
        const [size, em] = sizes.reduce((a, b) => b[0] > a[0] ? b : a, [0, false]);
        const tagged = (n, tag) => {
          for (let el = n.parentElement; el && el !== h1.parentElement; el = el.parentElement) {
            if (tagsOf(el).includes(tag)) return true;
          }
          return false;
        };
        const goldSerif = [];
        const gw = doc.createTreeWalker(h1, 4);
        while (gw.nextNode()) {
          const n = gw.currentNode;
          if (n.nodeValue.trim() && tagged(n, "color-gold")) goldSerif.push(tagged(n, "serif"));
        }
        if (!em && size === 3.5 && goldSerif.length && goldSerif.every(Boolean)) addVariant(table, "serif-gold-title");
        else if (size >= 5 && !em) addVariant(table, "xlarge");
        else if (size >= 3 && (size < 3.5 || em && size === 3.5 && !fromHeading)) addVariant(table, "medium");
        else if (size >= 3) addVariant(table, "large");
      }
      const copy = cells.flatMap((c) => [...c.querySelectorAll(":scope > p")]).filter((p) => norm(p.textContent) && !(p.querySelector("a") && norm(p.textContent) === norm(p.querySelector("a").textContent)));
      const most = (test) => copy.length && copy.filter(test).length * 2 > copy.length;
      if (most((p) => wholeSize(p) === "text-1-25")) addVariant(table, "large-copy");
      else if (most((p) => wholeSize(p) === "text-1-5")) addVariant(table, "xlarge-copy");
      else if (most((p) => spansIn(p).some((sp) => tagsOf(sp).includes("headline-1-5") && norm(sp.textContent) === norm(p.textContent)))) addVariant(table, "headline-copy");
      if (most((p) => spansIn(p).some((s) => tagsOf(s).includes("serif") && norm(s.textContent) === norm(p.textContent)))) addVariant(table, "serif");
      const existing = (_a = sectionsOf(main).find((s) => s.nodes.includes(table))) == null ? void 0 : _a.meta;
      const box = norm(((_c = (_b = metaRow(existing, "text box")) == null ? void 0 : _b.children[1]) == null ? void 0 : _c.textContent) || "").toLowerCase();
      const count = (tag) => cells.flatMap(spansIn).filter((s) => tagsOf(s).includes(tag) && !s.parentElement.closest(`span[data-tag~="${tag}"]`)).reduce((n, s) => n + norm(s.textContent).replace(/\s/g, "").length, 0);
      const white = count("color-white");
      const gray = count("color-light-gray");
      const all = cells.reduce((n, c) => n + norm(c.textContent).replace(/\s/g, "").length, 0);
      let colour = "";
      if (gray) colour = "light-gray";
      else if (white * 2 >= all && !/purple|teal|blue/.test(box)) colour = "white";
      const meta = colour ? metaTableOf(doc, main, table) : null;
      if (meta) setMetaRow(doc, meta, "Text colour", colour);
    });
  }
  function columnsCells(doc, main) {
    blocksNamed(main, /^(columns|accordion|panel)\b/).forEach((table) => {
      const isColumns = /^columns\b/.test(blockName(table));
      const cells = [...table.querySelectorAll("td")].filter((td) => td.closest("table") === table);
      if (/^panel\b/.test(blockName(table))) {
        cells.forEach((td) => {
          if (!norm(td.textContent) || [...td.children].some((n) => /^(P|H[1-6]|UL|OL)$/.test(n.tagName))) return;
          const p = doc.createElement("p");
          p.append(...td.childNodes);
          td.append(p);
        });
        cells.flatMap((td) => [...td.querySelectorAll(":scope > p")]).forEach((p) => {
          if (wholeSize(p) !== "text-2-5") return;
          rename2(doc, p, "h2");
          addVariant(table, "large-titles");
        });
      }
      cells.forEach((td) => {
        const firstLine = td.querySelector(":scope > p");
        if (isColumns && firstLine && firstLine === td.firstElementChild && hasTag(firstLine, /^box-/)) {
          const gradient = hasTag(firstLine, /^box-.*-gradient$/);
          const h = rename2(doc, firstLine, gradient ? "h3" : "h2");
          spansIn(h).forEach(unwrap2);
          [...h.childNodes].forEach((n) => {
            if (n.nodeType === 3 && n.textContent.trim()) {
              const em = doc.createElement("em");
              n.before(em);
              em.append(n);
            }
          });
          while (h.lastChild && (h.lastChild.nodeName === "BR" || h.lastChild.nodeType === 3 && !h.lastChild.textContent.trim())) h.lastChild.remove();
          addVariant(table, gradient ? "phase-boxes" : "title-bars");
        }
      });
      const ps = cells.flatMap((td) => [...td.querySelectorAll("p")]);
      ps.forEach((p) => {
        if (!isColumns || !fullyBold(p) || linkLine(p)) return;
        const size = wholeSize(p);
        if (size === "text-2") {
          const h = rename2(doc, p, "h2");
          h.querySelectorAll("strong, b").forEach(unwrap2);
          addVariant(table, "large-titles");
        } else if (size === "text-2-5") {
          rename2(doc, p, "h2");
        } else if (!size && dominantSize(p) >= 4.75) {
          rename2(doc, p, "h2");
        }
      });
      if (isColumns) {
        const subtitle2 = cells.some((td) => [...td.querySelectorAll(":scope > p")].some((p) => {
          const prev = p.previousElementSibling;
          return wholeSize(p) === "text-1-25" && !fullyBold(p) && (prev == null ? void 0 : prev.tagName) === "P" && fullyBold(prev) && wholeSize(prev) === "text-1-5";
        }));
        if (subtitle2) addVariant(table, "large-subtitles");
        cells.forEach((td) => {
          if (td.querySelector("a, img, picture") || !norm(td.textContent)) return;
          const whole = spansIn(td).find((s) => tagsOf(s).includes("headline-1-5") && norm(s.textContent) === norm(td.textContent));
          if (!whole) return;
          if (![...td.children].some((n) => /^(P|H[1-6]|UL|OL)$/.test(n.tagName))) {
            const p = doc.createElement("p");
            p.append(...td.childNodes);
            td.append(p);
          }
          addVariant(table, "headline-copy");
        });
        const labelled = cells.some((td) => [...td.querySelectorAll("p")].some((p) => {
          const first = p.firstElementChild;
          return (first == null ? void 0 : first.matches("strong, b")) && !first.querySelector('span[data-tag~="body-font"]') && [...p.querySelectorAll('span[data-tag~="body-font"]')].some((s) => !first.contains(s) && (s.querySelector("strong, b") || s.closest("strong, b")));
        }));
        if (labelled) addVariant(table, "label-bold");
        const grey = cells.some((td) => [...td.querySelectorAll("p, h2, h3, h4")].some((p) => fullyBold(p) && spansIn(p).some((s) => tagsOf(s).includes("color-grey") && norm(s.textContent) === norm(p.textContent))));
        if (grey) addVariant(table, "gray-titles");
        if (table.querySelector("a[data-blank-before]")) addVariant(table, "button-gap");
      }
      const imageLink = (p) => {
        const a = (p == null ? void 0 : p.tagName) === "P" && p.querySelector("a");
        return !!a && norm(p.textContent) === norm(a.textContent) && /\/is\/image\//.test(a.getAttribute("href") || "");
      };
      if (isColumns && cells.some((td) => [...td.querySelectorAll(":scope > p")].some((p) => imageLink(p.previousElementSibling) && fullyBold(p) && !hasTag(p, /^(text-|headline-|color-gold$)/)))) {
        addVariant(table, "product-names");
      }
      if (isColumns && spansIn(table).some((s) => tagsOf(s).includes("body-font") && (s.closest("strong, b") || s.querySelector("strong, b")))) {
        addVariant(table, "plain-bold");
      }
      const copy = [...table.querySelectorAll("td p, td li")].filter((p) => norm(p.textContent) && !fullyBold(p));
      const sizeShare = (tag) => copy.filter((p) => wholeSize(p) === tag).length;
      if (copy.length && sizeShare("text-1-25") * 2 > copy.length) addVariant(table, "large-copy");
      else if (isColumns && copy.length && sizeShare("text-1-5") * 2 > copy.length) addVariant(table, "xlarge-copy");
    });
  }
  function splitTitleLines(doc, main) {
    blocksNamed(main, /^columns\b/).forEach((t) => t.querySelectorAll("td").forEach((td) => {
      if (td.closest("table") !== t || !norm(td.textContent) || td.querySelector("a, img, picture") || [...td.children].some((n) => /^(P|H[1-6]|UL|OL|DIV|TABLE)$/.test(n.tagName))) return;
      const p = doc.createElement("p");
      p.append(...td.childNodes);
      td.append(p);
    }));
    main.querySelectorAll("td p, :scope > p").forEach((p) => {
      const br = [...p.querySelectorAll("br")].find((b) => {
        for (let el = b.parentElement; el !== p; el = el.parentElement) {
          if (!/^(SPAN|STRONG|B|EM|I)$/.test(el.tagName)) return false;
        }
        return true;
      });
      if (!br) return;
      const range = doc.createRange();
      range.setStart(p, 0);
      range.setEndBefore(br);
      const holder = doc.createElement("p");
      holder.append(range.cloneContents());
      if (!norm(holder.textContent)) return;
      const sizes = p.closest("td") ? /^(text-(1-25|1-5|1-75|2|2-5)|headline-([5-9]|5-5))$/ : /^text-1-(5|75)$/;
      const size = spansIn(holder).filter((s) => tagsOf(s).some((t) => sizes.test(t))).find((s) => norm(s.textContent) === norm(holder.textContent));
      if (!size || !fullyBold(holder)) return;
      const first = doc.createElement("p");
      first.append(range.extractContents());
      br.remove();
      p.before(first);
    });
  }
  function pageCopy(main) {
    const own = [...main.children].flatMap((el) => /^(P|UL|OL)$/.test(el.tagName) ? [el] : []).flatMap((el) => el.tagName === "P" ? [el] : [...el.querySelectorAll("li")]).filter((p) => norm(p.textContent) && !fullyBold(p));
    if (own.length && own.filter((p) => wholeSize(p) === "text-1-25").length * 2 > own.length) addTheme(main, "large-copy");
  }
  function sizeLines(doc, main) {
    main.querySelectorAll("p").forEach((p) => {
      const block = p.closest("table");
      if (block && /^hero corp\b/.test(blockName(block))) return;
      const size = wholeSize(p);
      if (!size) return;
      const bold = norm([...p.querySelectorAll("strong, b")].map((b) => b.textContent).join("")) === norm(p.textContent);
      if (!bold || linkLine(p)) return;
      if (size === "text-1-5") rename2(doc, p, "h3");
      else if (size === "text-1-25") rename2(doc, p, "h4");
      else if (size === "text-1-75") {
        const goldPart = !!p.querySelector('span[data-tag~="color-gold"]');
        const h2 = rename2(doc, p, "h2");
        if (!goldPart) h2.querySelectorAll("strong, b").forEach(unwrap2);
      }
    });
  }
  function displayLines(doc, main) {
    sectionsOf(main).forEach((section) => {
      if (!styleOf(section).includes("p-2-5")) return;
      section.nodes.filter((n) => n.tagName === "TABLE").forEach((t) => {
        t.querySelectorAll("td p").forEach((p) => {
          if (p.querySelector('span[data-tag~="color-gold"]')) rename2(doc, p, "h2");
        });
      });
    });
  }
  function variantsOf(table) {
    var _a;
    const m = norm(((_a = table.querySelector("tr")) == null ? void 0 : _a.textContent) || "").match(/^([^(]+?)\s*(?:\((.*)\))?$/);
    return { name: m[1], list: (m[2] || "").split(",").map((o) => o.trim()).filter(Boolean) };
  }
  function setVariants(table, name, list) {
    const cell = table.querySelector("tr").firstElementChild;
    cell.textContent = list.length ? `${name} (${list.join(", ")})` : name;
  }
  function heroVariants(doc, main) {
    blocksNamed(main, /^hero corp\b/).forEach((table) => {
      const section = sectionsOf(main).find((s) => s.nodes.includes(table));
      const meta = section == null ? void 0 : section.meta;
      if (!meta) return;
      const read = (key) => {
        var _a;
        const row = metaRow(meta, key);
        if (!row) return "";
        const value = norm(((_a = row.children[1]) == null ? void 0 : _a.textContent) || "");
        row.remove();
        return value;
      };
      const { name, list } = variantsOf(table);
      const banner = list.includes("banner");
      const [top, left, right] = read("text position").split(",").map((v) => parseFloat(v));
      const width = parseFloat(read("text width"));
      const phones = read("text on phones").toLowerCase();
      const imageRow = (tr) => {
        const a = tr.querySelector("a");
        return !!a && /\/is\/image\//.test(a.getAttribute("href") || "") && norm(tr.textContent) === norm(a.textContent);
      };
      const over = !phones && [...table.querySelectorAll("tr")].slice(1).filter(imageRow).length >= 2;
      const phoneColour = read("text colour on phones").toLowerCase().replace(/[\s_]+/g, "-");
      const colour = read("text colour").toLowerCase();
      const box = read("text box").toLowerCase().replace(/\s+/g, "-");
      let placement = "";
      if (!Number.isNaN(left) && left >= 40) placement = "right";
      else if (!banner && !Number.isNaN(top)) {
        if (top >= 45) placement = "bottom-left";
        else if (right <= 15) placement = "wide";
        else if (top <= 12 || right <= 52) placement = "top-left";
        else placement = "left";
      }
      if (placement) list.push(over && ["top-left", "left"].includes(placement) ? `${placement}-over` : placement);
      if (banner && placement !== "right" && !Number.isNaN(width) && width <= 50) list.push("half-text");
      setVariants(table, name, list);
      const styles = [
        colour && `${colour}-text`,
        box && `box-${box}`,
        phoneColour === "dark-gray" && "phone-dark-gray-text"
      ].filter(Boolean);
      if (styles.length) {
        const row = metaRow(meta, "style");
        const now = row ? row.children[1].textContent.split(",").map((s) => s.trim()).filter(Boolean) : [];
        setMetaRow(doc, meta, "style", [...now, ...styles].join(", "));
      }
      if (meta.querySelectorAll("tr").length <= 1) meta.remove();
    });
  }
  var BUNDLES = [
    [["large-copy", "serif"], "large-serif-copy"],
    [["xlarge-copy", "serif"], "xlarge-serif-copy"],
    [["headline-copy", "serif"], "headline-serif-copy"],
    [["gray-last", "large-subtitles", "plain-bold"], "faculty"],
    [["label-bold", "plain-bold"], "chapter-labels"],
    [["gray-all", "plain-bold"], "gray-cards"]
  ];
  function bundleVariants(main, warn) {
    [...main.querySelectorAll("table")].forEach((table) => {
      var _a;
      const head = norm(((_a = table.querySelector("tr")) == null ? void 0 : _a.textContent) || "");
      if (!/^[a-z][a-z -]*\([^()]*\)$/i.test(head) || /^(section )?metadata\b/i.test(head)) return;
      const { name, list: raw } = variantsOf(table);
      const list = raw.map((v) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""));
      let out = [...list];
      BUNDLES.forEach(([parts, bundle]) => {
        if (!parts.every((p) => out.includes(p))) return;
        const at = out.indexOf(parts[0]);
        out = out.filter((v) => !parts.includes(v));
        out.splice(Math.min(at, out.length), 0, bundle);
      });
      if (out.join() !== list.join()) setVariants(table, name, out);
      if (out.length > 3) warn.push(`more than 3 variants: ${name} (${out.join(", ")})`);
    });
  }
  var GOLD_BOX = /^panel\b.*\bgold(-gradient)?\b|^columns\b.*\bgold-lead\b/;
  function whiteOnGold(doc, main) {
    blocksNamed(main, GOLD_BOX).forEach((table) => {
      const nodes = [];
      const w = doc.createTreeWalker(table, 4);
      while (w.nextNode()) if (w.currentNode.nodeValue.trim()) nodes.push(w.currentNode);
      nodes.forEach((n) => {
        let el = n.parentElement;
        while (el && el !== table && !tagsOf(el).some((t) => /^color-(white|black)$/.test(t))) {
          el = el.parentElement;
        }
        if (!el || el === table || !tagsOf(el).includes("color-white")) return;
        const span = tagSpan(doc, ["color-gold"]);
        n.before(span);
        span.append(n);
      });
    });
  }
  function finishSpans(doc, main, warn) {
    spansIn(main).reverse().forEach((span) => {
      const tags2 = tagsOf(span);
      if (tags2.includes("color-gold")) gold(doc, span);
      if (tags2.includes("serif") && span.closest("h1, h2, h3, h4, h5, h6")) serifInHeading(doc, span);
      const known = tags2.every((t) => /^(color-|text-|headline-|serif$|body-font$|box-)/.test(t));
      if (!known) warn.push(`unmapped tag ${tags2.join(",")}: "${norm(span.textContent).slice(0, 40)}"`);
    });
    spansIn(main).forEach(unwrap2);
  }
  function tidyEmphasis(doc, main) {
    const moveEdge = (el, first) => {
      var _a;
      for (; ; ) {
        const n = first ? el.firstChild : el.lastChild;
        if (!n) return;
        const put = (node) => first ? el.before(node) : el.after(node);
        if (n.nodeType === 1 && n.tagName === "BR") {
          put(n);
        } else if (n.nodeType === 3 && !n.textContent) {
          n.remove();
        } else if (n.nodeType === 3) {
          const t = n.textContent;
          const ws = (_a = first ? t.match(/^\s+/) : t.match(/\s+$/)) == null ? void 0 : _a[0];
          if (!ws) return;
          if (ws.length === t.length) {
            n.textContent = " ";
            put(n);
          } else {
            n.textContent = first ? t.slice(ws.length) : t.slice(0, -ws.length);
            put(doc.createTextNode(" "));
            return;
          }
        } else {
          return;
        }
      }
    };
    const splitAtBreaks = (el) => {
      if (![...el.childNodes].some((n) => n.nodeName === "BR")) return;
      const parts = [[]];
      [...el.childNodes].forEach((n) => n.nodeName === "BR" ? parts.push(n, []) : parts[parts.length - 1].push(n));
      const out = parts.flatMap((p) => {
        if (!Array.isArray(p)) return [p];
        if (!p.some((n) => n.textContent.trim() || n.nodeType === 1 && n.querySelector("img, picture"))) return p;
        const piece = el.cloneNode(false);
        piece.append(...p);
        return [piece];
      });
      el.replaceWith(...out);
      out.filter((n) => n.nodeType === 1 && n.nodeName === el.nodeName).forEach((n) => {
        moveEdge(n, true);
        moveEdge(n, false);
      });
    };
    [...main.querySelectorAll("strong, b, em, i, u")].reverse().forEach((el) => {
      moveEdge(el, true);
      moveEdge(el, false);
      if (!el.textContent.trim() && !el.querySelector("img, picture")) {
        unwrap2(el);
        return;
      }
      splitAtBreaks(el);
    });
    main.querySelectorAll("strong, b, em, i, u").forEach((el) => {
      const next = el.nextSibling;
      const prev = el.previousSibling;
      if ((next == null ? void 0 : next.nodeType) === 3) next.textContent = next.textContent.replace(/^\u00a0+/, " ");
      if ((prev == null ? void 0 : prev.nodeType) === 3) prev.textContent = prev.textContent.replace(/\u00a0+$/, " ");
    });
  }
  var BLOCK_VARIANT = { "p-1-25": "large-copy", "p-1-5": "xlarge-copy", serif: "serif" };
  var VARIANT_BLOCKS = /^(columns|accordion|panel)\b/i;
  var SECTION_SIZE_HEADING = {
    "p-2-5": "h2",
    "p-1-75": "h2",
    "p-1-5": "h3",
    "p-1-25": "h4"
  };
  function serifHeadings2(doc, section) {
    section.nodes.filter((n) => /^H[1-6]$/.test(n.tagName)).forEach((h) => {
      if (h.querySelector(":scope > em:only-child") || norm(h.textContent) === norm([...h.querySelectorAll("strong")].map((s) => s.textContent).join(""))) return;
      const span = doc.createElement("span");
      span.append(...h.childNodes);
      h.append(span);
      serifInHeading(doc, span);
      unwrap2(span);
    });
  }
  function italicPlainWords(doc, h) {
    [...h.childNodes].forEach((n) => {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const em = doc.createElement("em");
      n.before(em);
      em.append(n);
    });
  }
  function dropTypographyStyles(doc, main, warn, group = "") {
    let prevEmptied = false;
    sectionsOf(main).forEach((section) => {
      const styles = styleOf(section);
      const typo = styles.filter((s) => TYPO_STYLES.has(s));
      if (!typo.length) {
        prevEmptied = false;
        return;
      }
      const emptied = typo.length === styles.length;
      if (emptied && prevEmptied && section.hr) section.hr.remove();
      prevEmptied = emptied;
      if (typo.includes("h-serif") || typo.includes("h2-1-5")) serifHeadings2(doc, section);
      const level = SECTION_SIZE_HEADING[typo.find((s) => SECTION_SIZE_HEADING[s])];
      if (level) {
        section.nodes.forEach((n, i) => {
          if (n.tagName !== "P" || !norm(n.textContent)) return;
          const bold = norm([...n.querySelectorAll("strong, b")].map((b) => b.textContent).join(""));
          if (bold !== norm(n.textContent) || linkLine(n)) return;
          const h = rename2(doc, n, level);
          if (level === "h2" && !typo.includes("p-2-5")) h.querySelectorAll("strong, b").forEach(unwrap2);
          section.nodes[i] = h;
        });
      }
      if (typo.includes("p-1-75")) {
        section.nodes.filter((n) => {
          var _a;
          return n.tagName === "TABLE" && /^columns\b/i.test(norm(((_a = n.querySelector("tr")) == null ? void 0 : _a.textContent) || ""));
        }).forEach((t) => t.querySelectorAll("td > p").forEach((p) => {
          const bold = norm([...p.querySelectorAll("strong, b")].map((b) => b.textContent).join(""));
          if (!norm(p.textContent) || bold !== norm(p.textContent) || linkLine(p)) return;
          const h = rename2(doc, p, "h2");
          if (!h.querySelector("em, i")) h.querySelectorAll("strong, b").forEach(unwrap2);
        }));
      }
      if (group === "asc" && typo.includes("serif") && (typo.includes("p-3-5") || typo.includes("p-2-5"))) {
        section.nodes.forEach((n, i) => {
          if (n.tagName !== "P" || !norm(n.textContent)) return;
          const bold = norm([...n.querySelectorAll("strong, b")].map((b) => b.textContent).join(""));
          if (bold === norm(n.textContent)) return;
          const h = rename2(doc, n, typo.includes("p-3-5") ? "h2" : "h3");
          italicPlainWords(doc, h);
          section.nodes[i] = h;
        });
      }
      const blocks2 = section.nodes.filter((n) => {
        var _a;
        return n.tagName === "TABLE" && VARIANT_BLOCKS.test(norm(((_a = n.querySelector("tr")) == null ? void 0 : _a.textContent) || ""));
      });
      typo.forEach((s) => {
        const variant = BLOCK_VARIANT[s];
        if (!variant) return;
        blocks2.filter((b) => !/large-headline/.test(b.querySelector("tr").textContent)).forEach((b) => addVariant(b, variant));
        const copy = section.nodes.filter((n) => /^(P|UL|OL)$/.test(n.tagName) && norm(n.textContent));
        if (copy.length && s === "p-1-25") addTheme(main, "large-copy");
        else if (copy.length && s === "p-1-5") addTheme(main, "xlarge-copy");
        else if (copy.length) warn.push(`${s} on default content: "${norm(copy[0].textContent).slice(0, 40)}"`);
      });
      setStyle(section, styles.filter((s) => !TYPO_STYLES.has(s)));
    });
  }
  function semanticMarkup(main, doc, url = "") {
    var _a;
    const warn = [];
    const group = ((_a = PAGE_THEMES.find(([re]) => re.test(url))) == null ? void 0 : _a[1]) || "";
    if (group) addTheme(main, group);
    tagsToSpans(doc, main);
    blocksNamed(main, /^columns\b/).filter((t) => !/large-headline/.test(blockName(t))).forEach((t) => {
      t.querySelectorAll("td h2").forEach((h) => {
        const kids = [...h.childNodes].filter((n) => n.nodeType !== 3 || n.textContent.trim());
        const plain = kids.some((n) => n.nodeType === 3);
        const onlyBold = kids.every((n) => n.nodeType === 3 || n.nodeName === "STRONG" || n.nodeName === "B" || n.nodeName === "SPAN" && !n.querySelector("em, i") && !tagsOf(n).includes("color-gold"));
        if (plain && onlyBold && h.querySelector("strong, b")) italicPlainWords(doc, h);
      });
    });
    if (group === "asc") ascHeadlines(doc, main, warn);
    largeHeadlines(doc, main, warn);
    heroes(doc, main);
    splitTitleLines(doc, main);
    columnsCells(doc, main);
    pageCopy(main);
    sizeLines(doc, main);
    displayLines(doc, main);
    whiteOnGold(doc, main);
    finishSpans(doc, main, warn);
    dropTypographyStyles(doc, main, warn, group);
    pageSpacers(doc, main, url);
    main.querySelectorAll("[data-blank-before]").forEach((a) => a.removeAttribute("data-blank-before"));
    tidyEmphasis(doc, main);
    heroVariants(doc, main);
    bundleVariants(main, warn);
    const left = main.textContent.match(/\[\[[^\]]*\]/g);
    if (left) warn.push(`bracket text left: ${left.slice(0, 5).join(" ")}`);
    return warn;
  }
  function transform5(hookName, element, payload) {
    var _a;
    if (hookName !== "afterTransform") return;
    const url = ((_a = payload.params) == null ? void 0 : _a.originalURL) || payload.url || "";
    const warn = semanticMarkup(element, payload.document, url);
    if (warn.length) element.setAttribute("data-semantic-warn", warn.join(" | "));
  }

  // tools/importer/transformers/corp-page-corrections.js
  var txt = (el) => (el ? el.textContent : "").replace(/[\s ]+/g, " ").trim();
  var isBlank = (n) => n && n.nodeType === 3 && !n.textContent.trim();
  function nextOf(n) {
    let x = n && n.nextSibling;
    while (isBlank(x)) x = x.nextSibling;
    return x;
  }
  function prevOf(n) {
    let x = n && n.previousSibling;
    while (isBlank(x)) x = x.previousSibling;
    return x;
  }
  var find = (main, sel, start) => [...main.querySelectorAll(sel)].find((el) => txt(el).startsWith(start));
  function topOf(main, el) {
    let node = el;
    while (node && node.parentElement !== main) node = node.parentElement;
    return node;
  }
  function sectionOf(main, el) {
    const kids = [...main.children];
    const i = kids.indexOf(topOf(main, el));
    if (i < 0) return [];
    let s = i;
    while (s > 0 && kids[s - 1].tagName !== "HR") s -= 1;
    let e = i;
    while (e < kids.length - 1 && kids[e + 1].tagName !== "HR") e += 1;
    return kids.slice(s, e + 1);
  }
  var isSectionMetadata = (el) => el && el.tagName === "TABLE" && txt(el.querySelector("th, td")).toLowerCase() === "section metadata";
  function style(main, doc, el, value) {
    if (!el) return;
    const section = sectionOf(main, el);
    const table = section.find(isSectionMetadata);
    if (!value) {
      if (table) table.remove();
      return;
    }
    if (table) {
      const row = [...table.querySelectorAll("tr")].find((tr) => txt(tr.cells[0]).toLowerCase() === "style");
      if (row) {
        row.cells[1].textContent = value;
        return;
      }
      table.remove();
    }
    section[section.length - 1].after(WebImporter.Blocks.createBlock(doc, { name: "Section Metadata", cells: { style: value } }));
  }
  function breakBefore(main, doc, el, value) {
    var _a;
    if (!el) return;
    const top = topOf(main, el);
    if (((_a = top.previousElementSibling) == null ? void 0 : _a.tagName) === "HR") {
      style(main, doc, el, value);
      return;
    }
    const table = sectionOf(main, el).find(isSectionMetadata);
    const hr = doc.createElement("hr");
    top.before(hr);
    if (table) hr.before(table);
    if (value) style(main, doc, el, value);
  }
  function breakAfter(main, doc, el, { keepStyle = false } = {}) {
    var _a;
    if (!el) return;
    const top = topOf(main, el);
    if (((_a = top.nextElementSibling) == null ? void 0 : _a.tagName) === "HR") return;
    const table = sectionOf(main, el).find(isSectionMetadata);
    const hr = doc.createElement("hr");
    top.after(hr);
    if (keepStyle && table) hr.before(table);
  }
  function mergeWithPrevious(main, el) {
    if (!el) return;
    const section = sectionOf(main, el);
    const hr = section[0].previousElementSibling;
    if (!hr || hr.tagName !== "HR") return;
    section.filter(isSectionMetadata).forEach((t) => t.remove());
    const before = hr.previousElementSibling;
    hr.remove();
    const rest = sectionOf(main, section.find((n) => n.isConnected) || before);
    if (isSectionMetadata(before)) rest[rest.length - 1].after(before);
  }
  function retag(main, doc, el, tag) {
    if (!el || el.tagName.toLowerCase() === tag) return el;
    const out = doc.createElement(tag);
    out.append(...el.childNodes);
    el.replaceWith(out);
    return out;
  }
  function subtitle(main, doc, el, { em = false, split = true } = {}) {
    const h3 = retag(main, doc, el, "h3");
    if (!h3) return;
    if (em && !h3.querySelector("em")) {
      const i = doc.createElement("em");
      i.append(...h3.childNodes);
      h3.append(i);
    }
    if (split) breakAfter(main, doc, h3);
  }
  function joinLabel(main, doc, label) {
    [...main.querySelectorAll("p")].filter((p) => txt(p) === label && txt(p.querySelector("strong")) === label).forEach((p) => {
      const next = p.nextElementSibling;
      if (!next || next.tagName !== "P") return;
      p.append(doc.createElement("br"), ...next.childNodes);
      next.remove();
    });
  }
  function joinParagraph(doc, p, breaks = 2) {
    const prev = p && p.previousElementSibling;
    if (!prev || prev.tagName !== "P") return;
    for (let i = 0; i < breaks; i += 1) prev.append(doc.createElement("br"));
    prev.append(...p.childNodes);
    p.remove();
  }
  function boldAll(main, doc, el) {
    if (!el || el.children.length === 1 && el.firstElementChild.tagName === "STRONG" && txt(el) === txt(el.firstElementChild)) return;
    const b = doc.createElement("strong");
    b.append(...el.childNodes);
    el.append(b);
  }
  function boldPerLine(strong, doc) {
    if (!strong || !strong.querySelector("br")) return;
    const parts = [[]];
    [...strong.childNodes].forEach((n) => n.nodeName === "BR" ? parts.push([]) : parts[parts.length - 1].push(n));
    const out = [];
    parts.forEach((nodes, i) => {
      if (i) out.push(doc.createElement("br"));
      const b = doc.createElement("strong");
      b.append(...nodes);
      out.push(b);
    });
    strong.replaceWith(...out);
  }
  function brBeforeLabel(p) {
    var _a;
    const b = p && p.querySelector("strong");
    if (b && ((_a = b.firstChild) == null ? void 0 : _a.nodeName) === "BR") b.before(b.firstChild);
  }
  function newTab2(main, hrefs) {
    hrefs.forEach((h) => main.querySelectorAll(`a[href="${h}"]`).forEach((a) => a.setAttribute("href", `${h}#_blank`)));
  }
  function newTabExternal(main) {
    main.querySelectorAll('a[href^="http"]').forEach((a) => {
      const href = a.getAttribute("href");
      if (href.endsWith("#_blank")) return;
      let host = "";
      try {
        host = new URL(href).hostname.toLowerCase();
      } catch (e) {
        return;
      }
      if (["www.stryker.com", "stryker.com"].includes(host) || /\.aem\.(page|live)$/.test(host)) return;
      a.setAttribute("href", `${href}#_blank`);
    });
  }
  function noTheme(main) {
    main.setAttribute("data-meta-theme", "");
  }
  function dropTextTag(main, doc, name) {
    const open = `[[${name}]`;
    main.querySelectorAll("p").forEach((p) => {
      if (!txt(p).startsWith(open) || !txt(p).endsWith("]")) return;
      const walker = doc.createTreeWalker(
        p,
        4
        /* NodeFilter.SHOW_TEXT */
      );
      const texts = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n);
      const first = texts.find((t) => t.textContent.includes(open));
      if (first) first.textContent = first.textContent.replace(open, "");
      const last = [...texts].reverse().find((t) => t.textContent.trim());
      if (last && last.textContent.trim().endsWith("]")) last.textContent = last.textContent.replace(/\]\s*$/, "");
    });
  }
  function underlineLinks(el, doc) {
    if (!el) return;
    el.querySelectorAll("a").forEach((a) => {
      if (a.querySelector("u")) return;
      const u = doc.createElement("u");
      u.append(...a.childNodes);
      a.append(u);
    });
  }
  function unwrapSubSup(main) {
    main.querySelectorAll("sub").forEach((sub) => {
      const sup = sub.children.length === 1 && sub.firstElementChild.tagName === "SUP" ? sub.firstElementChild : null;
      if (!sup || /^[\s\d,*†‡-]*$/.test(sup.textContent)) return;
      sub.replaceWith(...sup.childNodes);
    });
  }
  function joinLines(main, doc, label, count) {
    const p = [...main.querySelectorAll("p")].find((el) => txt(el) === label);
    if (!p || p.querySelector("br")) return;
    if (!p.querySelector("strong")) boldAll(main, doc, p);
    for (let i = 0; i < count; i += 1) {
      const next = p.nextElementSibling;
      if (!next || next.tagName !== "P") break;
      p.append(doc.createElement("br"), ...next.childNodes);
      next.remove();
    }
  }
  function superscript(main, doc) {
    const walker = doc.createTreeWalker(
      main,
      4
      /* NodeFilter.SHOW_TEXT */
    );
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (/[™®]/.test(n.textContent) && !n.parentElement.closest("sup, script, style")) nodes.push(n);
    }
    nodes.forEach((n) => {
      const out = n.textContent.split(/([™®])/).filter(Boolean).map((part) => {
        if (!/^[™®]$/.test(part)) return doc.createTextNode(part);
        const sup = doc.createElement("sup");
        sup.textContent = part;
        return sup;
      });
      n.replaceWith(...out);
    });
  }
  function dropLeadingSpacer(main) {
    const first = main.firstElementChild;
    if (!isSectionMetadata(first) || txt(first).toLowerCase().indexOf("spacer") < 0) return;
    const hr = first.nextElementSibling;
    first.remove();
    if (hr && hr.tagName === "HR") hr.remove();
  }
  function splitAtFirstBreak(doc, p) {
    const br = p && p.querySelector(":scope > br");
    if (!br) return;
    const rest = doc.createElement("p");
    while (br.nextSibling) rest.append(br.nextSibling);
    br.remove();
    p.after(rest);
  }
  function spacerBefore(main, doc, el, value) {
    var _a;
    if (!el) return;
    const first = sectionOf(main, el)[0];
    const prevHr = first.previousElementSibling;
    if (prevHr && prevHr.tagName === "HR" && isSectionMetadata(prevHr.previousElementSibling) && ((_a = prevHr.previousElementSibling.previousElementSibling) == null ? void 0 : _a.tagName) === "HR" && txt(prevHr.previousElementSibling).toLowerCase().includes(value.split(",")[0])) return;
    const table = WebImporter.Blocks.createBlock(doc, { name: "Section Metadata", cells: { style: value } });
    if (prevHr && prevHr.tagName === "HR") prevHr.after(table, doc.createElement("hr"));
    else first.before(table, doc.createElement("hr"));
  }
  function dropSpacerAfter(main, el) {
    if (!el) return;
    const section = sectionOf(main, el);
    const hr = section[section.length - 1].nextElementSibling;
    const table = hr && hr.nextElementSibling;
    if (!hr || hr.tagName !== "HR" || !isSectionMetadata(table) || !txt(table).toLowerCase().includes("spacer")) return;
    const after = table.nextElementSibling;
    if (after && after.tagName !== "HR") return;
    hr.remove();
    table.remove();
  }
  var blockTable = (main, name) => [...main.querySelectorAll("table")].find((t) => txt(t.querySelector("th, td")).toLowerCase().startsWith(name.toLowerCase()));
  function blockSectionAfter(main, doc, el, name, cells) {
    if (!el) return;
    const section = sectionOf(main, el);
    const last = section[section.length - 1];
    const table = WebImporter.Blocks.createBlock(doc, { name, cells });
    last.after(doc.createElement("hr"), table);
  }
  function socialShareAfter(main, doc, el) {
    if (blockTable(main, "social share corp")) return;
    blockSectionAfter(main, doc, el, "Social Share Corp", [[":facebook:"], [":linkedin:"], [":email:"], [":copy-link:"]]);
  }
  function underlineBold(main, doc, labels) {
    main.querySelectorAll("strong").forEach((b) => {
      if (b.querySelector("u") || !labels.some((l) => txt(b).startsWith(l))) return;
      const u = doc.createElement("u");
      u.append(...b.childNodes);
      b.append(u);
    });
  }
  function dropEmptyLastCells(main, name) {
    [...main.querySelectorAll("table")].filter((t) => txt(t.querySelector("th, td")).toLowerCase().startsWith(name)).forEach((t) => {
      [...t.querySelectorAll("tr")].slice(1).forEach((tr) => {
        const last = tr.cells[tr.cells.length - 1];
        if (tr.cells.length > 2 && last && !txt(last) && !last.querySelector("img, picture, a")) last.remove();
      });
    });
  }
  function stripListNumbers(main, el) {
    if (!el) return;
    const doc = main.ownerDocument;
    sectionOf(main, el).forEach((node) => {
      var _a;
      return (_a = node.querySelectorAll) == null ? void 0 : _a.call(node, "ol > li").forEach((li) => {
        [...li.querySelectorAll(":scope > br")].reverse().forEach((br) => {
          const next = br.nextSibling;
          if (!next || next.nodeType !== 3 || !/^\s*\d+\.\s/.test(next.textContent)) return;
          const item = doc.createElement("li");
          while (br.nextSibling) item.append(br.nextSibling);
          br.remove();
          li.after(item);
        });
      });
    });
    sectionOf(main, el).forEach((node) => {
      var _a;
      return (_a = node.querySelectorAll) == null ? void 0 : _a.call(node, "ol > li").forEach((li) => {
        const t = li.firstChild;
        if (t && t.nodeType === 3) t.textContent = t.textContent.replace(/^\s*\d+\.\s*/, "");
      });
    });
  }
  var BODY_L_REPLACES = ["p-1", "p-1-25", "p-1-5", "p-1-75", "p-2", "p-2-5", "h2-0-8", "h2-1-25", "h2-1-5", "h3-0-8", "h3-1-25", "h3-1-5", "h4-1-25", "join"];
  function bodyLRepresentative(main, doc) {
    main.setAttribute("data-meta-theme", "body-l");
    main.querySelectorAll("h2").forEach((h2) => {
      const h3 = doc.createElement("h3");
      const b = doc.createElement("strong");
      b.append(...h2.childNodes);
      b.querySelectorAll("em, strong").forEach((el) => el.replaceWith(...el.childNodes));
      h3.append(b);
      h2.replaceWith(h3);
    });
    [...main.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => {
      const row = [...t.querySelectorAll("tr")].find((tr) => txt(tr.cells[0]).toLowerCase() === "style");
      if (!row) return;
      const rest = txt(row.cells[1]).split(",").map((v) => v.trim()).filter((v) => v && !BODY_L_REPLACES.includes(v));
      if (rest.length) row.cells[1].textContent = rest.join(", ");
      else if (t.querySelectorAll("tr").length <= 2) t.remove();
      else row.remove();
    });
    main.querySelectorAll("h3").forEach((h3) => breakBefore(main, doc, h3, null));
  }
  function labelsToSubheads(main, doc, labels) {
    main.querySelectorAll("p").forEach((p) => {
      if (!labels.includes(txt(p)) || !p.querySelector("em strong, strong em")) return;
      const h2 = doc.createElement("h2");
      h2.append(...p.childNodes);
      p.replaceWith(h2);
    });
  }
  function inlineReferencesToList(main, doc) {
    main.querySelectorAll("p").forEach((p) => {
      const head = p.firstElementChild;
      if (!head || head.tagName !== "STRONG" || !txt(p).startsWith(txt(head))) return;
      const label = txt(head).match(/^(.+:)\s*1\.$/);
      if (!label) return;
      const lead = doc.createElement("p");
      const b = doc.createElement("strong");
      b.textContent = `${label[1]} `;
      lead.append(b);
      const ol = doc.createElement("ol");
      let li = null;
      [...p.childNodes].forEach((n) => {
        if (n === head || n.nodeName === "STRONG" && /^\d+\.$/.test(txt(n))) {
          li = doc.createElement("li");
          ol.append(li);
        } else if (li) li.append(n);
      });
      ol.querySelectorAll("li").forEach((item) => {
        const t = item.firstChild;
        if (t && t.nodeType === 3) t.textContent = t.textContent.replace(/^\s+/, "");
      });
      p.replaceWith(lead, ol);
    });
  }
  function photoPairColumns(main, doc, el) {
    var _a;
    const first = el && el.closest("p");
    if (!first) return;
    const paras = [first];
    while (paras.length < 4 && ((_a = paras[paras.length - 1].nextElementSibling) == null ? void 0 : _a.tagName) === "P") {
      paras.push(paras[paras.length - 1].nextElementSibling);
    }
    if (paras.length < 4) return;
    const table = sectionOf(main, first).find(isSectionMetadata);
    const hr = doc.createElement("hr");
    first.before(hr);
    if (table) hr.before(table);
    const after = paras[3].nextElementSibling;
    const block = WebImporter.Blocks.createBlock(doc, { name: "Columns", cells: [[[paras[0], paras[1]], [paras[2], paras[3]]]] });
    hr.after(block);
    if (after && after.tagName !== "HR") block.after(doc.createElement("hr"));
  }
  function sizedTextToH3(main, doc) {
    [...main.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => {
      const row = [...t.querySelectorAll("tr")].find((tr) => txt(tr.cells[0]).toLowerCase() === "style");
      const values = row ? txt(row.cells[1]).split(",").map((v) => v.trim()) : [];
      if (!values.includes("p-1-5")) return;
      const serif = values.includes("serif");
      sectionOf(main, t).filter((n) => n.tagName === "P").forEach((para) => {
        const h3 = retag(main, doc, para, "h3");
        const only = h3.children.length === 1 && h3.firstElementChild.matches("strong, b") && txt(h3.firstElementChild) === txt(h3);
        if (only) h3.firstElementChild.replaceWith(...h3.firstElementChild.childNodes);
        if (serif && !h3.querySelector("em")) {
          const em = doc.createElement("em");
          em.append(...h3.childNodes);
          h3.append(em);
        }
      });
      const rest = values.filter((v) => v !== "p-1-5" && !(serif && v === "serif"));
      if (rest.length) row.cells[1].textContent = rest.join(", ");
      else t.remove();
    });
  }
  function serifBanner(main, doc) {
    [...main.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => {
      const v = txt(t).toLowerCase();
      if (!v.includes("h2-1-5") || !v.includes("bg-gold")) return;
      sectionOf(main, t).filter((n) => n.tagName === "H2").forEach((h2) => {
        if (h2.querySelector("em")) return;
        const lead = [];
        for (const n of [...h2.childNodes]) {
          if (n.nodeType === 1 && n.matches("strong, b")) break;
          lead.push(n);
        }
        if (!lead.some((n) => n.textContent.trim())) return;
        const trailing = lead[lead.length - 1];
        const space = trailing.nodeType === 3 && /\s$/.test(trailing.textContent);
        if (space) trailing.textContent = trailing.textContent.replace(/\s+$/, "");
        const em = doc.createElement("em");
        lead[0].before(em);
        em.append(...lead);
        if (space) em.after(doc.createTextNode(" "));
      });
    });
  }
  function formPageBodyL(main, doc, { references = false } = {}) {
    main.setAttribute("data-meta-theme", "full-width, body-l");
    const sizes = /^p-1(-\d+)?$/;
    [...main.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
      const v = txt(td).split(",").map((x) => x.trim());
      if (!v.some((x) => sizes.test(x))) return;
      const rest = v.filter((x) => !sizes.test(x));
      if (rest.length) td.textContent = rest.join(", ");
      else t.remove();
    }));
    const title = sectionOf(main, main.querySelector("h1"));
    const afterTitle = title.length && title[title.length - 1].nextElementSibling;
    spacerBefore(main, doc, afterTitle && afterTitle.nextElementSibling, "spacer");
    let banner = [...main.querySelectorAll("p, h2")].find((el) => /^(want to|interested in) learn(ing)? more\?/i.test(txt(el)));
    if (banner) {
      breakBefore(main, doc, banner, null);
      banner = retag(main, doc, banner, "h2");
      breakAfter(main, doc, banner);
      sectionOf(main, banner).filter(isSectionMetadata).forEach((t) => t.remove());
      const sec = sectionOf(main, banner);
      sec[sec.length - 1].after(WebImporter.Blocks.createBlock(doc, { name: "Section Metadata", cells: { style: "h2-1-5", background: "bg-gold" } }));
    }
    serifBanner(main, doc);
    const form = blockTable(main, "marketo form");
    const formMeta = form && sectionOf(main, form).find(isSectionMetadata);
    const formRow = formMeta && [...formMeta.querySelectorAll("tr")].find((tr) => txt(tr.cells[0]).toLowerCase() === "style");
    const formStyle = formRow ? txt(formRow.cells[1]).split(",").map((x) => x.trim()).filter(Boolean) : [];
    if (form && !formStyle.includes("form-with-aside")) style(main, doc, form, ["form-with-aside", ...formStyle].join(", "));
    [...main.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
      const v = txt(td).split(",").map((x) => x.trim());
      if (!v.includes("join")) return;
      const rest = v.filter((x) => x !== "join");
      if (rest.length) td.textContent = rest.join(", ");
      else t.remove();
    }));
    const first = references && [...main.querySelectorAll("ol > li")].find((li) => /^1\.\s/.test(txt(li)) && sectionOf(main, li).some((n) => isSectionMetadata(n) && txt(n).includes("disclaimer")));
    if (first) {
      stripListNumbers(main, first);
      first.parentElement.querySelectorAll(":scope > li").forEach((li) => {
        const lead = li.firstElementChild;
        if (lead && lead === li.firstChild && lead.matches("strong, b") && /^\d+[.:]$/.test(txt(lead))) {
          lead.remove();
          if (li.firstChild && li.firstChild.nodeType === 3) li.firstChild.textContent = li.firstChild.textContent.replace(/^\s+/, "");
        }
      });
      style(main, doc, first, "disclaimer");
    }
  }
  var SRC = "https://www.stryker.com/us/en/";
  var norm2 = (t) => (t || "").replace(/\s+/g, " ").trim();
  var headOf = (table) => table.querySelector("tr");
  var nameOf = (table) => {
    var _a;
    return norm2((_a = headOf(table)) == null ? void 0 : _a.textContent).toLowerCase();
  };
  var blocks = (main, re) => [...main.querySelectorAll("table")].filter((t) => re.test(nameOf(t)));
  function variantsOf2(table) {
    const m = norm2(headOf(table).textContent).match(/^([^(]+?)\s*(?:\((.*)\))?$/);
    return { name: m[1], list: (m[2] || "").split(",").map((v) => v.trim()).filter(Boolean) };
  }
  function setVariants2(table, list) {
    const { name } = variantsOf2(table);
    headOf(table).firstElementChild.textContent = list.length ? `${name} (${list.join(", ")})` : name;
  }
  function addVariants(table, ...more) {
    const { list } = variantsOf2(table);
    setVariants2(table, [...list, ...more.filter((v) => !list.includes(v))]);
  }
  function setTheme(main, theme) {
    main.setAttribute("data-semantic-theme", theme);
  }
  function rename3(el, tag) {
    const doc = el.ownerDocument;
    const out = doc.createElement(tag);
    while (el.firstChild) out.append(el.firstChild);
    el.replaceWith(out);
    return out;
  }
  function wrap(node, tag) {
    const el = node.ownerDocument.createElement(tag);
    node.before(el);
    el.append(node);
    return el;
  }
  var styleCells = (main) => blocks(main, /^section metadata$/).flatMap((t) => [...t.querySelectorAll("tr")]).filter((tr) => {
    var _a;
    return norm2((_a = tr.firstElementChild) == null ? void 0 : _a.textContent).toLowerCase() === "style" && tr.children[1];
  }).map((tr) => tr.children[1]);
  function replaceStyle(main, from, to, nth = -1) {
    styleCells(main).filter((td) => norm2(td.textContent) === from).forEach((td, i) => {
      if (nth < 0 || i === nth) td.textContent = to;
    });
  }
  var metaWithStyle = (main, style2) => styleCells(main).filter((td) => norm2(td.textContent) === style2).map((td) => td.closest("table"));
  function removeEmptySection(meta) {
    const next = meta.nextElementSibling;
    if ((next == null ? void 0 : next.tagName) === "HR") next.remove();
    meta.remove();
  }
  var heroes2 = (main) => blocks(main, /^hero corp\b/);
  var named = (main, name) => blocks(main, new RegExp(`^${name.replace(/[()]/g, "\\$&")}$`));
  function trimLead(el) {
    const first = el.firstChild;
    if ((first == null ? void 0 : first.nodeType) === 3) first.textContent = first.textContent.trimStart();
  }
  function dropBlankText(el) {
    [...el.childNodes].filter((n) => n.nodeType === 3 && !norm2(n.textContent)).forEach((n) => n.remove());
  }
  function posterSize(main, asset, wid, hei) {
    main.querySelectorAll(`a[href*="/${asset}"]`).forEach((a) => {
      a.setAttribute("href", a.getAttribute("href").replace(/wid=\d+&hei=\d+/, `wid=${wid}&hei=${hei}`));
    });
  }
  function splitLastLine(para) {
    const brs = para.querySelectorAll(":scope > br");
    const last = brs[brs.length - 1];
    if (!last) return;
    const out = para.ownerDocument.createElement("p");
    while (last.nextSibling) out.append(last.nextSibling);
    last.remove();
    out.normalize();
    trimLead(out);
    para.after(out);
  }
  function splitFirstLine(el, tag, keep = (n) => n) {
    const br = el.querySelector(":scope > br");
    if (!br) return;
    const doc = el.ownerDocument;
    const head = doc.createElement(tag);
    const rest = doc.createElement("p");
    const kids = [...el.childNodes];
    const at = kids.indexOf(br);
    head.append(...kids.slice(0, at).map(keep));
    rest.append(...kids.slice(at + 1));
    rest.normalize();
    trimLead(rest);
    el.replaceWith(head, rest);
  }
  var unItalic = (n) => {
    if (n.nodeName !== "EM") return n;
    const frag = n.ownerDocument.createDocumentFragment();
    frag.append(...n.childNodes);
    return frag;
  };
  function styleTable(doc, style2) {
    const table = doc.createElement("table");
    const head = doc.createElement("tr");
    const th = doc.createElement("th");
    th.setAttribute("colspan", "2");
    th.textContent = "Section Metadata";
    head.append(th);
    const row = doc.createElement("tr");
    ["style", style2].forEach((v) => {
      const td = doc.createElement("td");
      td.textContent = v;
      row.append(td);
    });
    table.append(head, row);
    return table;
  }
  function addSectionStyle(node, style2) {
    let last = node;
    while (last.nextElementSibling && last.nextElementSibling.tagName !== "HR") last = last.nextElementSibling;
    last.after(styleTable(node.ownerDocument, style2));
  }
  function sectionBefore(node, style2) {
    node.before(styleTable(node.ownerDocument, style2), node.ownerDocument.createElement("hr"));
  }
  function spacerSectionsBefore(node) {
    const out = [];
    let hr = node.previousElementSibling;
    while ((hr == null ? void 0 : hr.tagName) === "HR") {
      const meta = hr.previousElementSibling;
      if ((meta == null ? void 0 : meta.tagName) !== "TABLE" || nameOf(meta) !== "section metadata") break;
      const before = meta.previousElementSibling;
      if (before && before.tagName !== "HR") break;
      out.push(meta);
      hr = before;
    }
    return out;
  }
  function lpdBlockTable(doc, name, cells) {
    const table = doc.createElement("table");
    const head = doc.createElement("tr");
    const th = doc.createElement("th");
    th.setAttribute("colspan", String(cells.length));
    th.textContent = name;
    head.append(th);
    const row = doc.createElement("tr");
    cells.forEach((nodes) => {
      const td = doc.createElement("td");
      td.append(...nodes);
      row.append(td);
    });
    table.append(head, row);
    return table;
  }
  var withText = (main, tag, text5) => [...main.querySelectorAll(tag)].filter((el) => norm2(el.textContent) === text5);
  function boldHeading(h) {
    const strong = h.ownerDocument.createElement("strong");
    strong.textContent = norm2(h.textContent);
    h.replaceChildren(strong);
    return h;
  }
  function boldSecondTitleLine(h1) {
    const gold2 = [...h1.children].find((el) => el.tagName === "EM" && el.querySelector(":scope > strong"));
    if (!gold2) return;
    const lead = gold2.querySelector(":scope > strong");
    let after = gold2;
    const kids = [...gold2.childNodes];
    kids.slice(kids.indexOf(lead) + 1).forEach((n) => {
      after.after(n);
      after = n;
    });
    let started = false;
    let done = false;
    let node = gold2.nextSibling;
    while (node) {
      const next = node.nextSibling;
      if (node.nodeName === "BR") {
        if (started) done = true;
      } else if (norm2(node.textContent)) {
        if (!done) {
          started = true;
          if (node.nodeName === "EM") rename3(node, "strong");
          else if (node.nodeName !== "STRONG") wrap(node, "strong");
        } else if (node.nodeType === 3) {
          wrap(node, "em");
        }
      }
      node = next;
    }
  }
  var JR45_TITLE = [
    (main) => blocks(main, /^columns \(columns 67 33, large-titles, large-copy\)$/).forEach((t) => {
      const h1 = t.querySelector("h1");
      if (!h1) return;
      addVariants(t, "plain-bold");
      boldSecondTitleLine(h1);
    })
  ];
  var JR45_BOX = [
    (main) => blocks(main, /^columns \((stack, )?faculty\)$/).forEach((t) => addVariants(t, "large-box-copy"))
  ];
  var TOOLKIT = (title) => [
    (main) => withText(main, "h1", title).forEach(boldHeading),
    (main) => [...main.querySelectorAll(":scope > h2")].filter((h) => norm2(h.textContent).startsWith("Welcome to the")).forEach((h) => rename3(h, "h4")),
    (main) => named(main, "columns (columns-33-67, large-serif-copy)").forEach((t) => addVariants(t, "plain-bold")),
    (main) => named(main, "hero corp (banner, half-text)").forEach((t) => addVariants(t, "large-serif-copy")),
    (main) => withText(main, "p", "Follow Stryker's Foot & Ankle team on Social Media!").forEach((el) => rename3(el, "h3")),
    (main) => setTheme(main, "large-headlines, xxlarge-copy, serif-copy")
  ];
  var page = (path) => `${SRC}${path}.html`;
  function addThemes(main, ...more) {
    const list = (main.getAttribute("data-semantic-theme") || "").split(",").map(norm2).filter(Boolean);
    setTheme(main, [...list, ...more.filter((t) => !list.includes(t))].join(", "));
  }
  function linesTo(main, texts, tag) {
    return texts.map((t) => [...main.querySelectorAll("p, h1, h2, h3, h4, h5, h6")].find((el) => norm2(el.textContent) === t)).filter(Boolean).map((el) => el.tagName.toLowerCase() === tag ? el : rename3(el, tag));
  }
  function styleValue(main, el) {
    const table = sectionOf(main, el).find(isSectionMetadata);
    const row = table && [...table.querySelectorAll("tr")].find((tr) => txt(tr.cells[0]).toLowerCase() === "style");
    return row ? txt(row.cells[1]) : "";
  }
  function addStyles(main, doc, el, more, drop = []) {
    if (!el) return;
    const list = styleValue(main, el).split(",").map(norm2).filter((v) => v && !drop.includes(v));
    style(main, doc, el, [...list, ...more.filter((v) => !list.includes(v))].join(", "));
  }
  function boxLine(main, doc, el, tag, drop = []) {
    if (!el) return null;
    const h = el.tagName.toLowerCase() === tag ? el : rename3(el, tag);
    addStyles(main, doc, h, ["headline-box"], drop);
    return h;
  }
  var lineStarting = (main, start) => [...main.querySelectorAll("p, h1, h2, h3, h4, h5, h6")].find((el) => !el.closest("table") && norm2(el.textContent).startsWith(start));
  function deadAnchors(main, href) {
    main.querySelectorAll(`a[href="${href}"]`).forEach((a) => {
      if (!norm2(a.textContent)) {
        a.remove();
        return;
      }
      a.querySelectorAll("u").forEach((u) => u.replaceWith(...u.childNodes));
      a.replaceWith(...a.childNodes);
    });
    main.querySelectorAll("p > u:only-child").forEach((u) => u.replaceWith(...u.childNodes));
    main.querySelectorAll("p, h1, h2, h3, h4").forEach((el) => {
      while (el.firstChild && (el.firstChild.nodeName === "BR" || el.firstChild.nodeType === 3 && !el.firstChild.textContent.trim())) {
        el.firstChild.remove();
      }
    });
  }
  var formTwoPerRow = (main) => named(main, "marketo form (with-aside)").forEach((t) => setVariants2(t, ["with-aside", "two-thirds"]));
  function cellSubtitles(table) {
    table.querySelectorAll("td > h2 + p").forEach((p) => {
      if (p.querySelector("a, img, picture")) return;
      const h = rename3(p, "h3");
      if (!h.querySelector(":scope > em:only-child")) wrap(h.firstChild, "em");
      const em = h.querySelector(":scope > em");
      while (em.nextSibling) em.append(em.nextSibling);
    });
  }
  var jr45 = (path) => `${SRC}training-and-education/orthopaedics/joint-replacement/jr45/${path}.html`;
  function tags(main, value) {
    main.setAttribute("data-meta-tags", value);
  }
  function footnotesToList(main, doc, first) {
    if (!first) return;
    const paras = [];
    for (let p = first; p && p.tagName === "P" && /^\d+\./.test(txt(p)); p = p.nextElementSibling) paras.push(p);
    const ol = doc.createElement("ol");
    paras.forEach((p) => {
      let item = [];
      const flush = () => {
        var _a;
        if (!item.length) return;
        const li = doc.createElement("li");
        li.append(...item);
        if (((_a = li.firstChild) == null ? void 0 : _a.nodeType) === 3) li.firstChild.textContent = li.firstChild.textContent.replace(/^\s*\d+\.\s*/, "");
        ol.append(li);
        item = [];
      };
      [...p.childNodes].forEach((n) => {
        var _a, _b, _c, _d;
        if (n.nodeName === "BR" && ((_a = nextOf(n)) == null ? void 0 : _a.nodeName) === "BR") {
          flush();
          return;
        }
        if (n.nodeName === "BR" && ((_b = prevOf(n)) == null ? void 0 : _b.nodeName) === "BR") return;
        if (isBlank(n) && (((_c = nextOf(n)) == null ? void 0 : _c.nodeName) === "BR" || ((_d = prevOf(n)) == null ? void 0 : _d.nodeName) === "BR") && !item.length) return;
        item.push(n);
      });
      flush();
    });
    const last = paras[paras.length - 1];
    const hr1 = doc.createElement("hr");
    const hr2 = doc.createElement("hr");
    last.after(hr1, WebImporter.Blocks.createBlock(doc, { name: "Section Metadata", cells: { style: "spacer" } }), hr2, ol);
    paras.forEach((p) => p.remove());
    ol.after(WebImporter.Blocks.createBlock(doc, { name: "Section Metadata", cells: { style: "disclaimer" } }));
  }
  var CORRECTIONS = __spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues({
    // text-only news pages (import-text-only.js): the edits authors made in DA after the
    // import, so a re-import gives the reviewed page; `tags` is the DA metadata row
    // stryker-announces-definitive-agreement-to-acquire-artelon--inc--
    "https://www.stryker.com/us/en/about/news/2024/stryker-announces-definitive-agreement-to-acquire-artelon--inc--.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
      }
    ],
    // stryker-completes-acquisition-of-vertos-medical-inc-expanding-interventional-pain-management-solutions
    "https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-vertos-medical-inc-expanding-interventional-pain-management-solutions.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      }
    ],
    // stryker-completes-acquisition-of-care-ai
    "https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-care-ai.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      }
    ],
    // stryker-joins-atrium-health-affiliate-ircad-north-america--to-ad
    "https://www.stryker.com/us/en/about/news/2024/stryker-joins-atrium-health-affiliate-ircad-north-america--to-ad.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      }
    ],
    // stryker-completes-acquisition-of-nico-corporation--expanding-min
    "https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-nico-corporation--expanding-min.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      }
    ],
    // stryker-completes-acquisition-of-molli-surgical
    "https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-molli-surgical.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      }
    ],
    // stryker-completes-acquisition-of-artelon-inc
    "https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-artelon-inc.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/corporatenews");
      }
    ],
    // stryker-completes-acquisition-of-serf-sas
    "https://www.stryker.com/us/en/about/news/2024/stryker-completes-acquisition-of-serf-sas.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        style(m, d, find(m, "p", "Forward-looking statements"), null);
        ["About Menix", "About SERF SAS", "Media contact"].forEach((label) => joinLabel(m, d, label));
      }
    ],
    // stryker-expands-foot---ankle-portfolio-with-specialized-offering
    "https://www.stryker.com/us/en/about/news/2024/stryker-expands-foot---ankle-portfolio-with-specialized-offering.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        retag(m, d, find(m, "h4", "The company to feature new products"), "h3");
      }
    ],
    // stryker-expands-prophecy-surgical-planning-system-to-include-the
    "https://www.stryker.com/us/en/about/news/2024/stryker-expands-prophecy-surgical-planning-system-to-include-the.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        boldAll(m, d, find(m, "p", "References:"));
      }
    ],
    // stryker-unveils-mako-total-knee-2-0-at-the-aaos-2023-annual-meet
    "https://www.stryker.com/us/en/about/news/2023/stryker-unveils-mako-total-knee-2-0-at-the-aaos-2023-annual-meet.html": [
      (m, d) => {
        var _a;
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        subtitle(m, d, find(m, "p", "Next advancement of Mako SmartRobotics"), { em: true });
        const about = find(m, "p", "About Stryker");
        breakBefore(m, d, about, "separator");
        if (about && ((_a = about.lastChild) == null ? void 0 : _a.nodeName) !== "BR") about.append(d.createElement("br"));
        brBeforeLabel(find(m, "p", "Media contact"));
      }
    ],
    // stryker-s-pangea-systems-receive-fda-clearance
    "https://www.stryker.com/us/en/about/news/2023/stryker-s-pangea-systems-receive-fda-clearance.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/corporatenews");
        subtitle(m, d, find(m, "h2", "Pangea to offer"));
      }
    ],
    // stryker-receives-fda-clearance-for-q-guidance-system-for-spine-a
    "https://www.stryker.com/us/en/about/news/2022/stryker-receives-fda-clearance-for-q-guidance-system-for-spine-a.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        subtitle(m, d, find(m, "p", "Innovative planning and intraoperative"));
        ["About Stryker", "Media contact"].forEach((label) => joinLabel(m, d, label));
        style(m, d, find(m, "p", "About Stryker"), "separator");
        style(m, d, find(m, "p", "Media contact"), "separator");
      }
    ],
    // 2022-ana-innovation-award-winners-address-gaps-in-health-equity-
    "https://www.stryker.com/us/en/about/news/2022/2022-ana-innovation-award-winners-address-gaps-in-health-equity-.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
      }
    ],
    // stryker-announces-first-patient-case-using--new-tornier-perform-
    "https://www.stryker.com/us/en/about/news/2022/stryker-announces-first-patient-case-using--new-tornier-perform-.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/news/events, stryker:content-type/news/in-the-news");
        breakAfter(m, d, find(m, "p", "Case to be Presented at 2022"));
      }
    ],
    // stryker-donates-to-k9s-for-warriors-to-conclude-2022-minor-leagu
    "https://www.stryker.com/us/en/about/news/2022/stryker-donates-to-k9s-for-warriors-to-conclude-2022-minor-leagu.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
        subtitle(m, d, find(m, "h4", "This season, the Official SmartRobotics"), { split: false });
        breakBefore(m, d, find(m, "p", "About Stryker"), "separator");
      }
    ],
    // stryker-launches--free-your-feet--campaign-to-raise-awareness-ab
    "https://www.stryker.com/us/en/about/news/2022/stryker-launches--free-your-feet--campaign-to-raise-awareness-ab.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
        const more = find(m, "p", "More information about the campaign");
        mergeWithPrevious(m, more);
        joinParagraph(d, more, 2);
        style(m, d, find(m, "p", "About Stryker"), "separator");
      }
    ],
    // stryker-launches-prostep--mica-solo-guide--to-simplify-minimally
    "https://www.stryker.com/us/en/about/news/2022/stryker-launches-prostep--mica-solo-guide--to-simplify-minimally.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/product-bulletins, stryker:content-type/news/events, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
      }
    ],
    // stryker-to-showcase-innovative-portfolio-of-spine-solutions--at-
    "https://www.stryker.com/us/en/about/news/2022/stryker-to-showcase-innovative-portfolio-of-spine-solutions--at-.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        subtitle(m, d, find(m, "p", "Newly Launched Q Guidance System"), { em: true });
        mergeWithPrevious(m, find(m, "p", "QGS-MM-2_3426"));
        style(m, d, find(m, "p", "References:"), "separator, disclaimer");
      }
    ],
    // stryker-launches-insignia--femoral-hip-stem-at-the-american-acad
    "https://www.stryker.com/us/en/about/news/2022/stryker-launches-insignia--femoral-hip-stem-at-the-american-acad.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/product-bulletins, stryker:content-type/news/events, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        subtitle(m, d, find(m, "p", "Engineered to optimize fit and function"));
        joinLabel(m, d, "About Stryker");
        style(m, d, find(m, "p", "About Stryker"), "separator");
      }
    ],
    // stryker-enters-national-partnership-with-minor-league-baseball-t
    "https://www.stryker.com/us/en/about/news/2021/stryker-enters-national-partnership-with-minor-league-baseball-t.html": [
      (m, d) => {
        var _a, _b;
        tags(m, "stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        const label = [...m.querySelectorAll("p > strong")].find((s) => txt(s) === "The Nation Emerges from COVID-19");
        if (label && ((_a = nextOf(label)) == null ? void 0 : _a.nodeName) === "BR" && ((_b = nextOf(nextOf(label))) == null ? void 0 : _b.nodeName) !== "BR") label.after(d.createElement("br"));
      }
    ],
    // stryker-introduces-market-leading-tornier-shoulder-arthroplasty-
    "https://www.stryker.com/us/en/about/news/2021/stryker-introduces-market-leading-tornier-shoulder-arthroplasty-.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        const date = [...m.querySelectorAll("p > strong, p > b")].find((s) => /^MAHWAH, N\.J\.—?$/.test(txt(s)));
        if (date) {
          const dash = nextOf(date);
          if (dash && dash.nodeType === 1 && txt(dash) === "\u2014") dash.remove();
          if (txt(date).endsWith("\u2014")) date.textContent = "MAHWAH, N.J.";
          const rest = nextOf(date);
          if (rest && rest.nodeType === 3 && !rest.textContent.startsWith(" \u2014 ")) rest.textContent = ` \u2014 ${rest.textContent.replace(/^[\s—]+/, "")}`;
        }
        breakBefore(m, d, find(m, "p", "Media Contacts"), null);
      }
    ],
    // stryker-expands-its-mako-smartrobotics-footprint-to-reach-more-v
    "https://www.stryker.com/us/en/about/news/2021/stryker-expands-its-mako-smartrobotics-footprint-to-reach-more-v.html": [
      (m, d) => {
        var _a, _b;
        tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/news/in-the-news");
        breakAfter(m, d, find(m, "p", "Stryker continues to work with United"), { keepStyle: true });
        const label = [...m.querySelectorAll("p > strong")].find((s) => txt(s) === "About Stryker");
        if (label && ((_a = nextOf(label)) == null ? void 0 : _a.nodeName) === "BR" && ((_b = nextOf(nextOf(label))) == null ? void 0 : _b.nodeName) === "BR") nextOf(label).remove();
      }
    ],
    // awareness-campaign-launched-to-support-world-restart-a-heart-day
    "https://www.stryker.com/us/en/about/news/2020/awareness-campaign-launched-to-support-world-restart-a-heart-day.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
        noTheme(m);
        footnotesToList(m, d, find(m, "p", "1. Cardiovascular diseases (CVDs)"));
      }
    ],
    // stryker-releases-emergency-relief-bed
    "https://www.stryker.com/us/en/about/news/2020/stryker-releases-emergency-relief-bed.html": [
      (m, d) => {
        tags(m, "stryker:Stryker-SEO-Tags/covid19, stryker:content-type/news, stryker:Stryker-SEO-Tags/coronavirus, stryker:Stryker-SEO-Tags/covid-19, stryker:content-type/news/product-bulletins, stryker:content-type/corporatenews, stryker:content-type/news/covid-19");
        const place = find(m, "h5", "Kalamazoo, MI, USA");
        if (place) {
          const p = d.createElement("p");
          const b = d.createElement("strong");
          b.append(...place.childNodes);
          p.append(b);
          place.replaceWith(p);
        }
        const h1 = m.querySelector("h1");
        if (h1 && !h1.querySelector("strong")) boldAll(m, d, h1);
        style(m, d, h1, null);
        retag(m, d, find(m, "h4", "Company aims to manufacture"), "h3");
        ["About Stryker", "Media contact"].forEach((label) => joinLabel(m, d, label));
        breakBefore(m, d, find(m, "p", "About Stryker"), "separator");
        breakBefore(m, d, find(m, "p", "Media contact"), null);
      }
    ],
    // stryker-completes-acquisition-of-wright-medical
    "https://www.stryker.com/us/en/about/news/2020/stryker-completes-acquisition-of-wright-medical.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/ir, stryker:content-type/corporatenews");
        noTheme(m);
      }
    ],
    // stryker-joins-leading-executives-and-employers-in-forming-oneten
    "https://www.stryker.com/us/en/about/news/2020/stryker-joins-leading-executives-and-employers-in-forming-oneten.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews, stryker:content-type/news/diversity-equity-inclusion");
        noTheme(m);
        const sub = find(m, "p", "OneTen will create one million jobs");
        style(m, d, sub, null);
        subtitle(m, d, sub);
      }
    ],
    // urgent-11-vulnerabilities---wind-river-vxworks-
    "https://www.stryker.com/us/en/about/governance/cyber-security/product-security/urgent-11-vulnerabilities---wind-river-vxworks-.html": [
      (m, d) => {
        noTheme(m);
        m.querySelectorAll('a[href="https://www.us-cert.gov/ics/advisories/icsa-19-211-01"]').forEach((a) => {
          const u = a.querySelector("u") || a;
          if (txt(u) === "https://www.us-cert.gov/ics/advisories/icsa-19-211-01") u.textContent = u.textContent.toUpperCase();
        });
      }
    ],
    // microsoft-windows-rdp-vulnerability--cve-2019-0708--bulletin
    "https://www.stryker.com/us/en/about/governance/cyber-security/product-security/microsoft-windows-rdp-vulnerability--cve-2019-0708--bulletin.html": [
      (m, d) => {
        noTheme(m);
        newTab2(m, ["https://portal.msrc.microsoft.com/en-US/security-guidance/advisory/CVE-2019-0708", "https://support.microsoft.com/en-us/help/4500705/customer-guidance-for-cve-2019-0708"]);
      }
    ],
    // ripple20-treck-tcp-ip-stack-vulnerabilities-icsa-20-168-01
    "https://www.stryker.com/us/en/about/governance/cyber-security/product-security/ripple20-treck-tcp-ip-stack-vulnerabilities-icsa-20-168-01.html": [
      (m, d) => {
        noTheme(m);
        newTab2(m, ["https://us-cert.cisa.gov/ics/advisories/icsa-20-168-01"]);
      }
    ],
    // -sweyntooth--ble-vulnerabilities--icsa--20-063-01-
    "https://www.stryker.com/us/en/about/governance/cyber-security/product-security/-sweyntooth--ble-vulnerabilities--icsa--20-063-01-.html": [
      (m, d) => {
        noTheme(m);
        newTab2(m, ["https://us-cert.cisa.gov/ics/alerts/ics-alert-20-063-01"]);
      }
    ],
    // vocera-report-server-vulnerabilities--cve-2022-46898--cve-2022-4
    "https://www.stryker.com/us/en/about/governance/cyber-security/product-security/vocera-report-server-vulnerabilities--cve-2022-46898--cve-2022-4.html": [
      (m, d) => {
        noTheme(m);
        boldPerLine([...m.querySelectorAll("p > strong")].find((s) => txt(s).startsWith("CVE-2022-46898 Arbitrary File Upload")), d);
        newTab2(m, ["https://support.vocera.com/s/contactsupport", ...["46898", "46899", "46900", "46901", "46902"].map((n) => `https://cve.report/CVE-2022-${n}`)]);
      }
    ],
    // text-only pages, second set: the DA `tags` row and external links in a new tab
    // apache--log4j--open-source-logging-library
    "https://www.stryker.com/us/en/about/governance/cyber-security/product-security/apache--log4j--open-source-logging-library.html": [
      (m, d) => {
        newTabExternal(m);
      }
    ],
    // microsoft-print-spooler-vulnerabilities--cve-2021-34527-and-cve-
    "https://www.stryker.com/us/en/about/governance/cyber-security/product-security/microsoft-print-spooler-vulnerabilities--cve-2021-34527-and-cve-.html": [
      (m, d) => {
        newTabExternal(m);
      }
    ],
    // stryker-responds-to-krack-vulnerability-for-ibed-wireless-enable
    "https://www.stryker.com/us/en/about/governance/cyber-security/product-security/stryker-responds-to-krack-vulnerability-for-ibed-wireless-enable.html": [
      (m, d) => {
        newTabExternal(m);
      }
    ],
    // wannacry-vulnerability
    "https://www.stryker.com/us/en/about/governance/cyber-security/product-security/wannacry-vulnerability.html": [
      (m, d) => {
        newTabExternal(m);
      }
    ],
    // kevin-lobo-shares-leadership-strategies-with-medical-design---ou
    "https://www.stryker.com/us/en/about/news/2021/kevin-lobo-shares-leadership-strategies-with-medical-design---ou.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        newTabExternal(m);
      }
    ],
    // stryker-announced-as-new-partner-for-the-ana-innovation-awards
    "https://www.stryker.com/us/en/about/news/2021/stryker-announced-as-new-partner-for-the-ana-innovation-awards.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
        newTabExternal(m);
      }
    ],
    // stryker-sponsors-pga-2021-world-golf-championships-fedex-st--jud
    "https://www.stryker.com/us/en/about/news/2021/stryker-sponsors-pga-2021-world-golf-championships-fedex-st--jud.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/events");
        newTabExternal(m);
      }
    ],
    // stryker-to-showcase-new--combined-foot-and-ankle-portfolio-at--2
    "https://www.stryker.com/us/en/about/news/2021/stryker-to-showcase-new--combined-foot-and-ankle-portfolio-at--2.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/product-bulletins, stryker:content-type/news/events, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        newTabExternal(m);
      }
    ],
    // cms-grants-outpatient-facility-code-for-insertion-of-stryker-s-i
    "https://www.stryker.com/us/en/about/news/2022/cms-grants-outpatient-facility-code-for-insertion-of-stryker-s-i.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews, stryker:content-type/news/product-bulletins");
        retag(m, d, find(m, "p", "The new code enables greater access"), "h3");
        ["About the decision", "About Stryker", "Media contact"].forEach((label) => joinLabel(m, d, label));
        ["About the decision", "About Stryker", "Media contact"].forEach((label) => style(m, d, find(m, "p", label), "separator"));
        newTabExternal(m);
      }
    ],
    // stryker-completes-acquisition-of-vocera-communications
    "https://www.stryker.com/us/en/about/news/2022/stryker-completes-acquisition-of-vocera-communications.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/ir, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        newTabExternal(m);
      }
    ],
    // stryker-works-with-red-cross-to-direct-resources-to-humanitarian
    "https://www.stryker.com/us/en/about/news/2022/stryker-works-with-red-cross-to-direct-resources-to-humanitarian.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        newTabExternal(m);
      }
    ],
    // vocera--now-part-of-stryker--introduces-latest-evolution-in-hand
    "https://www.stryker.com/us/en/about/news/2022/vocera--now-part-of-stryker--introduces-latest-evolution-in-hand.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        retag(m, d, find(m, "p", "New Minibadge expands intuitive mobile"), "h4");
        newTabExternal(m);
      }
    ],
    // Cigna-Coverage-Policy-Update-ClariFix
    "https://www.stryker.com/us/en/ent/news/Cigna-Coverage-Policy-Update-ClariFix.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news");
        joinLabel(m, d, "About Stryker");
        style(m, d, find(m, "p", "About Stryker"), null);
        newTabExternal(m);
      }
    ],
    // stryker-announces-creation-new-nasal-valve-collapse-1CD-10-CM-codes
    "https://www.stryker.com/us/en/ent/news/stryker-announces-creation-new-nasal-valve-collapse-1CD-10-CM-codes.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news");
        style(m, d, find(m, "p", "Effective October 1, 2024"), null);
        newTabExternal(m);
      }
    ],
    // stryker-announces-creation-of-new-category-1-cpt-codes-for-repor
    "https://www.stryker.com/us/en/ent/news/stryker-announces-creation-of-new-category-1-cpt-codes-for-repor.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/ent/clinical-information");
        joinLabel(m, d, "About Stryker");
        joinLines(m, d, "Media contact", 3);
        style(m, d, find(m, "p", "About Stryker"), "separator");
        newTabExternal(m);
      }
    ],
    // united-healthcare-medicare-advantage-policy-update-for-clarifix-
    "https://www.stryker.com/us/en/ent/news/united-healthcare-medicare-advantage-policy-update-for-clarifix-.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news");
        newTabExternal(m);
      }
    ],
    // i-thought-op-knees-were-approved-by-medicare--why-arent-they-in-
    "https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/i-thought-op-knees-were-approved-by-medicare--why-arent-they-in-.html": [
      (m, d) => {
        unwrapSubSup(m);
        mergeWithPrevious(m, find(m, "p", "While there is not (yet)"));
        dropTextTag(m, d, "color-teal");
        const back = [...m.querySelectorAll("p")].find((p) => txt(p) === "BACK");
        underlineLinks(back, d);
        style(m, d, back, null);
        newTabExternal(m);
      }
    ],
    // update-from-cms--what-to-expect-may--september-2018
    "https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/update-from-cms--what-to-expect-may--september-2018.html": [
      (m, d) => {
        style(m, d, find(m, "p", "On April 24th, CMS provided"), null);
        const close = find(m, "p", "Every episode is an opportunity");
        if (close) {
          const h5 = d.createElement("h5");
          const first = d.createElement("strong");
          first.textContent = "Every episode is an opportunity to do what is best for your patients.";
          const em = d.createElement("em");
          const second = d.createElement("strong");
          second.textContent = "We have your back.";
          em.append(second);
          h5.append(first, em);
          close.replaceWith(h5);
        }
        dropTextTag(m, d, "color-teal");
        const back = [...m.querySelectorAll("p")].find((p) => txt(p) === "GO BACK");
        underlineLinks(back, d);
        style(m, d, back, null);
        newTabExternal(m);
      }
    ],
    // will-your-practice-qualify-for-mips-exemption-under-bpci-advance
    "https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/will-your-practice-qualify-for-mips-exemption-under-bpci-advance.html": [
      (m, d) => {
        style(m, d, find(m, "p", "Many orthopedic physician groups"), null);
        dropTextTag(m, d, "color-teal");
        const back = [...m.querySelectorAll("p")].find((p) => txt(p) === "BACK");
        underlineLinks(back, d);
        style(m, d, back, null);
        newTabExternal(m);
      }
    ],
    // news-detail `basic` pages (text and lead image, import-news-detail.js): the DA `tags`
    // row and ™ / ® as superscript
    // stryker-expands-mako-robotics-portfolio
    "https://www.stryker.com/us/en/about/news/2026/stryker-expands-mako-robotics-portfolio.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        superscript(m, d);
      }
    ],
    // stryker-showcases-continued-innovation-across-orthopaedics-at-aaos-2026-annual-meeting
    "https://www.stryker.com/us/en/about/news/2026/stryker-showcases-continued-innovation-across-orthopaedics-at-aaos-2026-annual-meeting.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        superscript(m, d);
      }
    ],
    // stryker-launches-surpass-elite-flow-diverter
    "https://www.stryker.com/us/en/about/news/2025/stryker-launches-surpass-elite-flow-diverter.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        superscript(m, d);
      }
    ],
    // stryker-unveils-oculan-lighting-platform
    "https://www.stryker.com/us/en/about/news/2024/stryker-unveils-oculan-lighting-platform.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        superscript(m, d);
      }
    ],
    // stryker-launches-prostep--mis-lapidus--a-new-minimally-invasive-
    "https://www.stryker.com/us/en/about/news/2023/stryker-launches-prostep--mis-lapidus--a-new-minimally-invasive-.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
        dropLeadingSpacer(m);
        style(m, d, m.querySelector("h1"), null);
        subtitle(m, d, find(m, "p", "Stryker\u2019s PROstep MIS portfolio will be"), { em: true });
        splitAtFirstBreak(d, [...m.querySelectorAll("p")].find((p) => txt(p).startsWith("References: 1.")));
        style(m, d, find(m, "p", "A surgeon must always rely"), "separator,disclaimer");
        superscript(m, d);
      }
    ],
    // stryker-announces-definitive-agreement-to-acquire-vocera-communi
    "https://www.stryker.com/us/en/about/news/2022/stryker-announces-definitive-agreement-to-acquire-vocera-communi.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/ir, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        superscript(m, d);
      }
    ],
    // news-detail `basic` pages, second set (import-news-detail.js; SurgiCount: import-news-xf.js)
    // stryker-launches-the-connected-power-pro-2-powered-ambulance-cot
    "https://www.stryker.com/us/en/about/news/2022/stryker-launches-the-connected-power-pro-2-powered-ambulance-cot.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        superscript(m, d);
      }
    ],
    // stryker-strengthens-its-r-d-capabilities-with-advanced-global-te
    "https://www.stryker.com/us/en/about/news/2022/stryker-strengthens-its-r-d-capabilities-with-advanced-global-te.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        subtitle(m, d, find(m, "p", "New center to help accelerate"));
        joinLabel(m, d, "About Stryker");
        style(m, d, find(m, "p", "About Stryker"), "separator");
        ["Stryker:", "SPAG:"].forEach((label) => joinLabel(m, d, label));
        mergeWithPrevious(m, find(m, "p", "SPAG:"));
        style(m, d, find(m, "p", "Media contact"), "separator");
        superscript(m, d);
      }
    ],
    // stryker-launches-next-generation-of-surgicount--to-help-improve-
    "https://www.stryker.com/us/en/about/news/2024/stryker-launches-next-generation-of-surgicount--to-help-improve-.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        m.setAttribute("data-meta-theme", "basic");
        const h1 = m.querySelector("h1");
        dropSpacerAfter(m, h1);
        const cols = blockTable(m, "columns");
        if (cols) {
          const a = d.createElement("a");
          a.href = "/us/en/fragments/stryker/corporate/en/about/news/2024/stryker-launches-next-generation-of-surgicount-to-help-improve";
          a.textContent = a.getAttribute("href");
          cols.replaceWith(WebImporter.Blocks.createBlock(d, { name: "Fragment", cells: [[a]] }));
        }
        spacerBefore(m, d, m.querySelector("ol"), "spacer, small");
        superscript(m, d);
      }
    ],
    // stryker-names-spencer-stiles-president-and-chief-operating-officer
    "https://www.stryker.com/us/en/about/news/2025/stryker-names-spencer-stiles-president-and-chief-operating-officer.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        const h1 = m.querySelector("h1");
        style(m, d, h1, null);
        breakAfter(m, d, h1);
        breakAfter(m, d, m.querySelector("h2"));
        const logo = [...m.querySelectorAll("p")].find((p) => txt(p) === "stryker_logo2015_left");
        breakAfter(m, d, logo);
        spacerBefore(m, d, find(m, "p", "PORTAGE, Mich., USA \u2013 Dec. 4"), "spacer, small");
        socialShareAfter(m, d, find(m, "p", "About Stryker"));
        superscript(m, d);
      }
    ],
    // stryker-cmr-surgical-announce-strategic-alliance-advance-robotic-assisted-surgery
    "https://www.stryker.com/us/en/about/news/2026/stryker-cmr-surgical-announce-strategic-alliance-advance-robotic-assisted-surgery.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        const lead = find(m, "p", "Strategic alliance combines CMR");
        style(m, d, lead, null);
        breakAfter(m, d, lead);
        underlineBold(m, d, ["Strategic alliance combines CMR", "For investor inquiries for Stryker:", "For media inquiries for Stryker:", "For investor and media inquiries for CMR Surgical:"]);
        superscript(m, d);
      }
    ],
    // stryker-partners-professional-golfer-shane-lowry-caregiver-journey
    "https://www.stryker.com/us/en/about/news/2026/stryker-partners-professional-golfer-shane-lowry-caregiver-journey.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        socialShareAfter(m, d, find(m, "p", "About Stryker"));
        superscript(m, d);
      }
    ],
    // stryker-launches-new-gamma4-hip-fracture-nailing-system
    "https://www.stryker.com/us/en/about/news/2022/stryker-launches-new-gamma4-hip-fracture-nailing-system.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        dropSpacerAfter(m, m.querySelector("h1"));
        const sub = find(m, "p", "New System to Strengthen the Gamma");
        breakAfter(m, d, sub);
        style(m, d, sub, "p-1-25");
        const media = find(m, "p", "Media contact");
        breakBefore(m, d, media, null);
        spacerBefore(m, d, media, "spacer");
        spacerBefore(m, d, find(m, "p", "References"), "spacer, small");
        superscript(m, d);
      }
    ],
    // stryker-launches-q-guidance-system-with-spine-guidance-software
    "https://www.stryker.com/us/en/about/news/2022/stryker-launches-q-guidance-system-with-spine-guidance-software.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        const sub = find(m, "p", "First spine navigation software");
        breakAfter(m, d, sub);
        style(m, d, sub, "p-1-25");
        const about = find(m, "p", "About Stryker");
        breakBefore(m, d, about, null);
        spacerBefore(m, d, about, "spacer");
        const media = find(m, "p", "Media contact");
        breakBefore(m, d, media, null);
        spacerBefore(m, d, media, "spacer, small");
        spacerBefore(m, d, find(m, "p", "References:"), "spacer, small");
        superscript(m, d);
      }
    ],
    // stryker-launches-steri-shield-8-personal-protection-system
    "https://www.stryker.com/us/en/about/news/2025/stryker-launches-steri-shield-8-personal-protection-system.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        const note = find(m, "p", "*Stryker internal data");
        spacerBefore(m, d, note, "spacer, small");
        style(m, d, note, "disclaimer, join");
        superscript(m, d);
      }
    ],
    // stryker-launches-industry-s-first-completely-wireless-hospital-b
    "https://www.stryker.com/us/en/about/news/2020/stryker-launches-industry-s-first-completely-wireless-hospital-b.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews");
        const img = [...m.querySelectorAll("p, a")].find((el) => txt(el) === "IsoTour bed");
        spacerBefore(m, d, img, "spacer");
        style(m, d, img, "col-8");
        style(m, d, find(m, "p", "ProCuity Bed Series designed"), "col-8");
        style(m, d, find(m, "p", "Specific key features of ProCuity"), "separator, col-8");
        dropEmptyLastCells(m, "columns");
        ["About Stryker", "Media contact"].forEach((label) => joinLabel(m, d, label));
        style(m, d, find(m, "p", "About Stryker"), null);
        style(m, d, find(m, "p", "Media contact"), null);
        const refs = m.querySelector("ol");
        stripListNumbers(m, refs);
        style(m, d, refs, "disclaimer");
        superscript(m, d);
      }
    ],
    // a-clearer-vision-of-surgery-stryker-releases-its-next-generation-of-advanced-surgical-cameras
    "https://www.stryker.com/us/en/about/news/2023/a-clearer-vision-of-surgery-stryker-releases-its-next-generation-of-advanced-surgical-cameras.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        spacerBefore(m, d, [...m.querySelectorAll("p, a")].find((el) => txt(el) === "1788 Camera hero"), "spacer");
        breakAfter(m, d, m.querySelector("h2"));
        breakBefore(m, d, blockTable(m, "video"), null);
        const media = find(m, "p", "Media contacts");
        breakBefore(m, d, media, null);
        spacerBefore(m, d, media, "spacer, small");
        spacerBefore(m, d, m.querySelector("ol"), "spacer");
        superscript(m, d);
      }
    ],
    // stryker-receives-fda-clearance-for-optablate-bvn-ablation-system
    "https://www.stryker.com/us/en/about/news/2025/stryker-receives-fda-clearance-for-optablate-bvn-ablation-system.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/in-the-news");
        const body = find(m, "p", "PORTAGE, Mich., USA");
        spacerBefore(m, d, body, "spacer, small");
        const img = [...m.querySelectorAll("p")].find((p) => txt(p) === "OptaBlate-BVN-ablation-vertebral-body");
        const key = find(m, "p", "Key features of the system include");
        if (img && key && !blockTable(m, "columns")) {
          const rest = sectionOf(m, key).filter((n) => !isSectionMetadata(n));
          sectionOf(m, key).filter(isSectionMetadata).forEach((t) => t.remove());
          const hr = rest[0].previousElementSibling;
          const table = WebImporter.Blocks.createBlock(d, { name: "Columns (columns-50-50, image-border-gray)", cells: [[[img], rest]] });
          hr.after(table);
        }
        style(m, d, body, "join");
        const notes = find(m, "p", "*Chronic low back pain");
        const refs = [...m.querySelectorAll("p")].find((p) => txt(p) === "References");
        breakBefore(m, d, refs, "disclaimer, bold-body");
        style(m, d, notes, null);
        breakBefore(m, d, notes, null);
        spacerBefore(m, d, notes, "spacer, small");
        spacerBefore(m, d, refs, "spacer, small");
        superscript(m, d);
      }
    ],
    // stryker-s-neuroform-atlas--stent-system-granted-an-expanded-indi
    "https://www.stryker.com/us/en/about/news/2020/stryker-s-neuroform-atlas--stent-system-granted-an-expanded-indi.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews");
        dropLeadingSpacer(m);
        const h1 = m.querySelector("h1");
        style(m, d, h1, null);
        const img = [...m.querySelectorAll("p")].find((p) => /atlas-1/.test(p.innerHTML) && p.querySelector("a"));
        breakAfter(m, d, img, { keepStyle: true });
        spacerBefore(m, d, m.querySelector("ol"), "spacer, small");
        superscript(m, d);
      }
    ],
    // single news-detail pages
    // nurses-in-the-or
    "https://www.stryker.com/us/en/surgical-technologies/news/nurses-in-the-or.html": [
      (m, d) => {
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          const v = txt(td).split(",").map((x) => x.trim());
          if (v.includes("join")) {
            const rest = v.filter((x) => x !== "join");
            if (rest.length) td.textContent = rest.join(", ");
            else t.remove();
          }
        }));
        tags(m, "stryker:business-unit/surgical_technologies, stryker:content-type/news");
        const lead = WebImporter.Blocks.createBlock(d, { name: "Section Metadata", cells: { style: "spacer" } });
        m.prepend(lead, d.createElement("hr"));
        style(m, d, find(m, "p", "\u201CTogether, we can make surgical smoke"), "p-1-5, col-8");
        style(m, d, blockTable(m, "video"), "col-8");
        style(m, d, find(m, "p", "Take the first step toward a smoke-free OR"), "p-1-5, col-8");
        style(m, d, find(m, "p", "Knowing that the journey to a smoke-free"), "col-8");
        style(m, d, blockTable(m, "marketo form"), "col-8");
        style(m, d, find(m, "p", "Back to trending topics"), "col-8");
        m.setAttribute("data-meta-theme", "full-width");
      }
    ],
    // protect-your-patients-and-your-or-staff
    "https://www.stryker.com/us/en/surgical-technologies/news/protect-your-patients-and-your-or-staff.html": [
      (m, d) => {
        m.setAttribute("data-meta-theme", "full-width");
        tags(m, "stryker:business-unit/surgical_technologies, stryker:content-type/news");
        const lead = WebImporter.Blocks.createBlock(d, { name: "Section Metadata", cells: { style: "spacer" } });
        m.prepend(lead, d.createElement("hr"));
        const campaign = [...m.querySelectorAll("h2")].find((h) => txt(h).startsWith("Stryker\u2019s Smoke-Free OR Campaign"));
        if (campaign) {
          breakBefore(m, d, campaign, null);
          style(m, d, m.querySelector("h1"), "ps-0");
          style(m, d, retag(m, d, campaign, "h1"), "h1-0-8");
        }
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          if (txt(td) === "disclaimer, references-body-lines") td.textContent = "disclaimer";
        }));
      }
    ],
    // reduce-cauti-icu-primafit
    "https://www.stryker.com/us/en/sage/news/2024/reduce-cauti-icu-primafit.html": [
      (m, d) => {
        formPageBodyL(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2, stryker:business-unit/SAGE");
        inlineReferencesToList(m, d);
      }
    ],
    // surgical-site-infections-safety-savings
    "https://www.stryker.com/us/en/sage/news/2024/surgical-site-infections-safety-savings.html": [
      (m, d) => {
        formPageBodyL(m, d, { references: true });
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage, stryker:content-type/news/sage/2, stryker:business-unit/SAGE");
        style(m, d, blockTable(m, "marketo form"), "form-with-aside, bold-body");
      }
    ],
    // successful-virtual-care-partnership-in-hospitals
    "https://www.stryker.com/us/en/smart-care/news/successful-virtual-care-partnership-in-hospitals.html": [
      (m, d) => {
        var _a;
        formPageBodyL(m, d);
        const vBanner = [...m.querySelectorAll("h2")].find((h) => txt(h).startsWith("Interested in learning more?"));
        if (vBanner) {
          const em = vBanner.querySelector("em");
          if (em && ((_a = em.nextSibling) == null ? void 0 : _a.nodeName) !== "BR") {
            if (em.nextSibling && em.nextSibling.nodeType === 3 && !em.nextSibling.textContent.trim()) em.nextSibling.remove();
            em.after(d.createElement("br"));
          }
          style(m, d, vBanner, "h2-1-5, col-8");
        }
        tags(m, "stryker:content-type/news");
        m.querySelectorAll('a[href="/us/en/fragments/stryker/acute-care/en/business-unit/footer-links/master"]').forEach((a) => {
          a.href = "/us/en/fragments/stryker/acute-care/en/business-unit/footer-links/body-copy/master";
          if (a.textContent.includes("/fragments/")) a.textContent = a.getAttribute("href");
        });
      }
    ],
    // hospital-fall-prevention-with-smart-stretchers
    "https://www.stryker.com/us/en/acute-care/news/hospital-fall-prevention-with-smart-stretchers.html": [
      (m, d) => {
        formPageBodyL(m, d, { references: true });
        tags(m, "stryker:content-type/news");
      }
    ],
    // hospital-acquired-infection-prevention-strategies
    "https://www.stryker.com/us/en/sage/news/2025/hospital-acquired-infection-prevention-strategies.html": [
      (m, d) => {
        formPageBodyL(m, d, { references: true });
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage, stryker:content-type/news/sage/2, stryker:business-unit/SAGE");
      }
    ],
    // patient-skin-integrity-a-critical-factor-in-infection-prevention
    "https://www.stryker.com/us/en/sage/news/2025/patient-skin-integrity-a-critical-factor-in-infection-prevention.html": [
      (m, d) => {
        var _a;
        formPageBodyL(m, d, { references: true });
        const cImg = (_a = m.querySelector('a[href*="Sage-CHG-Cloths-Thumbnail"]')) == null ? void 0 : _a.closest("p");
        const cText = find(m, "p", "Help address bacteria");
        const cMore = [...m.querySelectorAll("p")].find((x) => txt(x) === "Learn more");
        if (cImg && cText && cMore) {
          [cImg, cText, cMore].forEach((el) => sectionOf(m, el).filter(isSectionMetadata).forEach((t) => t.remove()));
          const dup = cImg.nextElementSibling;
          if (dup && dup.tagName === "P" && !dup.querySelector("strong") && dup.querySelector('a[href="/us/en/sage/products/sage-chg-cloths"]')) dup.remove();
          mergeWithPrevious(m, cText);
          mergeWithPrevious(m, cMore);
          const block = WebImporter.Blocks.createBlock(d, { name: "Cards Corp (teaser, three-up)", cells: [[cImg.querySelector("a"), [cText, cMore]]] });
          cImg.replaceWith(block);
        }
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage, stryker:content-type/news/sage/2");
      }
    ],
    // why-powered-fleet-is-key-ems-fire-departments
    "https://www.stryker.com/us/en/emergency-care/news/2025/why-powered-fleet-is-key-ems-fire-departments.html": [
      (m, d) => {
        tags(m, "stryker:business-unit/ems/news/articles, stryker:content-type/news, stryker:business-unit/ems/news");
        m.setAttribute("data-meta-theme", "full-width, body-l");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          const v = txt(td).split(",").map((x) => x.trim());
          if (!v.some((x) => /^p-1(-\d+)?$/.test(x))) return;
          const rest = v.filter((x) => !/^p-1(-\d+)?$/.test(x));
          if (rest.length) td.textContent = rest.join(", ");
          else t.remove();
        }));
        const titleSection = sectionOf(m, m.querySelector("h1"));
        const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
        spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, "spacer");
        let banner = find(m, "p", "Want to learn more? Download the full eGuide");
        if (banner) {
          breakBefore(m, d, banner, null);
          banner = retag(m, d, banner, "h2");
          const sec = sectionOf(m, banner);
          sec.filter(isSectionMetadata).forEach((t) => t.remove());
          const rest = sectionOf(m, banner);
          rest[rest.length - 1].after(WebImporter.Blocks.createBlock(d, { name: "Section Metadata", cells: { style: "h2-1-5, h2-2-5", background: "bg-gold" } }));
        }
        style(m, d, blockTable(m, "marketo form"), "form-with-aside");
        serifBanner(m, d);
      }
    ],
    // lifepak35-15-lead-ecg-integration
    "https://www.stryker.com/us/en/emergency-care/news/2026/lifepak35-15-lead-ecg-integration.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:business-unit/ems/news, stryker:business-unit/ems, stryker:business-unit/ems/news/case-studies");
        m.setAttribute("data-meta-theme", "full-width, body-l");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          const v = txt(td).split(",").map((x) => x.trim());
          if (!v.some((x) => /^p-1(-\d+)?$/.test(x))) return;
          const rest = v.filter((x) => !/^p-1(-\d+)?$/.test(x));
          if (rest.length) td.textContent = rest.join(", ");
          else t.remove();
        }));
        const titleSection = sectionOf(m, m.querySelector("h1"));
        const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
        spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, "spacer");
        const box = [...m.querySelectorAll("h2")].find((h) => /learn(ing)? more\?/i.test(txt(h)));
        if (box) {
          const t = sectionOf(m, box).find(isSectionMetadata);
          if (t) t.remove();
          const sec = sectionOf(m, box);
          sec[sec.length - 1].after(WebImporter.Blocks.createBlock(d, { name: "Section Metadata", cells: { style: "h2-1-5", background: "bg-gold" } }));
        }
        style(m, d, blockTable(m, "marketo form"), "form-with-aside");
        const refsLabel = [...m.querySelectorAll("p")].find((x) => txt(x) === "References:");
        if (refsLabel) {
          const b = refsLabel.querySelector("strong");
          const u = d.createElement("u");
          u.textContent = "References:";
          (b || refsLabel).replaceWith(u);
          if (!b) refsLabel.append(u);
        }
        stripListNumbers(m, find(m, "li", "1. Thygesen"));
        style(m, d, find(m, "li", "Thygesen"), "disclaimer");
        serifBanner(m, d);
      }
    ],
    // close-the-gap-in-fecal-management
    "https://www.stryker.com/us/en/sage/news/2026/close-the-gap-in-fecal-management.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:business-unit/SAGE");
        m.setAttribute("data-meta-theme", "full-width, body-l");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          const v = txt(td).split(",").map((x) => x.trim());
          if (!v.some((x) => /^p-1(-\d+)?$/.test(x))) return;
          const rest = v.filter((x) => !/^p-1(-\d+)?$/.test(x));
          if (rest.length) td.textContent = rest.join(", ");
          else t.remove();
        }));
        const titleSection = sectionOf(m, m.querySelector("h1"));
        const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
        spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, "spacer");
        const box = [...m.querySelectorAll("h2")].find((h) => /learn(ing)? more\?/i.test(txt(h)));
        if (box) {
          const t = sectionOf(m, box).find(isSectionMetadata);
          if (t) t.remove();
          const sec = sectionOf(m, box);
          sec[sec.length - 1].after(WebImporter.Blocks.createBlock(d, { name: "Section Metadata", cells: { style: "h2-1-5", background: "bg-gold" } }));
        }
        style(m, d, blockTable(m, "marketo form"), "form-with-aside");
        serifBanner(m, d);
      }
    ],
    // life-saving-journey-inspires-community
    "https://www.stryker.com/us/en/emergency-care/news/2024/life-saving-journey-inspires-community.html": [
      (m, d) => {
        tags(m, "stryker:business-unit/ems/news/articles, stryker:content-type/news, stryker:business-unit/ems/news");
        const titleSection = sectionOf(m, m.querySelector("h1"));
        const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
        spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, "spacer");
        m.setAttribute("data-meta-theme", "full-width, body-l");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          const v = txt(td).split(",").map((x) => x.trim());
          if (!v.some((x) => BODY_L_REPLACES.includes(x))) return;
          const rest = v.filter((x) => !BODY_L_REPLACES.includes(x));
          if (rest.length) td.textContent = rest.join(", ");
          else t.remove();
        }));
        m.querySelectorAll("h2").forEach((h2) => breakBefore(m, d, h2, null));
        stripListNumbers(m, find(m, "li", "1. Beseems"));
        style(m, d, find(m, "li", "Beseems"), "disclaimer");
        spacerBefore(m, d, find(m, "li", "Beseems"), "spacer");
        style(m, d, find(m, "p", "Chasie Greathouse and Cherish Works"), "p-1");
        const caption = find(m, "p", "Chasie Greathouse and Cherish Works");
        if (caption && !caption.querySelector("em")) {
          const em = d.createElement("em");
          em.append(...caption.childNodes);
          caption.append(em);
        }
        spacerBefore(m, d, blockTable(m, "fragment"), "spacer");
      }
    ],
    // acute-care-training-and-education-resources
    "https://www.stryker.com/us/en/acute-care/news/acute-care-training-and-education-resources.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:business-unit/acute-care/news, stryker:business-unit/acute-care/news/articles");
        const titleSection = sectionOf(m, m.querySelector("h1"));
        const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
        spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, "spacer");
        m.setAttribute("data-meta-theme", "full-width, body-l");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          const v = txt(td).split(",").map((x) => x.trim());
          if (!v.some((x) => BODY_L_REPLACES.includes(x))) return;
          const rest = v.filter((x) => !BODY_L_REPLACES.includes(x));
          if (rest.length) td.textContent = rest.join(", ");
          else t.remove();
        }));
        m.querySelectorAll("h2").forEach((h2) => breakBefore(m, d, h2, null));
        spacerBefore(m, d, [...m.querySelectorAll("table")].filter(isSectionMetadata).find((t) => txt(t).includes("disclaimer")), "spacer");
      }
    ],
    // nurse-led-innovation-and-the-power-of-partnership
    "https://www.stryker.com/us/en/acute-care/news/nurse-led-innovation-and-the-power-of-partnership.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:custom/acute-care/acute-care-bu-news");
        const titleSection = sectionOf(m, m.querySelector("h1"));
        const afterTitle = titleSection[titleSection.length - 1].nextElementSibling;
        spacerBefore(m, d, afterTitle && afterTitle.nextElementSibling, "spacer");
        m.setAttribute("data-meta-theme", "full-width, body-l");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          const v = txt(td).split(",").map((x) => x.trim());
          if (!v.some((x) => BODY_L_REPLACES.includes(x))) return;
          const rest = v.filter((x) => !BODY_L_REPLACES.includes(x));
          if (rest.length) td.textContent = rest.join(", ");
          else t.remove();
        }));
        m.querySelectorAll("h2").forEach((h2) => breakBefore(m, d, h2, null));
        spacerBefore(m, d, [...m.querySelectorAll("table")].filter(isSectionMetadata).find((t) => txt(t).includes("disclaimer")), "spacer");
        const refs = [...m.querySelectorAll("p")].filter((p) => /^\d+\s/.test(txt(p)) && sectionOf(m, p).some((n) => isSectionMetadata(n) && txt(n).includes("disclaimer")));
        if (refs.length) {
          const ol = d.createElement("ol");
          refs[0].before(ol);
          refs.forEach((p) => {
            const li = d.createElement("li");
            li.append(...p.childNodes);
            li.normalize();
            if (li.firstChild && li.firstChild.nodeType === 3) li.firstChild.textContent = li.firstChild.textContent.replace(/^\s*\d+\s+/, "");
            ol.append(li);
            p.remove();
          });
        }
      }
    ],
    // stryker-highlights-commitment-to-advanced-digital-healthcare
    "https://www.stryker.com/us/en/about/news/2021/stryker-highlights-commitment-to-advanced-digital-healthcare.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/Features");
      }
    ],
    // fda-authorizes-production-of-non-sterile-hoods-and-togas
    "https://www.stryker.com/us/en/about/news/2020/fda-authorizes-production-of-non-sterile-hoods-and-togas.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/corporatenews, stryker:content-type/news/covid-19");
      }
    ],
    // stryker-is-a-gallup-exceptional-workplace-for-the-13th-year
    "https://www.stryker.com/us/en/about/news/2020/stryker-is-a-gallup-exceptional-workplace-for-the-13th-year.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
      }
    ],
    // people-magazine-names-stryker-as-one-of-its-companies-that-care
    "https://www.stryker.com/us/en/about/news/2021/people-magazine-names-stryker-as-one-of-its-companies-that-care-.html": [
      (m, d) => {
        tags(m, "stryker:content-type/awards, stryker:content-type/news, stryker:content-type/news/Features, stryker:content-type/corporatenews, stryker:content-type/news/cr");
        superscript(m, d);
        m.querySelectorAll('a[href="/us/en/about/corporate-responsibility"] u').forEach((u) => {
          u.textContent = u.textContent.toUpperCase();
        });
      }
    ],
    // people-magazine-names-stryker-as-one-of-its-companies-that-care-2022
    "https://www.stryker.com/us/en/about/news/2022/people-magazine-names-stryker-as-one-of-its-companies-that-care-2022.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        superscript(m, d);
      }
    ],
    // stryker-announces-definitive-agreement-to-acquire-inari-medical-inc
    "https://www.stryker.com/us/en/about/news/2025/stryker-announces-definitive-agreement-to-acquire-inari-medical-inc.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        dropSpacerAfter(m, m.querySelector("h1"));
      }
    ],
    // stryker-signs-definitive-agreement-acquire-amplitude-vascular-systems
    "https://www.stryker.com/us/en/about/news/2026/stryker-signs-definitive-agreement-acquire-amplitude-vascular-systems.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news, stryker:content-type/corporatenews");
        socialShareAfter(m, d, find(m, "p", "Read full press release here"));
      }
    ],
    // rebuilding-what-s-been-broken
    "https://www.stryker.com/us/en/about/news/features/rebuilding-what-s-been-broken-.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/Features");
        m.querySelectorAll("ol > li").forEach((li) => {
          const t = li.firstChild;
          if (t && t.nodeType === 3) t.textContent = t.textContent.replace(/^\s*\d+:\s*/, "");
        });
        style(m, d, m.querySelector("ol > li"), "disclaimer");
      }
    ],
    // revealing-character-rebuilding-lives
    "https://www.stryker.com/us/en/about/news/features/revealing-character--rebuilding-lives-.html": [
      (m, d) => {
        tags(m, "stryker:Stryker-SEO-Tags/covid19, stryker:content-type/news, stryker:Stryker-SEO-Tags/coronavirus, stryker:Stryker-SEO-Tags/covid-19, stryker:content-type/news/Features, stryker:content-type/news/covid-19");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          const v = txt(td).split(",").map((x) => x.trim());
          if (v.includes("join")) {
            const rest = v.filter((x) => x !== "join");
            if (rest.length) td.textContent = rest.join(", ");
            else t.remove();
          }
        }));
        sizedTextToH3(m, d);
      }
    ],
    // trees-landfills-and-the-environment
    "https://www.stryker.com/us/en/about/news/features/trees--landfills-and-the-environment.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news/Features");
        style(m, d, m.querySelector("h1"), "h1-42");
      }
    ],
    // bpci-a-team-last-but-not-least
    "https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/_bpci_-a-team-_-last-but-not-least-.html": [
      (m, d) => {
        dropTextTag(m, d, "color-teal");
        m.querySelectorAll("p > strong > a").forEach((a) => {
          if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d);
        });
      }
    ],
    // bpci-advanced-calendar-updated
    "https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/bpci-advanced-calendar--updated-.html": [
      (m, d) => {
        dropTextTag(m, d, "color-teal");
        m.querySelectorAll("p > strong > a").forEach((a) => {
          if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d);
        });
      }
    ],
    // meet-the-bpci-a-team-take-two
    "https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/meet-the--bpci--a-team---take-two-.html": [
      (m, d) => {
        dropTextTag(m, d, "color-teal");
        m.querySelectorAll("p > strong > a").forEach((a) => {
          if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d);
        });
      }
    ],
    // meet-the-bpci-a-team-take-four
    "https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/meet-the-_bpci_-a-team--take-four-.html": [
      (m, d) => {
        dropTextTag(m, d, "color-teal");
        m.querySelectorAll("p > strong > a").forEach((a) => {
          if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d);
        });
      }
    ],
    // meet-the-bpci-a-team-take-three
    "https://www.stryker.com/us/en/joint-replacement/sps-blog/2018/meet-the-_bpci_-a-team--take-three-.html": [
      (m, d) => {
        dropTextTag(m, d, "color-teal");
        m.querySelectorAll("p > strong > a").forEach((a) => {
          if (/^(GO )?BACK$/.test(txt(a.parentElement.parentElement))) underlineLinks(a.parentElement, d);
        });
      }
    ],
    // target-tetra-gets-510k-clearance
    "https://www.stryker.com/us/en/neurovascular/news/target-tetra-gets-510k-clearance.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:custom/neurovascular/neurovascular-bu-news");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          const v = txt(td).split(",").map((x) => x.trim());
          if (v.includes("join")) {
            const rest = v.filter((x) => x !== "join");
            if (rest.length) td.textContent = rest.join(", ");
            else t.remove();
          }
        }));
      }
    ],
    // stryker-receives-multi-million-dollar-grant-to-open-r-d-lab-in-a
    "https://www.stryker.com/us/en/about/news/2021/stryker-receives-multi-million-dollar-grant-to-open-r-d-lab-in-a.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/in-the-news");
        dropEmptyLastCells(m, "columns");
      }
    ],
    // changing-the-course-of-healthcare-in-under-resourced-communities
    "https://www.stryker.com/us/en/about/news/features/changing-the-course-of-healthcare-in-under-resourced-communities.html": [
      (m, d) => {
        tags(m, "stryker:content-type/news, stryker:content-type/news/Features");
        photoPairColumns(m, d, m.querySelector('a[href*="Rwanda%20surgical%20center%20img-2"]'));
        photoPairColumns(m, d, m.querySelector('a[href*="Jess%20F%20with%20baby%20Sandrine"]'));
        sizedTextToH3(m, d);
      }
    ],
    // cns-impact-through-innovation-and-implementation-of-primafit-external-urine-management-system-for-females
    "https://www.stryker.com/us/en/sage/news/2021/cns-impact-through-innovation-and-implementation-of-primafit-external-urine-management-system-for-females.html": [
      (m, d) => {
        labelsToSubheads(m, d, ["Background", "Intervention", "Results", "Conclusion", "About the Clinicians"]);
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news/sage/4, stryker:content-type/news");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          if (txt(td) === "disclaimer, references-body-lines") td.textContent = "disclaimer";
        }));
        inlineReferencesToList(m, d);
        const uti = find(m, "p", "Urinary tract infections (UTIs) are one of the most common");
        style(m, d, uti, null);
        if (uti) {
          const em = d.createElement("em");
          em.append(...uti.childNodes);
          uti.append(em);
          retag(m, d, uti, "h2");
        }
      }
    ],
    // new-safety-advisory-from-the-joint-commission
    "https://www.stryker.com/us/en/sage/news/2021/new-safety-advisory-from-the-joint-commission.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
      }
    ],
    // primafit-device-updates
    "https://www.stryker.com/us/en/sage/news/2021/primafit-device-updates.html": [
      (m, d) => {
        labelsToSubheads(m, d, ["Developed in partnership with clinicians for better outcomes", "New enhancements for better care", "Addressing the #1 CAUTI risk factor", "No catheter. No CAUTI.\u2122"]);
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => t.querySelectorAll("td").forEach((td) => {
          if (txt(td) === "disclaimer, references-body-lines") td.textContent = "disclaimer";
        }));
        dropTextTag(m, d, "color-teal");
        const more = find(m, "p", "To learn more about how Sage can help");
        if (more && !more.querySelector("em")) {
          const em = d.createElement("em");
          em.append(...more.childNodes);
          more.append(em);
        }
        style(m, d, more, null);
        mergeWithPrevious(m, more);
        style(m, d, more, null);
        inlineReferencesToList(m, d);
      }
    ],
    // sage-supports-the-family-health-partnership-clinic-in-mchenry-co
    "https://www.stryker.com/us/en/sage/news/2021/sage-supports-the-family-health-partnership-clinic-in-mchenry-co.html": [
      (m, d) => {
        labelsToSubheads(m, d, ["Raising funds and awareness at the Care4Breast Cancer 5K", "Helping our neighbors", "Donate today \u2013 any amount makes a difference!"]);
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
      }
    ],
    // can-brushing-your-teeth-keep-you-healthy-in-the-hospital
    "https://www.stryker.com/us/en/sage/news/2022/can-brushing-your-teeth-keep-you-healthy-in-the-hospital.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
      }
    ],
    // ecri-reports-nvhap-as-a-top-threat-to-patient-safety-in-2022
    "https://www.stryker.com/us/en/sage/news/2022/ecri-reports-nvhap-as-a-top-threat-to-patient-safety-in-2022.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
      }
    ],
    // evergreen-medical-uses-a-kinder-gentler-presurgical-skin-prep
    "https://www.stryker.com/us/en/sage/news/2022/evergreen-medical-uses-a-kinder-gentler-presurgical-skin-prep.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/4");
      }
    ],
    // focusrn-website-is-now-available
    "https://www.stryker.com/us/en/sage/news/2022/focusrn-website-is-now-available.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
      }
    ],
    // health-affairs-urges-policy-makers-to-confront-pneumonia-threat
    "https://www.stryker.com/us/en/sage/news/2022/health-affairs-urges-policy-makers-to-confront-pneumonia-threat.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
        inlineReferencesToList(m, d);
      }
    ],
    // infection-control-today-article-about-waterborne-pathogens
    "https://www.stryker.com/us/en/sage/news/2022/infection-control-today-article-about-waterborne-pathogens.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
        inlineReferencesToList(m, d);
      }
    ],
    // joint-commission-barbara-quinn-interview-nv-hap-prevention
    "https://www.stryker.com/us/en/sage/news/2022/joint-commission-barbara-quinn-interview-nv-hap-prevention.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news");
        stripListNumbers(m, find(m, "li", "1. The Joint Commission"));
        style(m, d, find(m, "li", "The Joint Commission: Preventing"), "disclaimer");
      }
    ],
    // poster-presented-at-wocn-shows-comfort-shield-reduces-iad
    "https://www.stryker.com/us/en/sage/news/2022/poster-presented-at-wocn-shows-comfort-shield-reduces-iad.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news/sage/4, stryker:content-type/news");
        inlineReferencesToList(m, d);
      }
    ],
    // preoperative-strategy-to-reduce-the-risk-of-surgical-site-infect
    "https://www.stryker.com/us/en/sage/news/2022/preoperative-strategy-to-reduce-the-risk-of-surgical-site-infect.html": [
      (m, d) => {
        labelsToSubheads(m, d, ["Surgical Technology International article recommends using chlorhexidine-impregnated cloths instead of a chlorhexidine solution"]);
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
      }
    ],
    // sage-launches-journey-to-zero-to-help-reduce-nurse-injury
    "https://www.stryker.com/us/en/sage/news/2022/sage-launches-journey-to-zero-to-help-reduce-nurse-injury.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
      }
    ],
    // stryker-sea-and-mccd-help-clean-up-hickory-grove-highlands
    "https://www.stryker.com/us/en/sage/news/2022/stryker-sea-and-mccd-help-clean-up-hickory-grove-highlands.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
      }
    ],
    // stryker-womens-network-at-sage-supports-international-womens-day
    "https://www.stryker.com/us/en/sage/news/2022/stryker-womens-network-at-sage-supports-international-womens-day.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
      }
    ],
    // a-magical-celebration-in-cary
    "https://www.stryker.com/us/en/sage/news/2023/a-magical-celebration-in-cary.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
      }
    ],
    // iu-health-decreases-urinary-catheter-usage-and-cauti-rates
    "https://www.stryker.com/us/en/sage/news/2023/iu-health-decreases-urinary-catheter-usage-and-cauti-rates.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/4");
      }
    ],
    // journey-to-zero-program-helps-protect-healthcare-workers
    "https://www.stryker.com/us/en/sage/news/2023/journey-to-zero-program-helps-protect-healthcare-workers.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
      }
    ],
    // nyc-medical-center-implementation-of-external-female-catheter-av
    "https://www.stryker.com/us/en/sage/news/2023/nyc-medical-center-implementation-of-external-female-catheter-av.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news");
        inlineReferencesToList(m, d);
      }
    ],
    // shea-oral-care-reduction-in-non-ventilator-associated-pneumonia
    "https://www.stryker.com/us/en/sage/news/2023/shea-oral-care-reduction-in-non-ventilator-associated-pneumonia.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news/sage/4, stryker:content-type/news");
        inlineReferencesToList(m, d);
      }
    ],
    // study-shows-sepsis-occurred-in-20-percent-of-nv-hap-patients
    "https://www.stryker.com/us/en/sage/news/2023/study-shows-sepsis-occurred-in-20-percent-of-nv-hap-patients.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
        inlineReferencesToList(m, d);
      }
    ],
    // stryker-advances-urology-portfolio-launch-flexible-ureteroscope
    "https://www.stryker.com/us/en/endoscopy/news/stryker-advances-urology-portfolio-launch-flexible-ureteroscope.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:business-unit/endoscopy");
        style(m, d, [...m.querySelectorAll("p")].find((p) => txt(p) === "F88 ureteroscope"), "image-1-2, col-8");
        style(m, d, find(m, "p", "To learn more, visit Stryker"), "col-8");
      }
    ],
    // sage-launches-new-multi-position-mats-to-help-or-nurses-safely-t
    "https://www.stryker.com/us/en/sage/news/2022/sage-launches-new-multi-position-mats-to-help-or-nurses-safely-t.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
      }
    ],
    // sea-promotes-social-responsibility-with-tree-planting-event-
    "https://www.stryker.com/us/en/sage/news/2022/sea-promotes-social-responsibility-with-tree-planting-event-.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/3");
      }
    ],
    // the-journey-to-zero-program-supports-nurse-safety
    "https://www.stryker.com/us/en/sage/news/2022/the-journey-to-zero-program-supports-nurse-safety.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/1");
      }
    ],
    // study-validates-the-value-of-mobilty-for-older-patients
    "https://www.stryker.com/us/en/sage/news/2023/study-validates-the-value-of-mobilty-for-older-patients.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2");
      }
    ],
    // 2-percent-chlorhexidine-gluconate-cloth-ssi-prevention
    "https://www.stryker.com/us/en/sage/news/2024/2-percent-chlorhexidine-gluconate-cloth-ssi-prevention.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:content-type/news, stryker:content-type/news/sage/2, stryker:business-unit/SAGE");
      }
    ],
    // aeds-role-in-athletics
    "https://www.stryker.com/us/en/emergency-care/news/2024/aeds-role-in-athletics.html": [
      (m, d) => {
        bodyLRepresentative(m, d);
        tags(m, "stryker:business-unit/ems/news/articles, stryker:content-type/news");
        spacerBefore(m, d, [...m.querySelectorAll("h3")].find((h) => txt(h) === "Learn More"), "spacer");
        mergeWithPrevious(m, find(m, "p", "Knowing when to use an AED"));
        const refs = [...m.querySelectorAll("ol")].find((ol) => txt(ol).includes("Rothmier"));
        if (refs) refs.replaceWith(...[...refs.children].map((li) => {
          const p = d.createElement("p");
          p.append(...li.childNodes);
          return p;
        }));
      }
    ],
    // introducing-ip-bravoe-a-new-standard-in-or-integration
    "https://www.stryker.com/us/en/endoscopy/news/introducing-ip-bravoe-a-new-standard-in-or-integration.html": [
      (m, d) => {
        m.setAttribute("data-meta-theme", "body-l");
        tags(m, "stryker:content-type/news, stryker:business-unit/endoscopy");
        style(m, d, find(m, "p", "As surgical environments evolve"), null);
        const close = find(m, "p", "The future of");
        style(m, d, close, null);
        close == null ? void 0 : close.querySelectorAll("em").forEach((em) => em.replaceWith(...em.childNodes));
      }
    ],
    // school-safety-staff-communication
    "https://www.stryker.com/us/en/smart-care/news/school-safety-staff-communication.html": [
      (m, d) => {
        m.setAttribute("data-meta-theme", "body-l");
        tags(m, "stryker:content-type/news, stryker:business-unit/acute-care/news");
        style(m, d, find(m, "p", "In today"), null);
        m.querySelectorAll("h3").forEach((h3) => breakBefore(m, d, h3, null));
        [...m.querySelectorAll("table")].filter(isSectionMetadata).forEach((t) => {
          const row = [...t.querySelectorAll("tr")].find((tr) => txt(tr.cells[0]).toLowerCase() === "style");
          if (!row) return;
          const rest = txt(row.cells[1]).split(",").map((v) => v.trim()).filter((v) => v && v !== "p-1-25");
          if (rest.length) row.cells[1].textContent = rest.join(", ");
          else if (t.querySelectorAll("tr").length <= 2) t.remove();
          else row.remove();
        });
      }
    ],
    // how-augmented-reality-can-help-care-teams-plan--design-and-const
    "https://www.stryker.com/us/en/about/news/2024/features/how-augmented-reality-can-help-care-teams-plan--design-and-const.html": [
      (m, d) => {
        m.setAttribute("data-meta-theme", "full-width, body-l");
        tags(m, "stryker:content-type/news/product-bulletins, stryker:content-type/news, stryker:content-type/news/Features, stryker:content-type/news/advanced-digital-healthcare");
        const cols = blockTable(m, "columns");
        if (cols && !sectionOf(m, cols).some(isSectionMetadata)) {
          const section = sectionOf(m, cols);
          section[section.length - 1].after(WebImporter.Blocks.createBlock(d, { name: "Section Metadata", cells: { style: "full-bleed", background: "light-gray" } }));
        }
      }
    ],
    // advancing-surgical-education-highlights-from-ispies-at-ircad
    "https://www.stryker.com/us/en/endoscopy/news/advancing-surgical-education-highlights-from-ispies-at-ircad.html": [
      (m, d) => {
        var _a, _b;
        m.setAttribute("data-meta-theme", "full-width, body-l");
        tags(m, "stryker:business-unit/endoscopy, stryker:content-type/news");
        const body = find(m, "p", "In mid-October, Endoscopy");
        style(m, d, body, null);
        m.querySelectorAll("h2").forEach((h2) => {
          if (h2.querySelector("em") || !txt(h2)) return;
          const em = d.createElement("em");
          em.append(...h2.childNodes);
          h2.append(em);
        });
        const spacer = (_b = (_a = sectionOf(m, m.querySelector("h1"))[0]) == null ? void 0 : _a.nextElementSibling) == null ? void 0 : _b.nextElementSibling;
        if (isSectionMetadata(spacer) && !blockTable(m, "social share corp")) {
          style(m, d, spacer, "spacer,small");
          socialShareAfter(m, d, spacer);
          spacerBefore(m, d, body, "spacer");
        }
      }
    ]
  }, Object.fromEntries(["april", "may", "december", "january", "february", "march", "june", "july", "november"].map((p) => [jr45(p), JR45_TITLE]))), {
    [jr45("october")]: [
      ...JR45_TITLE,
      (main) => blocks(main, /^columns \(gray-2, headline-serif-copy\)$/).forEach((t) => setVariants2(t, ["gray-2", "headline-copy", "serif"]))
    ],
    [page("about/corporate-responsibility/employee-benefits-and-resources")]: [
      (main) => setTheme(main, "xlarge-copy, serif-copy")
    ],
    [page("nse/products/heavy-duty-attachments/cutting-accessories")]: [
      (main) => setTheme(main, "large-headlines, xlarge-copy, serif-copy")
    ],
    [page("nse/products/mis-attachments/accessories")]: [
      (main) => replaceStyle(main, "tabbed", "tabbed, light-gray-titles")
    ],
    [page("nse/products/mis-attachments/cutting-accessories")]: [
      (main) => blocks(main, /^columns \(columns 67 33, gray last, plain-bold\)$/).forEach((t) => setVariants2(t, ["columns 67 33", "product-details"])),
      (main) => blocks(main, /^columns \(stack\)$/).forEach((t) => addVariants(t, "product-names"))
    ],
    [page("training-and-education/medical-and-surgical-equipment--/endoscopy/medical-education/resources/colorectal-surgery")]: [
      (main) => blocks(main, /^columns \(product-names, xlarge-copy\)$/).forEach((t) => setVariants2(t, ["xlarge-copy"]))
    ],
    [page("training-and-education/medical-and-surgical-equipment--/endoscopy/medical-education/resources/plastic-surgery")]: [
      // the video title on one heading ("The Ergonomics and Utility of SPY-PHI")
      (main) => withText(main, "h3", "The Ergonomics and Utility").forEach((h) => {
        const next = h.nextElementSibling;
        if ((next == null ? void 0 : next.tagName) !== "H3" || norm2(next.textContent) !== "of SPY-PHI") return;
        h.querySelector("strong").textContent = "The Ergonomics and Utility of SPY-PHI";
        next.remove();
      })
    ],
    [page("training-and-education/medical-and-surgical-equipment--/neurosurgical/medical-education/events")]: [
      (main) => blocks(main, /^columns$/).forEach((t) => addVariants(t, "event-cards"))
    ],
    [page("training-and-education/orthopaedics/joint-replacement/OR_Staff")]: [
      (main) => withText(main, "h5", "Want more Mako educational information?").forEach((h) => boldHeading(rename3(h, "h3"))),
      (main) => setTheme(main, "large-headlines, xlarge-copy, or-staff")
    ]
  }), Object.fromEntries(["accelerate", "assist", "assure"].map((p) => [
    page(`spine/products/bacs-balance-acs/index/${p}`),
    [
      (main) => heroes2(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => setTheme(main, "bacs")
    ]
  ]))), {
    [page("training-and-education/orthopaedics/spine/spine-medical-education/on-demand-webinars")]: [
      (main) => named(main, "local nav corp (border)").forEach((t) => setVariants2(t, ["overlay"])),
      (main) => named(main, "marketo form").forEach((t) => setVariants2(t, ["two-thirds"]))
    ],
    [page("training-and-education/orthopaedics/trauma-extremities/teach/TEACH-Landing-Page/TEACH-Thank-You")]: [
      (main) => named(main, "columns (columns 50 50)").forEach((t) => addVariants(t, "page-title")),
      (main) => replaceStyle(main, "separator, image-link, center", "image-link, center")
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/skill-connect")]: [
      (main) => heroes2(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => named(main, "columns (columns 50 50, large-copy)").forEach((t) => addVariants(t, "lowered-text")),
      (main) => setTheme(main, "large-copy, skill")
    ],
    [page("training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities")]: [
      // the hero section without a style, and no spacer section after it
      (main) => metaWithStyle(main, "white-text").forEach((t) => t.remove()),
      (main) => metaWithStyle(main, "spacer").slice(0, 1).forEach(removeEmptySection),
      (main) => named(main, "columns (stack)").forEach((t) => addVariants(t, "course-boxes")),
      (main) => setTheme(main, "large-headlines, te-vlc")
    ],
    // ---- step 3b pages (see the helpers above page()) ----
    // ThermaClear: the 43.75px Futura bold lines are headline-box Heading 3 lines (49px, the
    // nearest level), the 24.5px intro the theme `xxlarge-copy`, the dark gradient demo box
    // Panel `dark`, the cells' 28px Egyptienne lines Heading 3 + Italic
    [page("endoscopy/products/thermaclear")]: [
      (main, doc) => {
        const [first] = linesTo(main, ["Next generation fluid management", "Designed for efficiency in urologic procedures"], "h3");
        if (first) style(main, doc, first, "headline-box, center");
      },
      (main, doc) => {
        const [first] = linesTo(main, ["Sleek.", "Powerful.", "Designed with you in mind."], "h3");
        if (first) style(main, doc, first, "separator, headline-box");
      },
      (main, doc) => {
        const p = withText(main, "p", "Fluid management, made easy.")[0];
        if (!p) return;
        breakBefore(main, doc, p, "headline-box");
        rename3(p, "h3");
      },
      (main) => blocks(main, /^panel \(left, large-titles\)$/).forEach((t) => addVariants(t, "dark")),
      (main) => blocks(main, /^columns \(columns[- ]50[- ]50, large-titles/).forEach(cellSubtitles),
      // the source gaps (1440px): hero → first line 397px, the box → intro 107px, the demo box
      // 5% + 5% of the row above and below it (about 140px), the closing lines → the cells 122px
      (main) => dropSpacerAfter(main, heroes2(main)[0]),
      (main) => dropSpacerAfter(main, withText(main, "h3", "Next generation fluid management")[0]),
      (main) => dropSpacerAfter(main, withText(main, "h3", "Sleek.")[0]),
      (main, doc) => blocks(main, /^panel \(/).slice(0, 1).forEach((t) => spacerBefore(main, doc, t, "spacer, xxlarge")),
      (main, doc) => blocks(main, /^video\b/).slice(0, 1).forEach((t) => spacerBefore(main, doc, t, "spacer, xxlarge")),
      formTwoPerRow,
      (main) => addThemes(main, "large-headlines", "xxlarge-copy")
    ],
    // 1788 Platform (general surgery, thoracic, urology): the 35px lines (Egyptienne + gold
    // Futura) headline-box Heading 4 (2.5vw), the 28px Egyptienne paragraphs headline-box
    // Heading 2 (2vw), the cells' 28px two-tone titles Heading 2 in Columns `large-titles`
    [page("endoscopy/products/1788-platform/general-surgery")]: [
      (main) => deadAnchors(main, "#about"),
      (main, doc) => {
        const head = boxLine(main, doc, lineStarting(main, "Experience a new wave of"), "h4");
        const bold = head && [...head.childNodes].find((n) => {
          var _a;
          return n.nodeType === 1 && ((_a = n.querySelector) == null ? void 0 : _a.call(n, "strong, em"));
        });
        const strong = head && (bold || head.querySelector("strong, em"));
        head == null ? void 0 : head.querySelectorAll("strong > br:first-child, em > br:first-child").forEach((br) => br.remove());
        if (strong && !head.querySelector("br")) {
          let top = strong;
          while (top.parentElement && top.parentElement !== head) top = top.parentElement;
          top.before(doc.createElement("br"));
          const w = doc.createTreeWalker(top, 4);
          const t = w.nextNode();
          if (t) t.textContent = t.textContent.trimStart();
        }
        boxLine(main, doc, lineStarting(main, "Equipped with the ability"), "h2");
      },
      (main, doc) => ["Fluorescence Imaging,", "1788 Platform: laparoscopic", "1788 Platform: clinical footage"].forEach((t) => boxLine(main, doc, lineStarting(main, t), "h4", ["no-arrow"])),
      (main, doc) => boxLine(main, doc, lineStarting(main, "The use of fluorescence imaging"), "h2"),
      (main) => blocks(main, /^columns \(columns[- ]50[- ]50, xlarge-serif-copy\)$/).forEach((t) => {
        t.querySelectorAll("td > p").forEach((el) => {
          if (el.querySelector(":scope > em > strong, :scope > strong > em") && el.querySelector("br")) rename3(el, "h2");
        });
        addVariants(t, "large-titles");
      }),
      formTwoPerRow,
      (main) => addThemes(main, "large-headlines")
    ],
    [page("endoscopy/products/1788-platform/thoracic")]: [
      (main, doc) => ["The 1788 Platform is cleared", "CYTALUX, manufactured by"].forEach((t) => boxLine(main, doc, lineStarting(main, t), "h2", ["spacer"])),
      (main) => blocks(main, /^columns \(columns[- ]50[- ]50\)$/).forEach((t) => addVariants(t, "xlarge-serif-copy")),
      formTwoPerRow,
      (main) => addThemes(main, "large-headlines")
    ],
    [page("endoscopy/products/1788-platform/urology")]: [
      (main, doc) => {
        const intro = lineStarting(main, "Introducing the 1788 Platform, now equipped");
        const cta = intro && sectionOf(main, intro).find((el) => el.tagName === "P" && el !== intro);
        boxLine(main, doc, intro, "h2", ["cta-inset"]);
        if (cta) breakBefore(main, doc, cta, "cta-inset");
      },
      (main, doc) => ["Now Available:", "The future,", "Introducing Tone Mode"].forEach((t) => boxLine(main, doc, lineStarting(main, t), "h4")),
      formTwoPerRow,
      (main) => addThemes(main, "large-headlines", "xlarge-copy", "serif-copy")
    ],
    // iSuite (Connected OR, ProCare, room design): the 35px lines headline-box Heading 4, the
    // 42px (3vw) title Heading 3; the 8vw counters the cells' gold Heading 1 stat numbers (9vw);
    // the purple / teal / navy / grey titles in the text colour (no accent colour layer)
    [page("communications/systems/-isuite-experience/connected-or-operating-system")]: [
      (main, doc) => boxLine(main, doc, lineStarting(main, "Our Connected OR platform optimizes"), "h4"),
      (main) => {
        const h = lineStarting(main, "Innovation that empowers outcomes");
        if (h) rename3(h, "h3");
      },
      (main) => blocks(main, /^columns \(xlarge-copy\)$/).forEach((t) => t.querySelectorAll("td > h2").forEach((h) => {
        if (/^[\d.]+$/.test(norm2(h.textContent)) && h.querySelector("em, strong")) rename3(h, "h1");
      })),
      // the 24.5px Egyptienne line before the 3D experience link: Heading 2 + Italic
      (main, doc) => {
        var _a;
        const p = lineStarting(main, "Your customized integrated OR ecosystem");
        if (!p) return;
        const h = rename3(p, "h2");
        const em = doc.createElement("em");
        em.append(...h.childNodes);
        h.append(em);
        while (((_a = em.lastChild) == null ? void 0 : _a.nodeName) === "BR") em.lastChild.remove();
      },
      (main, doc) => {
        const title = lineStarting(main, "Contact a Communications Sales Rep");
        const form = named(main, "marketo form")[0];
        if (!title || !form) return;
        breakBefore(main, doc, form, "");
        boxLine(main, doc, title, "h2");
      }
    ],
    [page("communications/systems/-isuite-experience/procare-services")]: [
      (main) => blocks(main, /^columns$/).forEach((t) => {
        if (t.querySelector("td > h3")) addVariants(t, "plain-bold");
      }),
      (main, doc) => boxLine(main, doc, lineStarting(main, "Learn more about out ProCare"), "h4"),
      formTwoPerRow
    ],
    [page("communications/systems/-isuite-experience/room-design")]: [
      (main, doc) => {
        const head = boxLine(main, doc, lineStarting(main, "Design your OR with Stryker"), "h4");
        const next = head && lineStarting(main, "We know the importance of OR design");
        if (next) breakBefore(main, doc, next, "");
      },
      (main, doc) => boxLine(main, doc, lineStarting(main, "Streamlined OR design process"), "h4"),
      formTwoPerRow,
      (main) => addThemes(main, "large-headlines", "xlarge-copy", "serif-copy")
    ],
    // Mako SmartRobotics overview: the 2vw intro lines headline-box Heading 2; the line above the
    // hero image ("Are you ready for more?", the source carousel slide's own text, not imported)
    // a Heading 2 + Italic of its own; the gold bands' 31.5px white titles Heading 2 in the text
    // colour; "Mako 4" (3vw) headline-box Heading 3, "One system…" (2vw) Heading 2, "Integrated
    // with the Q Guidance System" (2.5vw) Heading 4; the 21px copy `xlarge-copy` (the fragment
    // keeps `large-copy`); the 24.5px Egyptienne title Heading 2 + Italic; the gold "MICS 3" title
    // Heading 3 (24.5px: no Columns level, the nearest)
    [page("joint-replacement/systems/Mako_SmartRobotics_Overview")]: [
      (main, doc) => {
        const first = lineStarting(main, "More procedures.");
        boxLine(main, doc, first, "h2");
        boxLine(main, doc, lineStarting(main, "The next generation of Mako"), "h2");
      },
      (main, doc) => {
        const hero = heroes2(main)[0];
        if (!hero || withText(main, "h2", "Are you ready for more?").length) return;
        const h = doc.createElement("h2");
        const em = doc.createElement("em");
        em.textContent = "Are you ready for ";
        const strong = doc.createElement("strong");
        strong.textContent = "more";
        h.append(em, strong, "?");
        hero.before(h, doc.createElement("hr"));
      },
      (main) => [
        "More applications in a single system",
        "More innovation to help improve your experience",
        "More integrated technologies"
      ].forEach((t) => withText(main, "h3", t).forEach((h) => rename3(h, "h2"))),
      (main) => {
        const h = lineStarting(main, "Introducing the latest advancements in SmartRobotics");
        if (h && !h.querySelector(":scope > em:only-child")) {
          const em = h.ownerDocument.createElement("em");
          em.append(...h.childNodes);
          h.append(em);
        }
      },
      (main, doc) => {
        const mako4 = withText(main, "p", "Mako 4")[0];
        const one = lineStarting(main, "One system.");
        const cells = mako4 && blocks(main, /^columns \(columns[- ]33[- ]67\)$/)[0];
        const q = lineStarting(main, "Integrated with the");
        const qText = lineStarting(main, "The Q Guidance System - an advanced");
        if (!mako4 || !one || !cells || !q || !qText) return;
        breakBefore(main, doc, cells, "full-bleed");
        breakBefore(main, doc, q, "full-bleed, headline-box");
        breakBefore(main, doc, qText, "full-bleed");
        boxLine(main, doc, mako4, "h3");
        rename3(one, "h2");
        const h4 = rename3(q, "h4");
        [...h4.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).forEach((n) => wrap(n, "strong"));
        addVariants(cells, "xlarge-copy");
      },
      (main) => withText(main, "h2", "MICS 3").forEach((h) => rename3(h, "h3")),
      // the Mako Spine / MICS 3 cells' 17.5px copy
      (main) => blocks(main, /^columns \(columns[- ]50[- ]50\)$/).filter((t) => /MICS 3/.test(t.textContent)).forEach((t) => addVariants(t, "large-copy")),
      (main) => addThemes(main, "large-headlines", "large-copy", "xlarge-copy")
    ],
    // step 3b (2026-12-03): the commitments fragment's Large Headlines (the 2.5vw "Together with
    // our customers…" box, the 3vw gold `gold-titles` Heading 3) need the page theme
    // `large-headlines`: a fragment has no page metadata of its own
    [page("about/corporate-responsibility/overview")]: [
      (main) => setTheme(main, [main.getAttribute("data-semantic-theme"), "large-headlines"].filter(Boolean).join(", "))
    ],
    [page("about/corporate-responsibility/giving-back")]: [
      // the intro: a paragraph, the Bold Heading 3 "Stryker’s global support", a paragraph
      (main, doc) => [...main.querySelectorAll("p")].filter((el) => [...el.querySelectorAll(":scope > strong")].some((b) => norm2(b.textContent) === "Stryker\u2019s global support")).forEach((para) => {
        const bold = [...para.querySelectorAll(":scope > strong")].find((b) => norm2(b.textContent) === "Stryker\u2019s global support");
        const before = doc.createElement("p");
        const after = doc.createElement("p");
        const kids = [...para.childNodes];
        const at = kids.indexOf(bold);
        before.append(...kids.slice(0, at));
        after.append(...kids.slice(at + 1));
        [before, after].forEach((el) => {
          el.querySelectorAll(":scope > br").forEach((br) => br.remove());
          el.normalize();
          el.childNodes.forEach((n) => {
            if (n.nodeType === 3) n.textContent = n.textContent.trim();
          });
        });
        const h3 = doc.createElement("h3");
        h3.append(bold);
        para.replaceWith(before, h3, after);
      })
    ],
    [page("surgical-technologies/services/instruments/contact-information")]: [
      (main) => posterSize(main, "AdobeStock_275515599-AVS", 1464, 824),
      (main) => named(main, "columns (blue all)").forEach((t) => {
        setVariants2(t, ["blue-all", "contact-boxes"]);
        t.querySelectorAll("td > p").forEach((para) => {
          if (/Opt\. 2 Then Opt\. [23]\s*\S+@stryker\.com$/.test(norm2(para.textContent))) splitLastLine(para);
        });
      })
    ],
    [page("surgical-technologies/services/instruments/new-accounts")]: [
      (main) => posterSize(main, "AdobeStock_313522943-AVS", 1464, 824),
      // the headline box: the title, then its line as a paragraph (plain)
      (main) => [...main.querySelectorAll("h3")].filter((h) => norm2(h.textContent).startsWith("New Accounts To Request")).forEach((h) => {
        const kids = [...h.childNodes];
        const br = h.querySelector(":scope > br");
        const line = kids.slice(kids.indexOf(br) + 1).find((n) => norm2(n.textContent));
        if ((line == null ? void 0 : line.nodeName) === "EM") line.replaceWith(...line.childNodes);
        splitFirstLine(h, "h3");
      }),
      (main) => replaceStyle(main, "headline-box, blue", "headline-box, blue, gold-titles")
    ],
    [page("surgical-technologies/services/instruments/tech-support")]: [
      (main) => posterSize(main, "AdobeStock_280821945-AVS", 1464, 824),
      (main) => named(main, "columns (columns 67 33, blue all, headline-copy)").forEach((t) => {
        var _a, _b;
        setVariants2(t, ["columns 67 33", "blue-all", "contact-boxes"]);
        const cells = t.querySelectorAll("tr:nth-child(2) > td");
        const lead = (_a = cells[0]) == null ? void 0 : _a.querySelector(":scope > p");
        if (lead) splitFirstLine(lead, "h2", unItalic);
        (_b = cells[1]) == null ? void 0 : _b.querySelectorAll(":scope > p").forEach((para) => {
          if (/Opt\. 2 Then Opt\. 3\s*\S+@stryker\.com$/.test(norm2(para.textContent))) splitLastLine(para);
        });
      }),
      (main) => withText(main, "h2", "Products").forEach((h) => {
        const em = h.querySelector(":scope > em");
        if (em) rename3(em, "u");
      })
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/skill-assist-max")]: [
      (main) => heroes2(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => named(main, "panel (gold)").forEach((t) => addVariants(t, "spaced")),
      (main) => named(main, "accordion (large-copy)").forEach((t) => addVariants(t, "blue-titles")),
      (main) => setTheme(main, "large-copy, skill")
    ],
    [page("training-and-education/orthopaedics/spine/spine-medical-education/events")]: [
      (main) => named(main, "local nav corp (border)").forEach((t) => setVariants2(t, ["overlay"])),
      // the MedEd banner title without the source's blank lines and "\" lines
      (main) => [...main.querySelectorAll("h2")].filter((h) => norm2(h.textContent) === "\\ MedEd Events").forEach((h) => {
        h.querySelectorAll(":scope > br").forEach((br) => br.remove());
        [...h.querySelectorAll(":scope > strong")].filter((b) => norm2(b.textContent) === "\\").forEach((b) => b.remove());
        h.normalize();
        [...h.childNodes].filter((n) => n.nodeType === 3 && !norm2(n.textContent)).forEach((n) => {
          if (n === h.firstChild || n === h.lastChild) n.remove();
        });
        const next = h.nextElementSibling;
        if ((next == null ? void 0 : next.tagName) === "P" && norm2(next.textContent) === "\\") next.remove();
      }),
      (main) => setTheme(main, "spine-meded")
    ],
    [page("training-and-education/orthopaedics/spine/spine-medical-education/contact")]: [
      (main) => named(main, "local nav corp (border)").forEach((t) => setVariants2(t, ["overlay"])),
      (main) => named(main, "marketo form").forEach((t) => setVariants2(t, ["with-aside"])),
      (main) => [...main.querySelectorAll(":scope > p")].filter((el) => norm2(el.textContent).startsWith("Questions? Contact")).forEach((el) => addSectionStyle(el, "p-2")),
      (main) => setTheme(main, "xlarge-copy, serif-copy, spine-meded")
    ],
    [page("training-and-education/orthopaedics/joint-replacement/Medical_Education_Landing_Page/Mako_Refreshers_Page")]: [
      // the title, then its text as a paragraph (plain)
      (main) => [...main.querySelectorAll("h1")].filter((h) => norm2(h.textContent).startsWith("Join us for one")).forEach((h) => splitFirstLine(h, "h1", (n) => n)),
      (main) => [...main.querySelectorAll("p")].filter((el) => norm2(el.textContent).startsWith("Each virtual course")).forEach((el) => [...el.querySelectorAll(":scope > em")].forEach((em) => em.replaceWith(...em.childNodes))),
      (main) => named(main, "columns (dark lead, large-titles, large-subtitles, large-copy)").forEach((t) => setVariants2(t, ["dark-lead", "course-cards"])),
      (main) => [...main.querySelectorAll("p")].filter((el) => norm2(el.textContent) === "Together with our customers, we are driven to make healthcare better.").forEach((el) => {
        const h3 = rename3(el, "h3");
        const em = h3.ownerDocument.createElement("em");
        em.textContent = norm2(h3.textContent);
        h3.replaceChildren(em);
      }),
      (main) => setTheme(main, "large-headlines, mako-refreshers")
    ],
    [page("nse/products/heavy-duty-attachments/accessories")]: [
      (main) => named(main, "columns (columns 67 33, left border bottom)").forEach((t) => {
        var _a;
        addVariants(t, "product-intro");
        const first = t.querySelector("tr:nth-child(2) > td > p");
        if (first && norm2(first.textContent) === norm2((_a = first.querySelector(":scope > strong")) == null ? void 0 : _a.textContent)) rename3(first, "h2");
      })
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/training-centers")]: [
      (main) => heroes2(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => [...main.querySelectorAll(":scope > h2")].filter((h) => norm2(h.textContent) === "Advancing your procedural skills").forEach((h) => sectionBefore(h, "spacer, large")),
      (main) => named(main, "columns (columns 50 50, large-copy)").forEach((t) => addVariants(t, "lowered-text-m")),
      (main) => replaceStyle(main, "center", "center, p-1-5", 0),
      (main) => withText(main, "h4", "Salt Lake City, UT").filter((h) => h.parentElement === main).forEach((h) => sectionBefore(h, "spacer")),
      (main) => setTheme(main, "large-headlines, large-copy, skill")
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/centers-of-excellence")]: [
      (main) => heroes2(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => named(main, "video").slice(0, 1).forEach((t) => sectionBefore(t, "spacer, large")),
      (main) => posterSize(main, "SKILL%20COE_V3-1-AVS", 1380, 776),
      (main) => named(main, "columns (columns 50 50, large-copy)").forEach((t) => addVariants(t, "lowered-text")),
      (main) => named(main, "panel (gold)").filter((t) => norm2(t.textContent).includes("These days, young neurointerventionalists")).forEach((t) => addVariants(t, "quote")),
      (main) => withText(main, "p", "Contact your local representative to find out more!").forEach((el) => rename3(el, "h2")),
      (main) => setTheme(main, "large-copy, skill")
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/neuroelite-fellows-program")]: [
      (main) => heroes2(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => replaceStyle(main, "separator", "separator, h2-1-25", 0),
      (main) => named(main, "panel (gold)").forEach((t) => addVariants(t, "spaced")),
      (main) => named(main, "columns (columns 50 50, large-copy)").forEach((t) => addVariants(t, "lowered-text")),
      // the gold-lead row a section of its own
      (main, doc) => named(main, "columns (columns 50 50, gold lead, large-copy)").forEach((t) => {
        var _a;
        setVariants2(t, ["columns 50 50", "gold-lead-copy", "lowered-text-m"]);
        if (((_a = t.previousElementSibling) == null ? void 0 : _a.tagName) === "TABLE") t.before(doc.createElement("hr"));
      }),
      // "SKILL MedEd curriculum" and its image in sections of their own
      (main, doc) => withText(main, "h2", "SKILL MedEd curriculum").filter((h) => h.parentElement === main).forEach((h) => {
        var _a;
        if (((_a = h.nextElementSibling) == null ? void 0 : _a.tagName) === "P") h.after(doc.createElement("hr"));
      }),
      (main) => setTheme(main, "large-headlines, large-copy, skill")
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/e-lab")]: [
      (main) => heroes2(main).forEach((t) => {
        setVariants2(t, ["banner", "third-text", "fixed-xlarge-title"]);
        t.querySelectorAll("h2").forEach((h) => {
          if (norm2(h.textContent) !== "e-Lab") return;
          const title = rename3(h, "h1");
          title.querySelectorAll("br").forEach((br) => br.remove());
          dropBlankText(title);
        });
      }),
      (main) => [...main.querySelectorAll(":scope > h1")].filter((h) => norm2(h.textContent) === "A 24/7 online training platform").forEach((h) => rename3(h, "h2")),
      (main) => named(main, "columns (columns 50 50, large-copy)").forEach((t) => addVariants(t, "lowered-text-s")),
      (main, doc) => named(main, "columns (columns 50 50, gold lead, large-copy)").forEach((t) => {
        var _a;
        if (((_a = t.previousElementSibling) == null ? void 0 : _a.tagName) === "TABLE") t.before(doc.createElement("hr"));
      }),
      (main) => withText(main, "h3", "The SKILL e-Lab offers what you need").forEach((h) => {
        const b = h.querySelector(":scope > strong");
        if (b && !b.querySelector("em")) {
          const em = h.ownerDocument.createElement("em");
          em.append(...b.childNodes);
          b.append(em);
        }
      }),
      (main) => setTheme(main, "large-headlines, large-copy, skill")
    ],
    [page("training-and-education/orthopaedics/foot-and-ankle/patient-marketing-toolkit/bunion")]: TOOLKIT("Bunion"),
    [page("training-and-education/orthopaedics/foot-and-ankle/patient-marketing-toolkit/total-ankle-replacement")]: TOOLKIT("Total Ankle Replacement"),
    [page("training-and-education/medical-and-surgical-equipment--/endoscopy/medical-education/ispies")]: [
      // the title row: the Heading 1, its date a plain Heading 2 (Columns `large-headline`, `title`)
      (main) => named(main, "columns (columns 50 50)").forEach((t) => {
        setVariants2(t, ["columns 50 50", "large-headline", "title"]);
        t.querySelectorAll("h1").forEach((h) => {
          splitFirstLine(h, "h1");
          const date = t.querySelector("h1 + p");
          if (!date) return;
          const h2 = rename3(date, "h2");
          h2.querySelectorAll("em").forEach((em) => em.replaceWith(...em.childNodes));
        });
      }),
      // the "Where: … | When: …" lines as Heading 2 headline boxes
      (main) => [...main.querySelectorAll(":scope > p")].filter((el) => norm2(el.textContent).startsWith("Where: IRCAD")).forEach((el) => addSectionStyle(rename3(el, "h2"), "headline-box")),
      (main) => setTheme(main, "large-headlines, xxlarge-copy, serif-copy")
    ],
    [page("training-and-education/orthopaedics/spine/spine-medical-education/resources")]: [
      (main) => named(main, "local nav corp (border)").forEach((t) => setVariants2(t, [])),
      (main) => named(main, "columns (columns-67-33, gold-first, large-serif-copy)").forEach((t, i) => {
        setVariants2(t, ["columns-67-33", "gold-headline-first", "large-serif-copy"]);
        if (i === 0) addSectionStyle(t, "spaced-items");
      }),
      (main) => replaceStyle(main, "spacer", "spacer, large", 0),
      (main) => [...main.querySelectorAll("p")].filter((el) => norm2(el.textContent).startsWith("The goal of this program")).forEach((el) => {
        const b = el.querySelector(":scope > strong");
        if (!b || b.querySelector("em")) return;
        const em = el.ownerDocument.createElement("em");
        em.append(...b.childNodes);
        b.append(em);
      }),
      // the two S2S list titles: Heading 2 lines, the plain words Italic (Columns `large-titles`)
      (main) => named(main, "columns (columns-50-50, large-serif-copy)").forEach((t) => {
        addVariants(t, "large-titles");
        [...t.querySelectorAll("p")].filter((el) => /^(Highlights of each interactive|Routine) S2S/.test(norm2(el.textContent))).forEach((el) => {
          const h2 = rename3(el, "h2");
          [...h2.childNodes].filter((n) => n.nodeType === 3 && norm2(n.textContent)).forEach((n) => {
            n.textContent = norm2(n.textContent);
            wrap(n, "em");
          });
        });
      }),
      (main) => setTheme(main, "large-headlines, spine-meded")
    ],
    [page("about/corporate-responsibility/environmental-programs")]: [
      (main) => named(main, "columns (columns 50 50, boxed all, serif)").forEach((t) => setVariants2(t, ["columns 50 50", "boxed-all", "goal-cards"])),
      (main) => blocks(main, /^columns \(stack, image border(, large-copy)?\)$/).forEach((t) => setVariants2(t, ["image-border", "large-copy"])),
      // the section titles teal (`teal-titles`)
      (main) => [...main.querySelectorAll(":scope > h3")].filter((h) => /^(Stryker’s locations using renewable energy|Design for sustainability)/.test(norm2(h.textContent))).forEach((h) => addSectionStyle(h, "teal-titles")),
      // the five procurement items: one Columns row (`product-names`, `large-copy`)
      (main, doc) => {
        const first = [...main.querySelectorAll(":scope > p")].find((el) => el.querySelector('a[href*="/hydro-V2"]'));
        if (!first) return;
        const cells = [];
        let node = first;
        while (node && node.tagName === "P" && cells.length < 5) {
          const image2 = node;
          const label = node.nextElementSibling;
          node = label == null ? void 0 : label.nextElementSibling;
          cells.push([image2, label]);
        }
        const table = lpdBlockTable(doc, "Columns (product-names, large-copy)", [...cells, []]);
        (node || first).before(table);
      },
      // one `spacer, large` section before "Design for sustainability" and before "Employee
      // engagement on sustainability"
      (main) => [...main.querySelectorAll(":scope > h3")].filter((h) => /^(Design for sustainability|Employee engagement on sustainability)/.test(norm2(h.textContent))).forEach((h) => {
        const [nearest, next] = spacerSectionsBefore(h);
        if (!nearest || !next) return;
        if (norm2(h.textContent).startsWith("Design")) {
          nearest.querySelector("tr:nth-child(2) > td:last-child").textContent = "spacer, large";
          removeEmptySection(next);
        } else {
          next.querySelector("tr:nth-child(2) > td:last-child").textContent = "spacer, large";
          removeEmptySection(nearest);
        }
      }),
      // "Doing more with less…": a Bold Heading 4 subtitle above the rule line
      (main) => [...main.querySelectorAll(":scope > p")].filter((el) => norm2(el.textContent).startsWith("Doing more with less through additive manufacturing")).forEach((el) => {
        const b = el.querySelector(":scope > strong");
        const br = el.querySelector(":scope > br");
        if (!b || !br) return;
        const h4 = el.ownerDocument.createElement("h4");
        h4.append(b);
        dropBlankText(el);
        br.remove();
        el.before(h4);
      })
    ],
    [page("training-and-education/orthopaedics/joint-replacement/Mako_surgeon_campaign")]: [
      // the hero: the two title lines, then the text as a paragraph (plain)
      (main, doc) => [...main.querySelectorAll("h1")].filter((h) => norm2(h.textContent).startsWith("Know more. Cut less.")).forEach((h) => {
        var _a;
        const brs = [...h.querySelectorAll(":scope > br")];
        const second = brs.find((br) => {
          var _a2;
          return ((_a2 = br.nextSibling) == null ? void 0 : _a2.nodeName) === "BR";
        });
        if (!second) return;
        const para = doc.createElement("p");
        const kids = [...h.childNodes];
        const rest = kids.slice(kids.indexOf(second) + 2);
        second.nextSibling.remove();
        second.remove();
        rest.forEach((n) => {
          if (n.nodeName === "EM") para.append(...n.childNodes);
          else if (norm2(n.textContent)) para.append(n);
          else n.remove();
        });
        para.normalize();
        para.childNodes.forEach((n) => {
          if (n.nodeType === 3) n.textContent = n.textContent.replace(/\s+/g, " ");
        });
        trimLead(para);
        if (((_a = h.lastChild) == null ? void 0 : _a.nodeType) === 3 && !norm2(h.lastChild.textContent)) h.lastChild.remove();
        h.after(para);
      }),
      (main) => posterSize(main, "JR_2021_Dig_Media_campaign_video_banner-1", 1380, 776),
      (main) => ["MAKTKA_VA_39-1", "MKOTHA_VA_20-1", "MAKPKA_VA_32-1"].forEach((v) => posterSize(main, v, 440, 248)),
      // the section titles Heading 3 (Bold), the training academy line a Heading 2
      (main) => ["Know more", "Cut less", "See Mako in action", "Turn data into insights and insights into action"].forEach((text5) => withText(main, "h4", text5).forEach((h) => boldHeading(rename3(h, "h3")))),
      (main) => [...main.querySelectorAll("h4")].filter((h) => norm2(h.textContent).startsWith("For more procedural videos")).forEach((h) => rename3(h, "h2")),
      // the key clinical studies accordions (`large-titles`): a Total Knee / Total Hip panel's
      // title is one Heading 2 (the gold product, Bold "key clinical studies", the topic on its own
      // line; Partial Knee keeps its two paragraphs), the study labels Heading 4
      (main, doc) => named(main, "accordion (large-copy)").forEach((t) => {
        addVariants(t, "large-titles");
        [...t.querySelectorAll("p")].filter((el) => {
          var _a;
          return /^Mako Total (Knee|Hip) key clinical studies$/.test(norm2(el.textContent)) && ((_a = el.nextElementSibling) == null ? void 0 : _a.tagName) === "P" && el.nextElementSibling.querySelector(":scope > strong") && norm2(el.nextElementSibling.textContent) === norm2(el.nextElementSibling.querySelector(":scope > strong").textContent);
        }).forEach((el) => {
          const topic = el.nextElementSibling;
          const h2 = doc.createElement("h2");
          h2.append(...el.childNodes, doc.createElement("br"), topic.querySelector(":scope > strong"));
          topic.remove();
          el.replaceWith(h2);
        });
        t.querySelectorAll("h5").forEach((h) => rename3(h, "h4"));
      }),
      (main) => setTheme(main, "large-headlines, xlarge-copy, mako-campaign")
    ]
  }), Object.fromEntries([
    "august",
    "september",
    "season-2/december",
    "season-2/february",
    "season-2/november",
    "season-2/october",
    "season-2/september",
    "season-3/april",
    "season-3/february",
    "season-3/january",
    "season-3/july",
    "season-3/june",
    "season-3/march"
  ].map((p) => [jr45(p), JR45_BOX])));
  var FRAGMENT_CORRECTIONS = {
    // '<fragment document path, e.g. fragments/authors/jane-doe>': [(fragment, document) => { ... }],
  };
  var pageKey = (u) => {
    try {
      const { origin, pathname } = new URL(u);
      return `${origin}${pathname.replace(/\/$/, "")}`;
    } catch (e) {
      return u;
    }
  };
  var fragmentKey = (p) => String(p).replace(/\\/g, "/").replace(/\.plain\.html$/, "").split("/").reduce((parts, part) => {
    if (part === "..") parts.pop();
    else if (part && part !== ".") parts.push(part);
    return parts;
  }, []).join("/");
  function applyCorrections(element, payload, pageCorrections, fragmentCorrections) {
    const { document, params } = payload || {};
    if (!document || !params) return;
    if (element === document.body) {
      if (!params.originalURL) return;
      (pageCorrections[pageKey(params.originalURL)] || []).forEach((fix) => fix(element, document));
      return;
    }
    const fragment = (params.fragments || []).find((f) => f.element === element);
    if (!fragment || typeof fragment.path !== "string") return;
    (fragmentCorrections[fragmentKey(fragment.path)] || []).forEach((fix) => fix(element, document));
  }
  function transform6(hookName, element, payload) {
    if (hookName !== "afterTransform") return;
    applyCorrections(element, payload, CORRECTIONS, FRAGMENT_CORRECTIONS);
  }

  // tools/importer/corp-source.js
  var CORP_HOSTS = ["www.stryker.com", "stryker.com"];
  var PATIENTS_PAGES = [/^\/us\/en\/interventional-spine\/footnotes(?:\.html$|\/)/];
  function assertCorpSource(sourceUrl) {
    let url;
    try {
      url = new URL(sourceUrl);
    } catch (e) {
      throw new Error(`Not a www.stryker.com page: ${sourceUrl}`);
    }
    if (!CORP_HOSTS.includes(url.hostname)) {
      throw new Error(`Not a www.stryker.com page (${url.hostname}): this import is for www.stryker.com pages only. Patients site pages use their own import scripts. ${sourceUrl}`);
    }
    if (PATIENTS_PAGES.some((re) => re.test(url.pathname))) {
      throw new Error(`A patients site page (the Interventional Spine footnotes use import-ivs-footnotes.js): ${sourceUrl}`);
    }
  }

  // tools/importer/import-corp-pages.js
  var PAGE_TEMPLATE = {
    name: "long-page-detail-corp",
    description: "www.stryker.com long-page-detail pages (#469): H1 title; Virtual Learning Center video section (underlined H2 title, Video block, H3 description, Cards Corp (resources) downloads) or a shared Experience Fragment as a Fragment block; video detail pages (Video + caption); text articles; medical-education and landing pages (source column rows as Columns, local navigation as Local Nav Corp, single-slide carousel as Hero Corp (the slide), .pDiv / full-width image hero as Hero Corp (banner), their layout as Section Metadata properties, Marketo Form with the contact-aside Fragment); small print and document code as a `disclaimer` section; `published` with `last-updated: false` (the corp Last Updated line is not shown for now).",
    urls: [
      "https://www.stryker.com/us/en/training-and-education/orthopaedics/trauma-extremities/te-virtual-learning-center/upper-extremities/shoulder-arthroplasty/clinical-corner-series--dr--brent-morris.html",
      "https://www.stryker.com/us/en/training-and-education/medical-and-surgical-equipment--/emergency-care/emergency-care/video/lifepak-cr2-aed.html",
      "https://www.stryker.com/us/en/training-and-education/medical-and-surgical-equipment--/surgical/learn/smoke-evacuation--a-review-of-the-standards131.html"
    ],
    blocks: [
      { name: "video", instances: [".c-standalone-video"] },
      { name: "cards-corp-resources", instances: [".c-resourcesanddownload"] },
      { name: "cards-corp-teaser", instances: [".c-customizeable"] },
      // review build: the heroes by their parsers
      ...STD_DRAFT_IMPORT ? [
        { name: "hero-full-width-image", instances: [".fullWidthImageHero"] },
        { name: "hero-image-slide", instances: [".c-autocarousel"] }
      ] : []
    ]
  };
  var parsers = __spreadValues({
    video: parse,
    "cards-corp-resources": parse2,
    "cards-corp-teaser": parse3
  }, STD_DRAFT_IMPORT ? {
    "hero-full-width-image": parse4,
    "hero-image-slide": parse5
  } : {});
  var correctionTransformers = [transform6];
  var transformers = STD_DRAFT_IMPORT ? [
    transform2,
    transform3,
    transform4,
    transform
  ] : [
    transform2,
    transform3,
    transform4,
    transform5,
    ...correctionTransformers
  ];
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
  function findBlocksOnPage(document, template) {
    const pageBlocks = [];
    template.blocks.forEach((blockDef) => {
      blockDef.instances.forEach((selector) => {
        document.querySelectorAll(selector).forEach((element) => {
          pageBlocks.push({ name: blockDef.name, selector, element });
        });
      });
    });
    return pageBlocks;
  }
  function publishedDate(document) {
    var _a;
    const value = ((_a = document.querySelector("#hiddenPublishedDate")) == null ? void 0 : _a.getAttribute("value")) || "";
    const m = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
    const updated = document.body.textContent.match(/Last Updated\s+([A-Za-z]+)\/(\d{4})/);
    if (!updated) return "";
    const month = (/* @__PURE__ */ new Date(`${updated[1]} 1, 2000`)).getMonth() + 1;
    return `${updated[2]}-${String(month).padStart(2, "0")}`;
  }
  var import_corp_pages_default = {
    // before the importer's own cleanup, which drops empty paragraphs
    preprocess: ({ document, params }) => {
      var _a;
      assertCorpSource(params.originalURL);
      if (STD_REVIEW_IMPORT && review_pages_xf_default[new URL(params.originalURL).pathname]) {
        if (document.body.getAttribute("data-template") === "procedure-detail") {
          document.documentElement.setAttribute("data-std-template", "procedure-detail-corp");
        }
        const date = document.body.getAttribute("data-template") === "news-detail" && (((_a = document.querySelector(".c-publish-date h5")) == null ? void 0 : _a.textContent) || "").trim();
        const m = date && date.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
        const month = m ? "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(m[2].toLowerCase()) / 3 + 1 : 0;
        if (month >= 1 && Number.isInteger(month)) {
          document.documentElement.setAttribute("data-std-first-published", `${m[3]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}`);
        }
        if (document.body.getAttribute("data-template") === "news-detail") {
          document.documentElement.setAttribute("data-std-template", "news-detail-std");
          const parts = [];
          [...document.querySelectorAll(".c-rich-text-editor, .c-largeheadline, .c-standalone-image, .c-curatedcta")].filter((el) => !el.closest(".c-autocarousel, .c-full-bleed-panel, header, footer, .g-header, .g-footer, .c-disclaimer")).forEach((el) => {
            el.querySelectorAll("img").forEach((img) => parts.push(img.getBoundingClientRect()));
            const walker = document.createTreeWalker(el, 4);
            for (let t = walker.nextNode(); t; t = walker.nextNode()) {
              if (t.nodeValue.trim()) {
                const range = document.createRange();
                range.selectNodeContents(t);
                parts.push(range.getBoundingClientRect());
              }
            }
          });
          const shown = parts.filter((r) => r.width > 0 && r.width < 1430);
          const view = document.documentElement.clientWidth || 1440;
          const span = shown.length ? Math.max(...shown.map((r) => r.right)) - Math.min(...shown.map((r) => r.left)) : 0;
          if (span >= Math.min(view, 1410) * 0.92) {
            document.documentElement.setAttribute("data-std-theme", "full-width");
          }
        }
        document.body.setAttribute("data-template", "product-detail");
      }
      if (stdProductPage(document)) markStripes(document);
      if (stdProductPage(document)) markButtonTops(document);
      if (stdProductPage(document)) {
        document.querySelectorAll(".c-full-bleed-panel").forEach((panel) => {
          if (panel.parentElement.closest(".container")) panel.setAttribute("data-std-contained", "");
        });
      }
      if (stdProductPage(document)) markCentredRows(document);
      if (stdProductPage(document)) markBandGaps(document);
      if (stdProductPage(document)) markPlainBoldCells(document);
      if (stdProductPage(document)) markHairlineBoxes(document);
      keepHeadlineBlankLines(document);
      if (!STD_DRAFT_IMPORT) markBlankBeforeButtons(document);
      blankLineSpacers(document, params.originalURL);
    },
    transform: (payload) => {
      var _a, _b;
      const { document, url, params } = payload;
      const main = document.body;
      const hcp = !!document.querySelector(".g-hcpbanner");
      const procare = stdProductPage(document) ? procareUnit(document, params.originalURL) : "";
      const published = publishedDate(document);
      executeTransformers("beforeTransform", main, payload);
      const pageBlocks = findBlocksOnPage(document, PAGE_TEMPLATE);
      pageBlocks.forEach((block) => {
        if (!block.element.parentNode) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      const slideReport = STD_DRAFT_IMPORT && stdProductPage(document) ? slideFragments(main, document, new URL(params.originalURL).pathname) : "";
      if (stdProductPage(document)) dropEmptySections(main);
      edsLinkPaths(main);
      const semanticTheme = main.getAttribute("data-semantic-theme");
      main.removeAttribute("data-semantic-theme");
      main.appendChild(document.createElement("hr"));
      const meta = WebImporter.Blocks.getMetadata(document);
      if (meta.Title) meta.Title = meta.Title.replace(/\s*\|\s*Stryker\s*$/i, "");
      const keywords = (_b = (_a = document.querySelector('meta[name="keywords" i]')) == null ? void 0 : _a.getAttribute("content")) == null ? void 0 : _b.trim();
      if (keywords) meta.Keywords = keywords;
      meta.site = "corp";
      meta.template = stdProductPage(document) ? document.documentElement.getAttribute("data-std-template") || "product-detail" : PAGE_TEMPLATE.name;
      if (!meta.Description && !STD_DRAFT_IMPORT) {
        const _c = meta, { Title } = _c, rest = __objRest(_c, ["Title"]);
        Object.keys(meta).forEach((key) => delete meta[key]);
        Object.assign(meta, Title === void 0 ? {} : { Title }, { Description: "" }, rest);
      }
      if (semanticTheme) meta.theme = semanticTheme;
      if (hcp) meta["hcp-banner"] = "true";
      if (procare) meta.procare = procare;
      const stdTheme = document.documentElement.getAttribute("data-std-theme");
      if (stdTheme) meta.theme = stdTheme;
      const firstPublished = document.documentElement.getAttribute("data-std-first-published");
      if (firstPublished) meta["first-published"] = firstPublished;
      if (published) {
        meta.published = published;
        meta["last-updated"] = "false";
      }
      const unresolvedXfs = main.getAttribute("data-xf-unresolved");
      main.removeAttribute("data-xf-unresolved");
      const semanticWarnings = main.getAttribute("data-semantic-warn");
      main.removeAttribute("data-semantic-warn");
      main.append(WebImporter.Blocks.getMetadataBlock(document, meta));
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: __spreadValues(__spreadValues(__spreadValues({
          title: document.title,
          template: PAGE_TEMPLATE.name,
          blocks: pageBlocks.map((b) => b.name)
        }, unresolvedXfs ? { "xf-unresolved": unresolvedXfs } : {}), semanticWarnings ? { "semantic-warnings": semanticWarnings } : {}), slideReport ? { "slide-xfs": slideReport } : {})
      }];
    }
  };
  return __toCommonJS(import_corp_pages_exports);
})();
