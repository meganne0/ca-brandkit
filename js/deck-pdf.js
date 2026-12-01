/**
 * Download a presentation as one PDF: each slide is a 16:9 page
 * captured in its finished state (entrance settled, click-reveals open).
 */

import { toPng } from "../vendor/html-to-image.esm.js";

const SLIDE_W = 1920;
const SLIDE_H = 1080;
const PAGE_W = 960;
const PAGE_H = 540;

function waitForImages(root) {
  const imgs = [...root.querySelectorAll("img")];
  return Promise.all(
    imgs.map(
      (img) =>
        new Promise((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        }),
    ),
  );
}

function doubleFrame() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

/** Open click-reveals and freeze motion at the end of each entrance. */
function settleSlide(slide) {
  slide.classList.remove("slide--reveal", "is-editing");
  slide.classList.add("slide--export");
  slide.querySelectorAll(".bullet-list__item.is-blurred").forEach((el) => {
    el.classList.remove("is-blurred");
    el.setAttribute("aria-pressed", "true");
  });
  slide.querySelectorAll(".flow-orbit:not(.flow-orbit--reveal) .is-phase-blurred").forEach((el) => {
    el.classList.remove("is-phase-blurred");
  });
  slide.querySelectorAll(".campaign-wire").forEach((el) => {
    el.style.strokeDashoffset = "0";
  });
  slide.querySelectorAll(".campaign-hub").forEach((el) => {
    el.style.opacity = "1";
    el.style.transform = "none";
  });
}

async function slideToJpeg(source) {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = [
    "position:fixed",
    "left:-10000px",
    "top:0",
    `width:${SLIDE_W}px`,
    `height:${SLIDE_H}px`,
    "overflow:hidden",
    "pointer-events:none",
    "z-index:-1",
  ].join(";");

  const slide = source.cloneNode(true);
  slide.hidden = false;
  slide.style.transform = "none";
  slide.style.transformOrigin = "top left";
  slide.style.position = "absolute";
  slide.style.inset = "0";
  slide.style.margin = "0";
  slide.style.width = `${SLIDE_W}px`;
  slide.style.height = `${SLIDE_H}px`;
  settleSlide(slide);
  host.appendChild(slide);
  document.body.appendChild(host);

  try {
    await waitForImages(slide);
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
        /* the capture still uses whatever faces have loaded */
      }
    }
    await doubleFrame();

    const png = await toPng(slide, {
      width: SLIDE_W,
      height: SLIDE_H,
      pixelRatio: 1,
      cacheBust: true,
      skipAutoScale: true,
      backgroundColor: "#05030d",
      style: {
        transform: "none",
        transformOrigin: "top left",
        margin: "0",
        left: "0",
        top: "0",
        right: "0",
        bottom: "0",
        width: `${SLIDE_W}px`,
        height: `${SLIDE_H}px`,
        position: "absolute",
      },
    });

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read a captured slide."));
      el.src = png;
    });
    const raster = document.createElement("canvas");
    raster.width = img.naturalWidth || SLIDE_W;
    raster.height = img.naturalHeight || SLIDE_H;
    const ctx = raster.getContext("2d");
    if (!ctx) throw new Error("Could not build the PDF image.");
    ctx.fillStyle = "#05030d";
    ctx.fillRect(0, 0, raster.width, raster.height);
    ctx.drawImage(img, 0, 0);
    const jpegUrl = raster.toDataURL("image/jpeg", 0.86);
    const jpeg = Uint8Array.from(atob(jpegUrl.split(",")[1]), (char) => char.charCodeAt(0));
    return { jpeg, imgW: raster.width, imgH: raster.height };
  } finally {
    host.remove();
  }
}

function jpegPagesToPdf(pages) {
  const encoder = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let length = 0;
  const count = pages.length;
  const objectCount = 2 + count * 3;

  function push(bytes) {
    chunks.push(bytes);
    length += bytes.length;
  }

  function pushText(text) {
    push(encoder.encode(text));
  }

  push(encoder.encode("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n"));

  function startObj(n) {
    offsets[n] = length;
  }

  const kids = pages.map((_, index) => `${3 + index * 3} 0 R`).join(" ");

  startObj(1);
  pushText("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  startObj(2);
  pushText(`2 0 obj\n<< /Type /Pages /Count ${count} /Kids [${kids}] >>\nendobj\n`);

  pages.forEach((page, index) => {
    const pageObj = 3 + index * 3;
    const imageObj = pageObj + 1;
    const contentObj = pageObj + 2;
    const imageName = `Im${index + 1}`;

    startObj(pageObj);
    pushText(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /${imageName} ${imageObj} 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`,
    );

    startObj(imageObj);
    pushText(
      `${imageObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.imgW} /Height ${page.imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
    );
    push(page.jpeg);
    pushText("\nendstream\nendobj\n");

    const content = `q\n${PAGE_W} 0 0 ${PAGE_H} 0 0 cm\n/${imageName} Do\nQ\n`;
    const contentBytes = encoder.encode(content);
    startObj(contentObj);
    pushText(`${contentObj} 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
    push(contentBytes);
    pushText("endstream\nendobj\n");
  });

  const xrefAt = length;
  pushText(`xref\n0 ${objectCount + 1}\n`);
  pushText("0000000000 65535 f \n");
  for (let n = 1; n <= objectCount; n += 1) {
    pushText(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  }
  pushText(
    `trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`,
  );

  const out = new Uint8Array(length);
  let cursor = 0;
  chunks.forEach((chunk) => {
    out.set(chunk, cursor);
    cursor += chunk.length;
  });
  return out;
}

function downloadBytes(bytes, filename) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * @param {HTMLElement[]} slides live painted slides, in order
 * @param {string} filename
 * @param {{ onStatus?: (text: string) => void }} [opts]
 */
export async function downloadPresentationPdf(slides, filename, opts = {}) {
  const list = [...slides].filter((slide) => slide?.dataset?.layout);
  if (!list.length) throw new Error("This presentation has no slides.");
  const pages = [];
  for (let index = 0; index < list.length; index += 1) {
    opts.onStatus?.(`PDF ${index + 1}/${list.length}`);
    await new Promise((resolve) => setTimeout(resolve, 0));
    try {
      pages.push(await slideToJpeg(list[index]));
    } catch (error) {
      const reason = error instanceof Error ? error.message : "capture failed";
      throw new Error(`Slide ${index + 1}: ${reason}`);
    }
  }
  const pdf = jpegPagesToPdf(pages);
  downloadBytes(pdf, filename);
  return pdf;
}
