/**
 * Inline text/image editing for a painted slide.
 * On blur (text) or replace (image), harvests content back into data-content shape.
 */

import {
  applyMediaChoice,
  openSlideMediaMenu,
  readModalFrom,
  readTimelineFrom,
} from "./slide-media.js?v=14";

function parseContent(slide) {
  try {
    return JSON.parse(slide.dataset.content || "{}");
  } catch {
    return {};
  }
}

function readCorner(contentRoot, base) {
  const corner = contentRoot.querySelector(".section-title--corner");
  if (!corner) {
    return {
      number: base.number,
      sectionTitle: base.sectionTitle ?? base.section,
    };
  }
  const raw = corner.textContent.trim();
  const parts = raw.split(/\s{2,}/);
  if (parts.length >= 2) {
    return { number: parts[0], sectionTitle: parts.slice(1).join("  ") };
  }
  // Fallback: leading digits as number
  const m = raw.match(/^(\d+)\s+(.*)$/);
  if (m) return { number: m[1], sectionTitle: m[2] };
  return { number: base.number, sectionTitle: raw || base.sectionTitle };
}

function readTitleBlock(contentRoot, base) {
  const title =
    contentRoot.querySelector(".slide-header .type-h3, .layout-image-title__title .layout-image-title__chip")
      ?.textContent.trim() ?? base.title ?? "";
  const subtitle =
    contentRoot.querySelector(
      ".slide-header .type-h4, .layout-image-title__subtitle .layout-image-title__chip",
    )?.textContent.trim() ?? base.subtitle ?? "";
  return { title, subtitle };
}

function readColoredQuestion(el, baseQuestion) {
  if (!el) return baseQuestion ?? "";
  if (!el.querySelector(".q-white, .q-orange")) return el.textContent.trim();
  let out = "";
  el.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) out += node.textContent;
    else if (node.classList?.contains("q-orange")) out += `[[${node.textContent}]]`;
    else if (node.classList?.contains("q-white")) out += `{{${node.textContent}}}`;
    else out += node.textContent;
  });
  return out.trim();
}

function readAccented(el, baseText, baseAccent) {
  if (!el) return { text: baseText ?? "", accent: baseAccent };
  const accentEl = el.querySelector(".accent");
  const text = el.textContent;
  const accent = accentEl ? accentEl.textContent : baseAccent;
  return { text, accent };
}

export function harvestSlideContent(slide) {
  const layout = slide.dataset.layout;
  const root = slide.querySelector(".slide-content");
  const base = parseContent(slide);
  if (!root) return base;

  const corner = readCorner(root, base);
  const titles = readTitleBlock(root, base);

  if (root.classList.contains("layout-cover")) {
    const h = readAccented(root.querySelector("h1"), base.headline, base.accent);
    return {
      ...base,
      headline: h.text,
      accent: h.accent,
      subtitle: root.querySelector("p.type-body")?.textContent.trim() ?? base.subtitle,
    };
  }

  if (root.classList.contains("layout-quote")) {
    const h = readAccented(root.querySelector(".quote-panel .type-body"), base.text, base.accent);
    const author =
      root.querySelector(".layout-quote__author")?.textContent.trim() ?? base.author ?? "";
    return { ...base, text: h.text, accent: h.accent, author };
  }

  if (root.classList.contains("layout-section")) {
    return {
      ...base,
      number: root.querySelector(".type-numeral")?.textContent.trim() ?? base.number,
      sectionTitle: root.querySelector("h1")?.textContent.trim() ?? base.sectionTitle,
      subtitle: root.querySelector("p.type-body")?.textContent.trim() ?? base.subtitle,
    };
  }

  if (root.classList.contains("layout-team")) {
    const people = [...root.querySelectorAll(".team-card")].map((card, i) => ({
      ...(base.people?.[i] ?? {}),
      name: card.querySelector(".team-card__name")?.textContent.trim() ?? "",
      role: card.querySelector(".team-card__role")?.textContent.trim() ?? "",
      avatar: card.querySelector(".team-card__avatar")?.getAttribute("src") ?? base.people?.[i]?.avatar,
    }));
    return { ...base, ...corner, ...titles, people };
  }

  if (root.classList.contains("layout-toc")) {
    const items = [...root.querySelectorAll(".toc-item")].map((item, i) => ({
      ...(base.items?.[i] ?? {}),
      number: item.querySelector(".toc-item__number")?.textContent.trim() ?? "",
      title: item.querySelector("h3")?.textContent.trim() ?? "",
      description: item.querySelector("p")?.textContent.trim() ?? "",
    }));
    return { ...base, ...corner, ...titles, items };
  }

  if (root.classList.contains("layout-split")) {
    const slots = [...root.querySelectorAll('[data-media-slot="shot"]')];
    let shots = Array.isArray(base.shots) ? base.shots.map((shot) => ({ ...shot })) : [];
    if (slots.length) {
      shots = slots.map((slot, i) => {
        const prev = base.shots?.[i] ?? {};
        const kind = slot.dataset.mediaKind || "";
        if (kind === "timeline") {
          return { ...prev, kind: "timeline", src: "", alt: "", timeline: readTimelineFrom(slot), modal: null };
        }
        if (kind === "modal") {
          return { ...prev, kind: "modal", src: "", alt: "", modal: readModalFrom(slot), timeline: null };
        }
        if (kind === "image") {
          const img = slot.querySelector("img");
          return {
            ...prev,
            kind: "image",
            src: img?.getAttribute("src") ?? "",
            alt: img?.getAttribute("alt") ?? "",
            modal: null,
          };
        }
        return { kind: "", src: "", alt: "" };
      });
    }
    return {
      ...base,
      ...corner,
      ...titles,
      text: root.querySelector(".layout-split__copy > p.type-body")?.textContent.trim() ?? base.text,
      shots,
      imageSide: root.classList.contains("layout-split--media-left") ? "left" : "right",
      shotCount: Number(root.dataset.shotCount) || (root.classList.contains("layout-split--single") ? 1 : 2),
    };
  }

  if (root.classList.contains("layout-text-bullets")) {
    const bullets = [...root.querySelectorAll(".bullet-list li")].map((li) =>
      li.textContent.trim(),
    );
    return {
      ...base,
      ...corner,
      ...titles,
      text:
        root.querySelector(".text-bullets-grid__copy .type-body")?.textContent.trim() ??
        base.text ??
        base.body,
      bullets,
    };
  }

  if (root.classList.contains("layout-steps")) {
    const steps = [...root.querySelectorAll(".step-card")].map((card, i) => ({
      ...(base.steps?.[i] ?? {}),
      title: card.querySelector(".step-card__title")?.textContent.trim() ?? "",
      description: card.querySelector(".step-card__description")?.textContent.trim() ?? "",
      icon: base.steps?.[i]?.icon,
    }));
    return { ...base, ...corner, ...titles, steps };
  }

  if (root.classList.contains("layout-metric--1")) {
    const card = root.querySelector(".metric-card");
    const sourceEl = card?.querySelector(".metric-card__source");
    const source = sourceEl?.textContent.trim();
    const sourceUrl =
      sourceEl?.getAttribute("href")?.trim() || base.metric?.sourceUrl || "";
    const textEl = card?.querySelector(".metric-card__text");
    let text = textEl?.textContent.trim() ?? "";
    if (source && text.endsWith(source)) text = text.slice(0, -source.length).trim();
    return {
      ...base,
      ...corner,
      ...titles,
      metric: {
        ...(base.metric ?? {}),
        value: card?.querySelector(".metric-card__value")?.textContent.trim() ?? "",
        text,
        source: source ?? base.metric?.source,
        sourceUrl,
      },
    };
  }

  if (root.classList.contains("layout-metric--row")) {
    const metrics = [...root.querySelectorAll(".metric-card")].map((card, i) => {
      const sourceEl = card.querySelector(".metric-card__source");
      const source = sourceEl?.textContent.trim();
      const sourceUrl =
        sourceEl?.getAttribute("href")?.trim() || base.metrics?.[i]?.sourceUrl || "";
      const textEl = card.querySelector(".metric-card__text");
      let text = textEl?.textContent.trim() ?? "";
      if (source && text.endsWith(source)) text = text.slice(0, -source.length).trim();
      return {
        ...(base.metrics?.[i] ?? {}),
        value: card.querySelector(".metric-card__value")?.textContent.trim() ?? "",
        text,
        source: source ?? base.metrics?.[i]?.source,
        sourceUrl,
      };
    });
    return { ...base, ...corner, ...titles, metrics };
  }

  if (root.classList.contains("layout-question")) {
    const line = root.querySelector(".layout-question__text");
    return {
      ...base,
      ...corner,
      textSize: line?.classList.contains("layout-question__text--sm")
        ? "sm"
        : line?.classList.contains("layout-question__text--lg")
          ? "lg"
          : line?.classList.contains("layout-question__text--md")
            ? "md"
            : base.textSize,
      question: readColoredQuestion(line, base.question),
      subtitle: root.querySelector(".layout-question__aside, p.type-h4")?.textContent.trim() ?? base.subtitle,
    };
  }

  if (root.classList.contains("layout-image-title")) {
    const bullets = [...root.querySelectorAll(".layout-image-title__bullets li")].map((li) =>
      li.textContent.trim(),
    );
    const slot = root.querySelector('[data-media-slot="image"]');
    const kind = slot?.dataset.mediaKind || "";
    let image = base.image ?? "";
    let alt = base.alt ?? "";
    let mediaKind = base.mediaKind || (image ? "image" : "");
    let modal = base.modal ?? null;
    let timeline = base.timeline ?? null;
    if (slot) {
      if (kind === "timeline") {
        image = "";
        alt = "";
        mediaKind = "timeline";
        modal = null;
        timeline = readTimelineFrom(slot);
      } else if (kind === "modal") {
        image = "";
        alt = "";
        mediaKind = "modal";
        modal = readModalFrom(slot);
        timeline = null;
      } else if (kind === "image") {
        const img = slot.querySelector("img");
        image = img?.getAttribute("src") ?? "";
        alt = img?.getAttribute("alt") ?? "";
        mediaKind = "image";
        modal = null;
        timeline = null;
      } else {
        image = "";
        alt = "";
        mediaKind = "";
        modal = null;
        timeline = null;
      }
    }
    return {
      ...base,
      ...corner,
      title: root.querySelector(".layout-image-title__title .layout-image-title__chip")?.textContent.trim() ?? base.title,
      subtitle:
        root.querySelector(".layout-image-title__subtitle .layout-image-title__chip")?.textContent.trim() ??
        base.subtitle,
      text:
        root.querySelector(".layout-image-title__body .layout-image-title__chip")?.textContent.trim() ??
        base.text,
      bullets: bullets.length ? bullets : base.bullets,
      image,
      alt,
      mediaKind,
      modal,
      timeline,
      imageSide: root.classList.contains("layout-image-title--center")
        ? root.classList.contains("layout-image-title--image-left")
          ? "left"
          : "right"
        : base.imageSide,
    };
  }

  if (root.classList.contains("layout-campaign")) {
    return {
      ...base,
      text: readColoredQuestion(root.querySelector(".layout-campaign__text"), base.text),
      hubLabel: readColoredQuestion(root.querySelector(".campaign-hub__label"), base.hubLabel),
    };
  }

  if (root.classList.contains("layout-flow-orbit")) {
    const panel = root.querySelector(".flow-orbit-panel");
    if (panel && base.orbitPanel && typeof base.orbitPanel === "object") {
      const title =
        panel.querySelector(".slide-header .type-h3")?.textContent.trim() ??
        base.orbitPanel.title ??
        "";
      const subtitle =
        panel.querySelector(".slide-header .type-h4")?.textContent.trim() ??
        base.orbitPanel.subtitle ??
        "";
      const body =
        panel.querySelector(".flow-orbit-panel__body")?.textContent.trim() ??
        base.orbitPanel.body ??
        base.orbitPanel.text ??
        "";
      const bullets = [...panel.querySelectorAll(".bullet-list li")].map((li) =>
        li.textContent.trim(),
      );
      return {
        ...base,
        orbitPanel: {
          ...base.orbitPanel,
          title,
          subtitle,
          body,
          bullets: bullets.length ? bullets : base.orbitPanel.bullets,
        },
      };
    }
    // Diagram-only orbit slides: keep JSON as-is (nodes aren't inline-edited)
    return { ...base };
  }

  if (root.classList.contains("layout-timeline")) {
    const simple = root.classList.contains("layout-timeline--simple") || base.simple === true;
    const steps = simple
      ? [...root.querySelectorAll(".timeline-caption")].map((caption, i) => ({
          ...(base.steps?.[i] ?? {}),
          title: caption.querySelector(".timeline-item__label")?.textContent.trim() ?? "",
          description: caption.querySelector(".timeline-item__sub")?.textContent.trim() ?? "",
        }))
      : [...root.querySelectorAll(".timeline-item")].map((item, i) => ({
          ...(base.steps?.[i] ?? {}),
          title: item.querySelector(".step-card__title")?.textContent.trim() ?? "",
          description: item.querySelector(".step-card__description")?.textContent.trim() ?? "",
        }));
    return {
      ...base,
      ...corner,
      title: root.querySelector(".layout-timeline__intro .type-h3, .slide-header .type-h3")?.textContent.trim() ?? base.title,
      subtitle:
        root.querySelector(".layout-timeline__intro .type-h4, .slide-header .type-h4")?.textContent.trim() ??
        base.subtitle,
      closing: root.querySelector(".layout-timeline__closing")?.textContent.trim() ?? base.closing,
      steps: steps.length ? steps : base.steps,
    };
  }

  if (root.classList.contains("layout-data-table")) {
    const copy = root.querySelector(".layout-data-table__copy");
    return {
      ...base,
      ...corner,
      title: copy?.querySelector(".type-h3")?.textContent.trim() ?? base.title,
      subtitle: copy?.querySelector(".type-h4")?.textContent.trim() ?? base.subtitle,
      text: copy?.querySelector(".type-body")?.innerText.trim() ?? base.text,
      note: root.querySelector(".layout-data-table__note")?.textContent.trim() ?? base.note,
    };
  }

  // Generic fallback
  return { ...base, ...corner, ...titles };
}

/**
 * @param {HTMLElement} slide
 * @param {{ onCommit: (content: object) => void }} opts
 */
export function enableInlineEditing(slide, { onCommit }) {
  const content = slide.querySelector(".slide-content");
  if (!content) return () => {};

  slide.classList.add("is-editing");
  const cleanups = [() => slide.classList.remove("is-editing")];

  const commit = () => {
    const next = harvestSlideContent(slide);
    slide.dataset.content = JSON.stringify(next);
    onCommit(next);
  };

  const textTargets = content.querySelectorAll(
    "h1, h2, h3, h4, p, li, .type-metric, .type-numeral, .type-label, .type-caption, .type-body, .type-h1, .type-h3, .type-h4, .type-h5, .layout-image-title__chip, [data-modal-field], [data-timeline-field]",
  );

  const orbitPanelMode = Boolean(content.querySelector(".flow-orbit--orbit-panel"));

  textTargets.forEach((el) => {
    if (el.closest(".ca-footer")) return;
    if (el.matches(".ca-timeline__item, .ca-timeline__list, .ca-timeline__meta")) return;
    if (el.classList.contains("metric-card__source")) return;
    if (
      el.closest(".ca-modal") &&
      !el.hasAttribute("data-modal-field") &&
      !el.hasAttribute("data-timeline-field")
    ) {
      return;
    }
    if (el.querySelector(".layout-image-title__chip")) return; // edit chip, not wrapper
    // Notes slides: only the text panel is editable — not diagram phase titles/nodes
    if (orbitPanelMode) {
      if (!el.closest(".flow-orbit-panel")) return;
    } else if (
      el.closest(
        ".flow-orbit__prep-side-chain, .flow-orbit__breach-fan, .flow-phase__title",
      )
    ) {
      return;
    }
    el.contentEditable = "true";
    el.spellcheck = false;
    el.classList.add("is-editable");
    const onBlur = () => commit();
    const onKey = (e) => {
      if (el.hasAttribute("data-modal-field")) return;
      if (e.key === "Enter" && !e.shiftKey && el.tagName !== "LI" && el.tagName !== "P") {
        e.preventDefault();
        el.blur();
      }
    };
    const onInput = () => {
      if (el.dataset.modalField === "windowBody") el.dataset.edited = "1";
    };
    el.addEventListener("blur", onBlur);
    el.addEventListener("keydown", onKey);
    el.addEventListener("input", onInput);
    cleanups.push(() => {
      el.removeEventListener("blur", onBlur);
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("input", onInput);
      el.contentEditable = "false";
      el.classList.remove("is-editable");
    });
  });

  const onMediaClick = (event) => {
    const clear = event.target.closest(".slide-media__clear");
    const media = (clear || event.target).closest?.(".slide-media");
    if (!media || !content.contains(media)) return;
    if (clear) {
      event.preventDefault();
      event.stopPropagation();
      commitMedia(media, null);
      return;
    }
    if (event.target.closest("[data-modal-field], [data-timeline-field]")) return;
    const kind = media.dataset.mediaKind || "";
    const opensMenu =
      kind === "" ||
      (kind === "image" && event.target.closest("img")) ||
      ((kind === "modal" || kind === "timeline") && event.target.closest(".ca-modal"));
    if (!opensMenu) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = media.getBoundingClientRect();
    openSlideMediaMenu({
      x: rect.left,
      y: Math.min(rect.bottom + 6, window.innerHeight - 16),
      onChoose: (choice) => commitMedia(media, choice),
    });
  };

  function commitMedia(media, choice) {
    let next = {};
    try {
      next = JSON.parse(slide.dataset.content || "{}");
    } catch {
      next = {};
    }
    if ((media.dataset.mediaKind === "modal" || media.dataset.mediaKind === "timeline") && choice) {
      next = harvestSlideContent(slide);
    }
    applyMediaChoice(
      next,
      {
        slot: media.dataset.mediaSlot === "shot" ? "shot" : "image",
        index: Number(media.dataset.shotIndex || 0),
      },
      choice,
    );
    slide.dataset.content = JSON.stringify(next);
    onCommit(next);
  }

  content.addEventListener("click", onMediaClick);
  cleanups.push(() => content.removeEventListener("click", onMediaClick));

  return () => cleanups.forEach((fn) => fn());
}
