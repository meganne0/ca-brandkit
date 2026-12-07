/**
 * Image slots on presentation slides: upload, saved screenshots, or a
 * hugging-screenshot modal. Shared by the slide and the edit panel.
 */

import { loadAssetsCatalog } from "./assets-catalog.js?v=11";
import {
  defaultModalState,
  normalizeTimeline,
  timelineMarkup,
  withBreaks,
} from "./modals.js?v=35";

const SCREENSHOT_LABELS = [
  ["cra phish", "CRA phish · remote monitoring installer"],
  ["eviltokens", "Eviltokens · salary adjustment DocuSign"],
  ["acces token", "Access token · CyberArmor capture"],
  ["phaas-kali365", "Kali365 · Microsoft phish with PDF"],
  ["remotepc", "SSA phish · RemotePC"],
  ["expired, clean domains", "Expired domain purchase"],
  ["bitcoin", "Bitcoin payment for domains"],
  ["license killer", "License Killer · KMS tool"],
  ["youtube channel", "YouTube · KMS activator"],
  ["pricing tiers", "Kali365 · pricing tiers"],
  ["report_2026", "Kali365 · report bait"],
  ["supported azure", "Kali365 · Azure login"],
  ["top of the page", "Kali365 · top of page"],
  ["akira-raas-negotiation20230815a", "Akira …a"],
  ["akira-raas-negotiation20230815b", "Akira …b"],
  ["akira-raas-negotiation20230815c", "Akira …c"],
  ["screencap-spreadsheet2", "Screencap · spreadsheet 2"],
  ["screencap-spreadsheet", "Screencap · spreadsheet"],
  ["screencap-spotify", "Screencap · Spotify"],
  ["screencap-chatgpt", "Screencap · ChatGPT"],
  ["screencap-chat", "Screencap · chat"],
  ["screencap-sage", "Screencap · sage"],
  ["screencap-jump programs", "Screencap · jump programs"],
  ["screencap-zoho", "Screencap · Zoho"],
  ["clickfix lure with code", "ClickFix · code for free ChatGPT"],
  ["clickfix lure using chatgpt", "ClickFix · ChatGPT lure"],
  ["deepseek-setup-c2-telegram", "DeepSeek · C2 Telegram"],
  ["deepseek-setup-c2", "DeepSeek · C2"],
  ["artex-setup", "Artex · setup"],
];

let library = [];

function imageKey(src) {
  if (!src || String(src).startsWith("data:")) return String(src || "");
  let path = String(src).split("?")[0];
  try {
    path = decodeURIComponent(path);
  } catch {
    /* keep the encoded path */
  }
  return path.replace(/^(\.\.\/)+/, "").replace(/^\//, "").toLowerCase();
}

function screenshotLabel(image) {
  const file = imageKey(image.path || image.src || image.label || "");
  const hit = SCREENSHOT_LABELS.find(([needle]) => file.includes(needle));
  if (hit) return hit[1];
  const bare =
    file.split("/").pop()?.replace(/\.(png|jpe?g|webp|gif|svg)$/i, "") ||
    "Screenshot";
  if (bare.length <= 64) return bare;
  const suffix = bare.match(/([a-z]\d*|[a-z0-9]{1,4})$/i)?.[1] || "";
  const keep = suffix ? 62 - suffix.length : 62;
  const head = bare.slice(0, Math.max(24, keep)).trim();
  return suffix ? `${head}…${suffix}` : `${head}…`;
}

function fileNameKey(src) {
  return imageKey(src).split("/").pop();
}

function libraryFromImages(images) {
  const byFile = new Map();
  for (const image of images) {
    const src = image.src || image.path;
    if (!src) continue;
    const file = fileNameKey(src);
    if (!file || byFile.has(file)) continue;
    byFile.set(file, { src, label: screenshotLabel(image) });
  }
  const next = [...byFile.values()];
  const labelCount = new Map();
  for (const item of next) {
    const key = item.label.toLowerCase();
    labelCount.set(key, (labelCount.get(key) || 0) + 1);
  }
  for (const item of next) {
    if ((labelCount.get(item.label.toLowerCase()) || 0) < 2) continue;
    const stem = fileNameKey(item.src).replace(/\.[^.]+$/, "");
    item.label = `${item.label} · ${stem}`;
  }
  next.sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: "base" }));
  return next;
}

async function loadFolderScreenshots() {
  const res = await fetch("/api/screenshots", { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data.images) ? data.images : [];
}

async function loadCatalogScreenshots() {
  const catalog = await loadAssetsCatalog();
  return (catalog.images || []).filter(
    (image) => image.group === "screenshots" && (image.src || image.path),
  );
}

async function refreshScreenshotLibrary() {
  try {
    const folder = await loadFolderScreenshots();
    if (folder.length) {
      library = libraryFromImages(folder);
      return library;
    }
  } catch {
    /* fall back to the catalog */
  }
  try {
    library = libraryFromImages(await loadCatalogScreenshots());
  } catch {
    library = [];
  }
  return library;
}

export const screenshotLibraryReady = refreshScreenshotLibrary();

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function slideMediaKind(record) {
  if (!record || typeof record !== "object") return "";
  if (record.kind === "timeline" || record.mediaKind === "timeline") return "timeline";
  if (record.kind === "modal" || record.mediaKind === "modal") return "modal";
  if (record.kind === "image" || record.mediaKind === "image") return "image";
  const src = record.src || record.image || "";
  if (src) return "image";
  if (record.modal) return "modal";
  if (record.timeline) return "timeline";
  return "";
}

export function mediaTriggerLabel(record) {
  const kind = slideMediaKind(record);
  if (kind === "timeline") return "Timeline";
  if (kind === "modal") return "Hugging screenshot";
  if (kind === "image") {
    const src = record.src || record.image || "";
    return String(src).startsWith("data:") ? "Custom upload" : "Selected image";
  }
  return "Add image";
}

export const MODAL_SPACES = [
  ["hug", "Hug content"],
  ["520", "520px"],
  ["600", "600px"],
  ["680", "680px"],
  ["750", "750px"],
  ["800", "800px"],
  ["fill", "Fill available space"],
];

export const MODAL_BODY_SIZES = [
  ["sm", "Small — 16px", "16px"],
  ["md", "Medium — 24px", "24px"],
  ["lg", "Large — 32px", "32px"],
  ["xl", "Extra large — 40px", "40px"],
];

export function normalizeModalSpace(modal) {
  const raw = String(modal?.space || "");
  return MODAL_SPACES.some(([id]) => id === raw) ? raw : "hug";
}

export function normalizeModalBodySize(modal) {
  const raw = String(modal?.bodySize || "");
  return MODAL_BODY_SIZES.some(([id]) => id === raw) ? raw : "sm";
}

export function freshHugModal() {
  const hug = defaultModalState().hugModal;
  return {
    title: "Message Details",
    subtitle: "",
    body: "",
    windowTitle: "",
    windowBody: hug.windowBody || "",
    space: "hug",
    bodySize: "sm",
    width: "520",
  };
}

export function freshTimeline() {
  return normalizeTimeline(defaultModalState().timeline);
}

function clearButton() {
  return `<button type="button" class="slide-media__clear" aria-label="Remove image">
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM7 9h2v9H7V9z"/>
    </svg>
  </button>`;
}

function modalMetrics(modal) {
  const space = normalizeModalSpace(modal);
  const bodySize = normalizeModalBodySize(modal);
  const widthPx = /^\d+$/.test(space) ? space : "520";
  const bodyPx = MODAL_BODY_SIZES.find(([id]) => id === bodySize)?.[2] || "16px";
  return { space, bodySize, widthPx, bodyPx };
}

const modalWindowMemory = new WeakMap();

/** Remember the authored window text so a display split can be saved intact. */
export function rememberWindowBody(slot, text) {
  if (!slot) return;
  modalWindowMemory.set(slot, { text: String(text ?? ""), parts: [] });
}

export function setWindowParts(slot, parts) {
  const rec = modalWindowMemory.get(slot);
  if (rec) rec.parts = parts;
}

export function windowBodyRecord(slot) {
  return modalWindowMemory.get(slot) || null;
}

export function fillWindowBody(el, text) {
  if (!el) return;
  el.innerHTML = withBreaks(text);
}

function hugMarkup(modal = {}) {
  const data = { ...freshHugModal(), ...(modal || {}) };
  const { space, bodySize, widthPx, bodyPx } = modalMetrics(data);
  const field = (tag, name, className, text) => {
    if (!String(text ?? "").trim()) return "";
    return `<${tag} class="${className}" data-modal-field="${name}">${withBreaks(text)}</${tag}>`;
  };
  const title = field("h2", "title", "ca-modal__title", data.title);
  const subtitle = field("p", "subtitle", "ca-modal__subtitle", data.subtitle);
  const body = field("p", "body", "ca-modal__body", data.body);
  const windowTitle = field("p", "windowTitle", "ca-modal__window-title", data.windowTitle);
  const windowBody = field("div", "windowBody", "ca-modal__window-body", data.windowBody);
  const header = title || subtitle || body ? `<div class="ca-modal__header">${title}${subtitle}${body}</div>` : "";
  const window = windowTitle || windowBody ? `<div class="ca-modal__window">${windowTitle}${windowBody}</div>` : "";
  return `<div class="slide-media__modal">
    <article class="ca-modal ca-modal--hug ca-modal--violet ca-modal--plate" data-modal-space="${space}" data-modal-body-size="${bodySize}" style="--hug-panel-width:${widthPx}px;--modal-body-size:${bodyPx}">
      <span class="ca-modal__close" aria-hidden="true">×</span>
      ${header}
      ${window}
    </article>
  </div>`;
}

/**
 * HTML for one image / modal / empty hotspot.
 * `frameClass` is applied to the image itself (image-title sizing).
 * `className` is applied to the slot (shot-back, shot-front, shot-single).
 */
export function renderSlideMedia({ slot, index = null, className = "", frameClass = "", emptyClass = "", record = {} }) {
  const kind = slideMediaKind(record);
  const src = record.src || record.image || "";
  const alt = record.alt || "";
  const indexAttr = index == null ? "" : ` data-shot-index="${index}"`;
  const attrs = `data-media-slot="${esc(slot)}" data-media-kind="${kind}"${indexAttr}`;
  if (kind === "timeline") {
    return `<div class="slide-media slide-media--modal slide-media--timeline ${className}" ${attrs}>${timelineMarkup(record.timeline, { editable: true })}${clearButton()}</div>`;
  }
  if (kind === "modal") {
    const { space, bodySize, widthPx, bodyPx } = modalMetrics(record.modal);
    return `<div class="slide-media slide-media--modal ${className}" ${attrs} data-modal-space="${space}" data-modal-body-size="${bodySize}" style="--hug-panel-width:${widthPx}px;--modal-body-size:${bodyPx}">${hugMarkup(record.modal)}${clearButton()}</div>`;
  }
  if (kind === "image" && src) {
    return `<div class="slide-media slide-media--image ${className}" ${attrs}>
      <img class="${frameClass} is-replaceable" src="${esc(src)}" alt="${esc(alt)}" />
      ${clearButton()}
    </div>`;
  }
  return `<div class="slide-media slide-media--empty ${className} ${emptyClass}" ${attrs}>
    <span class="slide-media__hotspot">Add image</span>
  </div>`;
}

function serializeModalText(el) {
  let out = "";
  const walk = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      out += node.textContent.replace(/\u00a0/g, " ");
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    if (node.tagName === "BR") {
      out += "\n";
      return;
    }
    if (node.classList.contains("ca-modal__redact")) {
      const inner = node.innerText.replace(/\u00a0/g, " ").replace(/\n$/, "");
      out += `[[${inner}]]`;
      return;
    }
    node.childNodes.forEach(walk);
  };
  walk(el);
  return out.replace(/\n$/, "").replace(/\s+$/g, "").replace(/^\s+/g, "");
}

function plainField(el) {
  return serializeModalText(el);
}

function readWindowBody(slot) {
  const rec = slot ? windowBodyRecord(slot) : null;
  const parts = slot ? [...slot.querySelectorAll('[data-modal-field="windowBody"]')] : [];
  if (rec && parts.every((el) => el.dataset.edited !== "1")) return rec.text;
  if (rec && rec.parts.length && rec.parts.length === parts.length) {
    let cursor = 0;
    let out = "";
    parts.forEach((el, i) => {
      const part = rec.parts[i];
      out += rec.text.slice(cursor, part.start);
      out += el.dataset.edited === "1" ? serializeModalText(el) : rec.text.slice(part.start, part.end);
      cursor = part.end;
    });
    out += rec.text.slice(cursor);
    return out;
  }
  return parts[0] ? plainField(parts[0]) : "";
}

export function readTimelineFrom(root) {
  const slot = root.classList?.contains("slide-media") ? root : root.closest?.(".slide-media") || root;
  const title = slot.querySelector('[data-timeline-field="title"]');
  const nodes = [...slot.querySelectorAll("[data-timeline-node]")].map((item) => {
    const field = (name) => {
      const el = item.querySelector(`[data-timeline-field="${name}"]`);
      return el ? plainField(el) : "";
    };
    return {
      title: field("nodeTitle"),
      date: field("date"),
      employeeName: field("employeeName"),
      ip: field("ip"),
      color: item.dataset.nodeColor === "red" ? "red" : "orange",
    };
  });
  return normalizeTimeline({
    title: title ? plainField(title) : "Attack Timeline",
    nodes,
  });
}

export function readModalFrom(root) {
  const slot = root.classList?.contains("slide-media") ? root : root.closest?.(".slide-media") || root;
  const fields = {};
  slot.querySelectorAll("[data-modal-field]").forEach((el) => {
    const name = el.dataset.modalField;
    if (name === "windowBody" || name in fields) return;
    fields[name] = plainField(el);
  });
  const plate = slot.querySelector(".ca-modal") || slot;
  const space = normalizeModalSpace({ space: plate.dataset.modalSpace });
  const bodySize = normalizeModalBodySize({ bodySize: plate.dataset.modalBodySize });
  return {
    title: fields.title || "",
    subtitle: fields.subtitle || "",
    body: fields.body || "",
    windowTitle: fields.windowTitle || "",
    windowBody: readWindowBody(slot),
    space,
    bodySize,
    width: /^\d+$/.test(space) ? space : "520",
  };
}

export function applyMediaChoice(content, target, choice) {
  const next = content;
  if (target.slot === "image") {
    if (!choice) {
      next.mediaKind = "";
      next.image = "";
      next.alt = "";
      next.modal = null;
      next.timeline = null;
      return next;
    }
    if (choice.kind === "timeline") {
      next.mediaKind = "timeline";
      next.image = "";
      next.alt = "";
      next.modal = null;
      next.timeline = choice.timeline;
      return next;
    }
    if (choice.kind === "modal") {
      next.mediaKind = "modal";
      next.image = "";
      next.alt = "";
      next.modal = choice.modal;
      next.timeline = null;
      return next;
    }
    next.mediaKind = "image";
    next.image = choice.src || "";
    next.alt = choice.alt || "";
    next.modal = null;
    next.timeline = null;
    return next;
  }

  const index = Number(target.index) || 0;
  const shots = Array.isArray(next.shots) ? next.shots.map((shot) => ({ ...shot })) : [];
  while (shots.length <= index) shots.push({ src: "", alt: "" });
  if (!choice) {
    shots[index] = { kind: "", src: "", alt: "" };
  } else if (choice.kind === "timeline") {
    shots[index] = { kind: "timeline", src: "", alt: "", timeline: choice.timeline, modal: null };
  } else if (choice.kind === "modal") {
    shots[index] = { kind: "modal", src: "", alt: "", modal: choice.modal, timeline: null };
  } else {
    shots[index] = {
      kind: "image",
      src: choice.src || "",
      alt: choice.alt || "",
      modal: null,
      timeline: null,
    };
  }
  next.shots = shots;
  return next;
}

function pickImageFile() {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.hidden = true;
    document.body.appendChild(input);
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve({ src: String(reader.result || ""), alt: file.name || "" });
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
    input.addEventListener("cancel", () => {
      input.remove();
      resolve(null);
    });
    input.click();
  });
}

let menuEl = null;
let menuCleanups = [];

export function closeSlideMediaMenu() {
  menuCleanups.forEach((fn) => fn());
  menuCleanups = [];
  menuEl?.remove();
  menuEl = null;
}

function placeMenu(x, y) {
  if (!menuEl) return;
  const pad = 8;
  const rect = menuEl.getBoundingClientRect();
  const left = Math.min(x, window.innerWidth - rect.width - pad);
  const top = Math.min(y, window.innerHeight - rect.height - pad);
  menuEl.style.left = `${Math.max(pad, left)}px`;
  menuEl.style.top = `${Math.max(pad, top)}px`;
}

function showMainMenu(onChoose) {
  if (!menuEl) return;
  menuEl.classList.remove("slide-media-menu--library");
  menuEl.innerHTML = `
    <button type="button" class="slide-media-menu__item" data-choice="upload">Upload an image</button>
    <button type="button" class="slide-media-menu__item" data-choice="library">Choose from my selection</button>
    <button type="button" class="slide-media-menu__item" data-choice="modal">Add a modal</button>
    <button type="button" class="slide-media-menu__item" data-choice="timeline">Add a timeline</button>
  `;
  menuEl.querySelector('[data-choice="upload"]').onclick = async () => {
    closeSlideMediaMenu();
    const file = await pickImageFile();
    if (!file?.src) return;
    onChoose({ kind: "image", src: file.src, alt: file.alt });
  };
  menuEl.querySelector('[data-choice="library"]').onclick = () => {
    void showLibrary(onChoose);
  };
  menuEl.querySelector('[data-choice="modal"]').onclick = () => {
    closeSlideMediaMenu();
    onChoose({ kind: "modal", modal: freshHugModal() });
  };
  menuEl.querySelector('[data-choice="timeline"]').onclick = () => {
    closeSlideMediaMenu();
    onChoose({ kind: "timeline", timeline: freshTimeline() });
  };
}

function libraryMatches(image, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    image.label.toLowerCase().includes(q) ||
    imageKey(image.src).includes(q) ||
    fileNameKey(image.src).includes(q)
  );
}

function paintLibraryList(onChoose, query) {
  const list = menuEl?.querySelector(".slide-media-menu__list");
  if (!list) return;
  const filtered = library.filter((image) => libraryMatches(image, query));
  if (!filtered.length) {
    list.innerHTML = `<p class="slide-media-menu__empty">${
      library.length ? "No matching screenshots." : "No saved screenshots yet."
    }</p>`;
    return;
  }
  list.innerHTML = filtered
    .map(
      (image) => `
        <button type="button" class="slide-media-menu__item slide-media-menu__shot" data-src="${esc(image.src)}">
          <img class="slide-media-menu__thumb" src="${esc(image.src)}" alt="" loading="lazy" decoding="async" />
          <span class="slide-media-menu__shot-label">${esc(image.label)}</span>
        </button>`,
    )
    .join("");
  list.querySelectorAll("[data-src]").forEach((button) => {
    const thumb = button.querySelector(".slide-media-menu__thumb");
    if (thumb) {
      thumb.addEventListener("error", () => thumb.classList.add("is-missing"));
    }
    button.onclick = () => {
      const src = button.dataset.src || "";
      const alt = button.querySelector(".slide-media-menu__shot-label")?.textContent.trim() || "";
      closeSlideMediaMenu();
      onChoose({ kind: "image", src, alt });
    };
  });
}

async function showLibrary(onChoose) {
  if (!menuEl) return;
  await refreshScreenshotLibrary();
  if (!menuEl) return;
  menuEl.classList.add("slide-media-menu--library");
  menuEl.innerHTML = `
    <button type="button" class="slide-media-menu__item slide-media-menu__back" data-choice="back">Back</button>
    <label class="slide-media-menu__search">
      <input type="search" class="slide-media-menu__search-input" placeholder="Search screenshots" autocomplete="off" aria-label="Search screenshots" />
    </label>
    <div class="slide-media-menu__list"></div>
  `;
  const input = menuEl.querySelector(".slide-media-menu__search-input");
  paintLibraryList(onChoose, "");
  input.addEventListener("input", () => paintLibraryList(onChoose, input.value.trim()));
  input.addEventListener("keydown", (event) => event.stopPropagation());
  menuEl.querySelector('[data-choice="back"]').onclick = () => showMainMenu(onChoose);
  placeMenu(
    Number.parseFloat(menuEl.style.left) || 8,
    Number.parseFloat(menuEl.style.top) || 8,
  );
  queueMicrotask(() => input.focus());
}

/**
 * @param {{ x?: number, y?: number, anchor?: HTMLElement, onChoose: (choice: object) => void }} opts
 */
export function openSlideMediaMenu({ x, y, anchor, onChoose }) {
  closeSlideMediaMenu();
  const rect = anchor?.getBoundingClientRect();
  const left = x ?? rect?.left ?? 16;
  const top = y ?? (rect ? rect.bottom + 6 : 16);
  menuEl = document.createElement("div");
  menuEl.className = "slide-media-menu";
  menuEl.setAttribute("role", "menu");
  menuEl.style.left = `${left}px`;
  menuEl.style.top = `${top}px`;
  document.body.appendChild(menuEl);
  showMainMenu(onChoose);
  placeMenu(left, top);

  const onPointer = (event) => {
    if (menuEl && !menuEl.contains(event.target)) closeSlideMediaMenu();
  };
  const onKey = (event) => {
    if (event.key === "Escape") closeSlideMediaMenu();
  };
  setTimeout(() => {
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
  }, 0);
  menuCleanups.push(() => document.removeEventListener("pointerdown", onPointer));
  menuCleanups.push(() => document.removeEventListener("keydown", onKey));
}
