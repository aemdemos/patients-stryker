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

  // tools/importer/import-news-detail.js
  var import_news_detail_exports = {};
  __export(import_news_detail_exports, {
    default: () => import_news_detail_default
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
    let gold = !!box.querySelector('[style*="ffb500" i], [style*="255, 181, 0"], [style*="255,181,0"]');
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
          if (c === "color-gold") gold = true;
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
      gold,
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
  var KEEP_ATTRS = __spreadValues({
    // data-btn-style: the section style a link asks for (buildArticle adds it to its section);
    // data-blank-before: a blank line above its button on the source (the semantic transformer's
    // Columns `button-gap`)
    A: ["href", "data-btn-style", "data-blank-before"],
    IMG: ["src", "alt"],
    TD: ["colspan", "rowspan"],
    TH: ["colspan", "rowspan"]
  }, STD_DRAFT_IMPORT ? { P: ["data-section-style"], LI: ["data-section-style"] } : {});
  var GOLD = /^(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))$/i;
  function ownColour(el) {
    const m = (el.getAttribute("style") || "").match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    return m ? m[1].trim() : "";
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
  function tagStdColours(root, { gold = false } = {}) {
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
      const goldRun = GOLD.test(ownColour(el)) && (gold || el.hasAttribute("data-gold-regular"));
      el.removeAttribute("data-gold-regular");
      const name = (goldRun ? "gold" : STD_COLOURS[hex]) || (hex === "000000" && tagged.some((t) => t.contains(el)) ? "black" : "");
      if (!name || !goldRun && GOLD.test(ownColour(el))) return;
      bracketTag([el], `color-${name}`, root);
      tagged.push(el);
    });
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

  // tools/importer/parsers/hero-image-slide.js
  function copyImage(source, document) {
    const img = document.createElement("img");
    img.setAttribute("src", source.getAttribute("src"));
    img.setAttribute("alt", source.getAttribute("alt") || "");
    return img;
  }
  function clean(text4) {
    return (text4 || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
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
      lines = [...overlay.querySelectorAll("h1, h2, h3, h4, h5, h6, p")].filter((el) => !el.parentElement.closest("h1, h2, h3, h4, h5, h6, p") && !el.closest(".curatedcta, .buttonset, .c-curatedcta") && !(el.tagName === "P" && el.querySelector("a") && clean(el.textContent) === clean(el.querySelector("a").textContent)));
    }
    lines.forEach((line) => {
      if (!clean(line.textContent)) return;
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
        const squash2 = (v) => v.replace(/\[\[[^\][]*\]|\]/g, "").replace(/[\s\u00a0]+/g, "");
        const bold = [...box.querySelectorAll("span.futura-bold, b")].filter((b) => !b.parentElement.closest("span.futura-bold, b"));
        if (squash2(bold.map((b) => b.textContent).join("")) !== squash2(box.textContent)) {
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
    if (overlay && clean(overlay.textContent)) return [];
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
      const plain = clean(line.textContent.replace(/\[\[[^\][]+\]|\]/g, ""));
      if (clean(bold.replace(/\[\[[^\][]+\]|\]/g, "")) === plain) return line;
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
  function parse2(element, context) {
    var _a;
    const { document } = context;
    const slides = [...element.querySelectorAll(".carouselslide:not(.slick-cloned)")];
    if (STD_DRAFT_IMPORT && slides.length > 1 && !element.hasAttribute("data-std-slide")) {
      const settings = element.querySelector(".slider-wrapper") || element;
      const styles2 = ["carousel"];
      if (settings.getAttribute("data-autoplay") === "true") styles2.push("autoplay");
      if (settings.getAttribute("data-transition") === "true") styles2.push("fade");
      const out = [document.createElement("hr")];
      slides.forEach((one) => {
        const holder = document.createElement("div");
        const single = document.createElement("div");
        single.setAttribute("data-std-slide", "");
        single.append(one.cloneNode(true));
        holder.append(single);
        parse2(single, context);
        const colour = ["btn-gray", "btn-blue", "btn-purple"].find((c) => one.querySelector(`.curatedcta a.${c}`));
        const own = colour ? [...styles2, colour] : styles2;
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
        a.textContent = clean(btn.textContent);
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
        a.textContent = clean(btn.textContent);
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
      const gold = overlay.querySelector(".has-background.bg-gold");
      if (gold) {
        variants.push("gold-box");
        const margin = parseFloat(percent(gold.getAttribute("style") || "", /margin-right:\s*(\d+(?:\.\d+)?)%/i) || "0");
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
  function clean2(text4) {
    return (text4 || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function link(document, source, text4) {
    const a = document.createElement("a");
    a.setAttribute("href", source.getAttribute("href"));
    a.textContent = text4;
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
    if (title && clean2(title.textContent)) {
      const h3 = document.createElement("h3");
      const titleLink = title.querySelector("a[href]");
      const sans = stdProductPage(document) && title.classList.contains("futura-bold");
      const words = (t) => sans ? `[[futura-bold]${t}]` : t;
      if (titleLink) h3.append(link(document, titleLink, words(clean2(titleLink.textContent))));
      else h3.textContent = words(clean2(title.textContent));
      body.push(h3);
    }
    item.querySelectorAll(".desc-container > p, :scope > p.description").forEach((source) => {
      if (!clean2(source.textContent)) return;
      const p = document.createElement("p");
      p.textContent = clean2(source.textContent);
      body.push(p);
    });
    const cta = item.querySelector("a.action-link[href]");
    if (cta && clean2(cta.textContent)) {
      const a = link(document, cta, "");
      const u = document.createElement("u");
      u.textContent = clean2(cta.textContent);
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
  function parse4(element, { document }) {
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

  // tools/importer/parsers/news-detail/marketo-form.js
  function parse5(element, { document }) {
    const form = element.querySelector("form[data-marketo-form-id]");
    const read = (name) => (form && form.getAttribute(name) || "").trim();
    const rows = [
      ["Base URL", read("data-marketo-base-url")],
      ["Munchkin ID", read("data-marketo-munchkin-id")],
      ["Form ID", read("data-marketo-form-id")]
    ];
    if (rows.some(([, value]) => !value)) {
      element.remove();
      return;
    }
    rows.push(
      ["Captcha Script", "https://www.stryker.com/etc.clientlibs/stryker/components/content/altcha/altcha.js"],
      ["Captcha Challenge URL", "https://www.stryker.com/bin/stryker/captcha/challenge"]
    );
    const cells = rows.map(([key, value]) => {
      const k = document.createElement("div");
      k.textContent = key;
      const v = document.createElement("div");
      v.textContent = value;
      return [k, v];
    });
    element.replaceWith(WebImporter.Blocks.createBlock(document, { name: "marketo-form", cells }));
  }

  // tools/importer/transformers/news-representative-normalise.js
  var GROUPS = [
    {
      name: "sustainability-news",
      // the group's page theme (templates/news-detail/news-detail-themes.css): it sets the
      // copy / subhead sizes and the footnote list, so the pages carry no size section styles
      // (news-detail-sections.js reads data-representative-theme)
      theme: "mix-width, sustainability",
      paths: [
        "/us/en/sustainability/news/supplychainweek.html",
        "/us/en/sustainability/news/asc.html",
        "/us/en/sustainability/news/ep.html",
        "/us/en/sustainability/news/expectmore.html",
        "/us/en/sustainability/news/leader.html",
        "/us/en/sustainability/news/lca0.html",
        "/us/en/sustainability/news/say-yes-to-reprocessing.html",
        "/us/en/sustainability/news/quality-you-can-count-on--five-quality-standards-in-medical-devi.html",
        "/us/en/sustainability/news/world-environment-day-2025-.html",
        "/us/en/sustainability/news/stryker-named-vizient-2026-stewardship-supplier-of-the-year.html"
      ]
    },
    {
      // a sustainability news article reviewed in DA with the `sustainability` theme alone
      // (the standard centred news column, without mix-width): otherwise as the group above
      name: "sustainability-news-centred",
      theme: "sustainability",
      paths: [
        "/us/en/sustainability/news/employees-create-a-wwe-themed-magic-wheelchair.html"
      ]
    },
    {
      // an article whose text and image share the full-width row on stryker.com (col-8 text +
      // col-4 image, the title and small print across the container): the `full-width` theme.
      // Only the theme: the source text is not rewritten
      name: "full-width",
      theme: "full-width",
      rewrite: false,
      paths: [
        "/us/en/ent/news/stryker-aao-hnsf--shared-commitment-to-advancing-ent-care.html"
      ]
    },
    {
      // news releases on the `basic` theme, representative "Stryker expands Mako robotics
      // portfolio with full market release of Mako RPS" (/us/en/about/news/2026/stryker-expands-
      // mako-robotics-portfolio): only the theme here, no text rewrite; news-basic-pages.js gives
      // them the representative's markup (rules: 'basic') and each page's reviewed DA corrections.
      // The serif subtitle's size style goes (the theme's italic Heading 4), and the text split
      // off one source component (`join`) is one section again
      name: "basic",
      theme: "basic",
      rewrite: false,
      rules: "basic",
      sizes: ["serif"],
      mergeJoined: true,
      paths: [
        "/us/en/about/news/2020/stryker-launches-industry-s-first-completely-wireless-hospital-b.html",
        "/us/en/about/news/2020/stryker-s-neuroform-atlas--stent-system-granted-an-expanded-indi.html",
        "/us/en/about/news/2022/john-collings-named-chair-of-asia-pacific-medical-technology-ass.html",
        "/us/en/about/news/2022/stryker-announces-definitive-agreement-to-acquire-vocera-communi.html",
        "/us/en/about/news/2022/stryker-earns-100-percent-on-hrc-equality-index.html",
        "/us/en/about/news/2022/stryker-fulfills-carbon-reduction-goal-early--commits-to-100--re.html",
        "/us/en/about/news/2022/stryker-launches-new-gamma4-hip-fracture-nailing-system.html",
        "/us/en/about/news/2022/stryker-launches-q-guidance-system-with-spine-guidance-software.html",
        "/us/en/about/news/2022/stryker-launches-the-connected-power-pro-2-powered-ambulance-cot.html",
        "/us/en/about/news/2022/stryker-strengthens-its-r-d-capabilities-with-advanced-global-te.html",
        "/us/en/about/news/2023/a-clearer-vision-of-surgery-stryker-releases-its-next-generation-of-advanced-surgical-cameras.html",
        "/us/en/about/news/2023/cd-nxt-power-tool-system-empowers-surgeons-through-real-time-dep.html",
        "/us/en/about/news/2023/cerus-endovascular.html",
        "/us/en/about/news/2023/stryker-awarded-transparency-partner-distinction-by-the-healthca.html",
        "/us/en/about/news/2023/stryker-celebrates-wind-power-milestone-on-our-way-to-become-carbon-neutral.html",
        "/us/en/about/news/2023/stryker-launches-prostep--mis-lapidus--a-new-minimally-invasive-.html",
        "/us/en/about/news/2023/stryker-receives-the-don-clifton-strengths-based-culture-award.html",
        "/us/en/about/news/2024/new-intermediate-nail-and-rc-lag-screw-expand-gamma4-portfolio-to-meet-the-needs-of-surgeons-and-their-patients.html",
        "/us/en/about/news/2024/stryker-announces-definitive-agreement-to-acquire-vertos-medical.html",
        "/us/en/about/news/2024/stryker-announces-launch-of-pangea-plating-system.html",
        "/us/en/about/news/2024/stryker-receives-don-clifton-strengths-based-culture-award-for-f.html",
        "/us/en/about/news/2024/stryker-unveils-oculan-lighting-platform.html",
        "/us/en/about/news/2025/inari-medical-stryker-launches-all-new-inthrill-thrombectomy-system.html",
        "/us/en/about/news/2025/stryker-launches-steri-shield-8-personal-protection-system.html",
        "/us/en/about/news/2025/stryker-launches-surpass-elite-flow-diverter.html",
        "/us/en/about/news/2025/stryker-launches-sync-badge.html",
        "/us/en/about/news/2025/stryker-names-spencer-stiles-president-and-chief-operating-officer.html",
        "/us/en/about/news/2025/stryker-receives-fda-clearance-for-optablate-bvn-ablation-system.html",
        "/us/en/about/news/2025/stryker-unveils-new-intracranial-base-catheter.html",
        "/us/en/about/news/2026/avs-now-part-of-stryker-enrolls-first-patient-in-first-in-human-coronary-intravascular-lithotripsy-study.html",
        "/us/en/about/news/2026/stryker-cmr-surgical-announce-strategic-alliance-advance-robotic-assisted-surgery.html",
        "/us/en/about/news/2026/stryker-expands-mako-robotics-portfolio.html",
        "/us/en/about/news/2026/stryker-launches-synchfix-evt-expanding-options-for-flexible-syndesmotic-fixation.html",
        "/us/en/about/news/2026/stryker-launches-t2-alpha-humerus-nailing-system.html",
        "/us/en/about/news/2026/stryker-partners-professional-golfer-shane-lowry-caregiver-journey.html",
        "/us/en/about/news/2026/stryker-showcases-continued-innovation-across-orthopaedics-at-aaos-2026-annual-meeting.html",
        "/us/en/about/news/2026/stryker-signs-definitive-agreement-to-acquire-zurimed-to-enhance.html"
      ]
    },
    {
      // the `full-width, basic` theme pair (copy, H1 and serif H2 sizes from the pair): only the
      // theme, no text rewrite; news-basic-pages.js gives each page its reviewed DA corrections
      name: "full-width-basic",
      theme: "full-width, basic",
      rewrite: false,
      rules: "basic",
      // the pages keep their section styles and footnotes as authored
      keepStyles: true,
      paths: [
        "/us/en/sage/news/2026/perioperative-care-air-assisted-patient-transfer-system.html",
        "/us/en/emergency-care/news/2024/aed-buying-guide.html",
        "/us/en/emergency-care/news/2024/ems-powered-products.html"
      ]
    },
    {
      // a feature with several patient-story video rows, its title, intro and story headings
      // and copy set by the multiple-video theme (measured on "When Stryker employees and their
      // family members become patients"); the video rows keep the news-video-quote structure.
      // Only the theme: the source text is not rewritten. The size and serif section styles
      // the theme replaces go, and the text split off one source component (`join`) is one
      // section again
      name: "multiple-video",
      theme: "full-width, news-video-quote, multiple-video",
      rewrite: false,
      sizes: ["h1-1-25", "h2-1-5", "serif"],
      mergeJoined: true,
      paths: [
        "/us/en/about/news/2023/features/when-stryker-employees-and-their-family-members-become-patients.html"
      ]
    }
  ];
  var SUBHEAD_MAX = 160;
  var squash = (el) => (el.textContent || "").replace(/[\s\u00a0]+/g, " ").trim();
  function unwrapFontSpans(el) {
    el.querySelectorAll('span[class*="fontsize-"], span.urw-egyptienne, span.futura-bold, span.futura, span.humanist').forEach((span) => {
      if (span.closest("sup")) return;
      span.replaceWith(...span.childNodes);
    });
  }
  function toSubhead(el, doc) {
    const h4 = doc.createElement("h4");
    unwrapFontSpans(el);
    el.querySelectorAll("b, strong").forEach((b) => b.replaceWith(...b.childNodes));
    el.querySelectorAll("br").forEach((br) => br.remove());
    el.querySelectorAll("sup").forEach((sup) => {
      if (!/^[\s\d,*†‡-]*$/.test(sup.textContent)) sup.replaceWith(...sup.childNodes);
    });
    el.normalize();
    const texts = [];
    const walker = doc.createTreeWalker(el, 4);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) texts.push(n);
    texts.forEach((n) => {
      n.textContent = n.textContent.replace(/[\s\u00a0]+/g, " ");
    });
    if (texts.length) {
      texts[0].textContent = texts[0].textContent.replace(/^ /, "");
      texts[texts.length - 1].textContent = texts[texts.length - 1].textContent.replace(/ $/, "");
    }
    h4.append(doc.createElement("br"), ...el.childNodes);
    el.replaceWith(h4);
    return h4;
  }
  function toCopy(el, doc) {
    unwrapFontSpans(el);
    const trim = (pick) => {
      for (let n = pick(); n && (n.nodeType === 3 && !n.textContent.trim() || n.nodeName === "BR"); n = pick()) n.remove();
    };
    trim(() => el.firstChild);
    trim(() => el.lastChild);
    const lead = el.firstChild;
    if (lead && lead.nodeType === 3) lead.textContent = lead.textContent.replace(/^(\s*\d+\.)[\s\u00a0]+/, "$1 ");
    const p = doc.createElement("p");
    const span = doc.createElement("span");
    span.className = "fontsize-1-25em";
    span.append(...el.childNodes);
    p.append(span);
    el.replaceWith(p);
    return p;
  }
  function isBoldLine(p) {
    const text4 = squash(p);
    if (!text4 || text4.length > SUBHEAD_MAX || p.querySelector("a, img, picture")) return false;
    const bold = [...p.querySelectorAll("b, strong, span.futura-bold")].filter((b) => !b.parentElement.closest("b, strong, span.futura-bold")).map(squash).join(" ").replace(/\s+/g, " ").trim();
    return bold === text4;
  }
  function normaliseRichText(rte, doc) {
    const box = rte.querySelector(":scope > div") || rte;
    [...box.children].forEach((el) => {
      const text4 = squash(el);
      if (!text4) return;
      if (el.tagName === "H3") {
        if (el.querySelector('span[class*="fontsize-8em"]') || text4.length > SUBHEAD_MAX) toCopy(el, doc);
        else toSubhead(el, doc);
      } else if (el.tagName === "H4") {
        toSubhead(el, doc);
      } else if (el.tagName === "P" && isBoldLine(el)) {
        toSubhead(el, doc);
      } else if (el.tagName === "P" && el.querySelector('span[class*="fontsize-1-25em"], span.urw-egyptienne')) {
        toCopy(el, doc);
      }
    });
  }
  function transform2(hookName, element, payload) {
    if (hookName !== "beforeTransform") return;
    const url = payload.params && payload.params.originalURL || payload.url || "";
    let path = "";
    try {
      path = new URL(url).pathname.toLowerCase();
    } catch (e) {
      return;
    }
    const fallback = payload.template && payload.template.newsGroup;
    const group = GROUPS.find((g) => g.paths.includes(path)) || (fallback ? GROUPS.find((g) => g.name === fallback) : void 0);
    if (!group) return;
    if (group.theme) element.setAttribute("data-representative-theme", group.theme);
    if (group.sizes) element.setAttribute("data-representative-sizes", group.sizes.join(","));
    if (group.mergeJoined) element.setAttribute("data-representative-merge", "");
    if (group.rules) element.setAttribute("data-representative-rules", group.rules);
    if (group.keepStyles) element.setAttribute("data-representative-keep", "");
    if (group.rewrite === false) return;
    const doc = element.ownerDocument;
    element.querySelectorAll(".c-rich-text-editor").forEach((rte) => {
      if (rte.closest(".experiencefragment, form, header, footer, .c-disclaimer")) return;
      normaliseRichText(rte, doc);
    });
  }

  // tools/importer/xf-fragment-map.js
  var xf_fragment_map_default = {
    "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master": {
      name: 'Acute Care "Resources" links'
    },
    "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master": {
      name: 'Emergency Care "Resources" links'
    },
    "/content/experience-fragments/stryker/sage/en/footer/footer/master": {
      name: 'Sage "Resources" links'
    },
    "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master": {
      name: 'Sustainability "Connect with us" band (above the form)'
    },
    "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master": {
      name: "Sustainability contact aside (next to the form)"
    },
    "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master": {
      name: "Sage contact aside (LinkedIn / Facebook icons)"
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/advancing_healthcare/join-our-talent-network/join-our-talent-network-v2-desktop": {
      name: '"Join our talent network" banner (carousel slide; mobile slide: \u2026/join-our-talent-network-v2-mobile1)'
    },
    "/content/experience-fragments/stryker/corporate/en/about/our_management/back-button/master": {
      name: 'Our management "\u25C1 Back" link (leader bio pages)'
    },
    "/content/experience-fragments/stryker/corporate/en/about/our_board_of_directo/back-button/master": {
      name: 'Board of directors "\u25C1 Back" link (director bio pages)'
    },
    // an article body kept as its own fragment document (the page's Fragment block)
    "/content/experience-fragments/stryker/surgical-technologies/en/news/technology-helps-imp/body-copy/master": {
      name: 'Article body of "Technology helps improve colonoscopy safety and efficiency"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/stryker-boosts-innovation-r-and-d-expands-with-medical-device-testing-facility/body-copy/master": {
      name: 'Article body of "Stryker boosts innovation: R&D expands with medical device testing facility"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/why-all-police-cars-need-aeds/body": {
      name: 'Article body of "Why all police cars need an AED"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/understanding-the-basics-of-a-lucas-chest-compression-system/body": {
      name: 'Article body of "Understanding the basics of a LUCAS chest compression system"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/_80_years_together/test---body-copy/master": {
      name: 'Article body of "80 years together"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/employees_share_why_/body-copy/master": {
      name: 'Article body of "Employees share why DE&I matters at annual Summit"'
    },
    "/content/experience-fragments/stryker/communications/en/news/_2025/what-does-an-operating-room-look-like-look-inside-strykers-isuite/body-copy/master": {
      name: 'Article body of "What does an operating room look like? Look inside Stryker\u2019s iSuite"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/breast_cancer_awaren/body-copy/master": {
      name: 'Article body of "Breast Cancer Awareness Meets Breast Cancer Advancements"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/breast_cancer_awaren/body-copy-2/master": {
      name: 'Article body (second part) of "Breast Cancer Awareness Meets Breast Cancer Advancements"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/putting_people_first/body-copy/master": {
      name: 'Article body of "Putting people first: how Stryker supports worldwide disaster relief efforts"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/mako_smartrobotics_h/body-text/master": {
      name: 'Article body of "Mako SmartRobotics\u2122 hits 500,000+ procedures"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/mother_and_son_take_/body-copy/master": {
      name: 'Article body of "Mother and son take on Goldenhar syndrome"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/some_people_say_they/body-copy/master": {
      name: 'Article body of "Some people say they\u2019d give you their kidney. This nurse meant it."'
    },
    "/content/experience-fragments/stryker/corporate/en/patient/jordan_3_17_23/jordan/master": {
      name: 'Article body of "Celebrating four years | Jordan\u2019s sudden cardiac arrest story"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/springing_into_actio/body-copy/master": {
      name: 'Article body of "Springing into action | Andy\u2019s sudden cardiac arrest story"'
    },
    "/content/experience-fragments/stryker/corporate/en/patient/boris_story_5_15_23/news-content/master": {
      name: 'Article body of "Taking action | Boris\u2019 stroke story"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/katherine_s_catastro/body-copy/master": {
      name: 'Article body of "Katherine\u2019s catastrophic stroke survivor story"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/defying_the_odds/body-content/master": {
      name: 'Article body of "Defying the odds"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/woman_holding_recycl/body-copy/master": {
      name: 'Article body of "Packaging for a better planet"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/why_aeds_belong_on_b/body-copy/master": {
      name: 'Article body of "Why AEDs belong on back-to-school checklists"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/restoring_form_funct/body/master": {
      name: 'Article body of "Restoring form, function and hope | Emily\u2019s jaw replacement"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/is_it_a_heart_attack/body-copy/master": {
      name: 'Article body of "Is it a heart attack or sudden cardiac arrest? Know the warning signs and what to do for both"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/carolyn_s_mako_total/body-copy/master": {
      name: 'Article body of "Carolyn\u2019s Mako Total Hip surgery story"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/focusing_on_her_mobi/body-copy/master": {
      name: 'Article body of "How Janet  recovered from a vertebral (spine) compression fracture"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/three_things_to_know/body-copy/master": {
      name: 'Article body of "Three things to know about Stryker\u2019s employee giving program"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/tour_the_amsterdam_s/body-copy/master": {
      name: 'Article body of "Tour the Amsterdam Skills Centre, an international training centre for medical specialists"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/stryker_donates_22_5/text/text/master": {
      name: 'Article body of "Stryker donates 22,500 Emergency Relief Bed Kits to Project C.U.R.E."'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/what_are_the_symptom/body-copy/master": {
      name: 'Article body of "What are the symptoms and signs of stroke?"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/a_partnership_promot/body-copy/master": {
      name: 'Article body of "A partnership promoting mental health for healthcare workers"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/help-increase-patient-outcomes-both-in-and-out-of-the-hospital/body": {
      name: 'Article body of "Help increase patient outcomes both in and out of the hospital"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/these_nurses_share_h/body-copy/master1": {
      name: 'Article body of "Nurses working at Stryker share how their experience becomes innovation in nursing"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/transforming_confide/body-copy/master": {
      name: 'Article body of "Stryker and Operation Smile transform confidence and care"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/celebrating_hispanic/body-copy/master": {
      name: 'Article body of "Celebrating Hispanic Heritage: driving our mission forward"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/mako_robotics_drivin/infographic-text/master": {
      name: 'Article body of "Mako: Robotics driving innovation across specialties"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/military_members_on_/body-copy/master11": {
      name: 'Article body of "Military members on a mission to make healthcare better"'
    },
    "/content/experience-fragments/stryker/surgical-technologies/en/news/the_journey_to_zero_/body-copy/master": {
      name: 'Article body of "The \u201CJourney to Zero Harm\u201D Starts with Communication, Protocols and Technology"'
    },
    "/content/experience-fragments/stryker/surgical-technologies/en/news/protect_your_patient/body-copy/master": {
      name: 'Article body of "Protect your patients \u2026 and your OR staff."'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/a_safe_space_at_stry/body-copy/master": {
      name: 'Article body of "A safe space at Stryker"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/back_pain_and_scolio/body-copy/master": {
      name: 'Article body of "Back pain and scoliosis: Victoria finds relief"'
    },
    "/content/experience-fragments/stryker/corporate/en/patient/derrick_10_2_23/derrick/master": {
      name: 'Article body of "Knowing the warning signs of sudden cardiac arrest helped saved his life | Derrick\u2019s sudden cardiac arrest story"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/when-to-use-and-aed/body": {
      name: 'Article body of "Knowing when to use an AED: CPR and AED guidelines for sudden cardiac arrest"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/how_stryker_is_innov/body-copy/master": {
      name: 'Article body of "How Stryker is innovating in operating room design"'
    },
    "/content/experience-fragments/stryker/surgical-technologies/en/news/how_technology_helps/how-technology-helps-address-gi-suite-challenges/master": {
      name: 'Article body of "How Technology Helps Address GI Suite Challenges"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/stryker_s_global_vol/body/master": {
      name: 'Article body of "Stryker\u2019s Global Volunteer Network highlights importance of volunteerism"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/five_things_you_need/body-copy/master": {
      name: 'Article body of "Five things you need to know about high blood pressure and stroke"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/promoting_high_quali/body-copy/master": {
      name: 'Article body of "Promoting high quality, inclusive healthcare in Latin America"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/-2026/features/myths-realities-and-real-innovation-what-everyone-should-know-about-arthritis/myths--realities-and-real-innovation--what-everyone-should-know/master": {
      name: 'Article body of "Myths, realities and real innovation: What everyone should know about arthritis"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/advancing_healthcare/body-copy/master": {
      name: 'Article body of "Advancing healthcare professionals\u2019 education with Stryker\u2019s Neurotech Mobile Experience"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/stryker_is_doubling_/body-text/master": {
      name: 'Article body of "Advancing neurosurgery: Stryker supports brain tumor research through ongoing partnership"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/3-ways-aed-remote-monitoring-makes-a-difference/blog": {
      name: 'Article body of "3 ways AED remote monitoring makes a difference"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/stryker_gets_medical/2-8-24-body-copy/master": {
      name: 'Article body of "Stryker gets medical equipment to regions in need with Project C.U.R.E. partnership"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/women_leading_the_ch/body/master": {
      name: 'Article body of "Women leading the charge for change"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/a_building_well_done/body/master": {
      name: 'Article body of "A building WELL done | Earning Platinum for putting people first"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/nurses_a_key_driver_/body-content/master": {
      name: 'Article body of "Nurses: A key driver in advancing global health"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/this_surgical_icu_te/this-surgical-icu-team-is-bound-by-unspeakable-trauma-and-miracu/master": {
      name: 'Article body of "This Surgical ICU team is bound by unspeakable trauma and miraculous healings"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/caregiver_klisa/body-copy/master": {
      name: 'Article body of "This nurse turned tragic loss into inspiring hope"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/strykers_journey_to_/infographic/master": {
      name: 'Article body of "Stryker\u2019s Journey to Zero* harm continues with Neptune S"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/three_ways_stryker_w/body/master": {
      name: 'Article body of "Three ways Stryker supports physicians in their pursuit of better patient outcomes"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/why-every-college-campus-needs-accessible-aeds/master": {
      name: 'Article body of "Why every college campus needs accessible AEDs"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/the-role-of-defibrillation-during-sudden-cardiac-arrest/body": {
      name: 'Article body of "The role of defibrillation during sudden cardiac arrest"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/how-to-prepare-your-workplace-for-a-sudden-cardiac-emergency/master": {
      name: 'Article body of "How to prepare your workplace for a sudden cardiac emergency"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/a_winning_spirit/a-winning-spirit/master": {
      name: 'Article body of "A winning spirit"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/five_things_to_know_/body-copy/master": {
      name: 'Article body of "Five things to know about heart attacks and sudden cardiac arrests"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/what_it_s_like_being/body-copy/master": {
      name: 'Article body of "What it\u2019s like being a caregiver to a loved one with Alzheimer\u2019s"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/making_a_difference_/text-1/master": {
      name: 'Article body part of "Making a difference through mentorship"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/making_a_difference_/mentors/master": {
      name: 'Article body part of "Making a difference through mentorship"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/making_a_difference_/text-2/master": {
      name: 'Article body part of "Making a difference through mentorship"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/12-year-old-girl-experiences-cardiac-arrest-stryker-employee-re/body": {
      name: 'Article body of "12-year-old girl experiences cardiac arrest, Stryker employee responds"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/how_augmented_realit/body-copy/master": {
      name: 'Article body part of "How augmented reality can help care teams plan, design and construct new operating rooms"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/how_augmented_realit/body-copy/body-copy-2": {
      name: 'Article body part of "How augmented reality can help care teams plan, design and construct new operating rooms"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/innovation_inspired_/text/body-copy-1/master": {
      name: 'Article body part of "Innovation inspired by insights: the next generation, first completely wireless hospital bed is here"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/innovation_inspired_/text/body-copy-2/master": {
      name: 'Article body part of "Innovation inspired by insights: the next generation, first completely wireless hospital bed is here"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/stryker_holds_divers/body-copy/master": {
      name: 'Article body of "Stryker holds diversity, equity and inclusion summit"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/how-the-right-equipment-can-help-recruit-and-retain-emts-and-par/body": {
      name: 'Article body of "How the right equipment can help recruit and retain EMTs and paramedics"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/four-reasons-every-school-should-have-an-aed/master": {
      fragment: "/us/en/fragments/stryker/emergency-care/en/news/four-reasons-every-school-should-have-an-aed/body",
      name: 'Article body of "Four reasons every school needs AEDs"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/advancing_healthcare/body-copy/master": {
      name: 'Article body of "Advancing healthcare through Asian culture and collaboration"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/more_than_able_to_ma/body-copy/master": {
      name: 'Article body of "More than able to make healthcare better"'
    },
    "/content/experience-fragments/stryker/corporate/en/about/news/features/technologies_that_pr/body-copy/master": {
      name: 'Article body of "Technologies that promote safe care for mother and baby during childbirth"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/5-steps-to-convince-decision-makers-to-adopt-an-aed-program/body": {
      name: 'Article body of "5 steps to convince decision makers to adopt an AED program"'
    },
    "/content/experience-fragments/stryker/emergency-care/en/news/8-steps-to-a-successful-aed-safety-program/body": {
      name: 'Article body of "8 steps to a successful AED safety program"'
    },
    "/content/experience-fragments/stryker/surgical-technologies/en/news/addressing_or_and_l_/carousel/master": {
      name: 'Article body of "Addressing OR and L&D Challenges with Adjunct Technology"'
    },
    "/content/experience-fragments/stryker/corporate/en/interventional-spine/footnotes/back-button/master": {
      name: 'Interventional Spine footnotes "\u276E BACK" link (footnote detail pages)'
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
  function xfFragmentPath(xf) {
    const entry = xf_fragment_map_default[xfKey(xf)];
    if (!entry) return null;
    return entry.fragment || xfToFragmentPath(xf);
  }

  // tools/importer/social-share-std-import.js
  var ICONS = {
    facebook: "facebook",
    linkedin: "linkedin",
    email: "email",
    "copy-url": "copy-link"
  };
  function shareRowBlock(component, doc) {
    const icons = [...component.querySelectorAll("a.social-icon, .social-icon")].map((a) => Object.keys(ICONS).find((name) => a.classList.contains(name))).filter(Boolean).map((name) => [`:${ICONS[name]}:`]);
    const options = [
      component.classList.contains("syk-social-share-g") ? "gray" : "",
      component.classList.contains("syk-social-share-ra") ? "right" : ""
    ].filter(Boolean);
    return WebImporter.Blocks.createBlock(doc, {
      name: options.length ? `Social Share Corp (${options.join(", ")})` : "Social Share Corp",
      cells: icons.length ? icons : [[":facebook:"], [":linkedin:"], [":email:"], [":copy-link:"]]
    });
  }

  // tools/importer/transformers/news-basic-pages.js
  var NEWS = /^\/us\/en\/(about\/news|emergency-care\/news|sage\/news)\//;
  var text2 = (el) => (el.textContent || "").replace(/[\s\u00a0]+/g, " ").trim();
  var styles = (section) => (section.style || "").split(", ").filter(Boolean);
  var setStyles = (section, list) => {
    section.style = list.join(", ") || void 0;
  };
  var elements = (section) => section.nodes.filter((node) => node.nodeType === 1);
  var spacer = (style2 = "spacer") => ({ kind: "spacer", style: style2, nodes: [] });
  function isImageSection(section) {
    const els = elements(section);
    return els.length > 0 && !section.nodes.some((n) => n.nodeType === 3 && n.textContent.trim()) && els.every((el) => el.matches('picture, img, a[href*="/is/image/"]') || el.matches("p") && !text2(el).replace(/^\S+$/, "") && el.querySelector('picture, img, a[href*="/is/image/"]'));
  }
  function sectionWith(sections, test) {
    return sections.find((s) => elements(s).some(test));
  }
  var startsWith = (prefix) => (el) => text2(el).startsWith(prefix);
  function trimStart(el) {
    while (el.firstChild && (el.firstChild.nodeName === "BR" || el.firstChild.nodeType === 3 && !el.firstChild.textContent.trim())) el.firstChild.remove();
    if (el.firstChild && el.firstChild.nodeType === 3) el.firstChild.textContent = el.firstChild.textContent.replace(/^[\s\u00a0]+/, "");
  }
  function trimEnd(el) {
    while (el.lastChild && (el.lastChild.nodeName === "BR" || el.lastChild.nodeType === 3 && !el.lastChild.textContent.trim())) el.lastChild.remove();
  }
  function splitAt(sections, section, test, rest = {}) {
    const at = section.nodes.findIndex((n) => n.nodeType === 1 && test(n));
    const moved = __spreadProps(__spreadValues({ kind: section.kind }, rest), { nodes: section.nodes.splice(at) });
    sections.splice(sections.indexOf(section) + 1, 0, moved);
    return moved;
  }
  function plainLeadImage(sections) {
    const i = sections.findIndex(isImageSection);
    if (i < 0) return;
    setStyles(sections[i], styles(sections[i]).filter((s) => !/^image-/.test(s)));
    if (i > 0 && sections[i - 1].kind === "spacer") sections.splice(i - 1, 1);
  }
  function splitParagraphAt(p, label, doc) {
    const strong = [...p.querySelectorAll("strong")].find((s) => text2(s) === label);
    if (!strong || strong.parentElement !== p) return null;
    const next = doc.createElement("p");
    let node = strong;
    while (node) {
      const following = node.nextSibling;
      next.append(node);
      node = following;
    }
    trimEnd(p);
    next.normalize();
    [...next.childNodes].forEach((n) => {
      if (n.nodeType === 3 && n.previousSibling && n.previousSibling.nodeName === "BR") n.textContent = n.textContent.replace(/^[\s\u00a0]+/, "");
    });
    p.after(next);
    return next;
  }
  function basicRules(sections, doc) {
    sections.forEach((section) => {
      const s = styles(section);
      const els = elements(section);
      if (s.includes("serif") && s.includes("p-1-25") && els.length === 1 && els[0].matches("p")) {
        const h4 = doc.createElement("h4");
        const em = doc.createElement("em");
        em.append(...els[0].childNodes);
        h4.append(em);
        section.nodes = [h4];
        setStyles(section, s.filter((x) => x !== "serif" && x !== "p-1-25"));
        const next = sections[sections.indexOf(section) + 1];
        if (next && styles(next).includes("join") && !elements(next).every((el) => el.matches("ul, ol"))) {
          setStyles(next, styles(next).filter((x) => x !== "join"));
        }
      }
      if (s.includes("separator")) {
        for (let i = section.nodes.length - 2; i >= 0; i -= 1) {
          const p = section.nodes[i];
          const next = section.nodes[i + 1];
          const label = p.nodeType === 1 && p.matches("p") && p.children.length === 1 && p.firstElementChild.matches("strong") && text2(p) === text2(p.firstElementChild) && text2(p);
          if (label && next.nodeType === 1 && next.matches("p") && !next.querySelector(":scope > strong:only-child")) {
            trimStart(next);
            p.append(doc.createElement("br"), ...next.childNodes);
            section.nodes.splice(i + 1, 1);
          }
        }
      }
    });
  }
  var CORRECTIONS = {
    "2022/stryker-announces-definitive-agreement-to-acquire-vocera-communi": (sections, doc) => {
      sections.forEach((s) => elements(s).forEach((el) => el.querySelectorAll("strong").forEach((strong2) => {
        if (!/^For (investor|media) inquiries please contact:$/.test(text2(strong2))) return;
        const u2 = doc.createElement("u");
        u2.append(...strong2.childNodes);
        strong2.replaceWith(u2);
      })));
      const link2 = sectionWith(sections, (el) => /^(\[\[color-teal\])?READ MORE ON OUR INVESTOR RELATIONS SITE HERE/.test(text2(el)));
      const i = sections.indexOf(link2);
      if (i < 1) return;
      const a = elements(link2)[0].querySelector("a");
      const p = doc.createElement("p");
      const strong = doc.createElement("strong");
      const u = doc.createElement("u");
      u.textContent = text2(a).replace(/\s*►\s*$/, "");
      a.textContent = "";
      a.append(u);
      strong.append(a);
      p.append(strong);
      sections[i - 1].nodes.push(p);
      setStyles(sections[i - 1], styles(sections[i - 1]).filter((x) => x !== "ps-0"));
      sections.splice(i, 1);
    },
    "2023/cd-nxt-power-tool-system-empowers-surgeons-through-real-time-dep": (sections) => {
      const body = sectionWith(sections, startsWith("For more information"));
      if (!body) return;
      body.nodes.forEach((n) => n.nodeType === 1 && n.querySelectorAll("a").forEach((a) => {
        a.textContent = a.textContent.replace("stryker.com//", "stryker.com/");
      }));
      const more = splitAt(sections, body, startsWith("For more information"));
      const about = splitAt(sections, more, startsWith("About Stryker"));
      const strong = elements(about)[0].querySelector("strong");
      if (strong) trimStart(strong);
      sections.splice(sections.indexOf(about), 0, spacer("spacer, small"));
    },
    "2023/cerus-endovascular": (sections, doc) => {
      const about = sectionWith(sections, startsWith("About Stryker"));
      if (!about) return;
      const p = elements(about).find(startsWith("About Stryker"));
      const contact = splitParagraphAt(p, "Media contact", doc);
      if (contact) about.nodes.splice(about.nodes.indexOf(p) + 1, 0, contact);
      setStyles(about, [...styles(about), "label-1-5"]);
    },
    "2023/stryker-celebrates-wind-power-milestone-on-our-way-to-become-carbon-neutral": (sections) => {
      const note = sectionWith(sections, startsWith("*Based on 2022"));
      if (note) setStyles(note, styles(note).filter((s) => s !== "references-body-lines"));
    },
    "2024/new-intermediate-nail-and-rc-lag-screw-expand-gamma4-portfolio-to-meet-the-needs-of-surgeons-and-their-patients": (sections) => {
      plainLeadImage(sections);
      const about = sectionWith(sections, startsWith("About Stryker"));
      if (!about) return;
      const contact = splitAt(sections, about, startsWith("Media contact"), { style: void 0 });
      const at = sections.indexOf(contact);
      sections.splice(at, 0, spacer("spacer, small"));
      sections.splice(at + 2, 0, spacer("separator"), spacer("spacer, small"));
    },
    "2024/stryker-announces-launch-of-pangea-plating-system": (sections) => plainLeadImage(sections),
    "2024/stryker-receives-don-clifton-strengths-based-culture-award-for-f": (sections) => plainLeadImage(sections),
    "2025/inari-medical-stryker-launches-all-new-inthrill-thrombectomy-system": (sections) => {
      const about = sectionWith(sections, startsWith("About Stryker"));
      if (about) sections.splice(sections.indexOf(about) + 1, 0, spacer());
    },
    "2025/stryker-launches-surpass-elite-flow-diverter": (sections) => {
      const notes = sectionWith(sections, startsWith("AP-004954"));
      if (notes && elements(notes).length > 1) splitAt(sections, notes, startsWith("AP-004954"), { style: "disclaimer" });
    },
    "2025/stryker-launches-sync-badge": (sections, doc) => {
      const sub = sections.find((s) => elements(s).length === 1 && elements(s)[0].matches("h4"));
      if (sub) sub.nodes.push(doc.createElement("h4"));
    },
    "2025/stryker-unveils-new-intracranial-base-catheter": (sections) => plainLeadImage(sections),
    "2026/stryker-signs-definitive-agreement-to-acquire-zurimed-to-enhance": (sections, doc) => {
      const lead = sectionWith(sections, (el) => el.matches("ul"));
      if (lead && lead.nodes.some((n) => n.nodeType === 1 && !n.matches("ul"))) {
        const body = splitAt(sections, lead, (el) => !el.matches("ul"));
        sections.splice(sections.indexOf(body), 0, spacer());
      }
      const contacts = sectionWith(sections, startsWith("Contacts"));
      if (!contacts) return;
      const p = elements(contacts).find(startsWith("Contacts"));
      const media = p && contacts.nodes[contacts.nodes.indexOf(p) + 1];
      if (media && media.nodeType === 1 && startsWith("For media inquiries")(media)) {
        p.append(doc.createElement("br"), doc.createElement("br"), ...media.childNodes);
        contacts.nodes.splice(contacts.nodes.indexOf(media), 1);
      }
    },
    "emergency-care/news/2024/ems-powered-products": (sections) => {
      const title = sectionWith(sections, (el) => el.matches("h1"));
      if (title) {
        setStyles(title, styles(title).filter((x) => x !== "center" && x !== "date-above"));
        sections.splice(sections.indexOf(title) + 1, 0, spacer());
      }
      const body = sectionWith(sections, startsWith("3-minute read"));
      if (!body) return;
      setStyles(body, ["p-1-25"]);
      elements(body).forEach((el) => [el, ...el.querySelectorAll("[data-section-style]")].forEach((x) => x.removeAttribute("data-section-style")));
      let part = body;
      [
        "Power-PRO 2 powered ambulance cot",
        "LUCAS 3, v3.1 chest compression system",
        "Power-LOAD powered cot fastener",
        "Together, we save lives",
        "Proven to save financial guarantee"
      ].forEach((heading) => {
        if (elements(part).some((el) => el.matches("h3") && text2(el).startsWith(heading))) {
          part = splitAt(sections, part, (el) => el.matches("h3") && text2(el).startsWith(heading), { style: "p-1-25" });
        }
      });
      sections.splice(sections.indexOf(part) + 1, 0, spacer());
    }
  };
  function basicPageCorrections(sections, path, doc) {
    const key = path.replace(NEWS, (m, area) => area === "about/news" ? "" : `${area}/`).replace(/\.html$/, "").replace(/--+/g, "-").replace(/-(?=\/|$)/g, "");
    const fix = CORRECTIONS[key];
    if (fix) fix(sections, doc);
  }

  // tools/importer/transformers/news-detail-sections.js
  var SOURCE_ORIGIN2 = "https://www.stryker.com";
  var COMPONENTS2 = [
    ".c-autocarousel",
    // a Full Width Image (.fullWidthImage: the container-wide image, e.g. Eli's osteoid
    // osteoma story), before its parts are taken for components
    ".fullWidthImage",
    ".c-standalone-image",
    ".c-rich-text-editor",
    ".c-standalone-video",
    ".c-curatedcta",
    // a Button Set (.buttonset > .button-group > a.btn, e.g. the gold "Read the full
    // statement" / "DONATE" buttons on Sage news) imports like a Curated CTA
    ".buttonset",
    ".c-largeheadline",
    ".c-section-title",
    ".c-customizeable",
    // a Latest News list ("Related stories" cards, e.g. the DE&I Summit feature) imports like
    // the related-content grid
    ".c-latestnews",
    ".c-section-separator",
    ".sectionseparator",
    ".c-marketo-form",
    ".c-resourcesanddownload",
    // an Accordion (e.g. the FAQs of the AED pad placement guide); its panels' rich texts
    // are part of it, not article text of their own
    ".c-accordion:not(.edit-header)",
    // a Curated Link List (e.g. the "Learn more" links under the police car AED article)
    ".c-curated-link-list",
    ".xf-fragment",
    // in review (staging build only): the share row (social-share-std-import.js)
    ...STD_DRAFT_IMPORT ? [".c-socialsharing"] : []
  ].join(", ");
  var SHARED_XF_SIGNATURES = [
    ["Connect with us Have feedback", "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/header/master"],
    ["Contact Information Customer support product feedback", "/content/experience-fragments/stryker/sustainability-solutions/en/contact_information/contact/master"],
    ["Contact information Product feedback Customer service", "/content/experience-fragments/stryker/sage/en/business_unit/social-icons/master"],
    ["Resources Explore Sage homepage", "/content/experience-fragments/stryker/sage/en/footer/footer/master"],
    ["Resources Explore Acute Care homepage", "/content/experience-fragments/stryker/acute-care/en/business_unit/footer-links/master"],
    ["Resources Explore Emergency Care homepage", "/content/experience-fragments/stryker/emergency-care/en/business_unit/footer/master"],
    ["Colonoscopy and colorectal cancer screening procedures are on the rise", "/content/experience-fragments/stryker/surgical-technologies/en/news/technology-helps-imp/body-copy/master"],
    ["Research and development (R&D) play a crucial role in improving the health", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/stryker-boosts-innovation-r-and-d-expands-with-medical-device-testing-facility/body-copy/master"],
    ["2-minute read More than 350,000 people experience a sudden cardiac arrest", "/content/experience-fragments/stryker/emergency-care/en/news/why-all-police-cars-need-aeds/body"],
    ["2-minute read When it comes to medical emergencies like sudden cardiac arrest", "/content/experience-fragments/stryker/emergency-care/en/news/understanding-the-basics-of-a-lucas-chest-compression-system/body"],
    ["Dr. Homer Stryker, an orthopaedic surgeon, established The O", "/content/experience-fragments/stryker/corporate/en/about/news/features/_80_years_together/test---body-copy/master"],
    ["Back in 2021, we hosted our first global Diversity, Equity a", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/employees_share_why_/body-copy/master"],
    ["As a patient, preparing for surgery can bring up a mix of em", "/content/experience-fragments/stryker/communications/en/news/_2025/what-does-an-operating-room-look-like-look-inside-strykers-isuite/body-copy/master"],
    ["At Stryker, we care about every patient's journey. And throu", "/content/experience-fragments/stryker/corporate/en/about/news/features/breast_cancer_awaren/body-copy/master"],
    ["These offerings are designed to help advance product and pro", "/content/experience-fragments/stryker/corporate/en/about/news/features/breast_cancer_awaren/body-copy-2/master"],
    ["Whether it be a healthcare emergency, natural disaster or un", "/content/experience-fragments/stryker/corporate/en/about/news/features/putting_people_first/body-copy/master"],
    ["What if joint replacement surgery could do more for surgeons", "/content/experience-fragments/stryker/corporate/en/about/news/features/mako_smartrobotics_h/body-text/master"],
    ["No parent is prepared to hear that their newborn baby has a ", "/content/experience-fragments/stryker/corporate/en/about/news/features/mother_and_son_take_/body-copy/master"],
    ["When Pam Mizerany, RN, learned that one of her best friends ", "/content/experience-fragments/stryker/corporate/en/about/news/features/some_people_say_they/body-copy/master"],
    ["\u201CI get to look back at all the things I\u2019ve accomplished over", "/content/experience-fragments/stryker/corporate/en/patient/jordan_3_17_23/jordan/master"],
    ["\u201CI told Sue in person how very grateful I was that she\u2019d mad", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/springing_into_actio/body-copy/master"],
    ["Boris was driving his grandson Benjamin to soccer practice w", "/content/experience-fragments/stryker/corporate/en/patient/boris_story_5_15_23/news-content/master"],
    ["\u201CIn life there are hard things, and there are good things. A", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/katherine_s_catastro/body-copy/master"],
    ["When Lin was diagnosed with stage 3 colon cancer, he was tol", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/defying_the_odds/body-content/master"],
    ["Last year, we shared an ambitious carbon reduction goal that", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/woman_holding_recycl/body-copy/master"],
    ["Out-of-hospital sudden cardiac arrest can happen anywhere, w", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/why_aeds_belong_on_b/body-copy/master"],
    ["In 2007, Emily began experiencing muscle spasms in her jaw.", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/restoring_form_funct/body/master"],
    ["Heart attack and sudden cardiac arrest (SCA) are very different events, requiring unique", "/content/experience-fragments/stryker/corporate/en/about/news/features/is_it_a_heart_attack/body-copy/master"],
    ["Osteoarthritis is the most common form of arthritis, impacti", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/carolyn_s_mako_total/body-copy/master"],
    ["When Janet fell to the floor after tripping on the stairs in", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/focusing_on_her_mobi/body-copy/master"],
    ["Our passionate employees are behind everything we do, includ", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/three_things_to_know/body-copy/master"],
    ["Learn how Stryker incorporated the latest healthcare technol", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/tour_the_amsterdam_s/body-copy/master"],
    ["Bracing for the COVID-19 pandemic surges that have swelled a", "/content/experience-fragments/stryker/corporate/en/about/news/features/stryker_donates_22_5/text/text/master"],
    ["What are the symptoms and signs of stroke?", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/what_are_the_symptom/body-copy/master"],
    ["Day in and day out, healthcare workers navigate the complexi", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/a_partnership_promot/body-copy/master"],
    ["3-minute read Sudden cardiac arrest (SCA) affects more than 347,000", "/content/experience-fragments/stryker/emergency-care/en/news/help-increase-patient-outcomes-both-in-and-out-of-the-hospital/body"],
    ["Nurses are at the forefront of innovation within healthcare systems", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/these_nurses_share_h/body-copy/master1"],
    ["Together, Stryker and Operation Smile are changing lives and strengthe", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/transforming_confide/body-copy/master"],
    ["Hispanic Heritage Month is celebrated between September 15 and October 15", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/celebrating_hispanic/body-copy/master"],
    ["More about Stryker\u2019s Mako SmartRobotics\u2122 Our robotic surgery expertise", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/mako_robotics_drivin/infographic-text/master"],
    ["Values align for military members and veterans at Stryker", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/military_members_on_/body-copy/master11"],
    ["Humans are fallible and errors are unavoidable, even in the best organ", "/content/experience-fragments/stryker/surgical-technologies/en/news/the_journey_to_zero_/body-copy/master"],
    ["Julie Greenhalgh, RN, BSN, CNOR, never smoked a day in her life", "/content/experience-fragments/stryker/surgical-technologies/en/news/protect_your_patient/body-copy/master"],
    ["At Stryker, we believe that Pride is more than a single month or momen", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/a_safe_space_at_stry/body-copy/master"],
    ["Victoria lived with back pain for years \u2013 impeding her ability to walk", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/back_pain_and_scolio/body-copy/master"],
    ["Knowing the warning signs of sudden cardiac arrest helped saved his li", "/content/experience-fragments/stryker/corporate/en/patient/derrick_10_2_23/derrick/master"],
    ["2-minute read Sudden cardiac arrest is a life-threatening condition th", "/content/experience-fragments/stryker/emergency-care/en/news/when-to-use-and-aed/body"],
    ["Confined to a single operating room suite and the constant need to ada", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/how_stryker_is_innov/body-copy/master"],
    ["In the gastrointestinal (GI) suite, a focus on safety is often associa", "/content/experience-fragments/stryker/surgical-technologies/en/news/how_technology_helps/how-technology-helps-address-gi-suite-challenges/master"],
    ["Stryker's Global Volunteer Network highlights importance of volunteeri", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/stryker_s_global_vol/body/master"],
    ["According to the American Heart Association, many people who\u2019ve had a", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/five_things_you_need/body-copy/master"],
    ["Making healthcare better is our mission, but it doesn\u2019t belong to us a", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/promoting_high_quali/body-copy/master"],
    ["Arthritis is a widespread health challenge, serving as the leading cau", "/content/experience-fragments/stryker/corporate/en/about/news/-2026/features/myths-realities-and-real-innovation-what-everyone-should-know-about-arthritis/myths--realities-and-real-innovation--what-everyone-should-know/master"],
    ["To help improve patient outcomes, Stryker provides extensive medical e", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/advancing_healthcare/body-copy/master"],
    ["The facts are staggering. An estimated 1.3 million Americans are livin", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/stryker_is_doubling_/body-text/master"],
    ["2-minute read If you\u2019re a business owner or responsible for monitoring", "/content/experience-fragments/stryker/emergency-care/en/news/3-ways-aed-remote-monitoring-makes-a-difference/blog"],
    ["For under-resourced countries around the world, healthcare professionals", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/stryker_gets_medical/2-8-24-body-copy/master"],
    ["When Amanda Baumann started at Mako Surgical Corp. in 2008, she was wor", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/women_leading_the_ch/body/master"],
    ["Walk through the halls of 1941 Stryker Way in Portage, Michigan and", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/a_building_well_done/body/master"],
    ["They are our advocates in times of need, and they account for 59% of", "/content/experience-fragments/stryker/corporate/en/about/news/features/nurses_a_key_driver_/body-content/master"],
    ["The streets of north Philadelphia are no strangers to poverty and violence.", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/this_surgical_icu_te/this-surgical-icu-team-is-bound-by-unspeakable-trauma-and-miracu/master"],
    ["lost her mother to breast cancer in the middle of", "/content/experience-fragments/stryker/corporate/en/about/news/features/caregiver_klisa/body-copy/master"],
    ["Alongside The Joint Commission, a nonprofit committed to quality imp", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/strykers_journey_to_/infographic/master"],
    ["To improve patient outcomes and make healthcare more accessible for everyone", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/three_ways_stryker_w/body/master"],
    ["cardiac arrest is a life-threatening event when the heart", "/content/experience-fragments/stryker/emergency-care/en/news/why-every-college-campus-needs-accessible-aeds/master"],
    ["on any T.V. medical drama and you're bound to hear the staff", "/content/experience-fragments/stryker/emergency-care/en/news/the-role-of-defibrillation-during-sudden-cardiac-arrest/body"],
    ["workplace emergency is an unforeseen event that can endanger", "/content/experience-fragments/stryker/emergency-care/en/news/how-to-prepare-your-workplace-for-a-sudden-cardiac-emergency/master"],
    ["a job, chasing around two goldendoodles at home and planning", "/content/experience-fragments/stryker/corporate/en/about/news/features/a_winning_spirit/a-winning-spirit/master"],
    ["are very different events, each presenting specific signs and symptoms", "/content/experience-fragments/stryker/corporate/en/about/news/_2023/features/five_things_to_know_/body-copy/master"],
    ["Alzheimer\u2019s Association estimates that 6.5 million Americans", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/what_it_s_like_being/body-copy/master"],
    ["Senior leaders from our South Pacific team are applying our people", "/content/experience-fragments/stryker/corporate/en/about/news/features/making_a_difference_/text-1/master"],
    ["Karen O\u2019Keeffe, Sean Maasburg, James Doyle, Jessica Mazzulo", "/content/experience-fragments/stryker/corporate/en/about/news/features/making_a_difference_/mentors/master"],
    ["The mentorship experience has proven invaluable to AIME's", "/content/experience-fragments/stryker/corporate/en/about/news/features/making_a_difference_/text-2/master"],
    ["Schanderl is head of a first responder unit in Munich, Germany", "/content/experience-fragments/stryker/emergency-care/en/news/12-year-old-girl-experiences-cardiac-arrest-stryker-employee-re/body"],
    ["and ambulatory surgery centers are facing a unique challenge", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/how_augmented_realit/body-copy/master"],
    ["the OR of the Future Stryker\u2019s OR of the Future bridges", "/content/experience-fragments/stryker/corporate/en/about/news/_2024/features/how_augmented_realit/body-copy/body-copy-2"],
    ["up to one million patients experience a fall while being treated", "/content/experience-fragments/stryker/corporate/en/about/news/features/innovation_inspired_/text/body-copy-1/master"],
    ["ProCuity by the numbers", "/content/experience-fragments/stryker/corporate/en/about/news/features/innovation_inspired_/text/body-copy-2/master"],
    ["recently held our first global diversity, equity and inclusion", "/content/experience-fragments/stryker/corporate/en/about/news/features/stryker_holds_divers/body-copy/master"],
    ["an EMT is a demanding job, both physically and emotionally", "/content/experience-fragments/stryker/emergency-care/en/news/how-the-right-equipment-can-help-recruit-and-retain-emts-and-par/body"],
    ["sudden cardiac arrest is a leading cause of death in the", "/content/experience-fragments/stryker/emergency-care/en/news/four-reasons-every-school-should-have-an-aed/master"],
    ["innovation in healthcare requires viewpoints that reflect", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/advancing_healthcare/body-copy/master"],
    ["Stryker employees promote and advance disability inclusion", "/content/experience-fragments/stryker/corporate/en/about/news/_2022/features/more_than_able_to_ma/body-copy/master"],
    ["are few moments in life more important than the time a mother", "/content/experience-fragments/stryker/corporate/en/about/news/features/technologies_that_pr/body-copy/master"],
    ["believe that an automated external defibrillator (AED) program", "/content/experience-fragments/stryker/emergency-care/en/news/5-steps-to-convince-decision-makers-to-adopt-an-aed-program/body"],
    ["than 350,000 people suffer from out-of-hospital sudden cardiac", "/content/experience-fragments/stryker/emergency-care/en/news/8-steps-to-a-successful-aed-safety-program/body"],
    ["and delivery departments and operating rooms are hectic", "/content/experience-fragments/stryker/surgical-technologies/en/news/addressing_or_and_l_/carousel/master"]
  ];
  var BLOCK_TAGS = /* @__PURE__ */ new Set(["P", "H1", "H2", "H3", "H4", "H5", "H6", "UL", "OL", "TABLE", "BLOCKQUOTE"]);
  var KEEP_ATTRS2 = {
    A: ["href"],
    IMG: ["src", "alt"],
    TD: ["colspan", "rowspan"],
    TH: ["colspan", "rowspan"],
    H2: ["data-section-style"],
    H3: ["data-section-style"],
    H4: ["data-section-style"]
  };
  function text3(el) {
    return (el.textContent || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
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
    // 0.8em (11.2px) copy is small print set in the article (e.g. a references paragraph),
    // on the paragraph's 14px lines (references-body-lines)
    ["fontsize-8em", "disclaimer, references-body-lines"],
    ["fontsize-1-25em", "p-1-25"],
    ["fontsize-1-5em", "p-1-5"],
    ["fontsize-1-75em", "p-1-75"],
    ["fontsize-2em", "p-2"]
  ];
  var FONT_STYLES = [
    ["urw-egyptienne", "serif"]
  ];
  function copyStyles(root) {
    const candidates = root.matches && root.matches("p, li") ? [root] : [...root.querySelectorAll("p, li")];
    const copy = candidates.filter((el) => text3(el) && !el.querySelector("p, li"));
    if (!copy.length) return null;
    const squash2 = (value) => value.replace(/[\s\u00a0]+/g, "");
    const covers = (cls) => copy.every((el) => {
      const spans = [...el.querySelectorAll(`.${cls}`)].filter((span) => !span.parentElement.closest(`.${cls}`));
      return squash2(spans.map((span) => span.textContent).join("")) === squash2(el.textContent);
    });
    const size = SIZE_STYLES.find(([cls]) => covers(cls));
    const font = FONT_STYLES.find(([cls]) => covers(cls));
    return [size && size[1], font && font[1]].filter(Boolean).join(", ");
  }
  var GOLD2 = /^(?:#ffb500|rgb\(\s*255\s*,\s*181\s*,\s*0\s*\))$/i;
  function ownColour2(el) {
    const m = (el.getAttribute("style") || "").match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
    return m ? m[1].trim() : "";
  }
  function hasOtherColour(node) {
    if (node.nodeType !== 1) return false;
    const coloured = [node, ...node.querySelectorAll('[style*="color"]')].filter((el) => ownColour2(el) && !GOLD2.test(ownColour2(el)));
    return coloured.some((el) => [...el.childNodes].some((child) => child.nodeType === 3 ? child.textContent.trim() : !ownColour2(child) && text3(child)));
  }
  function tagTextSize(root) {
    const squash2 = (value) => value.replace(/[\s\u00a0]+/g, "");
    [...root.querySelectorAll(".fontsize-1-25em")].forEach((span) => {
      if (span.parentElement.closest(".fontsize-1-25em") || !text3(span)) return;
      const heading = span.closest("h2, h3, h4");
      if (!heading || squash2(heading.textContent) !== squash2(span.textContent)) return;
      heading.setAttribute("data-section-style", `${heading.tagName.toLowerCase()}-1-25`);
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
  function tagGoldText(root) {
    const tagged = /* @__PURE__ */ new Set();
    const wrap2 = (nodes) => markGold(nodes, root);
    root.querySelectorAll('[style*="color"]').forEach((el) => {
      if (!GOLD2.test(ownColour2(el)) || [...tagged].some((t) => t.contains(el))) return;
      tagged.add(el);
      if (!hasOtherColour(el)) {
        wrap2([el]);
        return;
      }
      let run = [];
      [...el.childNodes].forEach((child) => {
        if (hasOtherColour(child)) {
          wrap2(run);
          run = [];
        } else run.push(child);
      });
      wrap2(run);
    });
  }
  function cleanRichText(root) {
    const blocks2 = [...root.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li")].filter((el) => text3(el));
    const centred = blocks2.length > 0 && blocks2.every((el) => /text-align:\s*center/i.test(el.getAttribute("style") || ""));
    const size = copyStyles(root);
    const doc = root.ownerDocument;
    root.querySelectorAll('a:not([href]), a[href=""]').forEach(unwrap);
    const emptyElement = (node) => node.nodeType === 1 && node.nodeName !== "BR" && !node.textContent.trim() && !node.querySelector("img, br");
    const trailingSpace = /[\s\u00a0]+$/;
    [...root.querySelectorAll("span.futura-bold, b, i, em, strong")].reverse().forEach((el) => {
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
    tagGoldText(root);
    tagTextSize(root);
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
    root.querySelectorAll("span.futura-bold, b").forEach((el) => rename(el, "strong"));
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
      const keep = KEEP_ATTRS2[el.tagName] || [];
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
  function plainBoldParagraphs(root) {
    const squash2 = (value) => value.replace(/[\s\u00a0]+/g, "");
    return new Set([...root.querySelectorAll("p")].filter((p) => {
      const all = squash2(p.textContent);
      if (!all || p.querySelector(".futura-bold")) return false;
      const bold = [...p.querySelectorAll("b")].filter((b) => !b.parentElement.closest("b"));
      return squash2(bold.map((b) => b.textContent).join("")) === all;
    }));
  }
  function futuraLinkParagraphs(root) {
    const squash2 = (value) => value.replace(/[\s\u00a0]+/g, "");
    return new Set([...root.children].filter((p) => {
      if (p.tagName !== "P") return false;
      const links = p.querySelectorAll("a[href]");
      const all = squash2(p.textContent);
      if (links.length !== 1 || !all || squash2(links[0].textContent) !== all) return false;
      if (/\bbtn\b/.test(links[0].className) || p.querySelector("img")) return false;
      const spans = [...p.querySelectorAll(".futura-bold")].filter((span) => !span.parentElement.closest(".futura-bold"));
      return squash2(spans.map((span) => span.textContent).join("")) === all;
    }));
  }
  function serifHeadings(root) {
    const squash2 = (value) => value.replace(/[\s\u00a0]+/g, "");
    return new Set([...root.querySelectorAll("h2, h3")].filter((h) => {
      if (!text3(h) || h.querySelector(".futura-bold, b, strong")) return false;
      if (![...h.querySelectorAll("[class]")].some((el) => [...el.classList].some((c) => !c.startsWith("fontsize-")))) return true;
      const spans = [...h.querySelectorAll(".urw-egyptienne")].filter((span) => !span.parentElement.closest(".urw-egyptienne"));
      return squash2(spans.map((span) => span.textContent).join("")) === squash2(h.textContent);
    }));
  }
  var LABEL_HEADING = /^(about stryker|media contacts?|contacts?|investor contacts?)\s*:?$/i;
  function labelHeadingsToParagraphs(root) {
    root.querySelectorAll("h2, h3, h4, h5, h6").forEach((h) => {
      if (!LABEL_HEADING.test(text3(h))) return;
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
  var HEADING_SIZES = [
    ["H2", "fontsize-8em", "h2-0-8"],
    ["H2", "fontsize-1-5em", "h2-1-5"],
    ["H1", "fontsize-1-25em", "h1-1-25"]
  ];
  function smallHeadings(root) {
    const squash2 = (value) => value.replace(/[\s\u00a0]+/g, "");
    const styles2 = /* @__PURE__ */ new Map();
    root.querySelectorAll("h1, h2").forEach((h) => {
      if (!text3(h)) return;
      const match = HEADING_SIZES.find(([tag, cls]) => {
        if (h.tagName !== tag) return false;
        const spans = [...h.querySelectorAll(`.${cls}`)].filter((span) => !span.parentElement.closest(`.${cls}`));
        return squash2(spans.map((span) => span.textContent).join("")) === squash2(h.textContent);
      });
      if (match) styles2.set(h, match[2]);
    });
    return styles2;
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
  function richTextTitle(component, doc) {
    const p = component.querySelector("p");
    if (!p) return null;
    const nodes = [...p.childNodes];
    const at = nodes.findIndex((node) => node.nodeName === "BR");
    const lead = at < 0 ? nodes : nodes.slice(0, at);
    const squash2 = (value) => value.replace(/[\s ]+/g, " ").trim();
    const leadText = squash2(lead.map((node) => node.textContent).join(""));
    if (!leadText) return null;
    const box = doc.createElement("div");
    lead.forEach((node) => box.append(node.cloneNode(true)));
    const covered = (cls) => squash2([...box.querySelectorAll(`.${cls}`)].filter((span) => !span.parentElement.closest(`.${cls}`)).map((span) => span.textContent).join("")) === leadText;
    let titleStyle = null;
    if (covered("fontsize-1-5em")) titleStyle = covered("fontsize-2em") ? "h1-42" : "h1-21";
    else if (covered("fontsize-2-5em")) titleStyle = "h1-2-5";
    if (!titleStyle || !box.querySelector(".futura-bold, b")) return null;
    const goldOf = (node) => {
      const el = node.parentElement && node.parentElement.closest('[style*="color"]');
      return !!el && box.contains(el) && GOLD2.test(ownColour2(el));
    };
    const runs = [];
    const walker = doc.createTreeWalker(box, 4);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const gold = goldOf(t);
      const last = runs[runs.length - 1];
      if (last && last.gold === gold) last.text += t.textContent;
      else runs.push({ gold, text: t.textContent });
    }
    lead.forEach((node) => node.remove());
    while (p.firstChild && (p.firstChild.nodeName === "BR" || p.firstChild.nodeType === 3 && !p.firstChild.textContent.trim())) p.firstChild.remove();
    if (!text3(p)) p.remove();
    const h1 = doc.createElement("h1");
    const bold = titleStyle === "h1-2-5";
    const holder = bold ? doc.createElement("strong") : h1;
    if (bold) h1.append(holder);
    runs.forEach((run, i) => {
      let value = run.text.replace(/[\s ]+/g, " ");
      if (i === 0) value = value.trimStart();
      if (i === runs.length - 1) value = value.trimEnd();
      if (!run.gold || !value.trim()) {
        if (value) holder.append(value);
        return;
      }
      const [, before, words, after] = value.match(/^(\s*)(.*?)(\s*)$/);
      if (before) holder.append(before);
      const em = doc.createElement("em");
      em.textContent = words;
      if (bold) holder.append(em);
      else {
        const strong = doc.createElement("strong");
        strong.append(em);
        holder.append(strong);
      }
      if (after) holder.append(after);
    });
    h1.titleStyle = titleStyle;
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
  var squashText = (el) => (el.textContent || "").replace(/[\s\u00a0]+/g, "");
  var isBlankLine = (el) => !!el && /^(P|H3)$/.test(el.tagName) && !el.querySelector("img") && !squashText(el);
  function rawSpacedSubheads(html) {
    if (!html || typeof DOMParser === "undefined") return /* @__PURE__ */ new Set();
    const raw = new DOMParser().parseFromString(html, "text/html");
    return new Set([...raw.querySelectorAll(".c-rich-text-editor h4")].filter((h) => squashText(h) && isBlankLine(h.nextElementSibling)).map(squashText));
  }
  var spacedSubheadTexts = /* @__PURE__ */ new Set();
  function spacedSubheads(root) {
    const subheads = [...root.children].filter((el) => el.tagName === "H4" && squashText(el));
    return subheads.length > 0 && subheads.every((h) => isBlankLine(h.nextElementSibling) || spacedSubheadTexts.has(squashText(h)));
  }
  function lineAboveSubheads(root) {
    const subheads = [...root.children].filter((el) => el.tagName === "H4" && squashText(el));
    const opensWithBreak = (h) => {
      const first = [...h.childNodes].find((n) => n.nodeType !== 3 || n.textContent.trim());
      return !!first && first.nodeName === "BR";
    };
    return subheads.length > 0 && subheads.every(opensWithBreak);
  }
  function previousRichText(component) {
    const item = component.closest(".text");
    const prev = item && item.previousElementSibling;
    return prev && prev.matches(".text") ? prev.querySelector(".c-rich-text-editor") : null;
  }
  function unspaced(component, side) {
    const box = component && component.querySelector(":scope > div[style]");
    const style2 = box ? box.getAttribute("style") : "";
    return !new RegExp(`(margin|padding)-${side}:\\s*[\\d.]+`).test(style2);
  }
  function richTextNodes(component, doc) {
    const box = doc.createElement("div");
    const source = component.querySelector(":scope > div") || component;
    box.innerHTML = source.innerHTML;
    labelHeadingsToParagraphs(box);
    splitStyledLeads(box);
    const plainBold = plainBoldParagraphs(box);
    const futuraLinks = futuraLinkParagraphs(box);
    const serifHeads = serifHeadings(box);
    const smallHeads = smallHeadings(box);
    const lineAbove = lineAboveSubheads(box);
    const spaced = !lineAbove && spacedSubheads(box);
    const elementStyles = new Map([...box.children].map((el) => [el, copyStyles(el)]));
    const indents = [...box.querySelectorAll(':scope > p[style*="margin-left"]')].filter((p) => {
      const px = (p.getAttribute("style").match(/margin-left:\s*(\d+)px/) || [])[1];
      return Math.round(Number(px || 0) / 40) > 0;
    });
    const { centred, size } = cleanRichText(box);
    indents.forEach((p) => {
      const list = p.previousElementSibling;
      const item = list && list.matches("ul, ol") && list.lastElementChild;
      if (!box.contains(p) || !item || !text3(p)) return;
      item.append(doc.createElement("br"), ...p.childNodes);
      p.remove();
    });
    const nodes = blockNodes(box, doc);
    nodes.forEach((node) => {
      if (plainBold.has(node)) node.boldBody = true;
      if (futuraLinks.has(node)) {
        const link2 = node.querySelector("a");
        link2.textContent = link2.textContent.trim();
        const strong = doc.createElement("strong");
        strong.append(link2);
        node.replaceChildren("[[color-teal]", strong, "]");
        node.boldBody = true;
        node.followsText = true;
      }
      if (serifHeads.has(node) && !node.querySelector("em")) {
        const em = doc.createElement("em");
        em.append(...node.childNodes);
        node.append(em);
      }
      if (smallHeads.has(node)) node.headingStyle = smallHeads.get(node);
    });
    let last = null;
    nodes.forEach((node) => {
      const style2 = elementStyles.get(node);
      node.copyStyle = style2 === void 0 || style2 === null ? last : style2;
      if (node.copyStyle !== null) last = node.copyStyle;
    });
    const first = nodes.find((node) => node.copyStyle !== null);
    const blue = !component.closest(".colctrl") && source.matches(".has-background.bg-blue");
    const boxStyles = blue ? [source.querySelector(".urw-egyptienne") ? "serif" : "", "blue-box"] : [];
    nodes.forEach((node) => {
      if (node.copyStyle === null) node.copyStyle = first ? first.copyStyle : size || "";
      if (spaced) node.copyStyle = [node.copyStyle, "h4-spaced"].filter(Boolean).join(", ");
      if (lineAbove) node.copyStyle = [node.copyStyle, "h4-line-above"].filter(Boolean).join(", ");
      if (blue) {
        const styles2 = (node.copyStyle || "").split(", ").filter(Boolean);
        node.copyStyle = [.../* @__PURE__ */ new Set([...styles2, ...boxStyles.filter(Boolean)])].join(", ");
      }
    });
    return { nodes, centred, size };
  }
  function imageColumnStyle(component) {
    const col = component.closest('[class*="col-sm-"]');
    const match = col && col.className.match(/\bcol-sm-(4|6)\b/);
    if (!match) return "";
    const others = [...col.parentElement.children].filter((el) => el !== col);
    if (others.some((el) => text3(el) || el.querySelector("img, video, iframe"))) return "";
    return match[1] === "4" ? "image-1-3" : "image-1-2";
  }
  function photoTextRow(component) {
    const col = component.closest('.colctrl [class*="col-sm-"]');
    const row = col && col.parentElement;
    if (!row || !row.closest(".colctrl")) return null;
    const cols = [...row.children];
    if (cols.length !== 2) return null;
    const widths = cols.map((c) => Number((c.className.match(/\bcol-sm-(\d+)\b/) || [])[1]));
    const variants = { "4-8": "columns-33-67", "8-4": "columns-67-33", "6-6": "columns-50-50" };
    const variant = variants[widths.join("-")];
    if (!variant) return null;
    const media = "img, video, iframe, .c-standalone-image, .c-standalone-video";
    const photoCol = cols.find((c) => c.querySelectorAll(".c-standalone-image").length === 1 && c.querySelectorAll("img").length === 1 && c.querySelectorAll(".c-rich-text-editor").length <= 1);
    const textCol = photoCol && cols.find((c) => c !== photoCol);
    if (!textCol || textCol.querySelector(media)) return null;
    const texts = [...textCol.querySelectorAll(".c-rich-text-editor")].filter((t) => text3(t));
    if (!texts.length) return null;
    if (variant !== "columns-50-50" && !/\bcol-sm-4\b/.test(photoCol.className)) return null;
    return {
      photo: photoCol.querySelector(".c-standalone-image"),
      caption: photoCol.querySelector(".c-rich-text-editor"),
      texts,
      photoFirst: cols[0] === photoCol,
      name: `Columns (${variant})`
    };
  }
  function imageRow(component) {
    const col = component.closest('.colctrl [class*="col-sm-"]');
    const row = col && col.parentElement;
    if (!row || !row.closest(".colctrl")) return null;
    const cols = [...row.children];
    if (cols.length < 2) return null;
    const images = cols.map((c) => {
      const found = c.querySelectorAll(".c-standalone-image");
      if (!found.length && !text3(c) && !c.querySelector("img, video, iframe")) return "empty";
      const own = found.length === 1 && text3(c) === text3(found[0]);
      return own && c.querySelectorAll("img").length === 1 ? found[0] : null;
    });
    const filledCount = images.filter((image) => image && image !== "empty").length;
    return images.every(Boolean) && filledCount >= 2 ? images : null;
  }
  function textRow(component) {
    const col = component.closest('.colctrl [class*="col-sm-"]');
    const row = col && col.parentElement;
    if (!row || !row.closest(".colctrl")) return null;
    const cols = [...row.children];
    if (cols.length < 2 || cols.some((c) => c.className !== cols[0].className)) return null;
    const texts = cols.map((c) => {
      if (!text3(c) && !c.querySelector("img, video, iframe")) return "empty";
      const found = c.querySelectorAll(".c-rich-text-editor");
      const only = found.length === 1 && !c.querySelector("img, video, iframe, .c-largeheadline, .c-curatedcta") && text3(c) === text3(found[0]) && !found[0].querySelector(".has-background, .dimensional-box");
      return only ? found[0] : null;
    });
    return texts.every(Boolean) && texts.filter((t) => t !== "empty").length >= 2 ? texts : null;
  }
  function goldBoxRow(component) {
    const col = component.closest('.colctrl [class*="col-sm-"]');
    const row = col && col.parentElement;
    if (!row || !row.closest(".colctrl")) return null;
    const cols = [...row.children];
    if (cols.length < 2) return null;
    const boxes = cols.map((c) => {
      const found = c.querySelectorAll(".c-rich-text-editor");
      return found.length === 1 && found[0].querySelector(".has-background.bg-gold") && !c.querySelector("img, video, iframe") ? found[0] : null;
    });
    return boxes.every(Boolean) ? boxes : null;
  }
  function dropBracketTags(root) {
    const walker = root.ownerDocument.createTreeWalker(root, 4);
    let open = 0;
    let node = walker.nextNode();
    while (node) {
      let value = node.textContent.replace(/\[\[[a-z0-9,-]+\]/g, () => {
        open += 1;
        return "";
      });
      while (open > 0 && value.includes("]")) {
        value = value.replace("]", "");
        open -= 1;
      }
      node.textContent = value;
      node = walker.nextNode();
    }
  }
  function goldBoxCell(component, doc) {
    const { nodes } = richTextNodes(component, doc);
    nodes.filter((node) => node.tagName === "P").forEach((p) => {
      dropBracketTags(p);
      p.querySelectorAll("em > strong:only-child, strong > em:only-child").forEach((inner) => {
        const outer = inner.parentElement;
        const strong = doc.createElement("strong");
        strong.append(...inner.childNodes);
        outer.replaceWith(strong);
      });
      const lead = p.firstElementChild;
      const first = [...p.childNodes].find((n) => n.nodeType !== 3 || n.textContent.trim());
      if (!lead || first !== lead || lead.tagName !== "STRONG") return;
      while (lead.lastChild && lead.lastChild.nodeName === "BR") lead.lastChild.remove();
      const next = lead.nextSibling;
      if (next && next.nodeName !== "BR") next.before(doc.createElement("br"));
      p.querySelectorAll("br").forEach((br) => {
        const after = br.nextSibling;
        if (after && after.nodeType === 3) after.textContent = after.textContent.replace(/^\s+/, "");
      });
    });
    return nodes;
  }
  function videoCaption(component) {
    const caption = component.querySelector(".desc-content");
    if (!caption) return [];
    const nodes = [...caption.querySelectorAll("p, h2, h3, h4")].filter((p) => text3(p));
    caption.remove();
    return nodes;
  }
  function imageNodes(component, doc) {
    const nodes = [...component.querySelectorAll("img")].flatMap((source) => {
      const img = doc.createElement("img");
      img.setAttribute("src", source.getAttribute("src"));
      img.setAttribute("alt", source.getAttribute("alt") || "");
      if (source.classList.contains("bor-gray")) img.setAttribute("data-bor-gray", "");
      const p = doc.createElement("p");
      p.append(img);
      const sourceLink = source.closest("a[href]");
      if (!sourceLink) return [p];
      const href = absoluteAsset(sourceLink.getAttribute("href"));
      const a = doc.createElement("a");
      a.setAttribute("href", newTabHref(sourceLink, href));
      a.textContent = (source.getAttribute("alt") || "").trim() || href;
      const linkLine = doc.createElement("p");
      linkLine.append(a);
      p.imageLink = true;
      return [p, linkLine];
    });
    if (nodes.length) {
      component.querySelectorAll(".title-content :is(h2, h3, h4, h5)").forEach((title) => {
        if (!text3(title)) return;
        const h4 = doc.createElement("h4");
        h4.textContent = text3(title);
        const titleLink = title.querySelector("a[href]");
        const imageLink = component.querySelector("a[href] img") && component.querySelector("a[href] img").closest("a");
        if (titleLink && imageLink && titleLink.getAttribute("href") === imageLink.getAttribute("href")) {
          h4.tileHref = newTabHref(titleLink, absoluteAsset(titleLink.getAttribute("href")));
        }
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
      a.textContent = text3(source);
      if (source.classList.contains("btn-purple")) {
        const u = doc.createElement("u");
        u.append(a);
        const em = doc.createElement("em");
        em.append(u);
        const p2 = doc.createElement("p");
        p2.append(em);
        return p2;
      }
      if (source.classList.contains("btn-blue")) a.setAttribute("data-btn-style", "btn-blue");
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
  function headlineNodes(component, doc) {
    const box = doc.createElement("div");
    box.innerHTML = component.innerHTML;
    const lines = [...box.querySelectorAll(".line")].map((line) => rename(line, "div"));
    lines.forEach((line) => line.querySelectorAll("h1, h2, h3, h4, h5, h6, p").forEach(unwrap));
    cleanRichText(box);
    return (lines.length ? lines : [box]).map((line) => {
      if (!text3(line)) return null;
      const p = doc.createElement("p");
      while (line.firstChild) p.append(line.firstChild);
      return p;
    }).filter(Boolean);
  }
  function videoAside(video) {
    const col = video.closest('[class*="col-sm-8"], [class*="col-sm-6"]');
    const row = col && col.parentElement;
    const width = col && /\bcol-sm-6\b/.test(col.className) ? 6 : 4;
    const aside = row && [...row.children].find((el) => el !== col && new RegExp(`\\bcol-sm-${width}\\b`).test(el.className));
    const headline2 = aside && aside.querySelector(".c-largeheadline");
    return headline2 && text3(headline2) ? headline2 : null;
  }
  function videoRichTextAside(video) {
    const col = video.closest('[class*="col-sm-8"]');
    const row = col && col.parentElement;
    const aside = row && [...row.children].find((el) => el !== col && /\bcol-sm-4\b/.test(el.className));
    if (!aside || aside.querySelector(".c-largeheadline, .c-marketo-form, img, video, iframe, [data-asset-path]")) return null;
    const first = aside.querySelector(".c-rich-text-editor");
    const box = first && first.querySelector('.has-background, [class*="bg-light-gray"]');
    return box && text3(box) ? first : null;
  }
  function leadNodes(component) {
    const box = component.ownerDocument.createElement("div");
    box.innerHTML = component.innerHTML;
    cleanRichText(box);
    return [...box.querySelectorAll("p")].filter((p) => text3(p));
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
    if ([...row.children].indexOf(aside) < [...row.children].indexOf(col)) return null;
    return rte;
  }
  function videoTextColumns(video, rte, doc) {
    const link2 = videoLink(video, doc);
    const { nodes } = richTextNodes(rte, doc);
    if (!link2 || !nodes.length) return null;
    const media = doc.createElement("p");
    media.append(link2);
    const boxed = !!rte.querySelector('.has-background, [class*="bg-light-gray"]');
    const block = WebImporter.Blocks.createBlock(doc, {
      name: `Columns (columns-50-50${boxed ? ", gray-lead" : ""})`,
      cells: [[media, nodes]]
    });
    const copy = nodes.map((n) => n.copyStyle).find((c) => c);
    return { block, copy };
  }
  function quoteNodes(headline2, doc, { sizes = false } = {}) {
    const box = doc.createElement("div");
    box.innerHTML = headline2.innerHTML;
    if (sizes) {
      box.querySelectorAll(".fontsize-1-25em").forEach((span) => {
        [span, ...span.querySelectorAll("*")].reverse().forEach((el) => {
          while (el.lastChild && (el.lastChild.nodeName === "BR" || el.lastChild.nodeType === 3 && !el.lastChild.textContent.trim())) {
            el.after(el.lastChild);
          }
        });
      });
      tagTextSize(box);
    }
    box.querySelectorAll('.futura-bold [style*="color"]').forEach((span) => {
      const bold = span.closest(".futura-bold");
      if (!GOLD2.test(ownColour2(span)) || !/^[“”"‘’']+$/.test(text3(span)) || text3(bold) === text3(span)) return;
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
      if (/^[“”"‘’']+$/.test(text3(strong)) && strong.querySelector(".gold-text")) {
        const em = doc.createElement("em");
        em.append(strong);
        span.replaceWith(em);
      } else span.replaceWith(strong);
    });
    goldBoldItalic(box);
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
    box.querySelectorAll("strong").forEach((strong) => {
      if (!strong.querySelector(":scope > br")) return;
      const parts = [doc.createElement("strong")];
      [...strong.childNodes].forEach((node) => {
        if (node.nodeName === "BR") parts.push(node, doc.createElement("strong"));
        else parts[parts.length - 1].append(node);
      });
      strong.replaceWith(...parts.filter((part) => part.nodeName === "BR" || text3(part)));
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
  var BLANK = /[\s\u00a0\u00ad\u2800\u3164\u200e\u200b]/g;
  var DIVIDER = /_{3,}/;
  function fragmentBlock(path, doc) {
    const a = doc.createElement("a");
    a.setAttribute("href", path);
    a.textContent = path;
    return WebImporter.Blocks.createBlock(doc, { name: "fragment", cells: [[a]] });
  }
  function markSharedFragments(main, doc) {
    const inlined = [];
    main.querySelectorAll(".experiencefragment").forEach((xf) => {
      if (!xf.isConnected || xf.closest("header, footer, .modal")) return;
      const signature = text3(xf);
      const match = SHARED_XF_SIGNATURES.find(([start]) => signature.startsWith(start) || start.length >= 40 && signature.includes(start));
      const path = match && xfFragmentPath(match[1]);
      if (!path) {
        if (signature) inlined.push(signature.slice(0, 80));
        return;
      }
      const marker = doc.createElement("div");
      marker.className = "xf-fragment";
      marker.setAttribute("data-fragment", path);
      xf.replaceWith(marker);
    });
    return inlined;
  }
  var gridNumber = (el, re) => {
    const m = (el.className || "").match(re);
    return m ? Number(m[1]) : null;
  };
  var gridColumns = (grid) => gridNumber(grid, /\baem-Grid--(\d+)\b/) || 12;
  var itemSpan = (item, n) => gridNumber(item, /\baem-GridColumn--default--(\d+)\b/) || n;
  var itemOffset = (item) => gridNumber(item, /\baem-GridColumn--offset--default--(\d+)\b/) || 0;
  var gridItems = (grid) => [...grid.children].filter((el) => el.classList.contains("aem-GridColumn"));
  var nestedGrid = (item) => item.querySelector(":scope > .aem-Grid");
  var filled = (el) => !!el.querySelector("img") || !!(el.textContent || "").replace(BLANK, "");
  var SPAN_VARIANTS = {
    "5/3": "columns-67-33",
    "5/2": "columns-67-33",
    "8/4": "columns-67-33",
    "3/4": "columns-33-67",
    "3/5": "columns-33-67",
    "4/8": "columns-33-67",
    "3/9": "columns-33-67",
    "9/3": "columns-75-25",
    "9/2": "columns-75-25",
    // a small icon beside its text (e.g. the statistics of "Following in her mother's footsteps")
    "1/11": "icon-text"
  };
  function spanVariant(spans) {
    if (spans.length !== 2 || spans[0] === spans[1]) return "";
    const known = SPAN_VARIANTS[spans.join("/")];
    if (known) return known;
    const ratio = spans[0] / (spans[0] + spans[1]);
    const [[, nearest]] = [[0.5, "columns-50-50"], [2 / 3, "columns-67-33"], [1 / 3, "columns-33-67"], [0.75, "columns-75-25"]].sort(([a], [b]) => Math.abs(a - ratio) - Math.abs(b - ratio));
    return nearest;
  }
  function liftDimensionalBox(item) {
    const box = item.querySelector(".dimensional-box");
    const boxItem = box && box.closest(".aem-GridColumn");
    if (!boxItem || boxItem === item) return [];
    const moved = [];
    for (let el = boxItem; el; el = el.nextElementSibling) {
      if (el.classList.contains("aem-GridColumn")) moved.push(el);
    }
    return moved;
  }
  function gridRows(grid, doc, fraction = 1) {
    const n = gridColumns(grid);
    const rows = [];
    let row = null;
    gridItems(grid).forEach((item) => {
      const span = itemSpan(item, n);
      const offset = itemOffset(item);
      if (row && row.used + offset + span <= n) {
        row.cells.push({ span, items: [item] });
        row.used += offset + span;
        return;
      }
      const last = row && row.cells[row.cells.length - 1];
      const others = row && row.cells.slice(0, -1).reduce((sum, cell) => sum + cell.span, 0);
      if (row && row.cells.length > 1 && span === last.span && row.cells[0].span !== span && others + span <= n) {
        last.items.push(item);
        return;
      }
      row = { used: offset + span, cells: [{ span, items: [item] }] };
      rows.push(row);
    });
    rows.forEach((r) => {
      const lifted = r.cells.length > 1 ? r.cells.flatMap((cell) => cell.items.flatMap(liftDimensionalBox)) : [];
      lifted.forEach((el) => el.setAttribute("data-xf-lifted", ""));
      const cells = r.cells.filter((cell) => cell.items.some((item) => {
        if (!lifted.length) return filled(item);
        const copy = item.cloneNode(true);
        copy.querySelectorAll("[data-xf-lifted]").forEach((el) => el.remove());
        return filled(copy);
      }));
      lifted.forEach((el) => el.removeAttribute("data-xf-lifted"));
      if (cells.length < 2) {
        r.cells.forEach((cell) => cell.items.forEach((item) => {
          const share = fraction * cell.span / n;
          const nested = nestedGrid(item);
          if (nested) gridRows(nested, doc, share);
          else if (item.querySelector(".c-standalone-image img")) {
            const style2 = share <= 1 / 3 + 0.01 && "image-1-3" || share <= 0.5 + 0.01 && "image-1-2" || "";
            if (style2) item.querySelector(".c-standalone-image").setAttribute("data-xf-image-style", style2);
          }
        }));
        return;
      }
      const marker = doc.createElement("div");
      marker.className = "xf-columns";
      const spans = cells.map((cell) => cell.span);
      marker.setAttribute("data-variant", spanVariant(spans));
      const pad = spans.every((s) => s === spans[0]) ? Math.floor(n / spans[0]) - cells.length : 0;
      r.cells[0].items[0].before(marker);
      cells.forEach((cell) => {
        const div = doc.createElement("div");
        div.className = "xf-cell";
        div.append(...cell.items);
        marker.append(div);
      });
      for (let i = 0; i < pad; i += 1) {
        const div = doc.createElement("div");
        div.className = "xf-cell";
        marker.append(div);
      }
      marker.after(...lifted);
    });
  }
  var paragraphsOf = (root) => [...root.querySelectorAll(".c-rich-text-editor p, .c-rich-text-editor div")].filter((el) => el.tagName === "P" || !el.querySelector("p, div, ul, ol, h1, h2, h3, h4, h5, h6, table"));
  var ruleText = (el) => (el.textContent || "").replace(/_{3,}/g, "").replace(BLANK, " ").replace(/\s+/g, " ").trim();
  var isDividerOnly = (el) => !!el && DIVIDER.test(el.textContent) && !ruleText(el);
  function coveredBy(el, selector) {
    const all = ruleText(el).replace(/\s/g, "");
    const styled = [...el.querySelectorAll(selector)].filter((s) => !s.parentElement.closest(selector)).map(ruleText).join("").replace(/\s/g, "");
    return !!all && styled === all;
  }
  function titleDivider(p) {
    const holder = DIVIDER.test(p.textContent) ? p : isDividerOnly(p.nextElementSibling) && p.nextElementSibling;
    if (!holder) return null;
    const walker = p.ownerDocument.createTreeWalker(holder, 4);
    const lines = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (DIVIDER.test(node.textContent) && /^[\s_\u00a0]*$/.test(node.textContent)) lines.push(node);
    }
    if (!lines.length) return null;
    const gold = [...lines].some((line) => {
      for (let e = line.parentElement; e && e !== holder.parentElement; e = e.parentElement) {
        if (ownColour2(e)) return GOLD2.test(ownColour2(e));
      }
      return false;
    });
    return { gold, remove: () => holder === p ? lines.forEach((l) => l.remove()) : holder.remove() };
  }
  function titleHeading(p, tag, divider, doc) {
    const h = doc.createElement(tag);
    const value = ruleText(p);
    if (!divider) {
      h.textContent = value;
      return h;
    }
    const u = doc.createElement("u");
    u.textContent = divider.gold ? `[[rule-gold]${value}]` : value;
    h.append(u);
    return h;
  }
  function featureTitles(main, doc, hasTitle) {
    let h1 = null;
    paragraphsOf(main).forEach((p) => {
      if (!p.isConnected || !ruleText(p) || !p.querySelector(".futura-bold")) return;
      const divider = titleDivider(p);
      const big = coveredBy(p, ".fontsize-2em, .fontsize-2-5em");
      if (!hasTitle && !h1 && big) {
        h1 = titleHeading(p, "h1", divider, doc);
        if (divider) divider.remove();
        p.remove();
        return;
      }
      if (!divider || !coveredBy(p, ".futura-bold")) return;
      const h2 = titleHeading(p, "h2", divider, doc);
      divider.remove();
      p.replaceWith(h2);
    });
    return h1;
  }
  function dropBlankComponents(main) {
    main.querySelectorAll(".c-section-title, .c-rich-text-editor").forEach((el) => {
      if (!filled(el)) el.remove();
    });
  }
  function tidyParagraphs(main) {
    main.querySelectorAll(".experiencefragment .c-rich-text-editor sup").forEach((sup) => {
      const before = sup.previousSibling;
      const after = sup.nextSibling;
      const size = before && before.nodeType === 1 && [...before.classList].find((c) => c.startsWith("fontsize-"));
      if (!size || !after || after.nodeType !== 1 || !after.classList.contains(size)) return;
      before.append(sup, ...after.childNodes);
      after.remove();
    });
    main.querySelectorAll(".experiencefragment .c-rich-text-editor p").forEach((p) => {
      const squash2 = (value) => value.replace(/[\s\u00a0]+/g, "");
      const sizes = new Set([...p.querySelectorAll('[class*="fontsize-"]')].flatMap((el) => [...el.classList].filter((c) => c.startsWith("fontsize-"))));
      sizes.forEach((size) => {
        const runs = [...p.querySelectorAll(`.${size}`)].filter((el) => !el.parentElement.closest(`.${size}`));
        if (runs.length < 2 || squash2(runs.map((el) => el.textContent).join("")) !== squash2(p.textContent)) return;
        runs.forEach((el) => el.classList.remove(size));
        const span = p.ownerDocument.createElement("span");
        span.className = size;
        span.append(...p.childNodes);
        p.append(span);
      });
      const walker = p.ownerDocument.createTreeWalker(p, 5);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (node.nodeType === 1 && node.tagName === "BR") {
          node.remove();
          return;
        }
        if (node.nodeType === 3 ? node.textContent.trim() : node.tagName !== "SPAN") return;
      }
    });
  }
  function cellNodes(cell, doc) {
    const selector = COMPONENTS2;
    return [...cell.querySelectorAll(selector)].filter((el) => !el.parentElement.closest(selector)).flatMap((component) => {
      if (component.matches(".c-rich-text-editor")) return richTextNodes(component, doc).nodes;
      if (component.matches(".c-standalone-image")) return imageNodes(component, doc);
      if (component.matches(".c-curatedcta, .buttonset")) return buttonNodes(component, doc);
      if (component.matches(".c-largeheadline, .c-section-title")) return headlineNodes(component, doc);
      return [];
    });
  }
  function xfColumns(marker, doc) {
    const cells = [...marker.children].map((cell) => cellNodes(cell, doc));
    const nodes = cells.flat();
    const tiles = cells.length > 1 && cells.every((c) => c.some((node) => node.tileHref));
    if (tiles) {
      nodes.filter((node) => node.tileHref).forEach((h4) => {
        const a = doc.createElement("a");
        a.setAttribute("href", h4.tileHref);
        a.append(...h4.childNodes);
        h4.append(a);
      });
    }
    const linkVariant = tiles ? "product-tiles" : "media-pair";
    const variants = [marker.getAttribute("data-variant"), nodes.some((node) => node.imageLink) ? linkVariant : ""].filter(Boolean);
    const name = variants.length ? `Columns (${variants.join(", ")})` : "Columns";
    const copy = nodes.filter((node) => node.copyStyle !== void 0 && node.copyStyle !== null).sort((a, b) => text3(b).length - text3(a).length)[0];
    const style2 = copy ? copy.copyStyle : "";
    nodes.forEach((node) => {
      if (!(node.copyStyle || "").split(", ").includes("p-1-25") || style2.split(", ").includes("p-1-25")) return;
      const lines = node.matches("ul, ol") ? [...node.querySelectorAll("li")] : [node];
      lines.filter((line) => line.matches("p, li") && text3(line)).forEach((line) => {
        line.prepend(doc.createTextNode("[[text-1-25]"));
        line.append(doc.createTextNode("]"));
      });
    });
    const block = WebImporter.Blocks.createBlock(doc, { name, cells: [cells.map((c) => c.length ? c : "")] });
    return { block, style: style2 };
  }
  function transform3(hookName, element, payload) {
    if (hookName !== "beforeTransform") return;
    const templateName = payload && payload.template && payload.template.name;
    if (!["news-detail", "news-detail-xf", "text-only"].includes(templateName)) return;
    const xf = templateName === "news-detail-xf";
    const doc = element.ownerDocument;
    const main = doc.querySelector('[role="main"]') || element;
    spacedSubheadTexts = rawSpacedSubheads(payload && payload.html);
    const componentSelector = xf ? `${COMPONENTS2}, .xf-columns, .xf-fragment` : COMPONENTS2;
    const inlinedXf = markSharedFragments(main, doc);
    const hasForm = !!main.querySelector(".c-marketo-form form[data-marketo-form-id]");
    const sections = [];
    let current = null;
    let separatorNext = false;
    let blankNext = false;
    const startSection = (kind, sectionStyle) => {
      const style2 = [separatorNext ? "separator" : "", sectionStyle, blankNext ? "blank-above" : ""].filter(Boolean).join(", ") || void 0;
      separatorNext = false;
      blankNext = false;
      current = { kind, style: style2, nodes: [] };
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
      h5.textContent = location.textContent.replace(/[\s ]+/g, " ").replace(/\s+,/g, ",").trim();
      title.nodes.push(h5);
    }
    if (xf) {
      dropBlankComponents(main);
      tidyParagraphs(main);
      const feature = featureTitles(main, doc, hasTitle);
      if (feature) title.nodes.push(feature);
      main.querySelectorAll(".experiencefragment").forEach((fragment) => {
        const grid = fragment.querySelector(".aem-Grid");
        if (grid && !fragment.closest("header, footer, .modal")) gridRows(grid, doc);
      });
    }
    const components = [...main.querySelectorAll(componentSelector)].filter((el) => {
      const parent = el.parentElement && el.parentElement.closest(componentSelector);
      return !parent && !el.closest("header, footer, .modal");
    });
    const consumed = /* @__PURE__ */ new Set();
    const setVideoTheme = (theme) => {
      if (element.getAttribute("data-news-theme") === "full-width, news-video-quote") return;
      element.setAttribute("data-news-theme", `full-width, ${theme}`);
    };
    const trimLeading = (el) => {
      el.normalize();
      while (el.firstChild && (el.firstChild.nodeName === "BR" || el.firstChild.nodeType === 3 && !el.firstChild.textContent.trim())) el.firstChild.remove();
      if (el.firstChild && el.firstChild.nodeType === 3) el.firstChild.textContent = el.firstChild.textContent.replace(/^\s+/, "");
    };
    const videoHeadlineRow = (video, headline2, quotes, ctas, asideCtas) => {
      const boxed = !!headline2.querySelector('.has-background, [class*="bg-light-gray"]');
      const lead = boxed ? headlineNodes(headline2, doc) : [];
      if (boxed && !lead.length) return false;
      const h3Statement = boxed && lead.length > 0;
      let statement = lead;
      const titleBold = lead.length > 1 && headline2.querySelector('.line1 [class*="fontsize-2vw"] .futura-bold');
      const titleRun = titleBold && lead[0].firstElementChild;
      if (titleRun && titleRun.nodeName === "STRONG" && text3(titleRun) === text3(titleBold) && text3(lead[0]).length > text3(titleRun).length) {
        const title2 = doc.createElement("h2");
        title2.append(...titleRun.childNodes);
        titleRun.remove();
        const subtitle2 = doc.createElement("h2");
        const em = doc.createElement("em");
        em.append(...lead[0].childNodes);
        trimLeading(em);
        subtitle2.append(em);
        lead.splice(0, 1, title2, subtitle2);
      }
      if (h3Statement) {
        const at = Math.max(0, lead.findIndex((n) => n.nodeName !== "H2"));
        const h3 = rename(lead[at], "h3");
        if (!h3.querySelector("em")) {
          const em = doc.createElement("em");
          em.append(...h3.childNodes);
          h3.append(em);
        }
        trimLeading(h3.querySelector("em"));
        statement = [...lead.slice(0, at), h3, ...lead.slice(at + 1)];
      }
      const nodes = [
        ...statement,
        ...(boxed ? quotes : [headline2, ...quotes]).flatMap((q) => quoteNodes(q, doc)),
        ...asideCtas.flatMap((cta) => buttonNodes(cta, doc))
      ];
      [headline2, ...quotes, ...ctas, ...asideCtas].forEach((c) => consumed.add(c));
      nodes.forEach((node) => node.querySelectorAll(":is(strong, b) :is(strong, b)").forEach(unwrap));
      const quoteRow = boxed ? quotes.length > 0 : /^[“”"]/.test(text3(nodes[0] || doc.createElement("p")));
      setVideoTheme(quoteRow ? "news-video-quote" : "news-video");
      const section = startSection("video-text", h3Statement || quoteRow ? "video-text" : "video-text, headline-1-5vw");
      if (boxed) section.background = "light-gray";
      section.nodes.push(video, ...ctas.flatMap((cta) => buttonNodes(cta, doc)), ...nodes);
      current = null;
      return true;
    };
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
      if (!/\bcol-sm-6\b/.test(videoCol.className) && !mirrored) {
        return videoHeadlineRow(video, aside, quotes, ctas, asideCtas);
      }
      const columns = videoHeadlineColumns(video, aside, doc, quotes, ctas, asideCtas, mirrored);
      if (!columns) return false;
      [aside, ...quotes, ...ctas, ...asideCtas].forEach((c) => consumed.add(c));
      element.setAttribute("data-news-theme", "full-width");
      startSection("columns").nodes.push(columns);
      current = null;
      return true;
    };
    const videoRichTextRow = (video) => {
      const lead = videoRichTextAside(video);
      if (!lead) return false;
      const asideCol = lead.closest('[class*="col-sm-"]');
      const quotes = [...asideCol.querySelectorAll(".c-rich-text-editor")].filter((c) => c !== lead && text3(c));
      const nodes = [...leadNodes(lead), ...quotes.flatMap((q) => quoteNodes(q, doc, { sizes: true }))];
      if (!nodes.length) return false;
      [lead, ...quotes].forEach((c) => consumed.add(c));
      if (quotes.length && nodes[0].nodeName === "P") {
        const h3 = rename(nodes[0], "h3");
        if (!h3.querySelector("em")) {
          const em = doc.createElement("em");
          em.append(...h3.childNodes);
          h3.append(em);
        }
        nodes[0] = h3;
        nodes.filter((n) => n.nodeName === "P" && /^_{5,}$/.test(text3(n))).forEach((rule) => rule.querySelectorAll("strong, em").forEach(unwrap));
        setVideoTheme("news-video-quote");
        const section2 = startSection("video-text", "video-text");
        section2.background = "light-gray";
        section2.nodes.push(video, ...nodes);
        current = null;
        return true;
      }
      setVideoTheme("news-video");
      const style2 = [
        "video-text",
        asideCol.querySelector(".urw-egyptienne") && "serif",
        lead.querySelector(".fontsize-1-5em") && "p-1-5",
        quotes.some((q) => q.querySelector(".fontsize-1-75em")) && "quote-1-75"
      ].filter(Boolean).join(", ");
      const section = startSection("video-text", style2);
      section.background = "light-gray";
      section.nodes.push(video, ...nodes);
      current = null;
      return true;
    };
    const formAsides = /* @__PURE__ */ new Map();
    components.filter((el) => el.matches(".c-marketo-form") && el.querySelector("form[data-marketo-form-id]")).forEach((form) => {
      const formColumn = form.closest('[class*="col-sm-"]');
      const row = formColumn && formColumn.parentElement;
      if (!row || !row.closest(".colctrl")) return;
      const asides = components.filter((el) => el !== form && !el.contains(form) && !formColumn.contains(el) && [...row.children].some((col) => col !== formColumn && col.contains(el)));
      asides.forEach((aside) => consumed.add(aside));
      formAsides.set(form, asides);
    });
    if (hasForm && !main.querySelector("h1")) {
      const lines = [...main.querySelectorAll(".c-autocarousel .carouselslide:not(.slick-cloned) .overlayparsys .line")].filter((line) => text3(line));
      if (lines.length === 1) {
        lines[0].querySelectorAll("a:not([href])").forEach(unwrap);
        rename(lines[0], "h1");
      }
    }
    let leadBelowDate = false;
    let fullWidthLead = false;
    components.forEach((component) => {
      if (consumed.has(component)) return;
      if (component.matches(".c-socialsharing")) {
        if (!current || current === title) startSection("body");
        current.nodes.push(shareRowBlock(component, doc));
        return;
      }
      const isFirst = current === title;
      const split = component.matches(".c-standalone-image, .c-rich-text-editor") && photoTextRow(component);
      if (split) {
        [split.photo, split.caption, ...split.texts].filter(Boolean).forEach((c) => consumed.add(c));
        const textNodes = split.texts.flatMap((t) => richTextNodes(t, doc).nodes);
        const copy = textNodes.filter((n) => n.copyStyle !== void 0 && n.copyStyle !== null).sort((a, b) => text3(b).length - text3(a).length).map((n) => n.copyStyle)[0];
        const photo = [...imageNodes(split.photo, doc), ...split.caption ? richTextNodes(split.caption, doc).nodes : []];
        [...photo, ...textNodes].forEach((n) => n.nodeType === 1 && dropBracketTags(n));
        const cells = split.photoFirst ? [photo, textNodes] : [textNodes, photo];
        startSection("columns", copy || void 0).nodes.push(WebImporter.Blocks.createBlock(doc, { name: split.name, cells: [cells] }));
        current = null;
        return;
      }
      const texts = !isFirst && component.matches(".c-rich-text-editor") && textRow(component);
      if (texts) {
        texts.filter((t) => t !== "empty").forEach((t) => consumed.add(t));
        const cells = texts.map((t) => t === "empty" ? "" : richTextNodes(t, doc).nodes);
        const copy = cells.flat().map((n) => n && n.copyStyle).find((c) => c);
        cells.flat().forEach((n) => n && n.nodeType === 1 && dropBracketTags(n));
        startSection("columns", copy || void 0).nodes.push(WebImporter.Blocks.createBlock(doc, { name: "Columns", cells: [cells] }));
        current = null;
        return;
      }
      if (component.matches(".xf-fragment")) {
        startSection("fragment").nodes.push(fragmentBlock(component.getAttribute("data-fragment"), doc));
        current = null;
        return;
      }
      if (component.matches(".xf-columns")) {
        const { block, style: style2 } = xfColumns(component, doc);
        if (!current || current.kind !== "xf-columns" || current.copy !== style2) {
          startSection("xf-columns", style2 || void 0).copy = style2;
        }
        current.nodes.push(block);
        return;
      }
      if (component.matches(".c-rich-text-editor") && component.querySelector(".dimensional-box")) {
        const { nodes: nodes2 } = richTextNodes(component, doc);
        if (!nodes2.length) return;
        const copy = nodes2.find((node) => node.copyStyle);
        startSection("panel", copy ? copy.copyStyle : void 0).nodes.push(
          WebImporter.Blocks.createBlock(doc, { name: "Panel (left)", cells: [[nodes2]] })
        );
        current = null;
        return;
      }
      if (component.matches(".c-autocarousel")) {
        if (!component.querySelector("img")) return;
        startSection("hero").nodes.push(component);
        current = null;
        return;
      }
      if (component.matches(".fullWidthImage")) {
        const img = component.querySelector("img");
        if (!img) return;
        const source = component.querySelector("source[srcset]");
        const desktop = source && source.getAttribute("srcset") || img.getAttribute("src");
        const nodes2 = [.../* @__PURE__ */ new Set([desktop, img.getAttribute("src")])].filter(Boolean).map((src) => {
          const image = doc.createElement("img");
          image.setAttribute("src", src);
          image.setAttribute("alt", img.getAttribute("alt") || "");
          const p = doc.createElement("p");
          p.append(image);
          return p;
        });
        const box = component.querySelector(".textBoxId");
        if (box && text3(box)) {
          const p = doc.createElement("p");
          p.textContent = text3(box);
          nodes2.push(p);
        }
        if (isFirst) fullWidthLead = true;
        startSection("image", "full-width-image").nodes.push(...nodes2);
        current = null;
        return;
      }
      if (component.matches(".c-standalone-image")) {
        const row = !isFirst && imageRow(component);
        if (row) {
          row.filter((image) => image !== "empty").forEach((image) => consumed.add(image));
          const cells = row.map((image) => image === "empty" ? "" : imageNodes(image, doc));
          startSection("columns").nodes.push(WebImporter.Blocks.createBlock(doc, { name: "Columns", cells: [cells] }));
          current = null;
          return;
        }
        const nodes2 = imageNodes(component, doc);
        if (!nodes2.length) return;
        const linkStyle = nodes2.some((node) => node.imageLink) ? "image-link" : "";
        const columnStyle = imageColumnStyle(component) || component.getAttribute("data-xf-image-style") || "";
        if (isFirst && !component.closest(".colctrl")) leadBelowDate = true;
        if (isFirst || columnStyle) {
          const style2 = [columnStyle, linkStyle].filter(Boolean).join(", ");
          startSection(isFirst ? "lead" : "image", style2 || void 0).nodes.push(...nodes2);
          current = null;
          return;
        }
        if (!current || !current.kind.startsWith("body")) startSection("body");
        if (linkStyle && !(current.style || "").split(", ").includes(linkStyle)) {
          current.style = [current.style, linkStyle].filter(Boolean).join(", ");
        }
        current.nodes.push(...nodes2);
        return;
      }
      if (component.matches(".c-section-separator, .sectionseparator")) {
        separatorNext = true;
        current = null;
        return;
      }
      if (component.matches(".c-section-title") && text3(component)) {
        const h2 = doc.createElement("h2");
        const u = doc.createElement("u");
        u.textContent = text3(component.querySelector("h1, h2, h3, h4") || component);
        h2.append(u);
        if (!current || !current.kind.startsWith("body")) startSection("body");
        current.nodes.push(h2);
        return;
      }
      if (component.matches(".c-customizeable, .c-latestnews")) {
        if (!component.querySelector(".item img")) return;
        const section = startSection("cards");
        const heading = component.querySelector("h2");
        if (heading && text3(heading)) {
          const h2 = doc.createElement("h2");
          h2.textContent = text3(heading);
          section.nodes.push(h2);
          heading.remove();
        }
        section.nodes.push(component);
        current = null;
        return;
      }
      if (component.matches(".c-marketo-form")) {
        if (!component.querySelector("form[data-marketo-form-id]")) return;
        const nodes2 = [component];
        (formAsides.get(component) || []).forEach((aside) => {
          if (aside.matches(".xf-fragment")) nodes2.push(fragmentBlock(aside.getAttribute("data-fragment"), doc));
          else if (aside.matches(".c-standalone-image")) nodes2.push(...imageNodes(aside, doc));
          else if (aside.matches(".c-rich-text-editor")) nodes2.push(...richTextNodes(aside, doc).nodes);
          else if (aside.matches(".c-curatedcta")) nodes2.push(...buttonNodes(aside, doc));
          else if (aside.matches(".c-largeheadline")) nodes2.push(...headlineNodes(aside, doc));
        });
        startSection("form", nodes2.length > 1 ? "form-with-aside" : void 0).nodes.push(...nodes2);
        current = null;
        return;
      }
      if (component.matches(".c-curated-link-list")) {
        const links = [...component.querySelectorAll("li a[href]")].filter((a) => text3(a));
        if (!links.length) return;
        const ul = doc.createElement("ul");
        links.forEach((source) => {
          const li = doc.createElement("li");
          const a = doc.createElement("a");
          a.setAttribute("href", newTabHref(source, absoluteAsset(source.getAttribute("href"))));
          a.textContent = text3(source);
          li.append(a);
          ul.append(li);
        });
        startSection("link-list", "link-list").nodes.push(ul);
        blankNext = [...component.querySelectorAll("li")].some((li) => !text3(li));
        current = null;
        return;
      }
      if (component.matches(".c-accordion")) {
        const rows = [...component.querySelectorAll(".panel")].map((panel) => {
          const title2 = text3(panel.querySelector(".panel-title"));
          const body = [...panel.querySelectorAll(".panel-body .c-rich-text-editor")].flatMap((rte) => richTextNodes(rte, doc).nodes);
          body.forEach((n) => n.nodeType === 1 && dropBracketTags(n));
          return title2 && body.length ? { title: title2, body } : null;
        }).filter(Boolean);
        if (!rows.length) return;
        const nodes2 = [];
        const heading = component.querySelector(".component-subheading");
        if (heading && text3(heading)) {
          const h3 = doc.createElement("h3");
          h3.textContent = text3(heading);
          nodes2.push(h3);
        }
        nodes2.push(WebImporter.Blocks.createBlock(doc, {
          name: "Accordion",
          cells: rows.map((row) => [row.title, row.body])
        }));
        const copy = rows.flatMap((row) => row.body).map((n) => n.copyStyle).find((c) => c);
        startSection("accordion", copy || void 0).nodes.push(...nodes2);
        current = null;
        return;
      }
      if (component.matches(".c-resourcesanddownload")) {
        if (!hasForm || component.querySelector(".item img")) {
          if (!component.querySelector(".item img")) return;
          const section = startSection("cards");
          const heading2 = component.querySelector(".title-container :is(h2, h3, h4)");
          if (heading2 && text3(heading2)) {
            const h2 = doc.createElement("h2");
            const u = doc.createElement("u");
            u.textContent = text3(heading2);
            h2.append(u);
            section.nodes.push(h2);
            heading2.remove();
          }
          section.nodes.push(component);
          current = null;
          return;
        }
        const nodes2 = [];
        const heading = component.querySelector(".title-container h2");
        if (heading && text3(heading)) {
          const h2 = doc.createElement("h2");
          h2.textContent = text3(heading);
          nodes2.push(h2);
        }
        component.querySelectorAll(".item").forEach((item) => {
          const link2 = item.querySelector("a[href]");
          const label = text3(item.querySelector(".title") || item);
          if (!link2 || !label) return;
          const a = doc.createElement("a");
          a.href = newTabHref(link2, absoluteAsset(link2.getAttribute("href")));
          a.textContent = label;
          const p = doc.createElement("p");
          p.append(a);
          nodes2.push(p);
        });
        if (!nodes2.length) return;
        if (!current || current.kind !== "body") startSection("body");
        current.nodes.push(...nodes2);
        return;
      }
      if (component.matches(".xf-fragment")) {
        startSection("fragment").nodes.push(fragmentBlock(component.getAttribute("data-fragment"), doc));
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
        if (videoRichTextRow(component)) return;
        const textAside = videoTextAside(component);
        const boxedText = textAside && textAside.querySelector('.has-background, [class*="bg-light-gray"]') && richTextNodes(textAside, doc).nodes;
        if (boxedText && boxedText.length) {
          consumed.add(textAside.closest(COMPONENTS2) || textAside);
          const h3 = rename(boxedText[0], "h3");
          if (!h3.querySelector("em")) {
            const em = doc.createElement("em");
            em.append(...h3.childNodes);
            h3.append(em);
          }
          setVideoTheme("news-video");
          const section = startSection("video-text", "video-text");
          section.background = "light-gray";
          section.nodes.push(component, h3, ...boxedText.slice(1));
          current = null;
          return;
        }
        const textColumns = textAside && videoTextColumns(component, textAside, doc);
        if (textColumns) {
          consumed.add(textAside.closest(COMPONENTS2) || textAside);
          element.setAttribute("data-news-theme", "full-width");
          startSection("columns", textColumns.copy || void 0).nodes.push(textColumns.block);
          current = null;
          return;
        }
        const caption = videoCaption(component);
        const besideText = component.closest('.colctrl [class*="col-sm-6"], .colctrl [class*="col-sm-4"]');
        const columnStyle = imageColumnStyle(component) || besideText && (/\bcol-sm-6\b/.test(besideText.className) ? "image-1-2" : "image-1-3");
        if (columnStyle) {
          startSection("video", columnStyle).nodes.push(component);
        } else {
          if (!current || current.kind !== "body") startSection("body");
          current.nodes.push(component);
        }
        const serifCaption = caption.some((n) => /^H[2-4]$/.test(n.tagName) && !n.querySelector(".futura-bold, b, strong"));
        if (caption.length) startSection("caption", serifCaption ? "join, h-serif" : "join").nodes.push(...caption);
        if (columnStyle || caption.length) current = null;
        return;
      }
      const headlineStyle = component.matches(".c-largeheadline") && [
        ['[class*="fontsize-2vw"]', "headline-2vw"],
        ['[class*="fontsize-1-5-vw"], [class*="fontsize-1-5vw"]', "headline-1-5vw"]
      ].find(([selector]) => component.querySelector(selector));
      if (isFirst && !hasTitle && headlineStyle && text3(component)) {
        const lines = headlineNodes(component, doc);
        if (lines.length) {
          const heading = rename(lines[0], "h1");
          heading.querySelectorAll("strong, em").forEach(unwrap);
          startSection("headline", headlineStyle[1]).nodes.push(heading, ...lines.slice(1));
          current = null;
          return;
        }
      }
      if (component.matches(".c-largeheadline") && headlineStyle && headlineStyle[1] === "headline-2vw" && component.querySelector(".has-background.bg-gold") && text3(component)) {
        const lines = headlineNodes(component, doc);
        if (lines.length) {
          lines.forEach((line) => line.querySelectorAll("em").forEach(unwrap));
          startSection("headline", "headline-2vw").nodes.push(...lines);
          current.background = "bg-gold";
          current = null;
          return;
        }
      }
      if (isFirst && !hasTitle && component.matches(".c-rich-text-editor")) {
        const heading = richTextTitle(component, doc);
        if (heading) {
          startSection("headline", heading.titleStyle).nodes.push(heading);
          current = null;
        }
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
        const subtitle2 = component.querySelector(".cta-subtitle, .cta-title");
        if (subtitle2 && text3(subtitle2)) {
          const p = doc.createElement("p");
          const strong = doc.createElement("strong");
          strong.textContent = text3(subtitle2);
          p.append(strong);
          nodes2.unshift(p);
          if (!(current.style || "").split(", ").includes("label-1-5")) {
            current.style = [current.style, "label-1-5"].filter(Boolean).join(", ");
          }
        }
        current.nodes.push(...nodes2);
        return;
      }
      const boxes = component.matches(".c-rich-text-editor") && goldBoxRow(component);
      if (boxes) {
        boxes.forEach((box) => consumed.add(box));
        const block = WebImporter.Blocks.createBlock(doc, {
          name: "Columns",
          cells: [boxes.map((box) => goldBoxCell(box, doc))]
        });
        const goldStyle = boxes.every((box) => box.querySelector(".futura-bold .fontsize-2em, .fontsize-2em .futura-bold")) ? "gold-boxes, gold-boxes-2" : "gold-boxes";
        const heading = current && current.nodes.length === 1 && /^H[2-4]$/.test(current.nodes[0].tagName || "");
        if (heading && !current.style) {
          dropBracketTags(current.nodes[0]);
          current.style = goldStyle;
          current.nodes.push(block);
        } else {
          startSection("gold-boxes", goldStyle).nodes.push(block);
        }
        current = null;
        return;
      }
      const { nodes, centred, size } = component.matches(".c-rich-text-editor") ? richTextNodes(component, doc) : { nodes: headlineNodes(component, doc), centred: false };
      if (!nodes.length) return;
      const stacked = !!current && current.lastRich === previousRichText(component) && unspaced(current.lastRich, "bottom") && unspaced(component, "top");
      nodes.forEach((node, i) => {
        const copyStyle = node.copyStyle !== void 0 ? node.copyStyle : size;
        const extra = node.headingStyle ? [node.headingStyle] : [copyStyle || "", node.boldBody ? "bold-body" : ""].filter(Boolean);
        const styles2 = [centred ? "center" : "", ...extra].filter(Boolean);
        const kind = [centred ? "center" : "body", ...extra].join(" ");
        if (!current || current.kind !== kind) {
          if (node.followsText && current && i > 0) {
            current.style = [current.style, "ps-0"].filter(Boolean).join(", ");
          }
          const join = (i > 0 || stacked) && current && !node.followsText ? ["join"] : [];
          startSection(kind, [...styles2, ...join].join(", ") || void 0);
        }
        current.nodes.push(node);
      });
      if (component.matches(".c-rich-text-editor")) current.lastRich = component;
    });
    if (hasForm) {
      let seen = 0;
      sections.forEach((section) => {
        section.nodes = section.nodes.map((node) => {
          if (node.nodeType !== 1) return node;
          const headings = [...node.tagName === "H1" ? [node] : [], ...node.querySelectorAll("h1")];
          let result = node;
          headings.forEach((heading) => {
            seen += 1;
            if (seen === 1) return;
            const h2 = rename(heading, "h2");
            if (heading === node) result = h2;
          });
          return result;
        });
      });
    }
    const disclaimers = [...doc.querySelectorAll(".c-disclaimer")].filter((el) => !el.querySelector("#publishedDate") && !el.parentElement.closest(".c-disclaimer") && text3(el));
    const disclaimerNodes = footnoteList(disclaimers.flatMap((disclaimer) => {
      const box = doc.createElement("div");
      box.innerHTML = disclaimer.innerHTML;
      cleanRichText(box);
      return blockNodes(box, doc);
    }), doc);
    const disclaimerStyle = disclaimerNodes.converted ? "disclaimer, references-spaced" : "disclaimer";
    if (disclaimerNodes.length) startSection("disclaimer", disclaimerStyle).nodes.push(...disclaimerNodes);
    const opensWithHeadline = sections.some((section) => section.kind === "headline");
    if ((title.nodes.some((node) => node.tagName === "H1") || opensWithHeadline || fullWidthLead) && !leadBelowDate) {
      sections.splice(sections.indexOf(title) + 1, 0, { kind: "spacer", style: "spacer", nodes: [] });
    }
    const opening = sections.find((section) => section.nodes.length);
    if (element.hasAttribute("data-first-published") && !title.nodes.length && opening && opening.nodes[0].tagName === "H1") {
      opening.style = [opening.style, "date-above"].filter(Boolean).join(", ");
    }
    const representativeTheme = element.getAttribute("data-representative-theme");
    if (representativeTheme) {
      element.removeAttribute("data-representative-theme");
      element.setAttribute("data-news-theme", representativeTheme);
      const groupSizes = (element.getAttribute("data-representative-sizes") || "").split(",").filter(Boolean);
      element.removeAttribute("data-representative-sizes");
      const keepStyles = element.hasAttribute("data-representative-keep");
      element.removeAttribute("data-representative-keep");
      const THEME_SIZES = keepStyles ? new Set(groupSizes) : /* @__PURE__ */ new Set(["p-1", "p-1-25", "p-1-5", "p-1-75", "h2-1-25", "h3-1-25", "h4-1-25", "h4-line-above", "join", ...groupSizes]);
      const groupRules = element.getAttribute("data-representative-rules");
      element.removeAttribute("data-representative-rules");
      if (groupRules === "basic") basicRules(sections, doc);
      if (element.hasAttribute("data-representative-merge")) {
        element.removeAttribute("data-representative-merge");
        const isText = (section) => section && section.kind !== "spacer" && section.nodes.every((node) => node.nodeType !== 1 || /^(P|H[1-6]|UL|OL)$/.test(node.tagName));
        for (let i = sections.length - 1; i > 0; i -= 1) {
          const section = sections[i];
          const prev = sections[i - 1];
          const list = (section.style || "").split(", ").filter(Boolean);
          if (list.includes("join") && list.every((s) => THEME_SIZES.has(s)) && isText(section) && isText(prev) && !section.background) {
            prev.nodes.push(...section.nodes);
            sections.splice(i, 1);
          }
        }
      }
      const footnoteNumber = (p) => {
        const first = p.firstChild;
        if (first && first.nodeName === "SUP" && /^\s*\d+\s*$/.test(first.textContent)) {
          return { n: Number(first.textContent.trim()), strip: () => first.remove() };
        }
        const m = first && first.nodeType === 3 && first.textContent.match(/^[\s .]*(\d+)\.[\s ]*/);
        return m ? { n: Number(m[1]), strip: () => {
          first.textContent = first.textContent.slice(m[0].length);
        } } : null;
      };
      sections.forEach((section) => {
        section.style = (section.style || "").split(", ").filter((s) => s && !THEME_SIZES.has(s)).join(", ") || void 0;
        section.nodes.filter((node) => node.nodeType === 1).forEach((node) => {
          [node, ...node.querySelectorAll("[data-section-style]")].forEach((el) => {
            if (THEME_SIZES.has(el.getAttribute("data-section-style"))) el.removeAttribute("data-section-style");
          });
        });
        const paragraphs = section.nodes.filter((node) => node.nodeType === 1);
        if (keepStyles || !paragraphs.length || !paragraphs.every((p) => p.tagName === "P")) return;
        const numbers = paragraphs.map(footnoteNumber);
        if (numbers.some((num, i) => !num || num.n !== i + 1)) return;
        const ol = doc.createElement("ol");
        paragraphs.forEach((p, i) => {
          numbers[i].strip();
          p.querySelectorAll("br").forEach((br) => br.replaceWith(" "));
          const li = doc.createElement("li");
          li.append(...p.childNodes);
          li.normalize();
          if (li.firstChild && li.firstChild.nodeType === 3) li.firstChild.textContent = li.firstChild.textContent.replace(/^[\s ]+/, "");
          ol.append(li);
        });
        section.nodes = [ol];
      });
      if (groupRules === "basic") {
        let path = "";
        try {
          path = new URL(payload.params.originalURL).pathname.toLowerCase();
        } catch (e) {
          path = "";
        }
        basicPageCorrections(sections, path, doc);
      }
    }
    const out = [];
    sections.filter((section) => section.nodes.length || section.kind === "spacer").forEach((section, i) => {
      if (i > 0) out.push(doc.createElement("hr"));
      out.push(...section.nodes);
      const MARKS = ["data-btn-style", "data-section-style"];
      const selector = MARKS.map((m) => `[${m}]`).join(", ");
      const marked = section.nodes.flatMap((node) => node.nodeType === 1 ? [...node.matches(selector) ? [node] : [], ...node.querySelectorAll(selector)] : []);
      const markStyles = marked.flatMap((el) => MARKS.map((m) => el.getAttribute(m)).filter(Boolean));
      [...new Set(markStyles)].forEach((style2) => {
        if ((section.style || "").split(", ").includes(style2)) return;
        section.style = [section.style, style2].filter(Boolean).join(", ");
      });
      marked.forEach((el) => MARKS.forEach((m) => el.removeAttribute(m)));
      if (section.style || section.background) {
        const cells = {};
        if (section.style) cells.style = section.style;
        if (section.background) cells.background = section.background;
        out.push(WebImporter.Blocks.createBlock(doc, { name: "Section Metadata", cells }));
      }
    });
    element.replaceChildren(...out);
    const fragments = [...new Set(sections.flatMap((section) => section.nodes).flatMap((node) => node.nodeType === 1 ? [...node.querySelectorAll('a[href^="/us/en/fragments/"]')] : []).map((a) => a.getAttribute("href")))];
    if (fragments.length || inlinedXf.length) {
      element.setAttribute("data-news-xf", JSON.stringify({ fragments, inlined: inlinedXf }));
    }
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
  function transform4(hookName, element, payload) {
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
            const text4 = span.textContent.replace(/ /g, " ").trim();
            if (!text4) return;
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
        const text4 = span.textContent.replace(/ /g, " ").trim();
        if (!text4) return;
        const strong = element.ownerDocument.createElement("strong");
        const em = element.ownerDocument.createElement("em");
        em.textContent = text4;
        strong.appendChild(em);
        let target = span;
        let parent = span.parentElement;
        while (parent && (parent.tagName === "B" || parent.tagName === "STRONG" || parent.classList && parent.classList.contains("futura-bold")) && parent.textContent.replace(/ /g, " ").trim() === text4) {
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
  function transform5(hookName, element, payload) {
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
  var norm = (t) => (t || "").replace(/\s+/g, " ").trim();
  var headOf = (table) => table.querySelector("tr");
  var nameOf = (table) => {
    var _a;
    return norm((_a = headOf(table)) == null ? void 0 : _a.textContent).toLowerCase();
  };
  var blocks = (main, re) => [...main.querySelectorAll("table")].filter((t) => re.test(nameOf(t)));
  function variantsOf(table) {
    const m = norm(headOf(table).textContent).match(/^([^(]+?)\s*(?:\((.*)\))?$/);
    return { name: m[1], list: (m[2] || "").split(",").map((v) => v.trim()).filter(Boolean) };
  }
  function setVariants(table, list) {
    const { name } = variantsOf(table);
    headOf(table).firstElementChild.textContent = list.length ? `${name} (${list.join(", ")})` : name;
  }
  function addVariants(table, ...more) {
    const { list } = variantsOf(table);
    setVariants(table, [...list, ...more.filter((v) => !list.includes(v))]);
  }
  function setTheme(main, theme) {
    main.setAttribute("data-semantic-theme", theme);
  }
  function rename2(el, tag) {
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
    return norm((_a = tr.firstElementChild) == null ? void 0 : _a.textContent).toLowerCase() === "style" && tr.children[1];
  }).map((tr) => tr.children[1]);
  function replaceStyle(main, from, to, nth = -1) {
    styleCells(main).filter((td) => norm(td.textContent) === from).forEach((td, i) => {
      if (nth < 0 || i === nth) td.textContent = to;
    });
  }
  var metaWithStyle = (main, style2) => styleCells(main).filter((td) => norm(td.textContent) === style2).map((td) => td.closest("table"));
  function removeEmptySection(meta) {
    const next = meta.nextElementSibling;
    if ((next == null ? void 0 : next.tagName) === "HR") next.remove();
    meta.remove();
  }
  var heroes = (main) => blocks(main, /^hero corp\b/);
  var named = (main, name) => blocks(main, new RegExp(`^${name.replace(/[()]/g, "\\$&")}$`));
  function trimLead(el) {
    const first = el.firstChild;
    if ((first == null ? void 0 : first.nodeType) === 3) first.textContent = first.textContent.trimStart();
  }
  function dropBlankText(el) {
    [...el.childNodes].filter((n) => n.nodeType === 3 && !norm(n.textContent)).forEach((n) => n.remove());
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
  var withText = (main, tag, text4) => [...main.querySelectorAll(tag)].filter((el) => norm(el.textContent) === text4);
  function boldHeading(h) {
    const strong = h.ownerDocument.createElement("strong");
    strong.textContent = norm(h.textContent);
    h.replaceChildren(strong);
    return h;
  }
  function boldSecondTitleLine(h1) {
    const gold = [...h1.children].find((el) => el.tagName === "EM" && el.querySelector(":scope > strong"));
    if (!gold) return;
    const lead = gold.querySelector(":scope > strong");
    let after = gold;
    const kids = [...gold.childNodes];
    kids.slice(kids.indexOf(lead) + 1).forEach((n) => {
      after.after(n);
      after = n;
    });
    let started = false;
    let done = false;
    let node = gold.nextSibling;
    while (node) {
      const next = node.nextSibling;
      if (node.nodeName === "BR") {
        if (started) done = true;
      } else if (norm(node.textContent)) {
        if (!done) {
          started = true;
          if (node.nodeName === "EM") rename2(node, "strong");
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
    (main) => [...main.querySelectorAll(":scope > h2")].filter((h) => norm(h.textContent).startsWith("Welcome to the")).forEach((h) => rename2(h, "h4")),
    (main) => named(main, "columns (columns-33-67, large-serif-copy)").forEach((t) => addVariants(t, "plain-bold")),
    (main) => named(main, "hero corp (banner, half-text)").forEach((t) => addVariants(t, "large-serif-copy")),
    (main) => withText(main, "p", "Follow Stryker's Foot & Ankle team on Social Media!").forEach((el) => rename2(el, "h3")),
    (main) => setTheme(main, "large-headlines, xxlarge-copy, serif-copy")
  ];
  var page = (path) => `${SRC}${path}.html`;
  function addThemes(main, ...more) {
    const list = (main.getAttribute("data-semantic-theme") || "").split(",").map(norm).filter(Boolean);
    setTheme(main, [...list, ...more.filter((t) => !list.includes(t))].join(", "));
  }
  function linesTo(main, texts, tag) {
    return texts.map((t) => [...main.querySelectorAll("p, h1, h2, h3, h4, h5, h6")].find((el) => norm(el.textContent) === t)).filter(Boolean).map((el) => el.tagName.toLowerCase() === tag ? el : rename2(el, tag));
  }
  function styleValue(main, el) {
    const table = sectionOf(main, el).find(isSectionMetadata);
    const row = table && [...table.querySelectorAll("tr")].find((tr) => txt(tr.cells[0]).toLowerCase() === "style");
    return row ? txt(row.cells[1]) : "";
  }
  function addStyles(main, doc, el, more, drop = []) {
    if (!el) return;
    const list = styleValue(main, el).split(",").map(norm).filter((v) => v && !drop.includes(v));
    style(main, doc, el, [...list, ...more.filter((v) => !list.includes(v))].join(", "));
  }
  function boxLine(main, doc, el, tag, drop = []) {
    if (!el) return null;
    const h = el.tagName.toLowerCase() === tag ? el : rename2(el, tag);
    addStyles(main, doc, h, ["headline-box"], drop);
    return h;
  }
  var lineStarting = (main, start) => [...main.querySelectorAll("p, h1, h2, h3, h4, h5, h6")].find((el) => !el.closest("table") && norm(el.textContent).startsWith(start));
  function deadAnchors(main, href) {
    main.querySelectorAll(`a[href="${href}"]`).forEach((a) => {
      if (!norm(a.textContent)) {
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
  var formTwoPerRow = (main) => named(main, "marketo form (with-aside)").forEach((t) => setVariants(t, ["with-aside", "two-thirds"]));
  function cellSubtitles(table) {
    table.querySelectorAll("td > h2 + p").forEach((p) => {
      if (p.querySelector("a, img, picture")) return;
      const h = rename2(p, "h3");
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
  var CORRECTIONS2 = __spreadValues(__spreadProps(__spreadValues(__spreadProps(__spreadValues({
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
        const spacer2 = (_b = (_a = sectionOf(m, m.querySelector("h1"))[0]) == null ? void 0 : _a.nextElementSibling) == null ? void 0 : _b.nextElementSibling;
        if (isSectionMetadata(spacer2) && !blockTable(m, "social share corp")) {
          style(m, d, spacer2, "spacer,small");
          socialShareAfter(m, d, spacer2);
          spacerBefore(m, d, body, "spacer");
        }
      }
    ]
  }, Object.fromEntries(["april", "may", "december", "january", "february", "march", "june", "july", "november"].map((p) => [jr45(p), JR45_TITLE]))), {
    [jr45("october")]: [
      ...JR45_TITLE,
      (main) => blocks(main, /^columns \(gray-2, headline-serif-copy\)$/).forEach((t) => setVariants(t, ["gray-2", "headline-copy", "serif"]))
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
      (main) => blocks(main, /^columns \(columns 67 33, gray last, plain-bold\)$/).forEach((t) => setVariants(t, ["columns 67 33", "product-details"])),
      (main) => blocks(main, /^columns \(stack\)$/).forEach((t) => addVariants(t, "product-names"))
    ],
    [page("training-and-education/medical-and-surgical-equipment--/endoscopy/medical-education/resources/colorectal-surgery")]: [
      (main) => blocks(main, /^columns \(product-names, xlarge-copy\)$/).forEach((t) => setVariants(t, ["xlarge-copy"]))
    ],
    [page("training-and-education/medical-and-surgical-equipment--/endoscopy/medical-education/resources/plastic-surgery")]: [
      // the video title on one heading ("The Ergonomics and Utility of SPY-PHI")
      (main) => withText(main, "h3", "The Ergonomics and Utility").forEach((h) => {
        const next = h.nextElementSibling;
        if ((next == null ? void 0 : next.tagName) !== "H3" || norm(next.textContent) !== "of SPY-PHI") return;
        h.querySelector("strong").textContent = "The Ergonomics and Utility of SPY-PHI";
        next.remove();
      })
    ],
    [page("training-and-education/medical-and-surgical-equipment--/neurosurgical/medical-education/events")]: [
      (main) => blocks(main, /^columns$/).forEach((t) => addVariants(t, "event-cards"))
    ],
    [page("training-and-education/orthopaedics/joint-replacement/OR_Staff")]: [
      (main) => withText(main, "h5", "Want more Mako educational information?").forEach((h) => boldHeading(rename2(h, "h3"))),
      (main) => setTheme(main, "large-headlines, xlarge-copy, or-staff")
    ]
  }), Object.fromEntries(["accelerate", "assist", "assure"].map((p) => [
    page(`spine/products/bacs-balance-acs/index/${p}`),
    [
      (main) => heroes(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => setTheme(main, "bacs")
    ]
  ]))), {
    [page("training-and-education/orthopaedics/spine/spine-medical-education/on-demand-webinars")]: [
      (main) => named(main, "local nav corp (border)").forEach((t) => setVariants(t, ["overlay"])),
      (main) => named(main, "marketo form").forEach((t) => setVariants(t, ["two-thirds"]))
    ],
    [page("training-and-education/orthopaedics/trauma-extremities/teach/TEACH-Landing-Page/TEACH-Thank-You")]: [
      (main) => named(main, "columns (columns 50 50)").forEach((t) => addVariants(t, "page-title")),
      (main) => replaceStyle(main, "separator, image-link, center", "image-link, center")
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/skill-connect")]: [
      (main) => heroes(main).forEach((t) => addVariants(t, "fixed-title")),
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
        rename2(p, "h3");
      },
      (main) => blocks(main, /^panel \(left, large-titles\)$/).forEach((t) => addVariants(t, "dark")),
      (main) => blocks(main, /^columns \(columns[- ]50[- ]50, large-titles/).forEach(cellSubtitles),
      // the source gaps (1440px): hero → first line 397px, the box → intro 107px, the demo box
      // 5% + 5% of the row above and below it (about 140px), the closing lines → the cells 122px
      (main) => dropSpacerAfter(main, heroes(main)[0]),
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
          if (el.querySelector(":scope > em > strong, :scope > strong > em") && el.querySelector("br")) rename2(el, "h2");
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
        if (h) rename2(h, "h3");
      },
      (main) => blocks(main, /^columns \(xlarge-copy\)$/).forEach((t) => t.querySelectorAll("td > h2").forEach((h) => {
        if (/^[\d.]+$/.test(norm(h.textContent)) && h.querySelector("em, strong")) rename2(h, "h1");
      })),
      // the 24.5px Egyptienne line before the 3D experience link: Heading 2 + Italic
      (main, doc) => {
        var _a;
        const p = lineStarting(main, "Your customized integrated OR ecosystem");
        if (!p) return;
        const h = rename2(p, "h2");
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
        const hero = heroes(main)[0];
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
      ].forEach((t) => withText(main, "h3", t).forEach((h) => rename2(h, "h2"))),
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
        rename2(one, "h2");
        const h4 = rename2(q, "h4");
        [...h4.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).forEach((n) => wrap(n, "strong"));
        addVariants(cells, "xlarge-copy");
      },
      (main) => withText(main, "h2", "MICS 3").forEach((h) => rename2(h, "h3")),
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
      (main, doc) => [...main.querySelectorAll("p")].filter((el) => [...el.querySelectorAll(":scope > strong")].some((b) => norm(b.textContent) === "Stryker\u2019s global support")).forEach((para) => {
        const bold = [...para.querySelectorAll(":scope > strong")].find((b) => norm(b.textContent) === "Stryker\u2019s global support");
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
        setVariants(t, ["blue-all", "contact-boxes"]);
        t.querySelectorAll("td > p").forEach((para) => {
          if (/Opt\. 2 Then Opt\. [23]\s*\S+@stryker\.com$/.test(norm(para.textContent))) splitLastLine(para);
        });
      })
    ],
    [page("surgical-technologies/services/instruments/new-accounts")]: [
      (main) => posterSize(main, "AdobeStock_313522943-AVS", 1464, 824),
      // the headline box: the title, then its line as a paragraph (plain)
      (main) => [...main.querySelectorAll("h3")].filter((h) => norm(h.textContent).startsWith("New Accounts To Request")).forEach((h) => {
        const kids = [...h.childNodes];
        const br = h.querySelector(":scope > br");
        const line = kids.slice(kids.indexOf(br) + 1).find((n) => norm(n.textContent));
        if ((line == null ? void 0 : line.nodeName) === "EM") line.replaceWith(...line.childNodes);
        splitFirstLine(h, "h3");
      }),
      (main) => replaceStyle(main, "headline-box, blue", "headline-box, blue, gold-titles")
    ],
    [page("surgical-technologies/services/instruments/tech-support")]: [
      (main) => posterSize(main, "AdobeStock_280821945-AVS", 1464, 824),
      (main) => named(main, "columns (columns 67 33, blue all, headline-copy)").forEach((t) => {
        var _a, _b;
        setVariants(t, ["columns 67 33", "blue-all", "contact-boxes"]);
        const cells = t.querySelectorAll("tr:nth-child(2) > td");
        const lead = (_a = cells[0]) == null ? void 0 : _a.querySelector(":scope > p");
        if (lead) splitFirstLine(lead, "h2", unItalic);
        (_b = cells[1]) == null ? void 0 : _b.querySelectorAll(":scope > p").forEach((para) => {
          if (/Opt\. 2 Then Opt\. 3\s*\S+@stryker\.com$/.test(norm(para.textContent))) splitLastLine(para);
        });
      }),
      (main) => withText(main, "h2", "Products").forEach((h) => {
        const em = h.querySelector(":scope > em");
        if (em) rename2(em, "u");
      })
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/skill-assist-max")]: [
      (main) => heroes(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => named(main, "panel (gold)").forEach((t) => addVariants(t, "spaced")),
      (main) => named(main, "accordion (large-copy)").forEach((t) => addVariants(t, "blue-titles")),
      (main) => setTheme(main, "large-copy, skill")
    ],
    [page("training-and-education/orthopaedics/spine/spine-medical-education/events")]: [
      (main) => named(main, "local nav corp (border)").forEach((t) => setVariants(t, ["overlay"])),
      // the MedEd banner title without the source's blank lines and "\" lines
      (main) => [...main.querySelectorAll("h2")].filter((h) => norm(h.textContent) === "\\ MedEd Events").forEach((h) => {
        h.querySelectorAll(":scope > br").forEach((br) => br.remove());
        [...h.querySelectorAll(":scope > strong")].filter((b) => norm(b.textContent) === "\\").forEach((b) => b.remove());
        h.normalize();
        [...h.childNodes].filter((n) => n.nodeType === 3 && !norm(n.textContent)).forEach((n) => {
          if (n === h.firstChild || n === h.lastChild) n.remove();
        });
        const next = h.nextElementSibling;
        if ((next == null ? void 0 : next.tagName) === "P" && norm(next.textContent) === "\\") next.remove();
      }),
      (main) => setTheme(main, "spine-meded")
    ],
    [page("training-and-education/orthopaedics/spine/spine-medical-education/contact")]: [
      (main) => named(main, "local nav corp (border)").forEach((t) => setVariants(t, ["overlay"])),
      (main) => named(main, "marketo form").forEach((t) => setVariants(t, ["with-aside"])),
      (main) => [...main.querySelectorAll(":scope > p")].filter((el) => norm(el.textContent).startsWith("Questions? Contact")).forEach((el) => addSectionStyle(el, "p-2")),
      (main) => setTheme(main, "xlarge-copy, serif-copy, spine-meded")
    ],
    [page("training-and-education/orthopaedics/joint-replacement/Medical_Education_Landing_Page/Mako_Refreshers_Page")]: [
      // the title, then its text as a paragraph (plain)
      (main) => [...main.querySelectorAll("h1")].filter((h) => norm(h.textContent).startsWith("Join us for one")).forEach((h) => splitFirstLine(h, "h1", (n) => n)),
      (main) => [...main.querySelectorAll("p")].filter((el) => norm(el.textContent).startsWith("Each virtual course")).forEach((el) => [...el.querySelectorAll(":scope > em")].forEach((em) => em.replaceWith(...em.childNodes))),
      (main) => named(main, "columns (dark lead, large-titles, large-subtitles, large-copy)").forEach((t) => setVariants(t, ["dark-lead", "course-cards"])),
      (main) => [...main.querySelectorAll("p")].filter((el) => norm(el.textContent) === "Together with our customers, we are driven to make healthcare better.").forEach((el) => {
        const h3 = rename2(el, "h3");
        const em = h3.ownerDocument.createElement("em");
        em.textContent = norm(h3.textContent);
        h3.replaceChildren(em);
      }),
      (main) => setTheme(main, "large-headlines, mako-refreshers")
    ],
    [page("nse/products/heavy-duty-attachments/accessories")]: [
      (main) => named(main, "columns (columns 67 33, left border bottom)").forEach((t) => {
        var _a;
        addVariants(t, "product-intro");
        const first = t.querySelector("tr:nth-child(2) > td > p");
        if (first && norm(first.textContent) === norm((_a = first.querySelector(":scope > strong")) == null ? void 0 : _a.textContent)) rename2(first, "h2");
      })
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/training-centers")]: [
      (main) => heroes(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => [...main.querySelectorAll(":scope > h2")].filter((h) => norm(h.textContent) === "Advancing your procedural skills").forEach((h) => sectionBefore(h, "spacer, large")),
      (main) => named(main, "columns (columns 50 50, large-copy)").forEach((t) => addVariants(t, "lowered-text-m")),
      (main) => replaceStyle(main, "center", "center, p-1-5", 0),
      (main) => withText(main, "h4", "Salt Lake City, UT").filter((h) => h.parentElement === main).forEach((h) => sectionBefore(h, "spacer")),
      (main) => setTheme(main, "large-headlines, large-copy, skill")
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/centers-of-excellence")]: [
      (main) => heroes(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => named(main, "video").slice(0, 1).forEach((t) => sectionBefore(t, "spacer, large")),
      (main) => posterSize(main, "SKILL%20COE_V3-1-AVS", 1380, 776),
      (main) => named(main, "columns (columns 50 50, large-copy)").forEach((t) => addVariants(t, "lowered-text")),
      (main) => named(main, "panel (gold)").filter((t) => norm(t.textContent).includes("These days, young neurointerventionalists")).forEach((t) => addVariants(t, "quote")),
      (main) => withText(main, "p", "Contact your local representative to find out more!").forEach((el) => rename2(el, "h2")),
      (main) => setTheme(main, "large-copy, skill")
    ],
    [page("training-and-education/neurotechnology/neurovascular/skill/neuroelite-fellows-program")]: [
      (main) => heroes(main).forEach((t) => addVariants(t, "fixed-title")),
      (main) => replaceStyle(main, "separator", "separator, h2-1-25", 0),
      (main) => named(main, "panel (gold)").forEach((t) => addVariants(t, "spaced")),
      (main) => named(main, "columns (columns 50 50, large-copy)").forEach((t) => addVariants(t, "lowered-text")),
      // the gold-lead row a section of its own
      (main, doc) => named(main, "columns (columns 50 50, gold lead, large-copy)").forEach((t) => {
        var _a;
        setVariants(t, ["columns 50 50", "gold-lead-copy", "lowered-text-m"]);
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
      (main) => heroes(main).forEach((t) => {
        setVariants(t, ["banner", "third-text", "fixed-xlarge-title"]);
        t.querySelectorAll("h2").forEach((h) => {
          if (norm(h.textContent) !== "e-Lab") return;
          const title = rename2(h, "h1");
          title.querySelectorAll("br").forEach((br) => br.remove());
          dropBlankText(title);
        });
      }),
      (main) => [...main.querySelectorAll(":scope > h1")].filter((h) => norm(h.textContent) === "A 24/7 online training platform").forEach((h) => rename2(h, "h2")),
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
        setVariants(t, ["columns 50 50", "large-headline", "title"]);
        t.querySelectorAll("h1").forEach((h) => {
          splitFirstLine(h, "h1");
          const date = t.querySelector("h1 + p");
          if (!date) return;
          const h2 = rename2(date, "h2");
          h2.querySelectorAll("em").forEach((em) => em.replaceWith(...em.childNodes));
        });
      }),
      // the "Where: … | When: …" lines as Heading 2 headline boxes
      (main) => [...main.querySelectorAll(":scope > p")].filter((el) => norm(el.textContent).startsWith("Where: IRCAD")).forEach((el) => addSectionStyle(rename2(el, "h2"), "headline-box")),
      (main) => setTheme(main, "large-headlines, xxlarge-copy, serif-copy")
    ],
    [page("training-and-education/orthopaedics/spine/spine-medical-education/resources")]: [
      (main) => named(main, "local nav corp (border)").forEach((t) => setVariants(t, [])),
      (main) => named(main, "columns (columns-67-33, gold-first, large-serif-copy)").forEach((t, i) => {
        setVariants(t, ["columns-67-33", "gold-headline-first", "large-serif-copy"]);
        if (i === 0) addSectionStyle(t, "spaced-items");
      }),
      (main) => replaceStyle(main, "spacer", "spacer, large", 0),
      (main) => [...main.querySelectorAll("p")].filter((el) => norm(el.textContent).startsWith("The goal of this program")).forEach((el) => {
        const b = el.querySelector(":scope > strong");
        if (!b || b.querySelector("em")) return;
        const em = el.ownerDocument.createElement("em");
        em.append(...b.childNodes);
        b.append(em);
      }),
      // the two S2S list titles: Heading 2 lines, the plain words Italic (Columns `large-titles`)
      (main) => named(main, "columns (columns-50-50, large-serif-copy)").forEach((t) => {
        addVariants(t, "large-titles");
        [...t.querySelectorAll("p")].filter((el) => /^(Highlights of each interactive|Routine) S2S/.test(norm(el.textContent))).forEach((el) => {
          const h2 = rename2(el, "h2");
          [...h2.childNodes].filter((n) => n.nodeType === 3 && norm(n.textContent)).forEach((n) => {
            n.textContent = norm(n.textContent);
            wrap(n, "em");
          });
        });
      }),
      (main) => setTheme(main, "large-headlines, spine-meded")
    ],
    [page("about/corporate-responsibility/environmental-programs")]: [
      (main) => named(main, "columns (columns 50 50, boxed all, serif)").forEach((t) => setVariants(t, ["columns 50 50", "boxed-all", "goal-cards"])),
      (main) => blocks(main, /^columns \(stack, image border(, large-copy)?\)$/).forEach((t) => setVariants(t, ["image-border", "large-copy"])),
      // the section titles teal (`teal-titles`)
      (main) => [...main.querySelectorAll(":scope > h3")].filter((h) => /^(Stryker’s locations using renewable energy|Design for sustainability)/.test(norm(h.textContent))).forEach((h) => addSectionStyle(h, "teal-titles")),
      // the five procurement items: one Columns row (`product-names`, `large-copy`)
      (main, doc) => {
        const first = [...main.querySelectorAll(":scope > p")].find((el) => el.querySelector('a[href*="/hydro-V2"]'));
        if (!first) return;
        const cells = [];
        let node = first;
        while (node && node.tagName === "P" && cells.length < 5) {
          const image = node;
          const label = node.nextElementSibling;
          node = label == null ? void 0 : label.nextElementSibling;
          cells.push([image, label]);
        }
        const table = lpdBlockTable(doc, "Columns (product-names, large-copy)", [...cells, []]);
        (node || first).before(table);
      },
      // one `spacer, large` section before "Design for sustainability" and before "Employee
      // engagement on sustainability"
      (main) => [...main.querySelectorAll(":scope > h3")].filter((h) => /^(Design for sustainability|Employee engagement on sustainability)/.test(norm(h.textContent))).forEach((h) => {
        const [nearest, next] = spacerSectionsBefore(h);
        if (!nearest || !next) return;
        if (norm(h.textContent).startsWith("Design")) {
          nearest.querySelector("tr:nth-child(2) > td:last-child").textContent = "spacer, large";
          removeEmptySection(next);
        } else {
          next.querySelector("tr:nth-child(2) > td:last-child").textContent = "spacer, large";
          removeEmptySection(nearest);
        }
      }),
      // "Doing more with less…": a Bold Heading 4 subtitle above the rule line
      (main) => [...main.querySelectorAll(":scope > p")].filter((el) => norm(el.textContent).startsWith("Doing more with less through additive manufacturing")).forEach((el) => {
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
      (main, doc) => [...main.querySelectorAll("h1")].filter((h) => norm(h.textContent).startsWith("Know more. Cut less.")).forEach((h) => {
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
          else if (norm(n.textContent)) para.append(n);
          else n.remove();
        });
        para.normalize();
        para.childNodes.forEach((n) => {
          if (n.nodeType === 3) n.textContent = n.textContent.replace(/\s+/g, " ");
        });
        trimLead(para);
        if (((_a = h.lastChild) == null ? void 0 : _a.nodeType) === 3 && !norm(h.lastChild.textContent)) h.lastChild.remove();
        h.after(para);
      }),
      (main) => posterSize(main, "JR_2021_Dig_Media_campaign_video_banner-1", 1380, 776),
      (main) => ["MAKTKA_VA_39-1", "MKOTHA_VA_20-1", "MAKPKA_VA_32-1"].forEach((v) => posterSize(main, v, 440, 248)),
      // the section titles Heading 3 (Bold), the training academy line a Heading 2
      (main) => ["Know more", "Cut less", "See Mako in action", "Turn data into insights and insights into action"].forEach((text4) => withText(main, "h4", text4).forEach((h) => boldHeading(rename2(h, "h3")))),
      (main) => [...main.querySelectorAll("h4")].filter((h) => norm(h.textContent).startsWith("For more procedural videos")).forEach((h) => rename2(h, "h2")),
      // the key clinical studies accordions (`large-titles`): a Total Knee / Total Hip panel's
      // title is one Heading 2 (the gold product, Bold "key clinical studies", the topic on its own
      // line; Partial Knee keeps its two paragraphs), the study labels Heading 4
      (main, doc) => named(main, "accordion (large-copy)").forEach((t) => {
        addVariants(t, "large-titles");
        [...t.querySelectorAll("p")].filter((el) => {
          var _a;
          return /^Mako Total (Knee|Hip) key clinical studies$/.test(norm(el.textContent)) && ((_a = el.nextElementSibling) == null ? void 0 : _a.tagName) === "P" && el.nextElementSibling.querySelector(":scope > strong") && norm(el.nextElementSibling.textContent) === norm(el.nextElementSibling.querySelector(":scope > strong").textContent);
        }).forEach((el) => {
          const topic = el.nextElementSibling;
          const h2 = doc.createElement("h2");
          h2.append(...el.childNodes, doc.createElement("br"), topic.querySelector(":scope > strong"));
          topic.remove();
          el.replaceWith(h2);
        });
        t.querySelectorAll("h5").forEach((h) => rename2(h, "h4"));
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
    applyCorrections(element, payload, CORRECTIONS2, FRAGMENT_CORRECTIONS);
  }

  // tools/importer/import-news-detail.js
  var PAGE_TEMPLATE = {
    name: "news-detail",
    description: "www.stryker.com news feature articles (/us/en/about/news/YEAR/features/). Title section (H1 only when the source has one, H5 publish date); lead media: single-slide autocarousel as Hero Corp (image-slide) with the source headline position/size as variant options, or a standalone image; article sections (rich text, images, Video block) in the 66.66% centred column (template CSS); centred rich text + gold curated CTA as a `center` section; references and document code as a small-print `disclaimer` section; `published` metadata drives the corp Last Updated line.",
    urls: [
      "https://www.stryker.com/us/en/about/news/2022/features/this-surgical-icu-team-is-bound-by-unspeakable-trauma-and-miracu.html",
      "https://www.stryker.com/us/en/about/news/2026/features/stryker-releases-2025-comprehensive-report.html",
      "https://www.stryker.com/us/en/smart-care/news/building-a-connected-smart-hospital.html",
      "https://www.stryker.com/us/en/about/news/2026/avs-now-part-of-stryker-enrolls-first-patient-in-first-in-human-coronary-intravascular-lithotripsy-study.html",
      "https://www.stryker.com/us/en/about/news/2026/stryker-introduces-first-of-its-kind-fda-authorized-surgical-application-for-apple-vision-pro-with-hip-arthroscopy-case.html",
      "https://www.stryker.com/us/en/about/news/2026/stryker-signs-definitive-agreement-to-acquire-zurimed-to-enhance.html",
      "https://www.stryker.com/us/en/about/news/2026/stryker-expands-mako-robotics-portfolio.html",
      "https://www.stryker.com/us/en/about/news/2026/stryker-introduces-mako-handheld-robotics-mako-rps.html",
      "https://www.stryker.com/us/en/about/news/2026/stryker-showcases-prophecy-surgical-planning-for-incompass-at-aofas.html",
      "https://www.stryker.com/us/en/about/news/2022/stryker-launches-the-connected-power-pro-2-powered-ambulance-cot.html",
      "https://www.stryker.com/us/en/about/news/2022/stryker-strengthens-its-r-d-capabilities-with-advanced-global-te.html",
      "https://www.stryker.com/us/en/about/news/2025/stryker-names-spencer-stiles-president-and-chief-operating-officer.html",
      "https://www.stryker.com/us/en/about/news/2026/stryker-cmr-surgical-announce-strategic-alliance-advance-robotic-assisted-surgery.html",
      "https://www.stryker.com/us/en/about/news/2026/stryker-partners-professional-golfer-shane-lowry-caregiver-journey.html",
      "https://www.stryker.com/us/en/about/news/2022/stryker-launches-new-gamma4-hip-fracture-nailing-system.html",
      "https://www.stryker.com/us/en/about/news/2022/stryker-launches-q-guidance-system-with-spine-guidance-software.html",
      "https://www.stryker.com/us/en/about/news/2025/stryker-launches-steri-shield-8-personal-protection-system.html",
      "https://www.stryker.com/us/en/about/news/2020/stryker-launches-industry-s-first-completely-wireless-hospital-b.html",
      "https://www.stryker.com/us/en/about/news/2023/a-clearer-vision-of-surgery-stryker-releases-its-next-generation-of-advanced-surgical-cameras.html",
      "https://www.stryker.com/us/en/about/news/2025/stryker-receives-fda-clearance-for-optablate-bvn-ablation-system.html",
      "https://www.stryker.com/us/en/about/news/2020/stryker-s-neuroform-atlas--stent-system-granted-an-expanded-indi.html",
      "https://www.stryker.com/us/en/about/news/2023/stryker-launches-prostep--mis-lapidus--a-new-minimally-invasive-.html",
      "https://www.stryker.com/us/en/about/news/2024/features/how-augmented-reality-can-help-care-teams-plan--design-and-const.html",
      "https://www.stryker.com/us/en/sage/news/2022/sage-launches-new-multi-position-mats-to-help-or-nurses-safely-t.html",
      "https://www.stryker.com/us/en/sage/news/2022/sea-promotes-social-responsibility-with-tree-planting-event-.html",
      "https://www.stryker.com/us/en/sage/news/2022/the-journey-to-zero-program-supports-nurse-safety.html",
      "https://www.stryker.com/us/en/sage/news/2023/study-validates-the-value-of-mobilty-for-older-patients.html",
      "https://www.stryker.com/us/en/sage/news/2024/2-percent-chlorhexidine-gluconate-cloth-ssi-prevention.html",
      "https://www.stryker.com/us/en/emergency-care/news/2024/aeds-role-in-athletics.html"
    ],
    blocks: [
      { name: "hero-image-slide", instances: [".c-autocarousel"] },
      { name: "video", instances: [".c-standalone-video"] },
      { name: "cards-corp-teaser", instances: [".c-customizeable", ".c-latestnews"] },
      { name: "cards-corp-resources", instances: [".c-resourcesanddownload"] },
      { name: "marketo-form", instances: [".c-marketo-form"] }
    ]
  };
  var parsers = {
    "hero-image-slide": parse2,
    video: parse,
    // related cards as page links, filled from the query index (cards-corp-teaser.js)
    "cards-corp-teaser": (element, options) => parse3(element, __spreadProps(__spreadValues({}, options), { linkOnly: true })),
    "cards-corp-resources": parse4,
    "marketo-form": parse5
  };
  function greyBorderColumns(hookName, element) {
    if (hookName !== "afterTransform") return;
    element.querySelectorAll("table").forEach((table) => {
      const head = table.querySelector("tr > :is(th, td)");
      const m = head && head.textContent.trim().match(/^Columns(?:\s*\((.*)\))?$/i);
      if (!m || !table.querySelector("img:is(.bor-gray, [data-bor-gray])")) return;
      const variants = (m[1] || "").split(",").map((v) => v.trim()).filter(Boolean);
      if (!variants.includes("image-border-gray")) variants.push("image-border-gray");
      head.textContent = `Columns (${variants.join(", ")})`;
    });
    element.querySelectorAll("img[data-bor-gray]").forEach((img) => img.removeAttribute("data-bor-gray"));
  }
  var transformers = [
    transform2,
    transform3,
    greyBorderColumns,
    transform4,
    transform5,
    // the bracket text tags → Text style markers (the review build only)
    transform,
    // persisted DA edits (excat-persist-content-edit): last, on the final page (not on the review
    // build's draft pages)
    ...STD_DRAFT_IMPORT ? [] : [transform6]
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
  var import_news_detail_default = {
    transform: (payload) => {
      var _a, _b, _c, _d, _e, _f, _g, _h;
      const { document, url, params } = payload;
      const main = document.body;
      const published = publishedDate(document);
      const forms = [...document.querySelectorAll("form.c-mkto-form[data-marketo-form-id]")].filter((form, i, all) => all.findIndex((f) => f.getAttribute("data-marketo-form-id") === form.getAttribute("data-marketo-form-id")) === i).map((form) => {
        const id = form.getAttribute("data-marketo-form-id");
        const alert = document.getElementById(`alert_${id}`);
        return {
          id,
          munchkinId: form.getAttribute("data-marketo-munchkin-id"),
          baseUrl: form.getAttribute("data-marketo-base-url"),
          afterSubmit: form.getAttribute("data-after-submit-action"),
          redirect: form.getAttribute("data-redirect-page"),
          message: alert ? alert.textContent.replace(/\s+/g, " ").trim() : ""
        };
      });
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
      main.appendChild(document.createElement("hr"));
      const meta = WebImporter.Blocks.getMetadata(document);
      if (meta.Title) meta.Title = meta.Title.replace(/(\s*\|\s*Stryker)+\s*$/i, "");
      const keywords = (_b = (_a = document.querySelector('meta[name="keywords" i]')) == null ? void 0 : _a.getAttribute("content")) == null ? void 0 : _b.trim();
      if (keywords) meta.Keywords = keywords;
      const subtitle2 = (_d = (_c = document.querySelector('meta[name="syk-gsa-subtitle"]')) == null ? void 0 : _c.getAttribute("content")) == null ? void 0 : _d.trim();
      if (subtitle2) meta.subtitle = subtitle2;
      if (!meta.Image) {
        const thumbnail = (_f = (_e = document.querySelector('meta[name="syk-gsa-thumbnail"]')) == null ? void 0 : _e.getAttribute("content")) == null ? void 0 : _f.trim();
        if (thumbnail) {
          const img = document.createElement("img");
          img.src = new URL(thumbnail, params.originalURL || url).href;
          meta.Image = img;
        }
      }
      const dropMeta = [];
      [...main.attributes].filter((a) => a.name.startsWith("data-meta-")).forEach((a) => {
        const name = a.name.slice("data-meta-".length);
        if (a.value) meta[name] = a.value;
        else dropMeta.push(name);
        main.removeAttribute(a.name);
      });
      meta.site = "corp";
      meta.template = "news-detail";
      const firstPublished = main.getAttribute("data-first-published");
      if (firstPublished) {
        meta["first-published"] = firstPublished;
        main.removeAttribute("data-first-published");
      }
      if (published) meta.published = published;
      const shareImage = meta.Image && (meta.Image.querySelector ? meta.Image.querySelector("img") || meta.Image : meta.Image);
      const shareSrc = shareImage && shareImage.getAttribute && shareImage.getAttribute("src");
      if (shareSrc && /\/content\/dam\//.test(shareSrc)) {
        const fileName = (u) => decodeURIComponent(u.split("?")[0].split("/").pop()).replace(/\.[a-z0-9]+$/i, "").toLowerCase();
        const name = fileName(shareSrc);
        const dm = [...main.querySelectorAll('a[href*="media-assets.stryker.com/is/image/"], img[src*="media-assets.stryker.com/is/image/"]')].map((el) => el.getAttribute("href") || el.getAttribute("src")).find((u) => fileName(u) === name);
        if (dm) shareImage.setAttribute("src", dm);
      }
      const theme = main.getAttribute("data-news-theme");
      if (theme) {
        meta.theme = theme;
        main.removeAttribute("data-news-theme");
      }
      dropMeta.forEach((name) => delete meta[name]);
      const xf = main.getAttribute("data-news-xf");
      if (xf) main.removeAttribute("data-news-xf");
      if (!((_h = (_g = document.querySelector('meta[name="description" i]')) == null ? void 0 : _g.getAttribute("content")) == null ? void 0 : _h.trim())) {
        const ordered = {};
        Object.entries(meta).forEach(([k, v]) => {
          ordered[k] = v;
          if (k === "Title") ordered.Description = "";
        });
        if (!("Description" in ordered)) ordered.Description = "";
        Object.keys(meta).forEach((k) => delete meta[k]);
        Object.assign(meta, ordered);
      }
      main.append(WebImporter.Blocks.getMetadataBlock(document, meta));
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: {
          title: document.title,
          template: PAGE_TEMPLATE.name,
          blocks: pageBlocks.map((b) => b.name),
          forms: JSON.stringify(forms),
          fragments: xf || ""
        }
      }];
    }
  };
  return __toCommonJS(import_news_detail_exports);
})();
