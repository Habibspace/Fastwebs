// Read-only editor diagnostics. Do not run in public/visitor renderers.
export interface ContentFitIssue {
  sectionId: string;
  fieldKey: string;
}

const FIELD_SELECTOR = "[data-v3-field], [data-button-slot]";
const TOLERANCE = 2;

interface HorizontalBounds { left: number; right: number }
export function textExceedsBounds(rect: HorizontalBounds, bounds: HorizontalBounds): boolean {
  return rect.right - rect.left > TOLERANCE &&
    (rect.left < bounds.left - TOLERANCE || rect.right > bounds.right + TOLERANCE);
}

/**
 * Measure visible text fragments (not cards, transforms or images) at the
 * real iframe viewport. Scrollable horizontal rails are intentional: only
 * consider clip boundaries inside them. Non-editable decoration and SR-only
 * labels are exempt. Visually displayed aria-hidden text still needs to fit.
 */
export function measureContentFit(root: HTMLElement): ContentFitIssue[] {
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  if (!view) return [];
  const width = doc.documentElement.clientWidth;
  if (width <= 0) return [];
  const issues = new Map<string, ContentFitIssue>();
  const styles = new Map<HTMLElement, CSSStyleDeclaration>();
  const styleFor = (el: HTMLElement) => {
    const cached = styles.get(el);
    if (cached) return cached;
    const style = view.getComputedStyle(el);
    styles.set(el, style);
    return style;
  };
  const range = doc.createRange();
  // Text belongs to its closest editable field, so nested markers do not
  // produce duplicate warnings.
  const walker = doc.createTreeWalker(root, 4); // NodeFilter.SHOW_TEXT
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.textContent?.trim()) continue;
    const el = node.parentElement;
    const field = el?.closest<HTMLElement>(FIELD_SELECTOR);
    const section = field?.closest<HTMLElement>("[data-v3-section-id]");
    if (!field || !section || !root.contains(section) ||
        el?.closest("[data-v3-decoration], [hidden], .sr-only, [data-v3-inline-editor]")) continue;
    const sectionId = section.dataset.v3SectionId;
    const fieldKey = field.dataset.v3Field ?? (field.dataset.buttonSlot ? `button:${field.dataset.buttonSlot}` : "");
    if (!sectionId || !fieldKey || issues.has(`${sectionId}:${fieldKey}`)) continue;

    let ancestor: HTMLElement | null = el;
    const clipping: HorizontalBounds[] = [];
    let viewportApplies = true;
    let isVisible = true;
    while (ancestor && ancestor !== root.parentElement) {
      const style = styleFor(ancestor);
      if (style.visibility === "hidden" || style.display === "none" || style.opacity === "0") {
        isVisible = false;
        break;
      }
      // Visually hidden accessible labels use a tiny explicitly clipped box
      // (e.g. the showcase circular icon action), not a failed text layout.
      if (ancestor.clientWidth <= 2 && ancestor.clientHeight <= 2 &&
          (style.clipPath !== "none" || style.clip !== "auto")) {
        isVisible = false;
        break;
      }
      const overflow = style.overflowX;
      if ((overflow === "auto" || overflow === "scroll") && ancestor.scrollWidth > ancestor.clientWidth + TOLERANCE) {
        viewportApplies = false;
        break;
      }
      if ((overflow === "hidden" || overflow === "clip" || overflow === "auto" || overflow === "scroll") && ancestor.clientWidth > 0) {
        const bounds = ancestor.getBoundingClientRect();
        clipping.push({ left: bounds.left + ancestor.clientLeft, right: bounds.left + ancestor.clientLeft + ancestor.clientWidth });
      }
      ancestor = ancestor.parentElement;
    }
    if (!isVisible) continue;
    if (viewportApplies) clipping.push({ left: 0, right: width });
    range.selectNodeContents(node);
    if (Array.from(range.getClientRects()).some(rect => rect.height > TOLERANCE &&
        clipping.some(bounds => textExceedsBounds(rect, bounds)))) {
      issues.set(`${sectionId}:${fieldKey}`, { sectionId, fieldKey });
      if (issues.size >= 8) break;
    }
  }
  return [...issues.values()];
}

export function parseContentFitReport(raw: unknown, pageId: string, allowedSectionIds: ReadonlySet<string>): ContentFitIssue[] | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const msg = raw as { pageId?: unknown; issues?: unknown };
  if (msg.pageId !== pageId || !Array.isArray(msg.issues) || msg.issues.length > 8) return undefined;
  if (!msg.issues.every(issue => issue && typeof issue === "object" &&
    typeof issue.sectionId === "string" && allowedSectionIds.has(issue.sectionId) &&
    typeof issue.fieldKey === "string" && /^[a-zA-Z0-9_.:\x5B\x5D-]{1,120}$/.test(issue.fieldKey))) return undefined;
  return msg.issues.map(issue => ({ sectionId: issue.sectionId, fieldKey: issue.fieldKey }));
}
