/**
 * Modal compositor — glass panels or overlapping images for
 * square / landscape export (background or transparent PNG).
 */

import { mountSlideFooter } from "./components/footer.js?v=10";

export const MODAL_FORMATS = {
  square: { id: "square", w: 1080, h: 1080, label: "Square", className: "canvas--li-square" },
  landscape: {
    id: "landscape",
    w: 1200,
    h: 627,
    label: "Landscape",
    className: "canvas--li-landscape",
  },
  /** Working canvas; download crops to the modal on a transparent PNG. */
  hug: {
    id: "hug",
    w: 1400,
    h: 1400,
    label: "Hugging Screenshot",
    className: "canvas--li-square",
  },
  /** Working canvas; download crops to the timeline modal on a transparent PNG. */
  timeline: {
    id: "timeline",
    w: 1400,
    h: 1400,
    label: "Timeline",
    className: "canvas--li-square",
  },
};

/** @deprecated use MODAL_FORMATS.square — kept for older imports */
export const MODAL_FORMAT = MODAL_FORMATS.square;

/** Solid + gradient stroke accents for modal borders. */
export const MODAL_ACCENTS = {
  violet: { label: "Violet", kind: "solid" },
  blue: { label: "Blue", kind: "solid" },
  brand: { label: "Brand gradient", kind: "grad" },
  ember: { label: "Ember gradient", kind: "grad" },
  aurora: { label: "Aurora gradient", kind: "grad" },
  cool: { label: "Cool gradient", kind: "grad" },
};

export const STORAGE_KEY = "ca-modals-editor-v1";

/** Decor recipes allowed on the landscape canvas. Square keeps the full list. */
export const LANDSCAPE_DECOR_IDS = ["YT-DX-03", "YT-DX-06"];

/** Fixed Hugging Screenshot plate widths, in pixels. */
export const HUG_PANEL_WIDTHS = ["520", "600", "680", "750", "800"];

const HUG_WIDTH_LEGACY = { default: "520", wide: "600", xwide: "680" };

export function normalizeHugWidth(value) {
  const raw = HUG_WIDTH_LEGACY[value] || String(value ?? "");
  return HUG_PANEL_WIDTHS.includes(raw) ? raw : "520";
}

/**
 * Escape HTML, turn newlines into <br>, and wrap [[redacted]] spans.
 * Example: Card number: [[4532 1199 8842 4242]]
 */
export function withBreaks(text) {
  const escaped = String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  const parts = escaped.split(/(\[\[[\s\S]*?\]\])/g);
  return parts
    .map((part) => {
      const match = part.match(/^\[\[([\s\S]*?)\]\]$/);
      if (match) {
        const inner = match[1].replace(/\r\n|\r|\n/g, "<br>");
        return `<span class="ca-modal__redact" aria-label="Redacted">${inner}</span>`;
      }
      return part.replace(/\r\n|\r|\n/g, "<br>");
    })
    .join("");
}

export const TIMELINE_NODE_HEX = {
  red: "#ff2828",
  orange: "#f25835",
};

export function timelineNodeColor(value) {
  return value === "red" ? "red" : "orange";
}

export function defaultTimelineNode(color = "orange") {
  const nodeColor = timelineNodeColor(color);
  if (nodeColor === "red") {
    return {
      title: "Attack Initiated by Qilin",
      date: "12 Aug 2025",
      employeeName: "",
      ip: "",
      color: "red",
    };
  }
  return {
    title: "Employee Compromised",
    date: "19 Aug 2025",
    employeeName: "Jane Smith",
    ip: "203.0.113.42",
    color: "orange",
  };
}

export function defaultTimelineEvent() {
  return defaultTimelineNode("orange");
}

function normalizeTimelineNode(raw, fallbackColor) {
  const source = raw && typeof raw === "object" ? raw : {};
  return {
    title:
      typeof source.title === "string" && source.title.trim()
        ? source.title
        : fallbackColor === "red"
          ? "Attack Initiated by Qilin"
          : "Employee Compromised",
    date: typeof source.date === "string" ? source.date : "",
    employeeName: typeof source.employeeName === "string" ? source.employeeName : "",
    ip: typeof source.ip === "string" ? source.ip : "",
    color: timelineNodeColor(source.color || fallbackColor),
  };
}

export function normalizeTimeline(raw = {}, base = {}) {
  const title =
    typeof raw.title === "string" && raw.title.trim()
      ? raw.title
      : typeof base.title === "string" && base.title.trim()
        ? base.title
        : "Attack Timeline";
  let nodes;
  if (Array.isArray(raw.nodes) && raw.nodes.length) {
    nodes = raw.nodes
      .filter((node) => node && typeof node === "object")
      .map((node, i) => normalizeTimelineNode(node, i === 0 ? "red" : "orange"));
  } else {
    const attack = normalizeTimelineNode(
      {
        title:
          typeof raw.attackTitle === "string" && raw.attackTitle.trim()
            ? raw.attackTitle
            : base.attackTitle,
        date:
          typeof raw.attackDate === "string"
            ? raw.attackDate
            : typeof base.attackDate === "string"
              ? base.attackDate
              : "",
        color: "red",
      },
      "red",
    );
    const restSource = Array.isArray(raw.events)
      ? raw.events
      : Array.isArray(base.events)
        ? base.events
        : Array.isArray(base.nodes)
          ? base.nodes.slice(1)
          : [];
    const rest = restSource
      .filter((node) => node && typeof node === "object")
      .map((node) => normalizeTimelineNode(node, "orange"));
    nodes = [attack, ...rest];
  }
  if (!nodes.length) nodes = [defaultTimelineNode("red"), defaultTimelineNode("orange")];
  const first = nodes[0];
  return {
    title,
    nodes,
    attackTitle: first.title,
    attackDate: first.date,
    events: nodes.slice(1),
  };
}

export function defaultModalState() {
  return {
    canvasFormat: "square", // square | landscape | hug | timeline
    exportMode: "background", // background | transparent
    bg: "LI-BG-01",
    decor: "YT-DX-02",
    showFooter: true,
    contentMode: "modals", // modals | images
    modalCount: 1,
    imageCount: 1,
    images: [
      { src: "", fit: "cover", aspect: null },
      { src: "", fit: "cover", aspect: null },
    ],
    eyebrow: "EVENT",
    title: "Stop identity threats before the breach",
    subtitle: "Live demos and threat briefings with the CyberArmor team.",
    /** Optional headline above the square modal. Blank hides each line. */
    squareTitle: "",
    squareSubtitle: "",
    textPlacement: "above", // above | below | left | right
    /** Fixed plate width in px. One of HUG_PANEL_WIDTHS. */
    hugWidth: "520",
    /** Independent of overlapping modal sample — empty title shows "Message Details" placeholder. */
    hugModal: {
      title: "",
      subtitle: "",
      body: "",
      windowTitle: "",
      windowBody:
        "Ransomware Attack\nDate · 12 Aug 2025\nInitiated by · Qilin\n\nEmployee Compromise\nDate · 19 Aug 2025\nSource · Telegram\nCredential · reused password",
    },
    timeline: {
      title: "Attack Timeline",
      attackTitle: "Attack Initiated by Qilin",
      attackDate: "12 Aug 2025",
      nodes: [defaultTimelineNode("red"), defaultTimelineNode("orange")],
      events: [defaultTimelineEvent()],
    },
    modals: [
      {
        title: "Acme Holdings",
        subtitle: "Investment & Securities",
        body: "acme-holdings.example",
        windowTitle: "Attack Timeline",
        windowBody:
          "Ransomware Attack\nDate · 12 Aug 2025\nInitiated by · Qilin\n\nEmployee Compromise\nDate · 19 Aug 2025\nSource · Telegram\nCredential · reused password",
        accent: "brand",
      },
      {
        title: "Jane Smith",
        subtitle: "",
        body: "Date · Aug 19, 2025 11:53:28\nSource · Telegram",
        windowTitle: "Message Extracted",
        windowBody:
          "The Courier Guy Card\nCard number: [[4532 1199 8842 4242]]\nName on card: [[Jane Smith]]\nExpiry date: [[08/27]]\nCCV: [[847]]\nCard Issuer: Visa\nPhone number: [[+1 555 014 2891]]\nIP: [[203.0.113.42]]",
        accent: "aurora",
      },
    ],
  };
}

export function formatForState(state) {
  return MODAL_FORMATS[state.canvasFormat] ?? MODAL_FORMATS.square;
}

export function normalizeState(raw) {
  const base = defaultModalState();
  if (!raw || typeof raw !== "object") return base;

  const next = {
    ...base,
    ...raw,
    modals: Array.isArray(raw.modals)
      ? base.modals.map((m, i) => ({ ...m, ...(raw.modals[i] || {}) }))
      : base.modals,
    hugModal: {
      ...base.hugModal,
      ...(raw.hugModal && typeof raw.hugModal === "object" ? raw.hugModal : {}),
    },
    timeline: normalizeTimeline(
      raw.timeline && typeof raw.timeline === "object" ? raw.timeline : {},
      base.timeline,
    ),
    images: Array.isArray(raw.images)
      ? [0, 1].map((i) => {
          const img = raw.images[i] || {};
          const legacyFit = raw.imageFit === "contain" ? "contain" : "cover";
          const fit =
            img.fit === "contain"
              ? "contain"
              : img.fit === "cover"
                ? "cover"
                : legacyFit;
          return {
            src: typeof img.src === "string" ? img.src : "",
            fit,
            aspect:
              typeof img.aspect === "number" && img.aspect > 0
                ? img.aspect
                : null,
          };
        })
      : base.images,
  };

  // Migrate older exportMode values
  if (next.exportMode === "square") next.exportMode = "background";
  if (!["background", "transparent"].includes(next.exportMode)) {
    next.exportMode = "background";
  }
  if (!MODAL_FORMATS[next.canvasFormat]) next.canvasFormat = "square";
  if (!["modals", "images"].includes(next.contentMode)) next.contentMode = "modals";
  if (![1, 2].includes(Number(next.modalCount))) next.modalCount = 1;
  if (next.canvasFormat === "landscape" && !LANDSCAPE_DECOR_IDS.includes(next.decor)) {
    next.decor = "";
  }
  next.modalCount = Number(next.modalCount);
  next.imageCount = 1;
  next.showFooter = Boolean(next.showFooter);
  next.squareTitle = typeof next.squareTitle === "string" ? next.squareTitle : "";
  next.squareSubtitle = typeof next.squareSubtitle === "string" ? next.squareSubtitle : "";
  delete next.hugMessageSize;
  delete next.hugLabel;
  next.hugWidth = normalizeHugWidth(next.hugWidth);
  // Drop legacy sample title accidentally shared from modal 1 into hug
  if (next.hugModal.title === "Acme Holdings") next.hugModal.title = "";
  if (next.hugModal.windowTitle === "Attack Timeline") next.hugModal.windowTitle = "";

  if (
    next.canvasFormat === "square" ||
    next.canvasFormat === "hug" ||
    next.canvasFormat === "timeline"
  ) {
    // square / hug / timeline have no side text placement
    if (!["above", "below"].includes(next.textPlacement)) next.textPlacement = "above";
  } else if (!["left", "right"].includes(next.textPlacement)) {
    next.textPlacement = "left";
  }

  return next;
}


/** Persist editor settings (skip bulky data: URLs for images). */
export function serializeStateForStorage(state) {
  const copy = JSON.parse(JSON.stringify(state));
  if (Array.isArray(copy.images)) {
    copy.images = copy.images.map((img) => ({
      src:
        img?.src && !String(img.src).startsWith("data:")
          ? img.src
          : "",
      fit: img?.fit === "contain" ? "contain" : "cover",
      aspect:
        typeof img?.aspect === "number" && img.aspect > 0 ? img.aspect : null,
    }));
  }
  return copy;
}

export function loadStoredState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return normalizeState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveStoredState(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(serializeStateForStorage(state)),
    );
  } catch {
    /* quota / private mode */
  }
}

export function measureImageAspect(url) {
  return new Promise((resolve) => {
    if (!url) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve(img.naturalWidth / img.naturalHeight);
      } else {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/** Measure aspect ratios for contain-mode images missing stored aspect. */
export async function ensureImageAspects(state) {
  if (!Array.isArray(state.images)) return false;
  let changed = false;
  await Promise.all(
    state.images.map(async (img) => {
      if (!img || img.fit !== "contain" || !img.src || img.aspect) return;
      const aspect = await measureImageAspect(img.src);
      if (aspect) {
        img.aspect = aspect;
        changed = true;
      }
    }),
  );
  return changed;
}

function accentClass(accent) {
  const id = MODAL_ACCENTS[accent] ? accent : "violet";
  const kind = MODAL_ACCENTS[id].kind;
  return kind === "grad"
    ? `ca-modal--grad ca-modal--stroke-${id}`
    : `ca-modal--${id}`;
}

function modalMarkup(modal, index) {
  const titleRaw = modal.title?.trim();
  const subtitleRaw = modal.subtitle?.trim();
  const bodyRaw = modal.body?.trim();
  const windowTitleRaw = modal.windowTitle?.trim();
  const windowBodyRaw = modal.windowBody?.trim();
  const title = titleRaw ? formatModalDates(titleRaw) : "";
  const subtitle = subtitleRaw ? formatModalDates(subtitleRaw) : "";
  const body = bodyRaw ? formatModalDates(bodyRaw) : "";
  const windowTitle = windowTitleRaw ? formatModalDates(windowTitleRaw) : "";
  const windowBody = windowBodyRaw ? formatModalDates(windowBodyRaw) : "";
  const role = index === 0 ? "back" : "front";
  const hasWindow = windowTitle || windowBody;

  return `
    <article class="ca-modal ca-modal--${role} ${accentClass(modal.accent)}">
      <div class="ca-modal__header">
        ${title ? `<h2 class="ca-modal__title">${withBreaks(title)}</h2>` : ""}
        ${subtitle ? `<p class="ca-modal__subtitle">${withBreaks(subtitle)}</p>` : ""}
        ${body ? `<p class="ca-modal__body">${withBreaks(body)}</p>` : ""}
      </div>
      ${
        hasWindow
          ? `<div class="ca-modal__window">
              ${windowTitle ? `<p class="ca-modal__window-title">${withBreaks(windowTitle)}</p>` : ""}
              ${windowBody ? `<div class="ca-modal__window-body">${withBreaks(windowBody)}</div>` : ""}
            </div>`
          : ""
      }
    </article>
  `;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * Expand compact US dates/datetimes anywhere in modal copy.
 * Examples:
 *   3/31/2026, 5:36:21 AM → March 31, 2026, 5:36:21 AM
 *   3/31/2026, 5:36 AM → March 31, 2026, 5:36 AM
 *   3/31/2026 → March 31, 2026
 */
function formatModalDates(text) {
  const raw = String(text ?? "");
  if (!raw) return raw;
  return raw.replace(
    /\b(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM))?\b/gi,
    (
      _full,
      month,
      day,
      year,
      hour,
      minute,
      second,
      meridiem,
    ) => {
      const monthName = MONTH_NAMES[Number(month) - 1];
      if (!monthName) return _full;
      const datePart = `${monthName} ${Number(day)}, ${year}`;
      if (!hour || !minute || !meridiem) return datePart;
      const time =
        second != null && second !== ""
          ? `${Number(hour)}:${minute}:${second}`
          : `${Number(hour)}:${minute}`;
      return `${datePart}, ${time} ${meridiem.toUpperCase()}`;
    },
  );
}

/** @deprecated use formatModalDates */
function formatHugSubtitleDate(text) {
  return formatModalDates(String(text ?? "").trim());
}

function hugModalMarkup(modal) {
  const title = formatModalDates(modal.title?.trim() || "Message Details");
  const subtitleRaw = modal.subtitle?.trim();
  const subtitle = subtitleRaw ? formatModalDates(subtitleRaw) : "";
  const bodyRaw = modal.body?.trim();
  const body = bodyRaw ? formatModalDates(bodyRaw) : "";
  const windowTitleRaw = modal.windowTitle?.trim();
  const windowTitle = windowTitleRaw ? formatModalDates(windowTitleRaw) : "";
  const windowBodyRaw = modal.windowBody?.trim();
  const windowBody = windowBodyRaw ? formatModalDates(windowBodyRaw) : "";
  const hasWindow = windowTitle || windowBody;
  const width = normalizeHugWidth(modal.width);

  return `
    <div class="ca-modals-hug">
      <article class="ca-modal ca-modal--hug ca-modal--violet ca-modal--plate" style="--hug-panel-width:${width}px">
        <span class="ca-modal__close" aria-hidden="true">×</span>
        <div class="ca-modal__header">
          <h2 class="ca-modal__title">${withBreaks(title)}</h2>
          ${subtitle ? `<p class="ca-modal__subtitle">${withBreaks(subtitle)}</p>` : ""}
          ${body ? `<p class="ca-modal__body">${withBreaks(body)}</p>` : ""}
        </div>
        ${
          hasWindow
            ? `<div class="ca-modal__window">
                ${windowTitle ? `<p class="ca-modal__window-title">${withBreaks(windowTitle)}</p>` : ""}
                ${windowBody ? `<div class="ca-modal__window-body">${withBreaks(windowBody)}</div>` : ""}
              </div>`
            : ""
        }
      </article>
    </div>
  `;
}

/** ~10% margin around the modal (based on modal width) for hug export plate. */
function applyHugExportPadding(hugEl) {
  const modal = hugEl.querySelector(".ca-modal--hug");
  if (!modal) return;
  hugEl.style.padding = "0";
  // Force layout before measuring
  const modalW = modal.offsetWidth;
  const pad = Math.max(24, Math.round(modalW * 0.1));
  hugEl.style.padding = `${pad}px`;
}

function paintHugModal(canvas, state) {
  const format = MODAL_FORMATS.hug;
  canvas.className =
    "canvas canvas--li-square ca-modals-canvas ca-modals-canvas--hug ca-modals-canvas--transparent";
  canvas.style.width = `${format.w}px`;
  canvas.style.height = `${format.h}px`;
  canvas.style.background = "transparent";
  canvas.replaceChildren();
  delete canvas.dataset.bg;
  delete canvas.dataset.decor;
  canvas.querySelector('[data-component="SlideFooter"]')?.remove();
  canvas.classList.remove("canvas--with-footer", "slide--with-footer");

  const stage = document.createElement("div");
  stage.className = "ca-modals-hug-stage";
  stage.innerHTML = hugModalMarkup({
    ...(state.hugModal || {}),
    width: state.hugWidth,
  });
  canvas.appendChild(stage);

  const hug = stage.querySelector(".ca-modals-hug");
  if (hug) applyHugExportPadding(hug);
}

function mixHex(from, to, t) {
  const parse = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
  const a = parse(from);
  const b = parse(to);
  const mix = (i) => Math.round(a[i] + (b[i] - a[i]) * t);
  return `#${[mix(0), mix(1), mix(2)].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
}

export function timelineMarkup(timeline = {}, { editable = false } = {}) {
  const data = normalizeTimeline(timeline);
  const paint = (text) => withBreaks(editable ? String(text ?? "") : formatModalDates(text));
  const field = (tag, name, className, text, always = false) => {
    const raw = String(text ?? "");
    if (!raw.trim() && !always) return "";
    const inner = paint(raw);
    if (editable) {
      return `<${tag} class="${className}" data-timeline-field="${name}">${inner}</${tag}>`;
    }
    return `<${tag} class="${className}">${inner}</${tag}>`;
  };
  const title = field("h2", "title", "ca-timeline__title", data.title || "Attack Timeline", true);
  const last = Math.max(data.nodes.length - 1, 1);
  const firstColor = timelineNodeColor(data.nodes[0]?.color);
  const lastColor = timelineNodeColor(data.nodes[data.nodes.length - 1]?.color);
  const orangeToRed = firstColor === "orange" && lastColor === "red" && data.nodes.length > 1;
  const items = data.nodes
    .map((node, i) => {
      const color = timelineNodeColor(node.color);
      const next = data.nodes[i + 1];
      const nextColor = next ? timelineNodeColor(next.color) : color;
      const nodeHex = orangeToRed
        ? mixHex(TIMELINE_NODE_HEX.orange, TIMELINE_NODE_HEX.red, i / last)
        : TIMELINE_NODE_HEX[color];
      const nextHex = orangeToRed
        ? mixHex(TIMELINE_NODE_HEX.orange, TIMELINE_NODE_HEX.red, Math.min(i + 1, last) / last)
        : TIMELINE_NODE_HEX[nextColor];
      const titleVal = node.title?.trim() || "Event";
      const dateVal = node.date?.trim() || "";
      const nameVal = node.employeeName?.trim() || "";
      const ipVal = node.ip?.trim() || "";
      const metaBits = [
        nameVal || editable ? field("span", "employeeName", "ca-timeline__meta-item", nameVal, editable) : "",
        ipVal || editable ? field("span", "ip", "ca-timeline__meta-item", ipVal, editable) : "",
      ]
        .filter(Boolean)
        .join("");
      return `
        <li class="ca-timeline__item ca-timeline__item--${color}" data-timeline-node data-node-color="${color}" style="--timeline-node:${nodeHex};--timeline-next:${nextHex}">
          <div class="ca-timeline__rail" aria-hidden="true">
            <span class="ca-timeline__dot"></span>
            <span class="ca-timeline__stem"></span>
          </div>
          <div class="ca-timeline__body">
            ${field("p", "nodeTitle", "ca-timeline__event-title", titleVal, true)}
            ${field("p", "date", "ca-timeline__date", dateVal, editable)}
            ${metaBits ? `<p class="ca-timeline__meta">${metaBits}</p>` : ""}
          </div>
        </li>
      `;
    })
    .join("");

  return `
    <div class="ca-modals-hug ca-modals-hug--timeline">
      <article class="ca-modal ca-modal--hug ca-modal--violet ca-modal--timeline">
        <span class="ca-modal__close" aria-hidden="true">×</span>
        <div class="ca-timeline">
          ${title}
          <ol class="ca-timeline__list">${items}</ol>
        </div>
      </article>
    </div>
  `;
}

function paintTimeline(canvas, state) {
  const format = MODAL_FORMATS.timeline;
  canvas.className =
    "canvas canvas--li-square ca-modals-canvas ca-modals-canvas--hug ca-modals-canvas--timeline ca-modals-canvas--transparent";
  canvas.style.width = `${format.w}px`;
  canvas.style.height = `${format.h}px`;
  canvas.style.background = "transparent";
  canvas.replaceChildren();
  delete canvas.dataset.bg;
  delete canvas.dataset.decor;
  canvas.querySelector('[data-component="SlideFooter"]')?.remove();
  canvas.classList.remove("canvas--with-footer", "slide--with-footer");

  const stage = document.createElement("div");
  stage.className = "ca-modals-hug-stage";
  stage.innerHTML = timelineMarkup(state.timeline || {});
  canvas.appendChild(stage);

  const hug = stage.querySelector(".ca-modals-hug");
  if (hug) applyHugExportPadding(hug);
}

function squareOverlayMarkup(state) {
  const titleRaw = state.squareTitle?.trim();
  const subtitleRaw = state.squareSubtitle?.trim();
  const title = titleRaw ? formatModalDates(titleRaw) : "";
  const subtitle = subtitleRaw ? formatModalDates(subtitleRaw) : "";
  if (!title && !subtitle) return "";

  return `
    <div class="ca-modals-copy ca-modals-copy--square">
      ${title ? `<h2 class="type-h2 ca-modals-copy__title">${withBreaks(title)}</h2>` : ""}
      ${subtitle ? `<p class="type-h4 ca-modals-copy__subtitle">${withBreaks(subtitle)}</p>` : ""}
    </div>
  `;
}

function textBlockMarkup(state) {
  if (state.canvasFormat === "square") return squareOverlayMarkup(state);
  const eyebrowRaw = state.eyebrow?.trim();
  const titleRaw = state.title?.trim();
  const subtitleRaw = state.subtitle?.trim();
  const eyebrow = eyebrowRaw ? formatModalDates(eyebrowRaw) : "";
  const title = titleRaw ? formatModalDates(titleRaw) : "";
  const subtitle = subtitleRaw ? formatModalDates(subtitleRaw) : "";
  if (!eyebrow && !title && !subtitle) return "";

  return `
    <div class="ca-modals-copy">
      ${eyebrow ? `<p class="type-label ca-modals-copy__eyebrow">${withBreaks(eyebrow)}</p>` : ""}
      ${title ? `<h2 class="type-h2 ca-modals-copy__title">${withBreaks(title)}</h2>` : ""}
      ${subtitle ? `<p class="type-h4 ca-modals-copy__subtitle">${withBreaks(subtitle)}</p>` : ""}
    </div>
  `;
}

const IMAGE_RATIO_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4H5v3"/><path d="M16 4h3v3"/><path d="M19 16v3h-3"/><path d="M5 16v3h3"/><rect x="8" y="8" width="8" height="8" rx="1"/></svg>`;
const IMAGE_CLEAR_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M7 7l1 13h8l1-13"/></svg>`;

function imageElement(img, role, extraClass = "") {
  const fitContain = img?.fit === "contain";
  const fitClass = fitContain
    ? "ca-modals-images__img--contain"
    : "ca-modals-images__img--cover";
  const aspect = fitContain && img?.aspect ? img.aspect : null;
  const ratioClass = aspect ? " ca-modals-images__img--ratio" : "";
  const aspectStyle = aspect ? ` style="--ca-modals-img-aspect:${aspect}"` : "";
  const extra = extraClass ? ` ${extraClass}` : "";
  const src = img?.src?.trim();
  if (src) {
    const ratioOn = fitContain ? " is-on" : "";
    return `
      <div class="ca-modals-images__frame ca-modals-images__img ca-modals-images__img--${role} ${fitClass}${ratioClass}${extra}"${aspectStyle}>
        <img class="ca-modals-images__photo" src="${src}" alt="" />
        <div class="ca-modals-images__tools">
          <button type="button" class="ca-modals-images__tool${ratioOn}" data-modals-image-ratio aria-pressed="${fitContain ? "true" : "false"}" aria-label="Keep original image ratio">${IMAGE_RATIO_ICON}</button>
          <button type="button" class="ca-modals-images__tool" data-modals-image-clear aria-label="Clear image">${IMAGE_CLEAR_ICON}</button>
        </div>
      </div>
    `;
  }
  return `<button type="button" class="ca-modals-images__img ca-modals-images__img--${role} ${fitClass}${ratioClass}${extra} ca-modals-images__img--empty" data-modals-image-pick="0"${aspectStyle}>Add image</button>`;
}

function imagesMarkup(state) {
  const img = (state.images || [])[0];
  return `
    <div class="ca-modals-images ca-modals-images--n1">
      ${imageElement(img, "back")}
    </div>
  `;
}

function visualMarkup(state) {
  if (state.contentMode === "images") return imagesMarkup(state);

  const count = state.modalCount === 1 ? 1 : 2;
  const list = state.modals.slice(0, count);
  return `
    <div class="ca-modals-stage ca-modals-stage--n${count}">
      ${list.map((m, i) => modalMarkup(m, i)).join("")}
    </div>
  `;
}

function placementClass(state) {
  if (state.canvasFormat === "square") return "ca-modals-compose--square";
  const place = state.textPlacement || "above";
  return `ca-modals-compose--${state.canvasFormat} ca-modals-compose--${place}`;
}

/**
 * Paint composition into a canvas element.
 * @param {HTMLElement} canvas
 * @param {ReturnType<typeof defaultModalState>} state
 * @param {{
 *   renderBackground?: (layers: HTMLElement, bgId: string) => void,
 *   renderDecor?: (canvas: HTMLElement, decorId: string) => void,
 * }} [deps]
 */
export function paintModals(canvas, state, deps = {}) {
  if (state.canvasFormat === "hug") {
    paintHugModal(canvas, state);
    return;
  }
  if (state.canvasFormat === "timeline") {
    paintTimeline(canvas, state, deps);
    return;
  }

  const format = formatForState(state);
  const exportTransparent = state.exportMode === "transparent";
  const withFooter = Boolean(state.showFooter) && !exportTransparent;

  canvas.className = [
    "canvas",
    format.className,
    "ca-modals-canvas",
    exportTransparent ? "ca-modals-canvas--transparent" : "",
    withFooter ? "canvas--with-footer slide--with-footer" : "",
  ]
    .filter(Boolean)
    .join(" ");
  canvas.style.width = `${format.w}px`;
  canvas.style.height = `${format.h}px`;
  canvas.replaceChildren();

  if (!exportTransparent && deps.renderBackground) {
    canvas.dataset.bg = state.bg;
    const layers = document.createElement("div");
    layers.className = "slide-layers";
    canvas.appendChild(layers);
    deps.renderBackground(layers, state.bg);
  } else {
    delete canvas.dataset.bg;
  }

  const compose = document.createElement("div");
  const copy = textBlockMarkup(state);
  const visual = visualMarkup(state);
  const hasCopy = Boolean(copy);
  compose.className = [
    "ca-modals-compose",
    placementClass(state),
    hasCopy ? "ca-modals-compose--has-copy" : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (state.canvasFormat === "square") {
    compose.innerHTML = `<div class="ca-modals-compose__visual">${copy}${visual}</div>`;
  } else if (!copy) {
    compose.innerHTML = `<div class="ca-modals-compose__visual">${visual}</div>`;
  } else if (
    state.textPlacement === "below" ||
    state.textPlacement === "right"
  ) {
    compose.innerHTML = `
      <div class="ca-modals-compose__visual">${visual}</div>
      ${copy}
    `;
  } else {
    compose.innerHTML = `
      ${copy}
      <div class="ca-modals-compose__visual">${visual}</div>
    `;
  }
  canvas.appendChild(compose);

  const decorId =
    state.canvasFormat === "square" ||
    (state.canvasFormat === "landscape" && !LANDSCAPE_DECOR_IDS.includes(state.decor))
      ? ""
      : state.decor;
  if (decorId && deps.renderDecor) {
    deps.renderDecor(canvas, decorId);
  } else {
    delete canvas.dataset.decor;
  }

  canvas.querySelector('[data-component="SlideFooter"]')?.remove();
  if (withFooter) {
    mountSlideFooter(canvas);
  } else {
    canvas.classList.remove("canvas--with-footer", "slide--with-footer");
  }
}
