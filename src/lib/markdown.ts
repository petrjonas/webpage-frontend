import { marked } from "marked";
import DOMPurify from "dompurify";

marked.setOptions({ breaks: true, gfm: true });

// Per-render image counter, reset before each sanitize() call. Safe because
// DOMPurify runs the hook synchronously and JS is single-threaded.
let imgIndex = 0;

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  const el = node as Element;
  if (el.tagName === "IMG") {
    el.setAttribute("loading", "lazy");
    el.setAttribute("decoding", "async");
    const side = imgIndex++ % 2 === 0 ? "md-img-left" : "md-img-right";
    const existing = el.getAttribute("class");
    el.setAttribute("class", existing ? `${existing} ${side}` : side);
  }
  // Any link opening a new tab must not leak window.opener (reverse tabnabbing).
  if (el.tagName === "A" && el.getAttribute("target") === "_blank") {
    el.setAttribute("rel", "noopener noreferrer");
  }
});

/**
 * Render trusted (admin-authored) Markdown to sanitized HTML.
 * Images get loading="lazy" + decoding="async" for SEO/perf and are
 * styled so they can be opened in the lightbox.
 */
export function renderMarkdown(md: string): string {
  const raw = marked.parse(md ?? "", { async: false }) as string;
  imgIndex = 0;
  return DOMPurify.sanitize(raw, {
    ADD_ATTR: ["loading", "decoding", "target", "rel", "srcset", "sizes"],
  });
}
