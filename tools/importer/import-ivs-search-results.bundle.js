/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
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

  // tools/importer/import-ivs-search-results.js
  var import_ivs_search_results_exports = {};
  __export(import_ivs_search_results_exports, {
    default: () => import_ivs_search_results_default
  });
  var ORIGIN = "https://patients.stryker.com";
  var FALLBACK_ANATOMY = ["Hip and knee", "Shoulder and neck", "Skin", "Spine (Back)"];
  var text = (el) => el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  function cleanParagraph(document, src) {
    const p = document.createElement("p");
    src.childNodes.forEach(function walk(node) {
      if (node.nodeType === 3) {
        p.append(document.createTextNode(node.textContent.replace(/[\s\u00a0]+/g, " ")));
      } else if (node.nodeName === "A") {
        const a = document.createElement("a");
        const href = node.getAttribute("href") || "";
        a.href = href.startsWith("/") ? `${ORIGIN}${href}` : href;
        a.textContent = text(node);
        p.append(a);
      } else if (node.nodeName !== "BR") {
        node.childNodes.forEach(walk);
      }
    });
    p.normalize();
    const first = p.firstChild;
    const last = p.lastChild;
    if (first && first.nodeType === 3) first.textContent = first.textContent.replace(/^\s+/, "");
    if (last && last.nodeType === 3) last.textContent = last.textContent.replace(/\s+$/, "");
    return p.textContent.trim() ? p : null;
  }
  function buildHeading(document) {
    const h1 = document.querySelector(".c-rich-text-editor h1");
    if (!h1) return null;
    const heading = document.createElement("h1");
    heading.textContent = text(h1).replace(/\u00a0/g, " ");
    return heading;
  }
  function buildInfoPanel(document) {
    const boxes = [...document.querySelectorAll(".colctrl .has-background.bg-light-gray")];
    if (!boxes.length) return null;
    const cells = boxes.map((box) => {
      const [titleP, ...bodyPs] = [...box.querySelectorAll(":scope > p")];
      const cell = document.createElement("div");
      if (titleP && text(titleP)) {
        const p = document.createElement("p");
        p.textContent = text(titleP).replace(/\u00a0/g, " ");
        cell.append(p);
      }
      bodyPs.map((p) => cleanParagraph(document, p)).filter(Boolean).forEach((p) => cell.append(p));
      return [cell];
    });
    return WebImporter.Blocks.createBlock(document, { name: "Panel (colored-border)", cells });
  }
  function buildSearch(document) {
    const button = document.querySelector("#find-surgeon");
    if (!button) return null;
    const optionEls = [...document.querySelectorAll('#anatomy-listbox [role="option"]')];
    const options = optionEls.length ? optionEls.map((o) => text(o)) : FALLBACK_ANATOMY;
    const value = (button.dataset.anatomy || "").toLowerCase();
    const toValue = (label) => label.toLowerCase().replace(/,/g, "").replace(/ /g, "-");
    const selected = options.find((label) => toValue(label) === value) || "";
    const cells = [];
    if (selected) cells.push(["Area of body", selected]);
    cells.push(["Area of body options", options.join(", ")]);
    if (button.dataset.businessunits) cells.push(["Business units", button.dataset.businessunits]);
    if (button.dataset.procedures) cells.push(["Procedures", button.dataset.procedures]);
    return WebImporter.Blocks.createBlock(document, { name: "Find a doctor (anatomy)", cells });
  }
  function buildDisclaimer(document) {
    const box = document.querySelector(".c-disclaimer.page-section:not(.container)");
    if (!box) return [];
    return [...box.querySelectorAll("p")].map((p) => text(p)).filter(Boolean).map((t) => {
      const p = document.createElement("p");
      p.textContent = t;
      return p;
    });
  }
  var sectionMetadata = (document, style) => WebImporter.Blocks.createBlock(document, {
    name: "Section Metadata",
    cells: { style }
  });
  var import_ivs_search_results_default = {
    transform: ({ document, params }) => {
      const main = document.createElement("div");
      const blocks = [];
      main.append(sectionMetadata(document, "spacer, large"), document.createElement("hr"));
      const heading = buildHeading(document);
      if (heading) main.append(heading);
      const panel = buildInfoPanel(document);
      if (panel) {
        main.append(panel);
        blocks.push("panel (colored-border)");
      }
      const search = buildSearch(document);
      if ((heading || panel) && search) {
        main.append(document.createElement("hr"), sectionMetadata(document, "spacer"));
        main.append(document.createElement("hr"), sectionMetadata(document, "divider"));
      }
      if (search) {
        main.append(document.createElement("hr"), search, sectionMetadata(document, "light-gray, full-bleed"));
        blocks.push("find-a-doctor (anatomy)");
      }
      const disclaimer = buildDisclaimer(document);
      if (disclaimer.length) {
        main.append(document.createElement("hr"), sectionMetadata(document, "spacer"));
        main.append(document.createElement("hr"), ...disclaimer, sectionMetadata(document, "compact"));
      }
      const meta = WebImporter.Blocks.getMetadata(document);
      meta.theme = "search-results";
      main.append(document.createElement("hr"), WebImporter.Blocks.getMetadataBlock(document, meta));
      const path = WebImporter.FileUtils.sanitizePath(
        new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html$/, "")
      );
      return [{
        element: main,
        path,
        report: { title: document.title, blocks }
      }];
    }
  };
  return __toCommonJS(import_ivs_search_results_exports);
})();
