import {
  addSection,
  buildStarterDataForVariant,
  defaultV3Registry,
  type WebsiteDocumentV3,
} from "../../v3";

/**
 * Create an isolated single-section preview document for the section library.
 * Strips global header/footer chrome, navigation, mobile action bar, and pitch bindings
 * without mutating the source document.
 */
export function createSectionPreviewDocument(
  doc: WebsiteDocumentV3,
  type: string,
  variant: string,
): WebsiteDocumentV3 | null {
  const home = doc.pages.find((p) => p.id === doc.homePageId) ?? doc.pages[0];
  if (!home) return null;

  const base: WebsiteDocumentV3 = {
    ...doc,
    homePageId: home.id,
    pages: [
      {
        id: home.id,
        slug: home.slug,
        title: home.title,
        kind: home.kind,
        chrome: { header: "hidden", footer: "hidden" },
        sections: [],
      },
    ],
    chrome: {
      header: doc.chrome.header,
      footer: doc.chrome.footer,
      navigation: [],
    },
    pitchBindings: undefined,
  };

  const starterData = buildStarterDataForVariant(type, variant, defaultV3Registry, doc);
  const next = addSection(base, home.id, type, variant, {
    starterData,
    registry: defaultV3Registry,
  });

  if (next === base) return null;
  return next;
}
