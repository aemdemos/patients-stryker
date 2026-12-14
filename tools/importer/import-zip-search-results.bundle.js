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

  // tools/importer/import-zip-search-results.js
  var import_zip_search_results_exports = {};
  __export(import_zip_search_results_exports, {
    default: () => import_zip_search_results_default
  });
  var FALLBACK_ANATOMY = ["Hip and knee", "Shoulder and neck", "Skin", "Spine (Back)"];
  var text = (el) => el ? el.textContent.replace(/\s+/g, " ").trim() : "";
  function buildHeadline(document) {
    const box = document.querySelector(".c-largeheadline .largeheadline");
    const nodes = [];
    if (!box) return nodes;
    const line1 = text(box.querySelector(".line1"));
    const line2 = text(box.querySelector(".line2"));
    if (line1) {
      const h1 = document.createElement("h1");
      const em = document.createElement("em");
      const strong = document.createElement("strong");
      strong.textContent = line1;
      em.append(strong);
      h1.append(em);
      nodes.push(h1);
    }
    if (line2) {
      const p = document.createElement("p");
      p.textContent = line2;
      nodes.push(p);
    }
    return nodes;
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
  var import_zip_search_results_default = {
    transform: ({ document, params }) => {
      const main = document.createElement("div");
      main.append(...buildHeadline(document));
      const search = buildSearch(document);
      if (search) {
        main.append(document.createElement("hr"), search, sectionMetadata(document, "light-gray, full-bleed"));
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
        report: { title: document.title, blocks: search ? ["find-a-doctor (anatomy)"] : [] }
      }];
    }
  };
  return __toCommonJS(import_zip_search_results_exports);
})();
