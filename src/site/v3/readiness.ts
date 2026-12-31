// Local-document checks only. Neither fetches destinations nor verifies claims.
// Drafts remain shareable. Errors identify issues to resolve before real launch.
import { resolveV3LinkTarget } from "./blueprint";
import { defaultV3Registry } from "./starterSchemas";
import { inspectV3PitchBindings } from "./pitch";
import { isContextualFieldVisible, isContextualListItemFieldVisible } from "./studio/contextualControls";
import type { LinkTargetV3, ListItemV3, PageDocumentV3, SectionInstanceV3, WebsiteDocumentV3 } from "./types";

export interface ReadinessIssueV3 {
  severity: "error" | "warning";
  code: "invalid-action" | "example-action" | "missing-action" | "example-contact" |
    "review-claims" | "sample-content" | "repeated-record" | "pitch-binding";
  pageId?: string;
  sectionId?: string;
  label: string;
  detail: string;
}

const asText = (value: unknown) => typeof value === "string" ? value.trim() : "";
const clean = (value: unknown) => asText(value).normalize("NFKC").replace(/\s+/g, " ").toLowerCase();
function asLink(value: unknown): LinkTargetV3 | undefined {
  if (value && typeof value === "object" && "type" in value && "value" in value &&
      typeof value.value === "string" && typeof value.type === "string") return value as LinkTargetV3;
  return undefined;
}

export function isExampleContactOrDestination(value: string): boolean {
  const str = value.trim().toLowerCase();
  const digits = str.replace(/\D/g, "");
  // North-American fictional 555-0100–0199 range (with optional area/country code).
  if (/^[+\d\s().-]+$/.test(str) && /55501\d{2}$/.test(digits)) return true;
  let host = "";
  try {
    host = new URL(str.includes("@") && !str.includes("://")
      ? `https://${str.split("@").at(-1)}` : /^https?:\/\//.test(str) ? str : `https://${str}`).hostname;
  } catch { return false; }
  return /(?:^|\.)(?:example\.(?:com|net|org)|example|invalid|test|localhost)$/.test(host);
}

const REVIEW_CLAIMS = /\b(?:verified (?:review|patient|customer|client)|certified|accredited|licensed|award[- ]winning|guaranteed|\d(?:\.\d)?\s*(?:stars?|\/\s*5|rating)|ships in|in stock|available now|waitlist|[\d,.]+\s*%\s*(?:success|satisfaction))\b/i;
const SAMPLE_CONTENT = /\b(?:illustrative|sample (?:review|client|patient|testimonial|listing|property|home|product|credentials?|claims?)|example (?:review|client|patient|testimonial|listing|property|home|product)|replace (?:before|with)|demonstration content|fictional (?:project|visualization|listing))\b/i;

interface RecordOccurrence {
  page: PageDocumentV3;
  section: SectionInstanceV3;
  name: string;
  fields: Record<string, string>;
  pageTarget?: string;
}

const PRODUCT_FACTS = ["title", "category", "price", "availability", "specs", "dimensions", "materials", "finish", "designer"];
function collectionRecords(page: PageDocumentV3, section: SectionInstanceV3) {
  const items = Array.isArray(section.data.items) ? section.data.items as ListItemV3[] : [];
  const result: Array<{ key: string; row: RecordOccurrence }> = [];
  if (section.variant === "product-spotlight" || section.variant === "glass-feature") {
    const key = asText(section.data.recordKey);
    const isHero = section.variant === "product-spotlight";
    const name = asText(section.data[isHero ? "productTitle" : "heading"]);
    const price = asText(section.data[isHero ? "productPrice" : "price"]);
    if (key && name) result.push({ key: `product:${key}`, row: { page, section, name,
      fields: { title: clean(name), ...(price ? {price:clean(price)} : {}), ...(!isHero && asText(section.data.specs) ? {specs:clean(section.data.specs)} : {}) } } });
  }

  for (const item of items) {
    const product = section.type === "core.gallery" && ["product-catalogue","editorial-products"].includes(section.variant);
    const offer = section.type === "core.project" && section.variant === "offer-collection";
    const timetable = section.type === "core.process" && section.variant === "timetable";
    const galleryProject = section.type === "core.gallery" && ["curated-mosaic","project-journal"].includes(section.variant);
    const project = (section.type === "core.project" && section.variant === "filter-rail") || galleryProject;
    const portfolio = section.type === "core.services" && section.variant === "visual-portfolio";
    const finder = section.type === "core.services" && section.variant === "link-tiles" && section.options?.layout === "finder";
    if (!product && !offer && !project && !portfolio && !finder && !timetable) continue;
    const title = asText(item.title);
    const ref = asLink(item.link);
    if (!title) continue;
    // Stable product IDs are already preserved across the authored catalogue.
    // Project links use an actual local detail-page ID, rather than duplicate title strings.
    // For generic portfolios without individual detail pages, identical named
    // properties are a review hint, not an assumed global data identity.
    const key = product ? `product:${item.id}` : offer ? `offer:${item.id}` : timetable ? (clean(item.recordKey) ? `session:${clean(item.recordKey)}` : "") :
      (project || finder) && ref?.type === "page" ? `detail:${ref.value}` :
      portfolio ? `portfolio:${clean(title)}` : "";
    if (!key) continue;
    const facts = product ? (section.variant === "editorial-products" ? ["title","category","price","specs","dimensions","materials","finish","description"] : PRODUCT_FACTS) : offer ? ["title", "capacity", "configuration", "area", "amenities", "rate", "currency", "rateNote"] : timetable ? ["title", "category", "level", "duration", "description"] : project ? (galleryProject ? ["title"] : ["title", "category"]) :
      portfolio ? ["title", "description", "meta"] : ["title"];
    const fields = Object.fromEntries(facts
      .map(field => [field, clean(item[field])]));
    result.push({ key, row: { page, section, name: title, fields,
      ...(!product && !offer && !portfolio && !timetable && ref?.type === "page" ? { pageTarget: ref.value } : {}) } });
  }
  return result;
}

/** Report differing values; never silently overwrite a selected local record or editorial prose. */
export function inspectCrossPageConsistency(doc: WebsiteDocumentV3): ReadinessIssueV3[] {
  const groups = new Map<string, RecordOccurrence[]>();
  for (const page of doc.pages) for (const section of page.sections) {
    for (const { key, row } of collectionRecords(page, section)) {
      // A finder choice can also be a generic collection (e.g. Buy); only retain actual individual detail pages.
      if (row.pageTarget && !doc.pages.some(p => p.id === row.pageTarget && p.kind === "detail" &&
          p.sections.some(s => s.type === "core.hero") && p.sections.some(s => s.type === "core.project" && s.variant === "editorial-case-study"))) continue;
      const previous = groups.get(key) ?? [];
      previous.push(row);
      groups.set(key, previous);
    }
  }
  const out: ReadinessIssueV3[] = [];
  for (const [key, rows] of groups) {
    const first = rows[0];
    const references = new Map<string, RecordOccurrence>();
    for (const row of rows) {
      const changes = new Map<RecordOccurrence, string[]>();
      for (const [field, value] of Object.entries(row.fields)) {
        const previous = references.get(field);
        if (!previous) { references.set(field, row); continue; }
        if (previous.page.id === row.page.id && previous.section.id === row.section.id && !key.startsWith("session:")) continue;
        if (previous.fields[field] !== value) {
          changes.set(previous, [...(changes.get(previous) ?? []), field]);
        }
      }
      for (const [previous, fields] of changes) out.push({
        severity: "warning", code: "repeated-record", pageId: row.page.id, sectionId: row.section.id,
        label: row.name,
        detail: `Compare ${fields.join(", ")} with “${previous.page.title}” / ${previous.section.id}. This record is edited separately in each section.`,
      });
    }
    if (key.startsWith("detail:") && first.pageTarget) {
      const detail = doc.pages.find(p => p.id === first.pageTarget);
      const heading = detail?.sections.find(s => s.type === "core.hero")?.data.heading;
      if (detail && asText(heading) &&
          (clean(detail.title) !== first.fields.title || clean(heading) !== first.fields.title)) out.push({
        severity: "warning", code: "repeated-record", pageId: first.page.id, sectionId: first.section.id,
        label: first.name,
        detail: `Check the listing name against the linked “${detail.title}” detail page and its heading. Editorial titles may intentionally differ.`,
      });
    }
  }
  for (const page of doc.pages) {
    if (page.kind !== "detail") continue;
    const details = page.sections.find(section => section.variant === "editorial-products" && Array.isArray(section.data.items) && section.data.items.length === 1);
    const row = details && Array.isArray(details.data.items) ? details.data.items[0] : undefined;
    const hero = page.sections.find(section => section.type === "core.hero");
    if (row && hero && (clean(page.title) !== clean(row.title) || clean(hero.data.heading) !== clean(row.title))) out.push({
      severity:"warning",code:"repeated-record",pageId:page.id,sectionId:details?.id,label:asText(row.title),
      detail:"Check the product detail page title and headline against the linked product name.",
    });
  }
  const sessionDirectories = doc.pages.flatMap(page => page.sections.filter(section =>
    section.type === "core.process" && section.variant === "timetable" && section.options?.scheduleLayout === "directory"));
  if (sessionDirectories.length) {
    const directoryRefs = new Set(sessionDirectories.flatMap(section => Array.isArray(section.data.items)
      ? section.data.items.map(item => clean(item.recordKey)).filter(Boolean) : []));
    for (const page of doc.pages) for (const section of page.sections) {
      if (section.type !== "core.process" || section.variant !== "timetable" ||
          section.options?.scheduleLayout === "directory" || !Array.isArray(section.data.items)) continue;
      for (const item of section.data.items) if (clean(item.recordKey) && !directoryRefs.has(clean(item.recordKey))) out.push({
        severity: "warning", code: "repeated-record", pageId: page.id, sectionId: section.id,
        label: asText(item.title), detail: "This session reference has no matching directory entry. Check the reference or clear it if the session is independent.",
      });
    }
  }
  // A single full catalogue provides an unambiguous expected count. Other
  // catalogue sections may intentionally show a smaller featured selection.
  const fullCatalogues = doc.pages.flatMap(page => page.sections.filter(section =>
    section.type === "core.gallery" && section.variant === "product-catalogue" &&
    section.options?.layout === "grid" && Array.isArray(section.data.items),
  ).map(section => ({ page, section })));
  if (fullCatalogues.length === 1) {
    const catalogue = fullCatalogues[0];
    const products = catalogue.section.data.items as ListItemV3[];
    const count = products.length;
    // Room annotations are editable legacy strings; match a unique catalogue
    // title rather than assuming separate records or mutating editorial copy.
    for (const page of doc.pages) for (const section of page.sections) {
      if (section.type !== "core.gallery" || section.variant !== "room-hotspots" || !Array.isArray(section.data.items)) continue;
      for (const room of section.data.items as ListItemV3[]) {
        for (const line of asText(room.hotspots).split("\n")) {
          const [title, specs, price, coordinates] = line.split("|").map(part => part.trim());
          if (!title || !coordinates || !price) continue;
          const matching = products.filter(product => clean(product.title) === clean(title));
          if (matching.length === 1 && clean(price) === clean(matching[0].price) && clean(specs) === clean(matching[0].specs)) continue;
          out.push({ severity: "warning", code: "repeated-record", pageId: page.id, sectionId: section.id,
              label: title, detail: matching.length === 1
                ? `Check the room annotation’s price and specification against “${catalogue.page.title}”.`
                : `This priced room annotation has no unique title match in “${catalogue.page.title}”. Confirm the intended item and its facts.` });
        }
      }
    }
    const checkCount = (label: string, pageId: string, sectionId: string) => {
      const match = /(?:catalogue|catalog|archive)(?:\s*\(\s*(\d+)\s*\)|[^\d]{0,18}(\d+)\s*(?:pieces|products|editions))/i.exec(label);
      if (match && Number(match[1] ?? match[2]) !== count) out.push({
        severity: "warning", code: "repeated-record", pageId, sectionId, label,
        detail: `The full catalogue on “${fullCatalogues[0].page.title}” contains ${count} pieces. Check the displayed count.`,
      });
    };
    for (const key of ["primaryLabel", "ctaLabel"]) {
      checkCount(asText(doc.chrome.header.data[key]), doc.homePageId, doc.chrome.header.id);
    }
    for (const item of doc.chrome.navigation) checkCount(item.label, doc.homePageId, doc.chrome.header.id);
    for (const page of doc.pages) for (const section of page.sections) {
      if (section.type === "core.gallery" && section.variant === "product-catalogue") {
        checkCount(asText(section.data.footerCtaLabel), page.id, section.id);
      }
    }
  }
  return out;
}

/** Advisory before client handoff; only a real destination validation error is a launch blocker. */
export function inspectDemoReadiness(doc: WebsiteDocumentV3): ReadinessIssueV3[] {
  const out: ReadinessIssueV3[] = [];
  const add = (issue: ReadinessIssueV3) => { out.push(issue); };
  function checkLink(link: LinkTargetV3 | undefined, label: string, pageId: string, sectionId?: string, required = false) {
    if (!link) {
      if (required) add({ severity: "error", code: "missing-action", label, pageId, sectionId,
        detail: "Choose a destination for this action before going live." });
      return;
    }
    if (!resolveV3LinkTarget(link, doc, pageId)) {
      add({ severity: "error", code: "invalid-action", label, pageId, sectionId,
        detail: "This action has no valid local page, section or supported address." });
    } else if (["phone", "email", "url"].includes(link.type) && isExampleContactOrDestination(link.value)) {
      add({ severity: "error", code: "example-action", label, pageId, sectionId,
        detail: "This action leads to an example destination. Configure the real destination before going live." });
    }
  }
  const body = doc.pages.flatMap(page => page.sections.map(section => ({ pageId: page.id, section })));
  const placements = [
    ...body,
    { pageId: doc.homePageId, section: doc.chrome.header },
    { pageId: doc.homePageId, section: doc.chrome.footer },
  ];
  for (const { section, pageId } of placements) {
    const variant = defaultV3Registry.getVariant(section.type, section.variant);
    if (!variant) continue;
    const label = defaultV3Registry.getComponent(section.type)?.label ?? section.variant;
    let sample = false;
    let claims = false;
    const inspectText = (value: unknown) => {
      if (typeof value !== "string") return;
      if (SAMPLE_CONTENT.test(value)) sample = true;
      if (REVIEW_CLAIMS.test(value)) claims = true;
    };
    const checkField = (field: { key: string; label: string; kind: string }, value: unknown, suffix = "") => {
      if (field.kind === "link") checkLink(asLink(value), `${label}: ${field.label}${suffix}`, pageId, section.id);
      else if (field.kind === "text" || field.kind === "multiline") inspectText(value);
    };
    for (const field of variant.fields) {
      if (!isContextualFieldVisible(section, field.key)) continue;
      const value = section.data[field.key];
      if (field.kind === "list" && Array.isArray(value)) {
        value.forEach((item, index) => {
          for (const itemField of field.itemFields) if (isContextualListItemFieldVisible(section, itemField.key)) checkField(itemField, item[itemField.key], ` (item ${index + 1})`);
        });
      } else checkField(field, value);
    }
    if (section.variant === "timetable" && Array.isArray(section.data.items)) {
      for (const item of section.data.items) {
        if (section.options?.scheduleLayout !== "directory" && (!asText(item.day) || !asText(item.time))) add({
          severity: "warning", code: "sample-content", label: asText(item.title), pageId, sectionId: section.id,
          detail: "Confirm the session day and time; missing information is shown as unconfirmed.",
        });
        if (section.options?.showActions !== false && asText(item.linkLabel) && !asLink(item.link)) add({
          severity: "warning", code: "missing-action", label: asText(item.title), pageId, sectionId: section.id,
          detail: "Choose the session enquiry or external destination.",
        });
      }
    }
    if (section.variant === "offer-collection" && Array.isArray(section.data.items)) {
      for (const item of section.data.items) {
        if (asText(item.linkLabel) && !asLink(item.link)) {
          add({ severity: "warning", code: "missing-action", label: asText(item.title),
            pageId, sectionId: section.id, detail: "Configure the offer's enquiry or detail destination." });
        }
        if (section.options?.showRates === true && asText(item.rate) &&
            (!asText(item.currency) || !asText(item.rateNote))) {
          add({ severity: "warning", code: "review-claims", label: asText(item.title),
            pageId, sectionId: section.id, detail: "Confirm currency and rate context (for example, per night and whether illustrative) before showing a rate." });
        }
      }
    }
    // Poster footer stores a historical label|destination list as prose. Inspect
    // the same authored destinations without changing that existing document shape.
    if (section.type === "core.footer" && section.variant === "poster-wordmark") {
      for (const key of ["col1Links", "col2Links", "col3Links"]) {
        for (const line of asText(section.data[key]).split("\n").filter(Boolean)) {
          const [linkLabel, destination] = line.split("|").map(value => value.trim());
          checkLink(destination ? { type: /^https?:/i.test(destination) ? "url" : "page", value: destination } : undefined,
            `Footer: ${linkLabel || "Unlabelled link"}`, pageId, section.id, true);
        }
      }
    }
    for (const button of variant.buttons ?? []) {
      const action = section.buttons?.[button.id]?.link;
      if (action) checkLink(action, `${label}: ${button.label}`, pageId, section.id);
      else if (asText(section.data[button.labelKey]) &&
          ["core.hero", "core.header", "core.cta"].includes(section.type) &&
          ["primary", "cta"].includes(button.id) &&
          !asLink(section.data.ctaLink) && !asLink(section.data.primaryCtaLink) && !asLink(section.data.primaryLink)) {
        // Some hero variants provide intrinsic gallery/form controls rather than links.
        add({ severity: "warning", code: "missing-action", label: `${label}: ${button.label}`, pageId, sectionId: section.id,
          detail: "Check that the visible main action leads somewhere useful. Configure its button destination if needed." });
      }
    }
    if (sample || section.type === "core.testimonials" || section.type === "core.team" || section.type === "core.logos") {
      add({ severity: "warning", code: sample ? "sample-content" : "review-claims", label, pageId, sectionId: section.id,
        detail: sample ? "Illustrative content remains. Replace it with real business information before commercial launch." :
          "Confirm the identities, quotes, partner marks, biographies or permissions behind this content." });
    }
    if (claims || section.type === "core.stats" || section.variant === "credential-directory") {
      add({ severity: "warning", code: "review-claims", label, pageId, sectionId: section.id,
        detail: "Verify any figures, availability, ratings, certifications or credentials against reliable business records." });
    }
  }
  for (const item of doc.chrome.navigation) {
    checkLink(item.target, `Navigation: ${item.label}`, doc.homePageId, doc.chrome.header.id, true);
    for (const child of item.children ?? []) {
      checkLink(child.target, `Navigation: ${child.label}`, doc.homePageId, doc.chrome.header.id, true);
    }
  }
  const mobile = doc.chrome.mobileActionBar;
  if (mobile?.enabled && mobile.primaryLabel) checkLink(mobile.primaryTarget, "Mobile primary action", doc.homePageId, undefined, true);
  if ([doc.brand.phone, doc.brand.email, doc.brand.whatsapp].some(v => v && isExampleContactOrDestination(v))) {
    add({ severity: "warning", code: "example-contact", label: "Business contact details",
      detail: "Some contact details are demo values. Enter the client's genuine details." });
  }
  if (!doc.brand.phone && !doc.brand.email && !doc.brand.whatsapp) {
    add({ severity: "warning", code: "missing-action", label: "Business contact details",
      detail: "No phone, email or WhatsApp contact is set. Confirm a meaningful contact action before launch." });
  }
  for (const binding of inspectV3PitchBindings(doc)) {
    if (binding.status === "invalid") add({ severity: "warning", code: "pitch-binding", pageId: binding.pageId,
      sectionId: binding.sectionId, label: binding.label, detail: binding.reason });
  }
  return [...out, ...inspectCrossPageConsistency(doc)].sort((a, b) => Number(b.severity === "error") - Number(a.severity === "error"));
}
