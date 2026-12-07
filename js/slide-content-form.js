/**
 * Structured content form for draft slide editing.
 * Layout-aware fields → content JSON (Modal Maker / LinkedIn style).
 */

import {
  applyMediaChoice,
  mediaTriggerLabel,
  MODAL_BODY_SIZES,
  MODAL_SPACES,
  normalizeModalBodySize,
  normalizeModalSpace,
  openSlideMediaMenu,
  slideMediaKind,
} from "./slide-media.js?v=14";
import {
  defaultTimelineNode,
  normalizeTimeline,
} from "./modals.js?v=35";

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function field(name, label, value, { type = "text", rows = 3 } = {}) {
  const id = `deck-field-${name}`;
  if (type === "textarea") {
    return `
      <label class="deck-form__field">
        <span class="deck-form__label">${esc(label)}</span>
        <textarea class="deck-form__input" id="${id}" name="${esc(name)}" rows="${rows}">${esc(value)}</textarea>
      </label>
    `;
  }
  return `
    <label class="deck-form__field">
      <span class="deck-form__label">${esc(label)}</span>
      <input class="deck-form__input" id="${id}" name="${esc(name)}" type="${esc(type)}" value="${esc(value)}" />
    </label>
  `;
}

function severitySelect(name, value) {
  const v = String(value ?? "").toLowerCase();
  return `
    <select class="deck-form__input" name="${esc(name)}">
      <option value="" ${v !== "high" && v !== "medium" ? "selected" : ""}>None</option>
      <option value="medium" ${v === "medium" ? "selected" : ""}>Medium</option>
      <option value="high" ${v === "high" ? "selected" : ""}>High</option>
    </select>
  `;
}

function orbitHighlightValue(c, merged) {
  const raw = c.highlightPhase ?? c.strokePhase;
  if (
    raw === "none" ||
    raw === "off" ||
    (c.phaseHighlight === false && (raw == null || raw === ""))
  ) {
    return "none";
  }
  const reveal = c.revealThroughPhase ?? c.revealThrough;
  if (merged) {
    if (
      ["prep", "preparation", "collection", "prep-collection", "early", 0, 1, "0", "1"].includes(
        raw,
      )
    ) {
      return "prep-collection";
    }
    if (
      [
        "breach",
        "post-breach",
        "publication",
        "breach-post",
        "late",
        2,
        3,
        "2",
        "3",
      ].includes(raw)
    ) {
      return "breach-post";
    }
    if (reveal === "none" || reveal === "all") return "none";
    if (reveal === "prep" || reveal === "preparation" || reveal === "collection") {
      return "prep-collection";
    }
    return "breach-post";
  }
  if (raw === "prep-collection" || raw === "prep" || raw === "preparation" || raw === 0 || raw === "0") {
    return "prep";
  }
  if (raw === "collection" || raw === 1 || raw === "1") return "collection";
  if (raw === "breach-post" || raw === "breach" || raw === 2 || raw === "2") return "breach";
  if (raw === "post-breach" || raw === "publication" || raw === 3 || raw === "3") {
    return "post-breach";
  }
  if (reveal === "none" || reveal === "all") return "none";
  if (reveal === "prep" || reveal === "preparation") return "prep";
  if (reveal === "collection") return "collection";
  if (reveal === "breach") return "breach";
  if (reveal === "post-breach" || reveal === "publication") return "post-breach";
  return "none";
}

function choiceField(name, label, value, options) {
  const opts = options
    .map(([id, text]) => `<option value="${esc(id)}" ${value === id ? "selected" : ""}>${esc(text)}</option>`)
    .join("");
  return `
    <label class="deck-form__field">
      <span class="deck-form__label">${esc(label)}</span>
      <select class="deck-form__input" name="${esc(name)}">${opts}</select>
    </label>
  `;
}

function modalFields(prefix, modal = {}) {
  const space = normalizeModalSpace(modal);
  const bodySize = normalizeModalBodySize(modal);
  return [
    choiceField(`${prefix}space`, "Modal size", space, MODAL_SPACES),
    choiceField(`${prefix}body-size`, "Body text size", bodySize, MODAL_BODY_SIZES),
    field(`${prefix}title`, "Modal title", modal.title ?? ""),
    field(`${prefix}subtitle`, "Modal subtitle", modal.subtitle ?? ""),
    field(`${prefix}body`, "Modal body", modal.body ?? "", { type: "textarea", rows: 2 }),
    field(`${prefix}window-title`, "Window title", modal.windowTitle ?? ""),
    field(`${prefix}window-body`, "Window text", modal.windowBody ?? "", { type: "textarea", rows: 5 }),
    `<p class="deck-form__note">Wrap sensitive text in [[like this]] to blur it.</p>`,
  ].join("");
}

const TIMELINE_NODE_MAX = 8;

function timelineFields(prefix, timeline = {}, { slot = "image", shotIndex = 0 } = {}) {
  const data = normalizeTimeline(timeline);
  const nodes = data.nodes
    .map((node, i) => {
      const color = node.color === "red" ? "red" : "orange";
      return `
        <div class="deck-form__card">
          <div class="deck-form__row">
            <span class="deck-form__label">Node ${i + 1}</span>
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-timeline-node" data-index="${i}" data-media-slot="${esc(slot)}" data-shot-index="${shotIndex}" ${data.nodes.length <= 1 ? "disabled" : ""} aria-label="Remove node">✕</button>
          </div>
          <fieldset class="deck-form__field deck-form__radios">
            <legend class="deck-form__label">Node color</legend>
            <label class="deck-form__radio">
              <input type="radio" name="${esc(prefix)}node-${i}-color" value="orange" ${color === "orange" ? "checked" : ""} />
              Orange
            </label>
            <label class="deck-form__radio">
              <input type="radio" name="${esc(prefix)}node-${i}-color" value="red" ${color === "red" ? "checked" : ""} />
              Red
            </label>
          </fieldset>
          ${field(`${prefix}node-${i}-title`, "Title", node.title ?? "")}
          ${field(`${prefix}node-${i}-date`, "Date", node.date ?? "")}
          ${field(`${prefix}node-${i}-employee`, "Employee name", node.employeeName ?? "")}
          ${field(`${prefix}node-${i}-ip`, "IP address", node.ip ?? "")}
        </div>
      `;
    })
    .join("");
  return `
    ${field(`${prefix}title`, "Timeline title", data.title ?? "")}
    <div class="deck-form__list-head">
      <h3 class="deck-form__list-title">Timeline nodes</h3>
      <button type="button" class="deck-form__btn" data-action="add-timeline-node" data-media-slot="${esc(slot)}" data-shot-index="${shotIndex}" ${data.nodes.length >= TIMELINE_NODE_MAX ? "disabled" : ""}>Add node</button>
    </div>
    <div class="deck-form__list" data-list="timeline-nodes">
      ${nodes}
    </div>
    <p class="deck-form__note">Wrap sensitive text in [[like this]] to blur it.</p>
  `;
}

function mediaControl(slot, label, record, index = null) {
  const kind = slideMediaKind(
    slot === "image"
      ? { mediaKind: record.mediaKind, image: record.image, modal: record.modal, timeline: record.timeline }
      : record,
  );
  const indexAttr = index == null ? "" : ` data-shot-index="${index}"`;
  const extras =
    kind === "modal"
      ? modalFields(slot === "image" ? "modal-" : `shot-modal-${index}-`, record.modal || {})
      : kind === "timeline"
        ? timelineFields(slot === "image" ? "timeline-" : `shot-timeline-${index}-`, record.timeline || {}, {
            slot,
            shotIndex: index ?? 0,
          })
        : "";
  return `
    <div class="deck-media-field" data-media-field="${esc(slot)}"${indexAttr}>
      <span class="deck-form__label">${esc(label)}</span>
      <button type="button" class="deck-form__input deck-media-field__trigger">${esc(mediaTriggerLabel(slot === "image" ? { mediaKind: record.mediaKind, image: record.image, modal: record.modal, timeline: record.timeline } : record))}</button>
    </div>
    ${extras}
  `;
}

function listHeader(title, addLabel, addAction, { disabled = false } = {}) {
  return `
    <div class="deck-form__list-head">
      <h3 class="deck-form__list-title">${esc(title)}</h3>
      <button type="button" class="deck-form__btn" data-action="${esc(addAction)}" ${disabled ? "disabled" : ""}>${esc(addLabel)}</button>
    </div>
  `;
}

const STEP_BOX_MAX = 6;

const STEP_ICONS = [
  ["ph-eye", "Eye"],
  ["ph-magnifying-glass", "Search"],
  ["ph-graph", "Graph"],
  ["ph-chart-line", "Chart"],
  ["ph-shield-check", "Shield check"],
  ["ph-shield", "Shield"],
  ["ph-lock", "Lock"],
  ["ph-key", "Key"],
  ["ph-fingerprint", "Fingerprint"],
  ["ph-warning", "Warning"],
  ["ph-bug", "Bug"],
  ["ph-target", "Target"],
  ["ph-lightning", "Lightning"],
  ["ph-download-simple", "Download"],
  ["ph-circles-three-plus", "Network"],
  ["ph-ranking", "Ranking"],
  ["ph-check-circle", "Check"],
  ["ph-users", "People"],
  ["ph-globe", "Globe"],
  ["ph-database", "Database"],
  ["ph-clock", "Clock"],
  ["ph-bell", "Bell"],
  ["ph-envelope", "Mail"],
  ["ph-chat-circle", "Chat"],
  ["ph-file-text", "File"],
  ["ph-link", "Link"],
  ["ph-flag", "Flag"],
  ["ph-gear", "Settings"],
  ["ph-arrows-clockwise", "Refresh"],
  ["ph-list-checks", "Checklist"],
  ["ph-funnel", "Filter"],
  ["ph-broadcast", "Broadcast"],
  ["ph-buildings", "Buildings"],
  ["ph-cpu", "Processor"],
  ["ph-path", "Path"],
  ["ph-sparkle", "Spark"],
];

function fallbackStepIcon(index, count) {
  const defaults =
    count <= 3
      ? ["ph-eye", "ph-graph", "ph-shield-check"]
      : ["ph-download-simple", "ph-circles-three-plus", "ph-ranking", "ph-lightning"];
  return defaults[index] || "";
}

function iconPicker(name, current) {
  const raw = String(current ?? "");
  const selected = /^ph-[a-z0-9-]+$/.test(raw) ? raw : "";
  const choices = STEP_ICONS.some(([id]) => id === selected)
    ? STEP_ICONS
    : selected
      ? [[selected, selected], ...STEP_ICONS]
      : STEP_ICONS;
  const buttons = [
    `<label class="deck-form__icon deck-form__icon--none" title="No icon">
      <input type="radio" name="${esc(name)}" value="" ${selected ? "" : "checked"} />
      None
    </label>`,
    ...choices.map(
      ([id, label]) => `<label class="deck-form__icon" title="${esc(label)}">
        <input type="radio" name="${esc(name)}" value="${esc(id)}" ${selected === id ? "checked" : ""} />
        <i class="ph-light ${esc(id)}" aria-hidden="true"></i>
      </label>`,
    ),
  ];
  return `
    <div class="deck-form__field">
      <span class="deck-form__label">Icon</span>
      <div class="deck-form__icons" role="radiogroup" aria-label="Icon">${buttons.join("")}</div>
    </div>
  `;
}

function buildFormHtml(layout, content) {
  const c = content || {};
  const bits = [];

  bits.push(`<p class="deck-form__layout">${esc(layout)}</p>`);

  if (layout === "LY-01") {
    bits.push(field("headline", "Headline", c.headline ?? ""));
    bits.push(field("accent", "Accent phrase", c.accent ?? ""));
    bits.push(field("subtitle", "Subtitle", c.subtitle ?? "", { type: "textarea", rows: 2 }));
    return bits.join("");
  }

  if (layout === "LY-05") {
    const size = ["sm", "md", "lg", "xl"].includes(c.textSize) ? c.textSize : "md";
    bits.push(field("text", "Quote", c.text ?? "", { type: "textarea", rows: 4 }));
    bits.push(field("accent", "Accent phrase", c.accent ?? ""));
    bits.push(field("author", "Author (optional)", c.author ?? ""));
    const panelOn = !(c.panel === false || c.panel === "off");
    bits.push(`
      <label class="deck-form__field">
        <span class="deck-form__label">Text size</span>
        <select class="deck-form__input" name="textSize">
          <option value="sm" ${size === "sm" ? "selected" : ""}>Small — 32px</option>
          <option value="md" ${size === "md" ? "selected" : ""}>Medium — 40px</option>
          <option value="lg" ${size === "lg" ? "selected" : ""}>Large — 56px</option>
          <option value="xl" ${size === "xl" ? "selected" : ""}>Extra large — 72px</option>
        </select>
      </label>
    `);
    bits.push(`
      <label class="deck-form__field">
        <span class="deck-form__label">Background and border</span>
        <select class="deck-form__input" name="panel">
          <option value="on" ${panelOn ? "selected" : ""}>On</option>
          <option value="off" ${panelOn ? "" : "selected"}>Off</option>
        </select>
      </label>
    `);
    return bits.join("");
  }

  if (layout === "LY-04") {
    bits.push(field("number", "Number", c.number ?? ""));
    bits.push(field("sectionTitle", "Section title", c.sectionTitle ?? ""));
    bits.push(field("subtitle", "Subtitle", c.subtitle ?? "", { type: "textarea", rows: 2 }));
    return bits.join("");
  }

  if (layout === "LY-13" || layout === "LY-14") {
    const size = ["sm", "md", "lg"].includes(c.textSize) ? c.textSize : "md";
    bits.push(`
      <label class="deck-form__field">
        <span class="deck-form__label">Text size</span>
        <select class="deck-form__input" name="textSize">
          <option value="sm" ${size === "sm" ? "selected" : ""}>Small — 56px</option>
          <option value="md" ${size === "md" ? "selected" : ""}>Medium — 72px</option>
          <option value="lg" ${size === "lg" ? "selected" : ""}>Large — 90px</option>
        </select>
      </label>
    `);
    bits.push(field("question", "Line", c.question ?? c.title ?? "", { type: "textarea", rows: 3 }));
    bits.push(`<p class="deck-form__note">Size applies to the whole line. Wrap orange words in [[double brackets]] and white words in {{curly brackets}}. Words you leave unmarked stay orange.</p>`);
    if (layout === "LY-14") {
      bits.push(field("subtitle", "Sub-line", c.subtitle ?? "", { type: "textarea", rows: 2 }));
    }
    return bits.join("");
  }

  if (layout === "LY-25") {
    const hub = c.hub === true || c.hub === "true";
    const counts = (Array.isArray(c.symbols) ? c.symbols : [])
      .map((symbol) => (typeof symbol === "number" ? symbol : symbol?.count))
      .filter((count) => count != null);
    bits.push(field("text", "Center text", c.text ?? "", { type: "textarea", rows: 3 }));
    bits.push(`
      <label class="deck-form__field">
        <span class="deck-form__label">Hub with lines</span>
        <select class="deck-form__input" name="hub">
          <option value="no" ${hub ? "" : "selected"}>No — show center text</option>
          <option value="yes" ${hub ? "selected" : ""}>Yes — draw lines to hub</option>
        </select>
      </label>
    `);
    bits.push(field("hubLabel", "Hub label", c.hubLabel ?? "PreBreach Intelligence"));
    bits.push(field("symbolCounts", "Circles per symbol (comma-separated)", counts.join(", ")));
    bits.push(`<p class="deck-form__note">Up to 6 symbols, 1–40 circles each. Leave blank for the default set.</p>`);
    bits.push(`<p class="deck-form__note">In the center text or hub label, wrap orange words in [[double brackets]] for orange text on a 50% black background, and white words in {{curly brackets}}. Unmarked center text stays orange. Unmarked hub text stays white.</p>`);
    return bits.join("");
  }

  if (layout === "LY-26") {
    bits.push(field("title", "Title", c.title ?? ""));
    bits.push(field("subtitle", "Subtitle", c.subtitle ?? "", { type: "textarea", rows: 2 }));
    bits.push(field("text", "Body", c.text ?? "", { type: "textarea", rows: 4 }));
    bits.push(field("note", "Footer note", c.note ?? "", { type: "textarea", rows: 2 }));
    bits.push(
      `<p class="deck-form__note">Table columns and rows are preserved from the slide JSON (edit there or via Save/disk for structural changes).</p>`,
    );
    return bits.join("");
  }

  if (layout === "LY-06" || layout === "LY-07") {
    const side =
      c.imageSide === "left" || c.imageSide === "right"
        ? c.imageSide
        : layout === "LY-07"
          ? "left"
          : "right";
    const maxShots = layout === "LY-07" ? 4 : 2;
    const parsedCount = Number(c.shotCount);
    const visibleCount =
      Number.isInteger(parsedCount) && parsedCount >= 1 && parsedCount <= maxShots ? parsedCount : 2;
    const count = String(visibleCount);
    bits.push(`
      <fieldset class="deck-form__field deck-form__radios">
        <legend class="deck-form__label">Images</legend>
        <label class="deck-form__radio">
          <input type="radio" name="imageSide" value="left" ${side === "left" ? "checked" : ""} />
          Left
        </label>
        <label class="deck-form__radio">
          <input type="radio" name="imageSide" value="right" ${side === "right" ? "checked" : ""} />
          Right
        </label>
      </fieldset>
    `);
    bits.push(`
      <fieldset class="deck-form__field deck-form__radios">
        <legend class="deck-form__label">Count</legend>
        ${Array.from({ length: maxShots }, (_, i) => {
          const n = String(i + 1);
          return `<label class="deck-form__radio">
          <input type="radio" name="shotCount" value="${n}" ${count === n ? "checked" : ""} />
          ${n}
        </label>`;
        }).join("")}
      </fieldset>
    `);
    const shots = Array.isArray(c.shots) ? c.shots : [];
    for (let i = 0; i < visibleCount; i += 1) {
      const label =
        visibleCount === 1
          ? "Image"
          : visibleCount === 2
            ? i === 0
              ? "Top image"
              : "Bottom image"
            : `Image ${i + 1}`;
      bits.push(mediaControl("shot", label, shots[i] || {}, i));
    }
    bits.push(`<p class="deck-form__note">Upload an image, choose a saved screenshot, or add a hugging-screenshot modal. The same choices are on the image itself.</p>`);
  }

  if (layout === "LY-15") {
    const side = c.imageSide === "left" ? "left" : "right";
    bits.push(`
      <fieldset class="deck-form__field deck-form__radios">
        <legend class="deck-form__label">Image</legend>
        <label class="deck-form__radio">
          <input type="radio" name="imageSide" value="left" ${side === "left" ? "checked" : ""} />
          Left
        </label>
        <label class="deck-form__radio">
          <input type="radio" name="imageSide" value="right" ${side === "right" ? "checked" : ""} />
          Right
        </label>
      </fieldset>
    `);
    bits.push(mediaControl("image", "Image", c));
    bits.push(`<p class="deck-form__note">Upload an image, choose a saved screenshot, or add a hugging-screenshot modal. The same choices are on the image itself.</p>`);
  }

  if (layout === "LY-16" || layout === "LY-17") {
    bits.push(mediaControl("image", "Image", c));
    bits.push(`<p class="deck-form__note">Upload an image, choose a saved screenshot, or add a hugging-screenshot modal. The same choices are on the image itself.</p>`);
  }

  const hideSplitCopy = layout === "LY-07" && Number(c.shotCount) >= 3;
  if (!hideSplitCopy) {
    bits.push(field("title", "Title", c.title ?? ""));
    bits.push(field("subtitle", "Subtitle", c.subtitle ?? "", { type: "textarea", rows: 2 }));
  }

  if (layout === "LY-08") {
    bits.push(field("text", "Body", c.text ?? "", { type: "textarea", rows: 3 }));
    const bullets = Array.isArray(c.bullets) ? c.bullets : [];
    bits.push(listHeader("Bullets", "Add bullet", "add-bullet"));
    bits.push(`<div class="deck-form__list" data-list="bullets">`);
    bullets.forEach((bullet, i) => {
      bits.push(`
        <div class="deck-form__row" data-index="${i}">
          <input class="deck-form__input" name="bullet-${i}" value="${esc(bullet)}" placeholder="Bullet text" />
          <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-bullet" data-index="${i}" aria-label="Remove">✕</button>
        </div>
      `);
    });
    bits.push(`</div>`);
    return bits.join("");
  }

  if (layout === "LY-02") {
    const people = Array.isArray(c.people) ? c.people : [];
    bits.push(listHeader("People", "Add person", "add-person"));
    bits.push(`<div class="deck-form__list" data-list="people">`);
    people.forEach((person, i) => {
      bits.push(`
        <div class="deck-form__card" data-index="${i}">
          <div class="deck-form__row">
            <input class="deck-form__input" name="person-name-${i}" value="${esc(person.name ?? "")}" placeholder="Name" />
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-person" data-index="${i}" aria-label="Remove">✕</button>
          </div>
          <input class="deck-form__input" name="person-role-${i}" value="${esc(person.role ?? "")}" placeholder="Role" />
        </div>
      `);
    });
    bits.push(`</div>`);
    return bits.join("");
  }

  if (layout === "LY-09" || layout === "LY-10") {
    const steps = Array.isArray(c.steps) ? c.steps : [];
    bits.push(listHeader("Boxes", "Add box", "add-step", { disabled: steps.length >= STEP_BOX_MAX }));
    bits.push(`<div class="deck-form__list" data-list="steps">`);
    steps.forEach((step, i) => {
      const icon = step.icon == null ? fallbackStepIcon(i, steps.length) : step.icon;
      bits.push(`
        <div class="deck-form__card" data-index="${i}">
          <div class="deck-form__row">
            <input class="deck-form__input" name="step-title-${i}" value="${esc(step.title ?? "")}" placeholder="Box title" />
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-step" data-index="${i}" aria-label="Remove box">✕</button>
          </div>
          <textarea class="deck-form__input" name="step-desc-${i}" rows="2" placeholder="Description">${esc(step.description ?? "")}</textarea>
          ${iconPicker(`step-icon-${i}`, icon)}
        </div>
      `);
    });
    bits.push(`</div>`);
    return bits.join("");
  }

  if (layout === "LY-18" || layout === "LY-19" || layout === "LY-20") {
    const steps = Array.isArray(c.steps) ? c.steps : [];
    const max = 8;
    bits.push(listHeader("Steps", "Add step", "add-step", { disabled: steps.length >= max }));
    bits.push(`<input type="hidden" name="steps-max" value="${max}" />`);
    bits.push(`<div class="deck-form__list" data-list="steps">`);
    steps.forEach((step, i) => {
      bits.push(`
        <div class="deck-form__card" data-index="${i}">
          <div class="deck-form__row">
            <input class="deck-form__input" name="step-title-${i}" value="${esc(step.title ?? "")}" placeholder="Step title" />
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-step" data-index="${i}" aria-label="Remove">✕</button>
          </div>
          <textarea class="deck-form__input" name="step-desc-${i}" rows="2" placeholder="Description">${esc(step.description ?? "")}</textarea>
        </div>
      `);
    });
    bits.push(`</div>`);
    return bits.join("");
  }

  if (layout === "LY-11") {
    const metric = c.metric ?? {};
    bits.push(field("metric-value", "Metric value", metric.value ?? ""));
    bits.push(field("metric-text", "Metric text", metric.text ?? "", { type: "textarea", rows: 2 }));
    bits.push(field("metric-source", "Source", metric.source ?? ""));
    bits.push(field("metric-source-url", "Source link", metric.sourceUrl ?? ""));
    return bits.join("");
  }

  if (layout === "LY-12") {
    const metrics = Array.isArray(c.metrics) ? c.metrics : [];
    bits.push(listHeader("Metrics", "Add metric", "add-metric"));
    bits.push(`<div class="deck-form__list" data-list="metrics">`);
    metrics.forEach((metric, i) => {
      bits.push(`
        <div class="deck-form__card" data-index="${i}">
          <div class="deck-form__row">
            <input class="deck-form__input" name="metric-value-${i}" value="${esc(metric.value ?? "")}" placeholder="Value" />
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="move-metric-up" data-index="${i}" aria-label="Move up" ${i === 0 ? "disabled" : ""}>↑</button>
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="move-metric-down" data-index="${i}" aria-label="Move down" ${i === metrics.length - 1 ? "disabled" : ""}>↓</button>
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-metric" data-index="${i}" aria-label="Remove">✕</button>
          </div>
          <textarea class="deck-form__input" name="metric-text-${i}" rows="2" placeholder="Text">${esc(metric.text ?? "")}</textarea>
          <input class="deck-form__input" name="metric-source-${i}" value="${esc(metric.source ?? "")}" placeholder="Source" />
          <input class="deck-form__input" name="metric-source-url-${i}" value="${esc(metric.sourceUrl ?? "")}" placeholder="Source link (https://…)" />
        </div>
      `);
    });
    bits.push(`</div>`);
    return bits.join("");
  }

  if (layout === "LY-21") {
    const items = Array.isArray(c.items) ? c.items : [];
    bits.push(listHeader("Data types", "Add item", "add-chip"));
    bits.push(`<div class="deck-form__list" data-list="chips">`);
    items.forEach((item, i) => {
      const label = typeof item === "string" ? item : item.label ?? item.title ?? "";
      const description =
        typeof item === "string" ? "" : item.description ?? item.text ?? "";
      bits.push(`
        <div class="deck-form__card" data-index="${i}">
          <div class="deck-form__row">
            <input class="deck-form__input" name="chip-label-${i}" value="${esc(label)}" placeholder="Type label" />
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-chip" data-index="${i}" aria-label="Remove">✕</button>
          </div>
          <textarea class="deck-form__input" name="chip-desc-${i}" rows="2" placeholder="Description (shown on click)">${esc(description)}</textarea>
        </div>
      `);
    });
    bits.push(`</div>`);
    return bits.join("");
  }

  if (layout === "LY-22") {
    const items = Array.isArray(c.items) ? c.items : [];
    bits.push(field("hint", "Hint", c.hint ?? ""));
    bits.push(listHeader("Demo URLs", "Add URL", "add-url"));
    bits.push(`<div class="deck-form__list" data-list="urls">`);
    items.forEach((item, i) => {
      const url = typeof item === "string" ? item : item.url ?? "";
      const severity = typeof item === "string" ? "" : item.severity ?? "";
      bits.push(`
        <div class="deck-form__card" data-index="${i}">
          <div class="deck-form__row">
            <input class="deck-form__input" name="url-${i}" value="${esc(url)}" placeholder="https://…" />
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-url" data-index="${i}" aria-label="Remove">✕</button>
          </div>
          <label class="deck-form__field deck-form__field--inline">
            <span class="deck-form__label">Severity</span>
            ${severitySelect(`severity-${i}`, severity)}
          </label>
        </div>
      `);
    });
    bits.push(`</div>`);
    bits.push(`<p class="deck-form__note">Up to 40 URLs. High = orange, Medium = deep yellow.</p>`);
    return bits.join("");
  }

  if (layout === "LY-23") {
    const sources = Array.isArray(c.sources) ? c.sources : [];
    const middle = typeof c.middle === "string" ? c.middle : c.middle?.label ?? "";
    const end = typeof c.end === "string" ? c.end : c.end?.label ?? "";
    bits.push(listHeader("Source nodes", "Add source", "add-source"));
    bits.push(`<div class="deck-form__list" data-list="sources">`);
    sources.forEach((source, i) => {
      const label = typeof source === "string" ? source : source.label ?? "";
      bits.push(`
        <div class="deck-form__row" data-index="${i}">
          <input class="deck-form__input" name="source-${i}" value="${esc(label)}" placeholder="Source label" />
          <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-source" data-index="${i}" aria-label="Remove">✕</button>
        </div>
      `);
    });
    bits.push(`</div>`);
    bits.push(field("middle-label", "Middle node", middle, { type: "textarea", rows: 2 }));
    bits.push(field("end-label", "End node", end, { type: "textarea", rows: 2 }));
    return bits.join("");
  }

  if (layout === "LY-24") {
    // Text+diagram notes slides: edit the copy panel only (diagram nodes stay locked)
    if (c.orbitPanel && typeof c.orbitPanel === "object") {
      const panel = c.orbitPanel;
      const bullets = Array.isArray(panel.bullets) ? panel.bullets : [];
      bits.push(
        `<p class="deck-form__note">Diagram nodes are locked on this slide. Edit the text panel only.</p>`,
      );
      bits.push(field("panel-title", "Title", panel.title ?? ""));
      bits.push(
        field("panel-subtitle", "Subtitle", panel.subtitle ?? "", {
          type: "textarea",
          rows: 2,
        }),
      );
      bits.push(
        field("panel-body", "Body", panel.body ?? panel.text ?? "", {
          type: "textarea",
          rows: 4,
        }),
      );
      bits.push(listHeader("Bullets", "Add bullet", "add-panel-bullet"));
      bits.push(`<div class="deck-form__list" data-list="panel-bullets">`);
      bullets.forEach((bullet, i) => {
        const label =
          typeof bullet === "string" ? bullet : bullet?.label ?? bullet?.text ?? "";
        bits.push(`
          <div class="deck-form__row" data-index="${i}">
            <input class="deck-form__input" name="panel-bullet-${i}" value="${esc(label)}" placeholder="Bullet text" />
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-panel-bullet" data-index="${i}" aria-label="Remove">✕</button>
          </div>
        `);
      });
      bits.push(`</div>`);
      return bits.join("");
    }
    const sources = Array.isArray(c.sources) ? c.sources : [];
    const stages = Array.isArray(c.stages) ? c.stages : [];
    const merged = c.mergePrepCollection === true && c.mergeBreachPostBreach === true;
    const highlightOptions = merged
      ? [
          ["none", "None"],
          ["prep-collection", "Preparation · Collection"],
          ["breach-post", "Breach · Post-Breach"],
        ]
      : [
          ["none", "None"],
          ["prep", "Preparation"],
          ["collection", "Collection"],
          ["breach", "Breach"],
          ["post-breach", "Post-Breach"],
        ];
    bits.push(
      choiceField(
        "highlightPhase",
        "Highlighted phase",
        orbitHighlightValue(c, merged),
        highlightOptions,
      ),
    );
    if (c.orbitIllustration || c.hideNodeLabels) {
      bits.push(
        `<p class="deck-form__note">Node labels stay off the illustrated diagram. Edit sources, stages, outcomes, and impacts here.</p>`,
      );
    }
    bits.push(listHeader("Source nodes", "Add source", "add-source"));
    bits.push(`<div class="deck-form__list" data-list="sources">`);
    sources.forEach((source, i) => {
      const label = typeof source === "string" ? source : source.label ?? "";
      bits.push(`
        <div class="deck-form__row" data-index="${i}">
          <input class="deck-form__input" name="source-${i}" value="${esc(label)}" placeholder="Source label" />
          <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-source" data-index="${i}" aria-label="Remove">✕</button>
        </div>
      `);
    });
    bits.push(`</div>`);
    bits.push(listHeader("Stage nodes", "Add stage", "add-stage"));
    bits.push(`<div class="deck-form__list" data-list="stages">`);
    stages.forEach((stage, i) => {
      const label = typeof stage === "string" ? stage : stage.label ?? "";
      const color = typeof stage === "string" ? "#887DFF" : stage.color ?? "#887DFF";
      bits.push(`
        <div class="deck-form__card" data-index="${i}">
          <div class="deck-form__row">
            <input class="deck-form__input" name="stage-label-${i}" value="${esc(label)}" placeholder="Stage label" />
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-stage" data-index="${i}" aria-label="Remove">✕</button>
          </div>
          <input class="deck-form__input" name="stage-color-${i}" type="text" value="${esc(color)}" placeholder="#887DFF" />
        </div>
      `);
    });
    bits.push(`</div>`);
    bits.push(listHeader("Outcome nodes", "Add outcome", "add-outcome"));
    bits.push(`<div class="deck-form__list" data-list="outcomes">`);
    const outcomes = Array.isArray(c.outcomes) ? c.outcomes : [];
    outcomes.forEach((outcome, i) => {
      const label = typeof outcome === "string" ? outcome : outcome.label ?? "";
      bits.push(`
        <div class="deck-form__row" data-index="${i}">
          <input class="deck-form__input" name="outcome-${i}" value="${esc(label)}" placeholder="Outcome label" />
          <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-outcome" data-index="${i}" aria-label="Remove">✕</button>
        </div>
      `);
    });
    bits.push(`</div>`);
    bits.push(listHeader("Impact nodes", "Add impact", "add-impact"));
    bits.push(`<div class="deck-form__list" data-list="impacts">`);
    const impacts = Array.isArray(c.impacts) ? c.impacts : [];
    impacts.forEach((impact, i) => {
      const label = typeof impact === "string" ? impact : impact.label ?? "";
      bits.push(`
        <div class="deck-form__row" data-index="${i}">
          <input class="deck-form__input" name="impact-${i}" value="${esc(label)}" placeholder="Impact label" />
          <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-impact" data-index="${i}" aria-label="Remove">✕</button>
        </div>
      `);
    });
    bits.push(`</div>`);
    return bits.join("");
  }

  if (layout === "LY-03") {
    const items = Array.isArray(c.items) ? c.items : [];
    bits.push(listHeader("TOC items", "Add item", "add-toc"));
    bits.push(`<div class="deck-form__list" data-list="toc">`);
    items.forEach((item, i) => {
      bits.push(`
        <div class="deck-form__card" data-index="${i}">
          <div class="deck-form__row">
            <input class="deck-form__input" name="toc-number-${i}" value="${esc(item.number ?? "")}" placeholder="01" style="max-width:72px" />
            <input class="deck-form__input" name="toc-title-${i}" value="${esc(item.title ?? "")}" placeholder="Title" />
            <button type="button" class="deck-form__btn deck-form__btn--ghost" data-action="remove-toc" data-index="${i}" aria-label="Remove">✕</button>
          </div>
          <input class="deck-form__input" name="toc-desc-${i}" value="${esc(item.description ?? "")}" placeholder="Description" />
        </div>
      `);
    });
    bits.push(`</div>`);
    return bits.join("");
  }

  // Generic text layouts (split, etc.)
  if (!hideSplitCopy) {
    bits.push(field("text", "Body", c.text ?? "", { type: "textarea", rows: 3 }));
  }
  return bits.join("");
}

function readTimelineFromForm(form, prefix, base) {
  const nodes = [];
  let i = 0;
  while (form.elements.namedItem(`${prefix}node-${i}-title`)) {
    nodes.push({
      title: val(form, `${prefix}node-${i}-title`),
      date: val(form, `${prefix}node-${i}-date`),
      employeeName: val(form, `${prefix}node-${i}-employee`),
      ip: val(form, `${prefix}node-${i}-ip`),
      color: val(form, `${prefix}node-${i}-color`) === "red" ? "red" : "orange",
    });
    i += 1;
  }
  return normalizeTimeline({
    title: val(form, `${prefix}title`),
    nodes: nodes.length ? nodes : normalizeTimeline(base || {}).nodes,
  });
}

function patchTimeline(content, slot, shotIndex, mutate) {
  if (slot === "image") {
    content.mediaKind = "timeline";
    content.timeline = mutate(normalizeTimeline(content.timeline || {}));
    return content;
  }
  const shots = Array.isArray(content.shots) ? content.shots.map((shot) => ({ ...shot })) : [];
  const index = Number(shotIndex) || 0;
  while (shots.length <= index) shots.push({ src: "", alt: "" });
  shots[index] = {
    ...shots[index],
    kind: "timeline",
    timeline: mutate(normalizeTimeline(shots[index].timeline || {})),
  };
  content.shots = shots;
  return content;
}

function val(form, name) {
  const el = form.elements.namedItem(name);
  if (!el) return "";
  if (el instanceof RadioNodeList || (typeof el.length === "number" && el[0]?.type === "radio")) {
    return String(el.value ?? "").trim();
  }
  return String(el.value ?? "").trim();
}

function readContentFromForm(form, layout, base = {}) {
  const next = { ...base };

  if (layout === "LY-01") {
    next.headline = val(form, "headline");
    next.accent = val(form, "accent");
    next.subtitle = val(form, "subtitle");
    return next;
  }

  if (layout === "LY-05") {
    next.text = val(form, "text");
    next.accent = val(form, "accent");
    next.textSize = val(form, "textSize") || "md";
    next.panel = val(form, "panel") !== "off";
    next.author = val(form, "author");
    return next;
  }

  if (layout === "LY-04") {
    next.number = val(form, "number");
    next.sectionTitle = val(form, "sectionTitle");
    next.subtitle = val(form, "subtitle");
    return next;
  }

  if (layout === "LY-13" || layout === "LY-14") {
    next.textSize = val(form, "textSize") || "md";
    next.question = val(form, "question");
    if (layout === "LY-14") next.subtitle = val(form, "subtitle");
    return next;
  }

  if (layout === "LY-25") {
    next.text = val(form, "text");
    next.hub = val(form, "hub") === "yes";
    next.hubLabel = val(form, "hubLabel");
    const counts = val(form, "symbolCounts")
      .split(",")
      .map((part) => Math.round(Number(part.trim())))
      .filter((count) => Number.isFinite(count) && count > 0)
      .slice(0, 6);
    const baseSymbols = Array.isArray(base.symbols) ? base.symbols : [];
    next.symbols = counts.map((count, i) => {
      const prev = baseSymbols[i];
      const kept = prev && typeof prev === "object" ? prev : {};
      return { ...kept, count: Math.min(count, 40) };
    });
    return next;
  }

  if (layout === "LY-26") {
    next.title = val(form, "title");
    next.subtitle = val(form, "subtitle");
    next.text = val(form, "text");
    next.note = val(form, "note");
    if (Array.isArray(base.columns)) next.columns = base.columns;
    if (Array.isArray(base.rows)) next.rows = base.rows;
    if (base.rowPadding != null) next.rowPadding = base.rowPadding;
    if (base.textSize != null) next.textSize = base.textSize;
    if (base.showHeader != null) next.showHeader = base.showHeader;
    if (base.hugFirstCols != null) next.hugFirstCols = base.hugFirstCols;
    if (base.splitColumns != null) next.splitColumns = base.splitColumns;
    if (Array.isArray(base.panels)) next.panels = base.panels;
    return next;
  }

  if (form.elements.namedItem("number")) next.number = val(form, "number");
  if (form.elements.namedItem("sectionTitle")) next.sectionTitle = val(form, "sectionTitle");
  if (form.elements.namedItem("title")) next.title = val(form, "title");
  if (form.elements.namedItem("subtitle")) next.subtitle = val(form, "subtitle");
  if (form.elements.namedItem("hint")) next.hint = val(form, "hint");
  if (form.elements.namedItem("text")) next.text = val(form, "text");
  if (form.elements.namedItem("imageSide")) {
    next.imageSide = val(form, "imageSide") === "left" ? "left" : "right";
  }
  if (form.elements.namedItem("shotCount")) {
    const raw = Number(val(form, "shotCount"));
    next.shotCount = Number.isInteger(raw) && raw >= 1 && raw <= 4 ? raw : 2;
  }
  if (form.elements.namedItem("timeline-title")) {
    next.timeline = readTimelineFromForm(form, "timeline-", next.timeline);
  }
  for (let i = 0; i < 4; i += 1) {
    if (!form.elements.namedItem(`shot-timeline-${i}-title`)) continue;
    const shots = Array.isArray(next.shots) ? next.shots.map((shot) => ({ ...shot })) : [];
    while (shots.length <= i) shots.push({ src: "", alt: "" });
    shots[i] = {
      ...shots[i],
      kind: "timeline",
      timeline: readTimelineFromForm(form, `shot-timeline-${i}-`, shots[i].timeline),
    };
    next.shots = shots;
  }
  if (form.elements.namedItem("modal-title")) {
    next.modal = {
      ...(next.modal || {}),
      title: val(form, "modal-title"),
      subtitle: val(form, "modal-subtitle"),
      body: val(form, "modal-body"),
      windowTitle: val(form, "modal-window-title"),
      windowBody: val(form, "modal-window-body"),
      space: normalizeModalSpace({ space: val(form, "modal-space") }),
      bodySize: normalizeModalBodySize({ bodySize: val(form, "modal-body-size") }),
      width: /^\d+$/.test(val(form, "modal-space")) ? val(form, "modal-space") : "520",
    };
  }
  for (let i = 0; i < 4; i += 1) {
    if (!form.elements.namedItem(`shot-modal-${i}-title`)) continue;
    const shots = Array.isArray(next.shots) ? next.shots.map((shot) => ({ ...shot })) : [];
    while (shots.length <= i) shots.push({ src: "", alt: "" });
    shots[i] = {
      ...shots[i],
      modal: {
        ...(shots[i].modal || {}),
        title: val(form, `shot-modal-${i}-title`),
        subtitle: val(form, `shot-modal-${i}-subtitle`),
        body: val(form, `shot-modal-${i}-body`),
        windowTitle: val(form, `shot-modal-${i}-window-title`),
        windowBody: val(form, `shot-modal-${i}-window-body`),
        space: normalizeModalSpace({ space: val(form, `shot-modal-${i}-space`) }),
        bodySize: normalizeModalBodySize({ bodySize: val(form, `shot-modal-${i}-body-size`) }),
        width: /^\d+$/.test(val(form, `shot-modal-${i}-space`)) ? val(form, `shot-modal-${i}-space`) : "520",
      },
    };
    next.shots = shots;
  }

  if (layout === "LY-08") {
    const bullets = [];
    for (const el of form.elements) {
      if (el.name?.startsWith("bullet-")) bullets.push(el.value.trim());
    }
    next.bullets = bullets.filter(Boolean);
    return next;
  }

  if (layout === "LY-02") {
    const people = [];
    let i = 0;
    while (form.elements.namedItem(`person-name-${i}`)) {
      people.push({
        ...(base.people?.[i] ?? {}),
        name: val(form, `person-name-${i}`),
        role: val(form, `person-role-${i}`),
        avatar: base.people?.[i]?.avatar ?? "",
      });
      i += 1;
    }
    next.people = people;
    return next;
  }

  if (layout === "LY-09" || layout === "LY-10") {
    const steps = [];
    let i = 0;
    while (form.elements.namedItem(`step-title-${i}`)) {
      steps.push({
        ...(base.steps?.[i] ?? {}),
        title: val(form, `step-title-${i}`),
        description: val(form, `step-desc-${i}`),
        icon: val(form, `step-icon-${i}`),
      });
      i += 1;
    }
    next.steps = steps.slice(0, STEP_BOX_MAX);
    return next;
  }

  if (layout === "LY-18" || layout === "LY-19" || layout === "LY-20") {
    const steps = [];
    let i = 0;
    while (form.elements.namedItem(`step-title-${i}`)) {
      steps.push({
        ...(base.steps?.[i] ?? {}),
        title: val(form, `step-title-${i}`),
        description: val(form, `step-desc-${i}`),
        icon: base.steps?.[i]?.icon,
      });
      i += 1;
    }
    next.steps = steps;
    return next;
  }

  if (layout === "LY-11") {
    next.metric = {
      ...(base.metric ?? {}),
      value: val(form, "metric-value"),
      text: val(form, "metric-text"),
      source: val(form, "metric-source"),
      sourceUrl: val(form, "metric-source-url"),
    };
    return next;
  }

  if (layout === "LY-12") {
    const metrics = [];
    let i = 0;
    while (form.elements.namedItem(`metric-value-${i}`)) {
      metrics.push({
        ...(base.metrics?.[i] ?? {}),
        value: val(form, `metric-value-${i}`),
        text: val(form, `metric-text-${i}`),
        source: val(form, `metric-source-${i}`),
        sourceUrl: val(form, `metric-source-url-${i}`),
      });
      i += 1;
    }
    next.metrics = metrics;
    return next;
  }

  if (layout === "LY-21") {
    const items = [];
    let i = 0;
    while (form.elements.namedItem(`chip-label-${i}`) || form.elements.namedItem(`chip-${i}`)) {
      const label = val(form, `chip-label-${i}`) || val(form, `chip-${i}`);
      const description = val(form, `chip-desc-${i}`);
      if (label) {
        items.push(description ? { label, description } : label);
      }
      i += 1;
    }
    next.items = items.slice(0, 12);
    delete next.hint;
    delete next.subtitle;
    return next;
  }

  if (layout === "LY-22") {
    const items = [];
    let i = 0;
    while (form.elements.namedItem(`url-${i}`)) {
      const url = val(form, `url-${i}`);
      const severity = val(form, `severity-${i}`).toLowerCase();
      if (url) {
        items.push({
          url,
          severity: severity === "high" || severity === "medium" ? severity : "",
        });
      }
      i += 1;
    }
    next.items = items.slice(0, 40);
    return next;
  }

  if (layout === "LY-23") {
    const sources = [];
    let i = 0;
    while (form.elements.namedItem(`source-${i}`)) {
      const label = val(form, `source-${i}`);
      if (label) sources.push({ label });
      i += 1;
    }
    next.sources = sources.slice(0, 8);
    next.middle = { label: val(form, "middle-label") };
    next.end = { label: val(form, "end-label") };
    next.sourceColor = base.sourceColor ?? "#1EADEC";
    next.midColor = base.midColor ?? "#887DFF";
    next.endColor = base.endColor ?? "#9977FF";
    return next;
  }

  if (layout === "LY-24") {
    const preserveOrbitFlags = (target) => {
      if (base.revealThroughPhase != null) {
        target.revealThroughPhase = base.revealThroughPhase;
      }
      if (base.revealThrough != null) target.revealThrough = base.revealThrough;
      if (base.focusPhase != null) target.focusPhase = base.focusPhase;
      if (base.highlightPhase != null) target.highlightPhase = base.highlightPhase;
      if (base.strokePhase != null) target.strokePhase = base.strokePhase;
      if (form.elements.namedItem("highlightPhase")) {
        target.highlightPhase = val(form, "highlightPhase") || "none";
      }
      if (Array.isArray(base.phaseTitles)) target.phaseTitles = base.phaseTitles;
      if (Array.isArray(base.stepLabels)) target.stepLabels = base.stepLabels;
      if (base.phased != null) target.phased = base.phased;
      if (base.mergePrepCollection != null) {
        target.mergePrepCollection = base.mergePrepCollection;
      }
      if (base.mergeBreachPostBreach != null) {
        target.mergeBreachPostBreach = base.mergeBreachPostBreach;
      }
      if (base.hideNodeLabels != null) target.hideNodeLabels = base.hideNodeLabels;
      if (base.hideStepBadges != null) target.hideStepBadges = base.hideStepBadges;
      if (base.outcomeHub != null) target.outcomeHub = base.outcomeHub;
      if (base.prepExitDot != null) target.prepExitDot = base.prepExitDot;
      if (base.prepSideChain != null) target.prepSideChain = base.prepSideChain;
      if (base.prepSideBranchExtra != null) {
        target.prepSideBranchExtra = base.prepSideBranchExtra;
      }
      if (base.prepSideBranchCount != null) {
        target.prepSideBranchCount = base.prepSideBranchCount;
      }
      if (base.prepOrangeFeederCount != null) {
        target.prepOrangeFeederCount = base.prepOrangeFeederCount;
      }
      if (base.breachFanCount != null) target.breachFanCount = base.breachFanCount;
      if (base.breachFanLongCount != null) {
        target.breachFanLongCount = base.breachFanLongCount;
      }
      if (base.phaseHighlight != null) target.phaseHighlight = base.phaseHighlight;
      if (base.orbitIllustration != null) {
        target.orbitIllustration = base.orbitIllustration;
      }
      if (base.orbitIllustrationPrep != null) {
        target.orbitIllustrationPrep = base.orbitIllustrationPrep;
      }
      if (base.orbitIllustrationBreach != null) {
        target.orbitIllustrationBreach = base.orbitIllustrationBreach;
      }
      return target;
    };

    // Notes slides: update text panel only; keep diagram node data intact
    if (base.orbitPanel && typeof base.orbitPanel === "object") {
      const bullets = [];
      let bi = 0;
      while (form.elements.namedItem(`panel-bullet-${bi}`)) {
        const label = val(form, `panel-bullet-${bi}`);
        if (label) bullets.push(label);
        bi += 1;
      }
      next.sources = base.sources;
      next.stages = base.stages;
      next.outcomes = base.outcomes;
      next.impacts = base.impacts;
      next.sourceColor = base.sourceColor ?? "#1EADEC";
      next.outcomeColor = base.outcomeColor ?? "#FF2828";
      next.impactColor = base.impactColor ?? next.outcomeColor;
      next.orbitPanel = {
        ...base.orbitPanel,
        title: val(form, "panel-title"),
        subtitle: val(form, "panel-subtitle"),
        body: val(form, "panel-body"),
        bullets,
      };
      return preserveOrbitFlags(next);
    }

    const sources = [];
    let i = 0;
    while (form.elements.namedItem(`source-${i}`)) {
      const label = val(form, `source-${i}`);
      if (label) sources.push({ label });
      i += 1;
    }
    const stages = [];
    i = 0;
    while (form.elements.namedItem(`stage-label-${i}`)) {
      const label = val(form, `stage-label-${i}`);
      const color = val(form, `stage-color-${i}`) || "#887DFF";
      if (label) stages.push({ label, color });
      i += 1;
    }
    next.sources = sources.slice(0, 8);
    next.stages = stages.slice(0, 6);
    const outcomes = [];
    i = 0;
    while (form.elements.namedItem(`outcome-${i}`)) {
      const label = val(form, `outcome-${i}`);
      if (label) outcomes.push({ label });
      i += 1;
    }
    next.outcomes = outcomes.slice(0, 8);
    const impacts = [];
    i = 0;
    while (form.elements.namedItem(`impact-${i}`)) {
      const label = val(form, `impact-${i}`);
      if (label) impacts.push({ label });
      i += 1;
    }
    next.impacts = impacts.slice(0, 8);
    next.sourceColor = base.sourceColor ?? "#1EADEC";
    next.outcomeColor = base.outcomeColor ?? "#FF2828";
    next.impactColor = base.impactColor ?? next.outcomeColor;
    if (base.orbitPanel != null) next.orbitPanel = base.orbitPanel;
    return preserveOrbitFlags(next);
  }

  if (layout === "LY-03") {
    const items = [];
    let i = 0;
    while (form.elements.namedItem(`toc-title-${i}`)) {
      items.push({
        ...(base.items?.[i] ?? {}),
        number: val(form, `toc-number-${i}`),
        title: val(form, `toc-title-${i}`),
        description: val(form, `toc-desc-${i}`),
      });
      i += 1;
    }
    next.items = items;
    return next;
  }

  return next;
}

function mutateList(layout, content, action) {
  const next = structuredClone(content || {});

  if (action === "add-bullet") {
    next.bullets = [...(next.bullets ?? []), "New bullet"];
  } else if (action === "add-panel-bullet") {
    const panel = { ...(next.orbitPanel || {}) };
    panel.bullets = [...(panel.bullets ?? []), "New bullet"];
    next.orbitPanel = panel;
  } else if (action === "remove-bullet") {
    /* handled with index */
  } else if (action === "add-url") {
    const items = [...(next.items ?? [])];
    if (items.length < 40) items.push({ url: "https://", severity: "medium" });
    next.items = items;
  } else if (action === "add-source") {
    const sources = [...(next.sources ?? [])];
    if (sources.length < 8) sources.push({ label: "New source" });
    next.sources = sources;
  } else if (action === "add-stage") {
    const stages = [...(next.stages ?? [])];
    if (stages.length < 6) stages.push({ label: "New stage", color: "#887DFF" });
    next.stages = stages;
  } else if (action === "add-outcome") {
    const outcomes = [...(next.outcomes ?? [])];
    if (outcomes.length < 8) outcomes.push({ label: "New outcome" });
    next.outcomes = outcomes;
  } else if (action === "add-impact") {
    const impacts = [...(next.impacts ?? [])];
    if (impacts.length < 8) impacts.push({ label: "New impact" });
    next.impacts = impacts;
  } else if (action === "add-chip") {
    const items = [...(next.items ?? [])];
    if (items.length < 12) {
      items.push({ label: "New type", description: "" });
    }
    next.items = items;
  } else if (action === "add-person") {
    next.people = [...(next.people ?? []), { name: "Name", role: "Role", avatar: "" }];
  } else if (action === "add-step") {
    const max = layout === "LY-09" || layout === "LY-10" ? STEP_BOX_MAX : 8;
    const steps = [...(next.steps ?? [])];
    if (steps.length < max) {
      steps.push(
        layout === "LY-09" || layout === "LY-10"
          ? { title: "New box", description: "", icon: "" }
          : { title: "New step", description: "" },
      );
    }
    next.steps = steps;
  } else if (action === "add-metric") {
    const metrics = [...(next.metrics ?? [])];
    if (metrics.length < 3) metrics.push({ value: "0", text: "", source: "", sourceUrl: "" });
    next.metrics = metrics;
  } else if (action === "add-toc") {
    next.items = [...(next.items ?? []), { number: "0", title: "New item", description: "" }];
  }

  return next;
}

function removeAt(list, index) {
  return (list ?? []).filter((_, i) => i !== index);
}

function moveAt(list, index, delta) {
  const next = [...(list ?? [])];
  const j = index + delta;
  if (index < 0 || index >= next.length || j < 0 || j >= next.length) return next;
  const [item] = next.splice(index, 1);
  next.splice(j, 0, item);
  return next;
}

/**
 * Mount a live content form into `container`.
 * @returns {() => void} dispose
 */
export function mountSlideContentForm(container, { layout, content, onChange }) {
  let current = structuredClone(content || {});
  let form;

  function emit() {
    current = readContentFromForm(form, layout, current);
    onChange?.(structuredClone(current));
  }

  function render() {
    container.innerHTML = `
      <form class="deck-form" id="deck-content-form" novalidate>
        ${buildFormHtml(layout, current)}
      </form>
    `;
    form = container.querySelector("#deck-content-form");

    form.addEventListener("input", emit);
    form.addEventListener("change", (event) => {
      emit();
      if (event.target?.name === "shotCount" || /node-\d+-color$/.test(event.target?.name || "")) render();
    });

    form.addEventListener("click", (event) => {
      const trigger = event.target.closest(".deck-media-field__trigger");
      if (trigger) {
        event.preventDefault();
        const field = trigger.closest("[data-media-field]");
        const slot = field?.dataset.mediaField === "shot" ? "shot" : "image";
        const index = Number(field?.dataset.shotIndex || 0);
        openSlideMediaMenu({
          anchor: trigger,
          onChoose: (choice) => {
            current = readContentFromForm(form, layout, current);
            applyMediaChoice(current, { slot, index }, choice);
            onChange?.(structuredClone(current));
            render();
          },
        });
        return;
      }
      const btn = event.target.closest("[data-action]");
      if (!btn) return;
      event.preventDefault();
      const action = btn.dataset.action;
      const index = Number(btn.dataset.index);

      // Capture typed values before structural rebuild
      current = readContentFromForm(form, layout, current);

      if (action === "remove-bullet") current.bullets = removeAt(current.bullets, index);
      else if (action === "remove-panel-bullet") {
        current.orbitPanel = {
          ...(current.orbitPanel || {}),
          bullets: removeAt(current.orbitPanel?.bullets, index),
        };
      } else if (action === "remove-url") current.items = removeAt(current.items, index);
      else if (action === "remove-source") current.sources = removeAt(current.sources, index);
      else if (action === "remove-stage") current.stages = removeAt(current.stages, index);
      else if (action === "remove-outcome") current.outcomes = removeAt(current.outcomes, index);
      else if (action === "remove-impact") current.impacts = removeAt(current.impacts, index);
      else if (action === "remove-chip") current.items = removeAt(current.items, index);
      else if (action === "remove-person") current.people = removeAt(current.people, index);
      else if (action === "remove-step") current.steps = removeAt(current.steps, index);
      else if (action === "remove-metric") current.metrics = removeAt(current.metrics, index);
      else if (action === "move-metric-up") current.metrics = moveAt(current.metrics, index, -1);
      else if (action === "move-metric-down") current.metrics = moveAt(current.metrics, index, 1);
      else if (action === "remove-toc") current.items = removeAt(current.items, index);
      else if (action === "add-timeline-node" || action === "remove-timeline-node") {
        const mediaSlot = btn.dataset.mediaSlot === "shot" ? "shot" : "image";
        const shotIndex = Number(btn.dataset.shotIndex || 0);
        current = patchTimeline(current, mediaSlot, shotIndex, (timeline) => {
          if (action === "add-timeline-node") {
            if (timeline.nodes.length >= TIMELINE_NODE_MAX) return timeline;
            return { ...timeline, nodes: [...timeline.nodes, defaultTimelineNode("orange")] };
          }
          const nodes = timeline.nodes.filter((_, i) => i !== index);
          return { ...timeline, nodes: nodes.length ? nodes : timeline.nodes };
        });
      }
      else current = mutateList(layout, current, action);

      onChange?.(structuredClone(current));
      render();
    });
  }

  render();

  return () => {
    container.replaceChildren();
  };
}
