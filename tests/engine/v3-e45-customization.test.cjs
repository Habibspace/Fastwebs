const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "../..");
const OUT = process.env.TEST_OUT;
const v3 = {
  ...require(path.join(OUT, "site/v3/index.js")),
  ...require(path.join(OUT, "site/v3/maisonBlueprint.js")),
};
const {
  resolveInlineText,
  resolveInlineFieldPath,
  applyInlineText,
  parseInlineTextMessage,
} = require(path.join(OUT, "site/v3/preview/inlineText.js"));
const {
  handlePreviewSnapshotRequest,
  SIGNED_URL_TTL_SECONDS,
} = require(path.join(OUT, "_edge/handler.js"));

const OWNER_ID = "owner_e45_test";
const WEBSITE_ID = "site_e45_test01";
const CLOUD_LOGO_URI = `storage://website-media/${OWNER_ID}/${WEBSITE_ID}/brand_logo_01.png`;

test("e4.5 content defaults: distinguishes undefined fallback from explicit empty string and restores via updateSectionData/updateListItem", () => {
  let doc = v3.createMaisonWebsiteDocument();
  const page = doc.pages.find((p) => p.id === doc.homePageId);
  const gallerySection = page.sections.find((s) => s.type === "core.gallery" && s.variant === "curated-mosaic");
  assert.ok(gallerySection);
  assert.ok(Array.isArray(gallerySection.data.items) && gallerySection.data.items.length > 0);

  const firstItem = gallerySection.data.items[0];
  assert.equal(firstItem.indexLabel, undefined);
  assert.equal(firstItem.linkLabel, undefined);

  // Undefined -> resolves effective default ("01", "View")
  const effIndex = v3.resolveEffectiveListItemDisplayValue(
    gallerySection,
    "items",
    0,
    firstItem.indexLabel,
    "indexLabel",
  );
  assert.equal(effIndex.value, "01");
  assert.equal(effIndex.isOverridden, false);
  assert.equal(effIndex.spec?.restoreKind, "automatic");

  const effLink = v3.resolveEffectiveListItemDisplayValue(
    gallerySection,
    "items",
    0,
    firstItem.linkLabel,
    "linkLabel",
  );
  assert.equal(effLink.value, "View");
  assert.equal(effLink.isOverridden, false);
  assert.equal(effLink.spec?.restoreKind, "default");

  // Setting explicit "" hides label rather than falling back to default
  doc = v3.updateListItem(doc, page.id, gallerySection.id, "items", firstItem.id, { linkLabel: "" });
  const updatedSection = doc.pages.find((p) => p.id === page.id).sections.find((s) => s.id === gallerySection.id);
  const effHidden = v3.resolveEffectiveListItemDisplayValue(
    updatedSection,
    "items",
    0,
    updatedSection.data.items[0].linkLabel,
    "linkLabel",
  );
  assert.equal(effHidden.value, "");
  assert.equal(effHidden.isOverridden, true);
  assert.equal(v3.optionalDisplayText(updatedSection.data.items[0].linkLabel, "View"), "");

  // Passing undefined clears key back to omitted default
  doc = v3.updateListItem(doc, page.id, gallerySection.id, "items", firstItem.id, { linkLabel: undefined });
  const restoredSection = doc.pages.find((p) => p.id === page.id).sections.find((s) => s.id === gallerySection.id);
  assert.equal("linkLabel" in restoredSection.data.items[0], false);
  assert.equal(v3.optionalDisplayText(restoredSection.data.items[0].linkLabel, "View"), "View");

  // Scalar default & clear via updateSectionData (core.faq/accordion eyebrow or core.contact labels)
  const contactPage = doc.pages.find((p) => p.sections.some((s) => s.type === "core.contact"));
  const contactSection = contactPage.sections.find((s) => s.type === "core.contact");
  const defaultAddrLabel = v3.resolveEffectiveScalarDisplayValue(contactSection, "addressLabel");
  assert.equal(defaultAddrLabel.value, "Address");
  assert.equal(defaultAddrLabel.isOverridden, false);

  doc = v3.updateSectionData(doc, contactPage.id, contactSection.id, "addressLabel", "");
  const hiddenAddrSec = doc.pages.find((p) => p.id === contactPage.id).sections.find((s) => s.id === contactSection.id);
  assert.equal(hiddenAddrSec.data.addressLabel, "");
  assert.equal(v3.resolveEffectiveScalarDisplayValue(hiddenAddrSec, "addressLabel").value, "");

  doc = v3.updateSectionData(doc, contactPage.id, contactSection.id, "addressLabel", undefined);
  const restoredContact = doc.pages.find((p) => p.id === contactPage.id).sections.find((s) => s.id === contactSection.id);
  assert.equal("addressLabel" in restoredContact.data, false);
  assert.equal(v3.resolveEffectiveScalarDisplayValue(restoredContact, "addressLabel").value, "Address");

  // Inline text works on default-backed optional display fields and clears/saves cleanly
  const inlineResolved = resolveInlineFieldPath(doc, page.id, gallerySection.id, "items[0].linkLabel");
  assert.ok(inlineResolved);
  assert.equal(inlineResolved.value, "View");
  const afterInline = applyInlineText(doc, {
    pageId: page.id,
    sectionId: gallerySection.id,
    field: "items",
    itemId: firstItem.id,
    itemField: "linkLabel",
    variant: gallerySection.variant,
    previous: "View",
    value: "Open work",
  });
  assert.equal(
    afterInline.pages.find((p) => p.id === page.id).sections.find((s) => s.id === gallerySection.id).data.items[0].linkLabel,
    "Open work",
  );
  assert.equal(v3.parseWebsiteDocumentV3(afterInline).ok, true);
});

test("e4.5 schema & component integrity: new optional labels and ornament toggles validate on variants", () => {
  const servicesCards = v3.defaultV3Registry.getVariant("core.services", "cards");
  assert.ok(servicesCards);
  assert.ok(servicesCards.options.some((o) => o.key === "showEyebrowRule" && o.defaultValue === true));
  assert.ok(servicesCards.options.some((o) => o.key === "showItemNumbers" && o.defaultValue === true));
  const cardsItems = servicesCards.fields.find((f) => f.key === "items");
  assert.ok(cardsItems.itemFields.some((f) => f.key === "indexLabel" && f.required === false));
  assert.ok(cardsItems.itemFields.some((f) => f.key === "linkLabel" && f.required === false));

  const faqAcc = v3.defaultV3Registry.getVariant("core.faq", "accordion");
  assert.ok(faqAcc.options.some((o) => o.key === "showEyebrowRule" && o.defaultValue === true));
  assert.ok(faqAcc.options.some((o) => o.key === "showItemNumbers" && o.defaultValue === true));

  const legalStd = v3.defaultV3Registry.getVariant("core.legal", "standard");
  assert.ok(legalStd.fields.some((f) => f.key === "lastUpdatedLabel" && f.required === false));

  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
  const headerSrc = read("src/site/v3/components/V3Header.tsx");
  const footerSrc = read("src/site/v3/components/V3Footer.tsx");
  assert.match(headerSrc, /data-v3-field=\{`nav\.\$\{item\.id\}\.label`\}/);
  assert.match(headerSrc, /data-v3-field=\{`nav\.\$\{child\.id\}\.label`\}/);
  assert.match(footerSrc, /nav\.\$\{entry\.id\}\.label/);
});

test("e4.5 navigation: operations (find, addChild, move, reorder, remove) and nav.<id>.label inline editing", () => {
  let doc = v3.createMaisonWebsiteDocument();
  const topA = doc.chrome.navigation[0];
  const topB = doc.chrome.navigation[1];
  assert.ok(topA && topB);

  // Add nested child item
  doc = v3.addNavChildItem(doc, topA.id, {
    label: "Philosophy",
    target: { type: "page", value: "page-studio" },
  });
  const parentFound = v3.findNavItem(doc.chrome.navigation, topA.id);
  assert.ok(parentFound && Array.isArray(parentFound.children) && parentFound.children.length === 1);
  const childA = parentFound.children[0];
  assert.ok(v3.findNavItem(doc.chrome.navigation, childA.id));

  // Add second child and move/reorder
  doc = v3.addNavChildItem(doc, topA.id, {
    label: "Atelier",
    target: { type: "page", value: "page-services" },
  });
  const parentAfterTwo = v3.findNavItem(doc.chrome.navigation, topA.id);
  const childB = parentAfterTwo.children[1];
  doc = v3.moveNavChildItem(doc, topA.id, childB.id, -1);
  assert.deepEqual(
    v3.findNavItem(doc.chrome.navigation, topA.id).children.map((c) => c.id),
    [childB.id, childA.id],
  );

  // Move top-level item
  const originalTopIds = doc.chrome.navigation.map((n) => n.id);
  doc = v3.moveNavItem(doc, topA.id, 1);
  assert.equal(doc.chrome.navigation[0].id, topB.id);
  assert.equal(doc.chrome.navigation[1].id, topA.id);
  assert.equal(doc.chrome.navigation.length, originalTopIds.length);

  // Inline text editing on top-level and child nav.<id>.label across header/footer
  const headerId = doc.chrome.header.id;
  const pageId = doc.homePageId;
  const resolvedChild = resolveInlineFieldPath(doc, pageId, headerId, `nav.${childB.id}.label`);
  assert.ok(resolvedChild);
  assert.equal(resolvedChild.value, "Atelier");
  assert.equal(resolvedChild.multiline, false);
  assert.equal(resolvedChild.navItemId, childB.id);

  // Rejects non-chrome sections, multiline, or blank nav label
  const bodySection = doc.pages.find((p) => p.id === pageId).sections[0];
  assert.equal(resolveInlineFieldPath(doc, pageId, bodySection.id, `nav.${topA.id}.label`), null);
  assert.equal(
    parseInlineTextMessage(
      {
        type: "v3-preview:inline-text",
        pageId,
        sectionId: headerId,
        field: `nav.${childB.id}.label`,
        variant: doc.chrome.header.variant,
        previous: "Atelier",
        value: "   ",
      },
      { doc, pageId, selectable: true },
    ),
    null,
  );
  assert.equal(
    parseInlineTextMessage(
      {
        type: "v3-preview:inline-text",
        pageId,
        sectionId: headerId,
        field: `nav.${childB.id}.label`,
        variant: doc.chrome.header.variant,
        previous: "Atelier",
        value: "Line 1\nLine 2",
      },
      { doc, pageId, selectable: true },
    ),
    null,
  );

  const validMsg = parseInlineTextMessage(
    {
      type: "v3-preview:inline-text",
      pageId,
      sectionId: headerId,
      field: `nav.${childB.id}.label`,
      variant: doc.chrome.header.variant,
      previous: "Atelier",
      value: "Craft",
    },
    { doc, pageId, selectable: true },
  );
  assert.ok(validMsg);
  doc = applyInlineText(doc, validMsg);
  assert.equal(v3.findNavItem(doc.chrome.navigation, childB.id).label, "Craft");

  // Remove child cleans children array when empty
  doc = v3.removeNavChildItem(doc, topA.id, childB.id);
  doc = v3.removeNavChildItem(doc, topA.id, childA.id);
  assert.equal(v3.findNavItem(doc.chrome.navigation, topA.id).children, undefined);

  // Empty top-level navigation allowed
  doc = v3.setNavigation(doc, []);
  assert.equal(doc.chrome.navigation.length, 0);
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
});

test("e4.5 brand identity: validates, normalizes, salvages, edits, and signs cloud brand.logo URIs", async () => {
  let doc = {
    ...v3.createMaisonWebsiteDocument(),
    websiteId: WEBSITE_ID,
  };

  // updateV3BrandIdentity accepts logo + logoMode
  const res = v3.updateV3BrandIdentity(doc, {
    logo: { url: CLOUD_LOGO_URI, alt: "Maison crest" },
    logoMode: "both",
  });
  assert.equal(res.ok, true);
  doc = res.doc;
  assert.equal(doc.brand.logo.url, CLOUD_LOGO_URI);
  assert.equal(doc.brand.logo.alt, "Maison crest");
  assert.equal(doc.brand.logoMode, "both");

  // Rejects unsafe javascript: logo URL
  const unsafeRes = v3.updateV3BrandIdentity(doc, {
    logo: { url: "javascript:alert(1)", alt: "Bad" },
  });
  assert.equal(unsafeRes.ok, false);

  // Rejects invalid logoMode
  const badModeRes = v3.updateV3BrandIdentity(doc, {
    logoMode: "icon-only",
  });
  assert.equal(badModeRes.ok, false);

  // Normalization strips empty placeholder logo & cleans redundant text mode when absent
  const normalizedEmpty = v3.normalizeWebsiteDocumentV3(
    {
      ...doc,
      brand: {
        ...doc.brand,
        logo: { url: "", alt: "" },
        logoMode: "text",
      },
    },
    v3.defaultV3Registry,
  );
  assert.equal(normalizedEmpty.brand.logo, undefined);
  assert.equal(normalizedEmpty.brand.logoMode, undefined);

  // Salvage recovers valid brand.logo and brand.logoMode
  const salvaged = v3.salvageWebsiteDocumentV3(doc);
  assert.ok(salvaged.ok);
  assert.equal(salvaged.doc.brand.logo.url, CLOUD_LOGO_URI);
  assert.equal(salvaged.doc.brand.logoMode, "both");

  // Cloud media collection and replacement include brand.logo
  const uris = v3.collectCloudMediaUris(doc);
  assert.ok(uris.includes(CLOUD_LOGO_URI));

  const signedLogoUrl = `https://signed.example.com/${OWNER_ID}/${WEBSITE_ID}/brand_logo_01.png`;
  const replaced = v3.replaceCloudMediaUris(doc, new Map([[CLOUD_LOGO_URI, signedLogoUrl]]));
  assert.equal(replaced.brand.logo.url, signedLogoUrl);
  assert.equal(doc.brand.logo.url, CLOUD_LOGO_URI);

  // Preview snapshot Edge Function authorizes and signs brand.logo cloud media URIs
  let requestedPaths = [];
  const backend = {
    async findPreviewByTokenAndSlug(token, slug) {
      return {
        ok: true,
        record: {
          website_id: WEBSITE_ID,
          owner_id: OWNER_ID,
          slug,
          document: { ...doc, _snapshotToken: token },
          created_at: "2026-12-11T00:00:00Z",
          revoked_at: null,
        },
      };
    },
    async createSignedUrls(objectPaths, expiresInSeconds) {
      assert.equal(expiresInSeconds, SIGNED_URL_TTL_SECONDS);
      requestedPaths = objectPaths;
      return {
        ok: true,
        urls: objectPaths.map((p) => ({
          path: p,
          signedUrl: `https://signed.example.com/${p}?sig=ok`,
        })),
      };
    },
  };

  const response = await handlePreviewSnapshotRequest(
    new Request("https://example.com/preview-snapshot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: "maison-test", token: "tok_e45_valid_token_0001" }),
    }),
    backend,
  );
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.ok, true);
  assert.ok(requestedPaths.includes(`${OWNER_ID}/${WEBSITE_ID}/brand_logo_01.png`));
  assert.equal(
    payload.signedMediaUrls[CLOUD_LOGO_URI],
    `https://signed.example.com/${OWNER_ID}/${WEBSITE_ID}/brand_logo_01.png?sig=ok`,
  );
});
