// Fastwebs v3 Website Document Foundation tests:
// Registry, blueprint materialization & independence, schema validation & normalization,
// chrome overrides, repeatable lists, immutable operations, variant migration, and salvage.
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

const v3 = req("site/v3/index.js");

function deepFreeze(obj) {
  if (obj && typeof obj === "object" && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const val of Object.values(obj)) deepFreeze(val);
  }
  return obj;
}

function makeSampleBlueprint(overrides = {}) {
  return {
    id: "harbor-architecture",
    version: 1,
    name: "Harbor Atelier",
    description: "Multi-page architecture practice blueprint",
    industryCategory: "Architecture",
    defaultBrand: {
      name: "Harbor Studio",
      phone: "(555) 234-9900",
      email: "hello@harborstudio.example",
      address: "140 Pier Way, Seattle, WA",
      hours: "Mon–Fri 9:00–17:30",
      linkedin: "harbor-studio",
    },
    design: {
      theme: "light",
      paletteId: "slate-stone",
      brandTheme: {
        preset: "slate-stone",
        primary: "#1E293B",
        accent: "#B45309",
      },
      fontPairingId: "editorial-sans",
      headingFont: "sans",
    },
    chrome: {
      header: {
        id: "hdr-main",
        type: "core.header",
        variant: "navigation",
        options: { sticky: true, showPhone: true },
        data: {
          tagline: "Residential & Civic Design",
          ctaLabel: "Book Consultation",
          ctaLink: { type: "page", value: "page-about" },
        },
        buttons: {
          cta: {
            link: { type: "page", value: "page-about" },
          },
        },
      },
      footer: {
        id: "ftr-main",
        type: "core.footer",
        variant: "multi-column",
        data: {
          summary: "Thoughtful spatial design across the Pacific Northwest.",
          copyright: "© 2026 {{name}}. All rights reserved.",
          quickLinks: [
            { id: "ql-1", label: "About", target: { type: "page", value: "page-about" } },
            { id: "ql-2", label: "Privacy", target: { type: "page", value: "page-privacy" } },
          ],
        },
      },
      navigation: [
        { id: "nav-home", label: "Home", target: { type: "page", value: "page-home" } },
        {
          id: "nav-about",
          label: "Studio",
          target: { type: "page", value: "page-about" },
          children: [
            { id: "nav-faq", label: "FAQ", target: { type: "section", value: "sec-faq", pageId: "page-about" } },
          ],
        },
      ],
      mobileActionBar: {
        enabled: true,
        phoneAction: true,
        primaryLabel: "Consult",
        primaryTarget: { type: "phone", value: "(555) 234-9900" },
      },
    },
    homePageId: "page-home",
    pages: [
      {
        id: "page-home",
        slug: "/",
        title: "Home",
        kind: "home",
        chrome: { header: "overlay", footer: "inherit" },
        sections: [
          {
            id: "sec-hero",
            type: "core.hero",
            variant: "split-photo",
            data: {
              eyebrow: "Architecture & Interiors",
              heading: "Spaces shaped by daylight and craft",
              body: "We design residential and civic environments built to endure.",
              primaryCtaLabel: "View Studio",
              secondaryCtaLabel: "Call Us",
              media: {
                url: "https://images.example.com/studio-hero.jpg",
                alt: "Timber and concrete courtyard pavilion",
                focalPoint: { x: 0.5, y: 0.4 },
              },
            },
            buttons: {
              primary: { style: "solid", size: "large", link: { type: "page", value: "page-about" } },
              secondary: { link: { type: "phone", value: "(555) 234-9900" } },
            },
          },
          {
            id: "sec-services",
            type: "core.services",
            variant: "cards",
            data: {
              eyebrow: "Capabilities",
              heading: "Core architectural disciplines",
              items: [
                {
                  id: "srv-1",
                  icon: "building",
                  title: "Feasibility & Masterplanning",
                  description: "Site analysis, zoning strategy, and early spatial studies.",
                  link: { type: "page", value: "page-about" },
                },
                {
                  id: "srv-2",
                  icon: "home",
                  title: "Custom Residences",
                  description: "Full architectural and interior delivery from concept to handover.",
                },
              ],
            },
          },
          {
            id: "sec-folio",
            type: "signature.atelier-showcase",
            variant: "editorial",
            data: {
              heading: "Selected Works",
              projects: [
                {
                  id: "proj-1",
                  title: "Bainbridge Courtyard House",
                  location: "Washington",
                  image: { url: "/images/bainbridge.jpg", alt: "Courtyard facade" },
                  link: { type: "page", value: "page-about" },
                },
              ],
            },
          },
        ],
      },
      {
        id: "page-about",
        slug: "/about",
        title: "About",
        kind: "standard",
        sections: [
          {
            id: "sec-faq",
            type: "core.faq",
            variant: "accordion",
            data: {
              heading: "Studio Questions",
              items: [
                {
                  id: "faq-1",
                  question: "What regions do you work in?",
                  answer: "Primarily across the Pacific Northwest and select national commissions.",
                },
              ],
            },
          },
        ],
      },
      {
        id: "page-privacy",
        slug: "/privacy",
        title: "Privacy Notice",
        kind: "legal",
        notice: "Template draft — review before publishing.",
        chrome: { header: "minimal", footer: "hidden" },
        sections: [
          {
            id: "sec-legal",
            type: "core.legal",
            variant: "standard",
            data: {
              heading: "Privacy Notice",
              lastUpdated: "2026-01-15",
              intro: "This notice explains how {{name}} handles inquiry details.",
              clauses: [
                { id: "cl-1", heading: "Information collected", body: "Only contact details voluntarily submitted." },
              ],
            },
          },
        ],
      },
    ],
    variantStarterData: {
      "core.hero/centered": {
        heading: "Architectural clarity",
        body: "Centered layout starter copy.",
        primaryCtaLabel: "Explore",
      },
    },
    pitchBindings: {
      headline: { pageId: "page-home", sectionId: "sec-hero", fieldPath: "heading", label: "Hero headline" },
      service1: { pageId: "page-home", sectionId: "sec-services", fieldPath: "items[0].title", label: "Primary service" },
    },
    ...overrides,
  };
}

// ---- Component Registry --------------------------------------------------------

test("v3 registry: organizes Core, Industry, and Signature components and blocks prototype names", () => {
  assert.ok(v3.defaultV3Registry.hasComponent("core.hero"));
  assert.ok(v3.defaultV3Registry.hasComponent("industry.practice-hours"));
  assert.ok(v3.defaultV3Registry.hasComponent("signature.atelier-showcase"));

  assert.equal(v3.defaultV3Registry.listComponents({ tier: "core" }).length >= 5, true);
  assert.equal(v3.defaultV3Registry.listComponents({ tier: "signature" })[0].sector, "architecture");

  for (const key of ["constructor", "__proto__", "toString"]) {
    assert.equal(v3.defaultV3Registry.hasComponent(key), false);
    assert.equal(v3.defaultV3Registry.getComponent(key), undefined);
  }
});

test("v3 registry: refuses nested lists inside repeatable list itemFields", () => {
  assert.throws(() => {
    v3.createV3Registry([
      {
        type: "core.bad-list",
        label: "Bad List",
        tier: "core",
        role: "body",
        variants: [
          {
            id: "default",
            label: "Default",
            description: "Invalid nested list",
            fields: [
              {
                key: "rows",
                label: "Rows",
                kind: "list",
                itemFields: [{ key: "sub", label: "Sub", kind: "list", itemFields: [] }],
              },
            ],
          },
        ],
      },
    ]);
  }, /Nested lists/);
});

// ---- Blueprint Materialization & Independence ----------------------------------

test("v3 blueprint: materializing produces an independent document immune to later blueprint changes", () => {
  const blueprint = makeSampleBlueprint();
  const doc = v3.materializeBlueprint(blueprint, {
    websiteId: "site_v3_independent",
    brand: { name: "Cascade Works", phone: "(555) 800-1122" },
    createdAt: "2026-06-01T12:00:00.000Z",
  });

  assert.equal(doc.schemaVersion, 3);
  assert.equal(doc.websiteId, "site_v3_independent");
  assert.equal(doc.provenance.blueprintId, "harbor-architecture");
  assert.equal(doc.provenance.blueprintVersion, 1);
  assert.equal(doc.provenance.industryCategory, "Architecture");
  assert.equal(doc.provenance.createdAt, "2026-06-01T12:00:00.000Z");
  assert.equal(doc.brand.name, "Cascade Works");
  assert.equal(doc.pages.length, 3);

  // Normalization stripped footer "inherit" override on home page while keeping "overlay" on header.
  assert.deepEqual(doc.pages[0].chrome, { header: "overlay" });
  assert.deepEqual(v3.resolveEffectivePageChrome(doc, "page-home"), { header: "overlay", footer: "inherit" });
  assert.deepEqual(v3.resolveEffectivePageChrome(doc, "page-privacy"), { header: "minimal", footer: "hidden" });

  // Mutating the source blueprint afterward must never affect the materialized document.
  blueprint.version = 2;
  blueprint.pages[0].title = "Changed In Blueprint";
  blueprint.pages[0].sections[0].data.heading = "Mutated blueprint heading";
  blueprint.chrome.navigation[0].label = "Mutated Nav";

  assert.equal(doc.provenance.blueprintVersion, 1);
  assert.equal(doc.pages[0].title, "Home");
  assert.equal(doc.pages[0].sections[0].data.heading, "Spaces shaped by daylight and craft");
  assert.equal(doc.chrome.navigation[0].label, "Home");
});

// ---- Strict Schema Validation & Parsing ----------------------------------------

test("v3 validate: rejects schemaVersion > 3 with unsupportedVersion: true", () => {
  const doc = v3.materializeBlueprint(makeSampleBlueprint(), { websiteId: "site_future" });
  const futureDoc = { ...doc, schemaVersion: 99 };
  const res = v3.parseWebsiteDocumentV3(futureDoc);
  assert.equal(res.ok, false);
  assert.equal(res.unsupportedVersion, true);
});

test("v3 validate: rejects unknown keys across top-level, chrome, page, section, media, link, and list items", () => {
  const base = () => v3.materializeBlueprint(makeSampleBlueprint(), { websiteId: "site_strict_check" });

  const withUnknownTop = { ...base(), strayKey: true };
  assert.equal(v3.parseWebsiteDocumentV3(withUnknownTop).ok, false);

  const withUnknownPageKey = base();
  withUnknownPageKey.pages[0].extra = "nope";
  assert.equal(v3.parseWebsiteDocumentV3(withUnknownPageKey).ok, false);

  const withUnknownSectionData = base();
  withUnknownSectionData.pages[0].sections[0].data.unknownProp = "bad";
  assert.equal(v3.parseWebsiteDocumentV3(withUnknownSectionData).ok, false);

  const withUnknownItemKey = base();
  withUnknownItemKey.pages[0].sections[1].data.items[0].mystery = 123;
  assert.equal(v3.parseWebsiteDocumentV3(withUnknownItemKey).ok, false);

  const withDeepNav = base();
  withDeepNav.chrome.navigation[1].children[0].children = [
    { id: "nav-grandchild", label: "Too Deep", target: { type: "page", value: "page-home" } },
  ];
  assert.equal(v3.parseWebsiteDocumentV3(withDeepNav).ok, false);
});

test("v3 validate: enforces role placement, duplicate IDs/slugs, unsafe media URLs, and list bounds", () => {
  const base = () => v3.materializeBlueprint(makeSampleBlueprint(), { websiteId: "site_rules_check" });

  // Header component cannot sit inside a page body.
  const headerInBody = base();
  headerInBody.pages[0].sections.push({
    id: "bad-hdr",
    type: "core.header",
    variant: "minimal",
    data: {},
  });
  assert.match(v3.parseWebsiteDocumentV3(headerInBody).reason, /role "header"/);

  // Body component cannot sit in chrome.header.
  const bodyInHeader = base();
  bodyInHeader.chrome.header = {
    id: "bad-hdr-2",
    type: "core.faq",
    variant: "accordion",
    data: { heading: "Q", items: [{ id: "q1", question: "Q?", answer: "A" }] },
  };
  assert.match(v3.parseWebsiteDocumentV3(bodyInHeader).reason, /expected "header"/);

  // Duplicate slugs rejected.
  const dupSlug = base();
  dupSlug.pages[1].slug = "/";
  assert.match(v3.parseWebsiteDocumentV3(dupSlug).reason, /Duplicate page slug/);

  // Unsafe javascript: media URL rejected.
  const badMedia = base();
  badMedia.pages[0].sections[0].data.media.url = "javascript:alert(1)";
  assert.equal(v3.parseWebsiteDocumentV3(badMedia).ok, false);

  // Focal point outside 0..1 rejected.
  const badFocal = base();
  badFocal.pages[0].sections[0].data.media.focalPoint = { x: 1.5, y: 0.2 };
  assert.equal(v3.parseWebsiteDocumentV3(badFocal).ok, false);

  // Empty repeatable list violates minItems: 1 on core.services.
  const emptyServices = base();
  emptyServices.pages[0].sections[1].data.items = [];
  assert.match(v3.parseWebsiteDocumentV3(emptyServices).reason, /between 1 and 12/);

  // Duplicate list item IDs rejected.
  const dupItemId = base();
  dupItemId.pages[0].sections[1].data.items[1].id = "srv-1";
  assert.match(v3.parseWebsiteDocumentV3(dupItemId).reason, /Duplicate list item id/);
});

test("v3 links: resolves multi-page, cross-page section anchors, urls, phones, emails, and rejects missing/unsafe targets", () => {
  const doc = v3.materializeBlueprint(makeSampleBlueprint(), { websiteId: "site_links" });

  assert.deepEqual(v3.resolveV3LinkTarget({ type: "page", value: "page-about" }, doc), {
    kind: "page",
    pageId: "page-about",
    slug: "/about",
  });
  assert.deepEqual(v3.resolveV3LinkTarget({ type: "section", value: "sec-faq", pageId: "page-about" }, doc, "page-home"), {
    kind: "section",
    pageId: "page-about",
    slug: "/about",
    sectionId: "sec-faq",
  });
  assert.deepEqual(v3.resolveV3LinkTarget({ type: "phone", value: "(555) 234-9900" }, doc), {
    kind: "href",
    href: "tel:5552349900",
    external: false,
  });
  assert.deepEqual(v3.resolveV3LinkTarget({ type: "email", value: "hello@harborstudio.example" }, doc), {
    kind: "href",
    href: "mailto:hello@harborstudio.example",
    external: false,
  });
  assert.equal(v3.resolveV3LinkTarget({ type: "page", value: "deleted-page" }, doc), null);
  assert.equal(v3.resolveV3LinkTarget({ type: "url", value: "data:text/html,<script>" }, doc), null);
});

// ---- Immutable Operations ------------------------------------------------------

test("v3 operations: page, chrome, section, and repeatable list operations are immutable and preserve invariants", () => {
  const initial = deepFreeze(v3.materializeBlueprint(makeSampleBlueprint(), { websiteId: "site_ops" }));

  // Add page & set chrome override.
  const withContact = v3.addPage(initial, {
    id: "page-contact",
    slug: "/contact",
    title: "Contact",
    chrome: { header: "minimal" },
  });
  assert.equal(withContact.pages.length, 4);
  assert.equal(withContact.pages[3].slug, "/contact");

  // Protect homePageId from removal.
  assert.equal(v3.removePage(withContact, "page-home"), withContact);

  // Removing non-home page works; reordering updates sequence.
  const reorderedPages = v3.reorderPages(withContact, ["page-home", "page-contact", "page-about", "page-privacy"]);
  assert.deepEqual(reorderedPages.pages.map((p) => p.id), ["page-home", "page-contact", "page-about", "page-privacy"]);
  const afterRemove = v3.removePage(reorderedPages, "page-contact");
  assert.equal(afterRemove.pages.length, 3);

  // Duplicate page gets fresh page ID, slug, and section IDs.
  const dupedPage = v3.duplicatePage(withContact, "page-about");
  assert.equal(dupedPage.pages.length, 5);
  const copy = dupedPage.pages.find((p) => p.slug === "/about-copy");
  assert.ok(copy);
  assert.notEqual(copy.sections[0].id, "sec-faq");
  assert.equal(v3.parseWebsiteDocumentV3(dupedPage).ok, true);

  // Section operations: add, move, duplicate, update data, options, style.
  const withFaqOnHome = v3.addSection(initial, "page-home", "core.faq", "accordion", {
    starterData: { heading: "Quick FAQ", items: [{ id: "q1", question: "Timeline?", answer: "8–12 months." }] },
  });
  assert.equal(withFaqOnHome.pages[0].sections.length, 4);
  const movedUp = v3.moveSection(withFaqOnHome, "page-home", withFaqOnHome.pages[0].sections[3].id, -1);
  assert.equal(movedUp.pages[0].sections[2].type, "core.faq");

  const styled = v3.setSectionStyle(movedUp, "page-home", "sec-hero", { tone: "contrast", spacing: "spacious" });
  assert.deepEqual(styled.pages[0].sections[0].style, { tone: "contrast", spacing: "spacious" });
  const optSet = v3.setSectionOption(styled, "page-home", "sec-hero", "mediaPosition", "left");
  assert.equal(optSet.pages[0].sections[0].options.mediaPosition, "left");
  // Resetting option back to default omits it cleanly.
  const optReset = v3.setSectionOption(optSet, "page-home", "sec-hero", "mediaPosition", "right");
  assert.equal(optReset.pages[0].sections[0].options, undefined);

  // Repeatable list item operations: add, update, reorder, move, minItems protection.
  const addedItem = v3.addListItem(initial, "page-home", "sec-services", "items", {
    icon: "leaf",
    title: "Passive House Consulting",
    description: "Envelope and energy modeling.",
  });
  assert.equal(addedItem.pages[0].sections[1].data.items.length, 3);
  const thirdId = addedItem.pages[0].sections[1].data.items[2].id;
  const updatedItem = v3.updateListItem(addedItem, "page-home", "sec-services", "items", thirdId, {
    title: "Sustainable Retrofits",
  });
  assert.equal(updatedItem.pages[0].sections[1].data.items[2].title, "Sustainable Retrofits");
  const movedItem = v3.moveListItem(updatedItem, "page-home", "sec-services", "items", thirdId, -1);
  assert.equal(movedItem.pages[0].sections[1].data.items[1].id, thirdId);

  // Removing down to 1 item succeeds; removing the last item (below minItems: 1) is a no-op.
  const removedTwo = v3.removeListItem(movedItem, "page-home", "sec-services", "items", "srv-2");
  const removedToOne = v3.removeListItem(removedTwo, "page-home", "sec-services", "items", thirdId);
  assert.equal(removedToOne.pages[0].sections[1].data.items.length, 1);
  assert.equal(v3.removeListItem(removedToOne, "page-home", "sec-services", "items", "srv-1"), removedToOne);

  // Global chrome, navigation & brand operations.
  const withNav = v3.addNavItem(initial, {
    id: "nav-privacy",
    label: "Privacy",
    target: { type: "page", value: "page-privacy" },
  });
  assert.equal(withNav.chrome.navigation.length, 3);
  const reorderedNav = v3.reorderNavItems(withNav, ["nav-privacy", "nav-home", "nav-about"]);
  assert.deepEqual(reorderedNav.chrome.navigation.map((n) => n.id), ["nav-privacy", "nav-home", "nav-about"]);

  const withHeaderTag = v3.updateChromeHeaderData(reorderedNav, "tagline", "Pacific Architecture");
  assert.equal(withHeaderTag.chrome.header.data.tagline, "Pacific Architecture");
  const withoutBar = v3.setMobileActionBar(withHeaderTag, null);
  assert.equal(withoutBar.chrome.mobileActionBar, undefined);

  assert.equal(v3.parseWebsiteDocumentV3(withoutBar).ok, true);
});

test("v3 changeVariant: carries compatible data, buttons, and applies variant migrateData hooks", () => {
  const blueprint = makeSampleBlueprint();
  const doc = v3.materializeBlueprint(blueprint, { websiteId: "site_variant_swap" });

  // Switch hero from split-photo -> centered: keeps heading/body/primaryCtaLabel and primary button settings.
  const swapped = v3.changeVariant(doc, "page-home", "sec-hero", "centered", {
    starterData: blueprint.variantStarterData["core.hero/centered"],
  });
  const hero = swapped.pages[0].sections[0];
  assert.equal(hero.variant, "centered");
  assert.equal(hero.data.heading, "Spaces shaped by daylight and craft");
  assert.equal(hero.data.primaryCtaLabel, "View Studio");
  assert.deepEqual(hero.buttons.primary.link, { type: "page", value: "page-about" });
  assert.equal(hero.buttons.secondary, undefined);
  assert.equal(v3.parseWebsiteDocumentV3(swapped).ok, true);

  // Verify applyVariantMigration upgrades legacy field names cleanly.
  const centeredVariant = v3.defaultV3Registry.getVariant("core.hero", "centered");
  const migrated = v3.applyVariantMigration(centeredVariant, {
    title: "Legacy Hero Title",
    body: "Body copy",
    primaryCtaLabel: "Go",
  });
  assert.equal(migrated.heading, "Legacy Hero Title");
});

// ---- Malformed Document Salvage ------------------------------------------------

test("v3 salvage: recovers intact pages, sections, and list items while dropping broken entries and rebuilding chrome", () => {
  const blueprint = makeSampleBlueprint();
  const doc = v3.materializeBlueprint(blueprint, { websiteId: "site_damaged" });

  // Introduce multiple forms of corruption:
  const damaged = JSON.parse(JSON.stringify(doc));
  damaged.chrome.header = { id: "broken", type: "unknown.component", variant: "v1", data: {} };
  damaged.pages[0].sections.push({ id: "corrupt-sec", type: "does.not.exist", variant: "x", data: {} });
  // One bad list item inside core.services (not an object) + one missing required heading on hero.
  damaged.pages[0].sections[1].data.items.push("broken-item-string");
  delete damaged.pages[0].sections[0].data.heading;

  const outcome = v3.salvageWebsiteDocumentV3(JSON.stringify(damaged), {
    websiteId: "site_recovered",
    fallbackBlueprint: blueprint,
  });

  assert.equal(outcome.ok, true, outcome.ok ? "" : outcome.reason);
  assert.equal(outcome.doc.websiteId, "site_recovered");
  assert.equal(outcome.report.chromeRebuilt, true);
  assert.equal(outcome.report.sectionsDropped, 1);
  assert.equal(outcome.report.listItemsDropped, 1);
  assert.ok(outcome.report.fieldsRefilled >= 1);

  // Recovered doc strictly validates against schema!
  const recheck = v3.parseWebsiteDocumentV3(outcome.doc);
  assert.equal(recheck.ok, true, recheck.ok ? "" : recheck.reason);
  // Intact services preserved.
  assert.equal(outcome.doc.pages[0].sections[1].data.items.length, 2);
  assert.equal(outcome.doc.pages[0].sections[1].data.items[0].title, "Feasibility & Masterplanning");
});

// ---- P0 Remediation: URL & Media Security -------------------------------------

test("v3 security: blocks control-character scheme obfuscation and unsafe data URIs while allowing draft URLs", () => {
  const base = deepFreeze(v3.materializeBlueprint(makeSampleBlueprint(), { websiteId: "site_url_sec" }));

  const obfuscatedUrls = [
    "java\tscript:alert(1)",
    "java\nscript:alert(1)",
    "java\rscript:alert(1)",
    "\u0000javascript:alert(1)",
    "https://example.com/\u0007bad",
    "//evil.example.com/payload",
    "vbscript:msgbox(1)",
    "data:text/html,<script>alert(1)</script>",
    "data:image/svg+xml;base64,PHN2Zz4=",
  ];

  for (const bad of obfuscatedUrls) {
    assert.equal(v3.parseLinkTargetV3({ type: "url", value: bad }).ok, false, `Expected link rejection for ${JSON.stringify(bad)}`);
    assert.equal(v3.parseMediaAssetV3({ url: bad, alt: "x" }, true).ok, false, `Expected media rejection for ${JSON.stringify(bad)}`);

    // Mutations must reject obfuscated URLs cleanly and return original doc reference.
    assert.equal(
      v3.setNavigation(base, [{ id: "nav-x", label: "Bad", target: { type: "url", value: bad } }]),
      base,
    );
    assert.equal(
      v3.setButtonConfig(base, "page-home", "sec-hero", "primary", { link: { type: "url", value: bad } }),
      base,
    );
    assert.equal(
      v3.updateSectionData(base, "page-home", "sec-hero", "media", { url: bad, alt: "Bad" }),
      base,
    );
  }

  // Incomplete typed URLs are allowed during editing for both link & media,
  // but must never resolve as active renderable destinations.
  for (const draftUrl of ["https://", "https://cdn.example", "/images/draft", "example.com"]) {
    const withDraftMedia = v3.updateSectionData(base, "page-home", "sec-hero", "media", {
      url: draftUrl,
      alt: "Draft asset",
    });
    assert.notEqual(withDraftMedia, base);
    assert.equal(v3.parseWebsiteDocumentV3(withDraftMedia).ok, true);

    const withDraftLink = v3.setButtonConfig(withDraftMedia, "page-home", "sec-hero", "primary", {
      link: { type: "url", value: draftUrl },
    });
    assert.notEqual(withDraftLink, withDraftMedia);
    assert.equal(v3.parseWebsiteDocumentV3(withDraftLink).ok, true);
  }

  // Verify resolveV3MediaUrl & resolveV3LinkTarget block incomplete/unsafe targets and allow valid ones.
  assert.equal(v3.resolveV3MediaUrl({ url: "https://", alt: "draft" }), "");
  assert.equal(v3.resolveV3MediaUrl({ url: "example.com", alt: "no scheme or slash" }), "");
  assert.equal(v3.resolveV3MediaUrl({ url: "java\tscript:alert(1)", alt: "xss" }), "");
  assert.equal(v3.resolveV3MediaUrl({ url: "data:image/svg+xml,<svg/>", alt: "svg" }), "");
  assert.equal(v3.resolveV3MediaUrl({ url: "https://images.example.com/a.jpg", alt: "ok" }), "https://images.example.com/a.jpg");
  assert.equal(v3.resolveV3MediaUrl({ url: "/images/b.jpg", alt: "ok" }), "/images/b.jpg");
  assert.equal(
    v3.resolveV3MediaUrl({ url: "data:image/png;base64,iVBORw0KGgo=", alt: "png" }),
    "data:image/png;base64,iVBORw0KGgo=",
  );

  assert.equal(v3.resolveV3LinkTarget({ type: "url", value: "https://" }, base), null);
  assert.equal(v3.resolveV3LinkTarget({ type: "url", value: "java\nscript:alert(1)" }, base), null);
});

test("v3 media: accepts uploaded raster data URLs above 2000 chars while keeping external URLs capped", () => {
  const base = deepFreeze(v3.materializeBlueprint(makeSampleBlueprint(), { websiteId: "site_media_drop" }));
  const longRasterDataUrl = `data:image/webp;base64,${"A".repeat(4500)}`;

  assert.equal(v3.parseMediaAssetV3({ url: longRasterDataUrl, alt: "Uploaded photo" }, true).ok, true);
  const updated = v3.updateSectionData(base, "page-home", "sec-hero", "media", {
    url: longRasterDataUrl,
    alt: "Uploaded photo",
  });
  assert.notEqual(updated, base);
  assert.equal(v3.parseWebsiteDocumentV3(updated).ok, true);

  const overlongHttpsUrl = `https://example.com/${"a".repeat(2100)}.jpg`;
  assert.equal(v3.parseMediaAssetV3({ url: overlongHttpsUrl, alt: "Too long" }, true).ok, false);

  const overlongSvgDataUrl = `data:image/svg+xml;base64,${"A".repeat(3000)}`;
  assert.equal(v3.parseMediaAssetV3({ url: overlongSvgDataUrl, alt: "Svg" }, true).ok, false);
});

// ---- P0 Remediation: Mutation Invariants & Immutability ----------------------

test("v3 operations: reject invalid patches across all mutators and clamp duplicatePage titles", () => {
  const initial = deepFreeze(v3.materializeBlueprint(makeSampleBlueprint(), { websiteId: "site_invariants" }));

  // Navigation mutators reject bad IDs, bad targets, overlong labels, extra keys, and overflow caps.
  assert.equal(v3.addNavItem(initial, { id: "bad id!", label: "Ok", target: { type: "page", value: "page-about" } }), initial);
  assert.equal(v3.addNavItem(initial, { label: "a".repeat(121), target: { type: "url", value: "/ok" } }), initial);
  assert.equal(v3.updateNavItem(initial, "nav-home", { label: "   " }), initial);
  assert.equal(v3.updateNavItem(initial, "nav-home", { target: { type: "url", value: "javascript:void(0)" } }), initial);
  assert.equal(v3.reorderNavItems(initial, ["nav-home"]), initial);
  assert.equal(v3.reorderNavItems(initial, ["nav-home", "nav-home"]), initial);
  const tooManyNav = Array.from({ length: 13 }, (_, i) => ({
    id: `nav-${i + 1}`,
    label: `Item ${i + 1}`,
    target: { type: "page", value: "page-home" },
  }));
  assert.equal(v3.setNavigation(initial, tooManyNav), initial);

  // Button & section style mutators reject invalid or malformed inputs.
  assert.equal(
    v3.setButtonConfig(initial, "page-home", "sec-hero", "secondary", { size: "giant" }),
    initial,
  );
  assert.equal(
    v3.setButtonConfig(initial, "page-home", "sec-hero", "primary", { color: "custom" }), // missing customColor
    initial,
  );
  assert.equal(
    v3.setButtonConfig(initial, "page-home", "sec-hero", "primary", { bogusKey: 1 }),
    initial,
  );
  // Restricted slot without "shape" support rejects shape overrides.
  const narrowSlotRegistry = v3.createV3Registry([
    ...v3.defaultV3Registry.listComponents().filter((c) => c.type !== "core.hero"),
    {
      type: "core.hero",
      label: "Hero",
      tier: "core",
      role: "body",
      variants: [
        {
          ...v3.defaultV3Registry.getVariant("core.hero", "split-photo"),
          buttons: [
            {
              id: "primary",
              label: "Primary",
              labelKey: "primaryCtaLabel",
              defaults: { style: "solid", size: "large" },
              supports: ["link"],
            },
          ],
        },
      ],
    },
  ]);
  assert.equal(
    v3.setButtonConfig(initial, "page-home", "sec-hero", "primary", { shape: "pill" }, narrowSlotRegistry),
    initial,
  );
  assert.equal(
    v3.setButtonGroupConfig(initial, "page-home", "sec-hero", "ctaGroup", { align: "invalid-align" }),
    initial,
  );
  assert.equal(
    v3.setSectionStyle(initial, "page-home", "sec-hero", { tone: "neon", unknown: true }),
    initial,
  );

  // Page & chrome override mutators reject invalid slugs, titles, notices, sections, and chrome modes.
  assert.equal(
    v3.addPage(initial, { slug: "/bad slug", title: "Bad" }),
    initial,
  );
  assert.equal(
    v3.addPage(initial, { id: "page-home", slug: "/dup-id", title: "Dup" }),
    initial,
  );
  assert.equal(
    v3.addPage(initial, { slug: "/bad-sec", title: "Bad Sec", sections: [{ id: "bad", type: "core.header", variant: "minimal", data: {} }] }),
    initial,
  );
  assert.equal(
    v3.addPage(initial, { slug: "/bad-chrome", title: "Bad Chrome", chrome: { header: "floating" } }),
    initial,
  );
  assert.equal(
    v3.updatePage(initial, "page-about", { title: "x".repeat(201) }),
    initial,
  );
  assert.equal(
    v3.updatePage(initial, "page-about", { notice: "n".repeat(2001) }),
    initial,
  );
  assert.equal(
    v3.setPageChromeOverride(initial, "page-about", { footer: "overlay" }),
    initial,
  );

  // Mobile action bar, brand, and design mutators reject malformed patches.
  assert.equal(
    v3.setMobileActionBar(initial, { enabled: true, primaryLabel: "x".repeat(121) }),
    initial,
  );
  assert.equal(
    v3.setMobileActionBar(initial, { enabled: true, extra: true }),
    initial,
  );
  assert.equal(
    v3.updateBrand(initial, { email: "e".repeat(321) }),
    initial,
  );
  assert.equal(
    v3.updateBrand(initial, { rogueField: "nope" }),
    initial,
  );
  assert.equal(
    v3.updateDesign(initial, { theme: "sepia" }),
    initial,
  );
  assert.equal(
    v3.updateDesign(initial, { brandTheme: { preset: "custom", primary: "not-hex" } }),
    initial,
  );

  // duplicatePage clamps overlong titles so result always passes parseWebsiteDocumentV3.
  const longTitled = v3.updatePage(initial, "page-about", { title: "A".repeat(199) });
  assert.notEqual(longTitled, initial);
  const dupedLong = v3.duplicatePage(longTitled, "page-about");
  const copiedPage = dupedLong.pages.find((p) => p.slug === "/about-copy");
  assert.ok(copiedPage);
  assert.equal(copiedPage.title.length <= 200, true);
  assert.equal(copiedPage.title.endsWith(" (Copy)"), true);
  assert.equal(v3.parseWebsiteDocumentV3(dupedLong).ok, true);
});

// ---- P0 Remediation: Variant Migration, Compatibility & Deprecated Variants ----

test("v3 changeVariant: runs migrateData hooks, projects compatible list subsets, drops invalid options, and upgrades deprecated variants", () => {
  const customRegistry = v3.createV3Registry([
    ...v3.defaultV3Registry.listComponents().filter((c) => c.type !== "core.hero"),
    {
      type: "core.hero",
      label: "Hero",
      tier: "core",
      role: "body",
      variants: [
        ...v3.defaultV3Registry.getComponent("core.hero").variants,
        {
          id: "legacy-banner",
          label: "Legacy Banner",
          description: "Deprecated legacy hero variant",
          deprecated: true,
          replacedBy: "centered",
          options: [
            {
              key: "align",
              label: "Align",
              kind: "select",
              choices: [
                { value: "left", label: "Left" },
                { value: "justify", label: "Justify" },
              ],
              defaultValue: "left",
            },
            {
              key: "columns",
              label: "Columns",
              kind: "number",
              min: 1,
              max: 6,
              defaultValue: 2,
            },
          ],
          fields: [
            { key: "title", label: "Legacy Title", kind: "text", required: true },
            { key: "body", label: "Body", kind: "multiline", required: true },
            { key: "primaryCtaLabel", label: "CTA", kind: "text", required: true },
          ],
        },
        {
          id: "target-modern",
          label: "Modern Hero",
          description: "Strict target variant",
          options: [
            {
              key: "align",
              label: "Align",
              kind: "select",
              choices: [
                { value: "left", label: "Left" },
                { value: "center", label: "Center" },
              ],
              defaultValue: "center",
            },
            {
              key: "columns",
              label: "Columns",
              kind: "number",
              min: 1,
              max: 3,
              defaultValue: 2,
            },
          ],
          fields: [
            { key: "heading", label: "Heading", kind: "text", required: true },
            { key: "body", label: "Body", kind: "multiline", required: true },
            { key: "primaryCtaLabel", label: "CTA", kind: "text", required: true },
          ],
          migrateData: (data) => {
            if (typeof data.heading === "string" && data.heading.trim()) return data;
            if (typeof data.title === "string") {
              return { ...data, heading: data.title };
            }
            return data;
          },
        },
      ],
    },
  ]);

  const bp = makeSampleBlueprint();
  bp.pages[0].sections[0] = {
    id: "sec-hero",
    type: "core.hero",
    variant: "legacy-banner",
    options: { align: "justify", columns: 5 },
    data: {
      title: "Migrated Legacy Heading",
      body: "Retained body copy",
      primaryCtaLabel: "Start",
    },
  };

  // Deprecated variant remains strictly parseable.
  const doc = v3.materializeBlueprint(bp, { websiteId: "site_legacy_upgrade", registry: customRegistry });
  assert.equal(doc.pages[0].sections[0].variant, "legacy-banner");

  // Swapping to target-modern invokes migrateData (title -> heading) and drops incompatible options.
  const upgraded = v3.changeVariant(doc, "page-home", "sec-hero", "target-modern", { registry: customRegistry });
  const hero = upgraded.pages[0].sections[0];
  assert.equal(hero.variant, "target-modern");
  assert.equal(hero.data.heading, "Migrated Legacy Heading");
  assert.equal(hero.data.body, "Retained body copy");
  // "justify" is invalid in target-modern (align resets to default "center", omitted after normalization)
  // and columns: 5 exceeds max: 3 (resets to default 2, omitted after normalization).
  assert.equal(hero.options, undefined);
  assert.equal(v3.parseWebsiteDocumentV3(upgraded, customRegistry).ok, true);

  // Compatible list projection: core.services/cards (icon, title, description, link) -> core.services/list (title, description)
  // must preserve items without crashing on extra source keys.
  const servicesSwapped = v3.changeVariant(doc, "page-home", "sec-services", "list", { registry: customRegistry });
  const srvSection = servicesSwapped.pages[0].sections[1];
  assert.equal(srvSection.variant, "list");
  assert.equal(srvSection.data.items.length, 2);
  assert.equal(srvSection.data.items[0].title, "Feasibility & Masterplanning");
  assert.equal(srvSection.data.items[0].icon, undefined);
  assert.equal(srvSection.data.items[0].link, undefined);
  assert.equal(v3.parseWebsiteDocumentV3(servicesSwapped, customRegistry).ok, true);
});

// ---- Deep Blueprint Isolation --------------------------------------------------

test("v3 blueprint: deep-isolates nested brand, design, chrome, list items, buttons, and pitchBindings", () => {
  const blueprint = makeSampleBlueprint();
  const doc = v3.materializeBlueprint(blueprint, { websiteId: "site_deep_iso" });

  blueprint.defaultBrand.name = "Mutated Brand";
  blueprint.design.brandTheme.primary = "#000000";
  blueprint.chrome.header.data.tagline = "Mutated Header Tagline";
  blueprint.chrome.footer.data.quickLinks[0].label = "Mutated Quick Link";
  blueprint.pages[0].sections[0].buttons.primary.link.value = "page-privacy";
  blueprint.pages[0].sections[1].data.items[0].title = "Mutated Item";
  blueprint.pitchBindings.headline.fieldPath = "mutated.path";

  assert.equal(doc.brand.name, "Harbor Studio");
  assert.equal(doc.design.brandTheme.primary, "#1E293B");
  assert.equal(doc.chrome.header.data.tagline, "Residential & Civic Design");
  assert.equal(doc.chrome.footer.data.quickLinks[0].label, "About");
  assert.equal(doc.pages[0].sections[0].buttons.primary.link.value, "page-about");
  assert.equal(doc.pages[0].sections[1].data.items[0].title, "Feasibility & Masterplanning");
  assert.equal(doc.pitchBindings.headline.fieldPath, "heading");
});

// ---- P1 Remediation: Salvage Hardening -----------------------------------------

test("v3 salvage: recovers valid buttons/mobileActionBar/pitchBindings, clamps long fields, enforces nav caps, and avoids fallback ID collisions", () => {
  const blueprint = makeSampleBlueprint();
  const doc = v3.materializeBlueprint(blueprint, { websiteId: "site_salvage_full" });
  const damaged = JSON.parse(JSON.stringify(doc));

  // 1. Corrupt required media/link inside repeatable lists beyond fallback array bounds.
  damaged.pages[0].sections[2].data.projects.push({
    id: "proj-new-no-fb",
    title: "Damaged Project",
    image: { url: "javascript:alert(1)", alt: "xss" },
  });
  damaged.chrome.footer.data.quickLinks.push({
    id: "ql-no-fb",
    label: "Broken Required Link",
    target: { type: "url", value: "java\tscript:bad" },
  });

  // 2. Preserve valid button slot while dropping corrupted button slot.
  damaged.pages[0].sections[0].buttons.secondary = { shape: "pill", link: { type: "url", value: "javascript:bad" } };

  // 3. Overflow nav items (> 12) and child items (> 8) + overlong nav label.
  damaged.chrome.navigation = Array.from({ length: 15 }, (_, idx) => ({
    id: `nav-bulk-${idx}`,
    label: `Nav ${idx} ${"x".repeat(130)}`,
    target: { type: "page", value: "page-home" },
    children: idx === 0
      ? Array.from({ length: 10 }, (__, c) => ({
          id: `nav-child-${c}`,
          label: `Child ${c}`,
          target: { type: "page", value: "page-about" },
        }))
      : undefined,
  }));

  // 4. Overlong brand/design/page title/notice/provenance fields + whitespace-padded long title.
  damaged.provenance.industryCategory = "I".repeat(200);
  damaged.brand.name = "B".repeat(2500);
  damaged.brand.phone = "5".repeat(250);
  damaged.brand.email = "a".repeat(350);
  damaged.design.paletteId = "p".repeat(120);
  damaged.pages[1].title = `${" ".repeat(205)}Real Title`;
  damaged.pages[2].notice = "N".repeat(2400);

  // 5. Partial corrupted mobileActionBar + valid & invalid pitchBindings.
  damaged.chrome.mobileActionBar.primaryLabel = "C".repeat(150);
  damaged.pitchBindings.badBinding = { pageId: "invalid id", sectionId: "sec-hero", fieldPath: "heading" };

  const res = v3.salvageWebsiteDocumentV3(damaged, {
    websiteId: "site_salvage_full",
    fallbackBlueprint: blueprint,
  });
  assert.equal(res.ok, true, res.ok ? "" : res.reason);
  assert.equal(v3.parseWebsiteDocumentV3(res.doc).ok, true);

  // Required list fields defaulted validly ("/placeholder.jpg" and "/").
  assert.equal(res.doc.pages[0].sections[2].data.projects[1].image.url, "/placeholder.jpg");
  assert.equal(res.doc.chrome.footer.data.quickLinks[2].target.value, "/");

  // Valid button preserved; bad secondary dropped.
  assert.deepEqual(res.doc.pages[0].sections[0].buttons.primary.link, { type: "page", value: "page-about" });
  assert.equal(res.doc.pages[0].sections[0].buttons.secondary, undefined);

  // Nav caps enforced & labels clamped.
  assert.equal(res.doc.chrome.navigation.length, 12);
  assert.equal(res.doc.chrome.navigation[0].children.length, 8);
  assert.equal(res.doc.chrome.navigation[0].label.length, 120);

  // Strings clamped safely; whitespace-only slice of title fell back cleanly to "Page".
  assert.equal(res.doc.provenance.industryCategory.length, 120);
  assert.equal(res.doc.brand.name.length, 2000);
  assert.equal(res.doc.brand.phone.length, 200);
  assert.equal(res.doc.brand.email.length, 320);
  assert.equal(res.doc.design.paletteId.length, 80);
  assert.equal(res.doc.pages[1].title, "Page");
  assert.equal(res.doc.pages[2].notice.length, 2000);

  // MobileActionBar and valid pitchBindings preserved.
  assert.equal(res.doc.chrome.mobileActionBar.primaryLabel.length, 120);
  assert.equal(res.doc.pitchBindings.headline.fieldPath, "heading");
  assert.equal(res.doc.pitchBindings.badBinding, undefined);

  // Salvage WITHOUT fallbackBlueprint succeeds when minimal recoverable data exists.
  const noFallback = v3.salvageWebsiteDocumentV3({
    schemaVersion: 3,
    brand: { name: "Solo Recovery", phone: "", email: "" },
    chrome: doc.chrome,
    pages: [doc.pages[0]],
  });
  assert.equal(noFallback.ok, true, noFallback.ok ? "" : noFallback.reason);
  assert.equal(v3.parseWebsiteDocumentV3(noFallback.doc).ok, true);

  // Salvage avoids section ID collisions when rawPages is empty and header ID collides with fallback page section ID.
  const collidingHeaderDoc = {
    schemaVersion: 3,
    chrome: {
      ...doc.chrome,
      header: { ...doc.chrome.header, id: "sec-hero" },
    },
    pages: [],
  };
  const noCollision = v3.salvageWebsiteDocumentV3(collidingHeaderDoc, {
    websiteId: "site_no_collision",
    fallbackBlueprint: blueprint,
  });
  assert.equal(noCollision.ok, true, noCollision.ok ? "" : noCollision.reason);
  assert.equal(v3.parseWebsiteDocumentV3(noCollision.doc).ok, true);
  assert.notEqual(noCollision.doc.pages[0].sections[0].id, noCollision.doc.chrome.header.id);
});

// ---- Milestone 2A Section 3: Foundation Fixes ---------------------------------

test("v3 registry: rejects impossible icon choices, empty link allowedTypes, and invalid text maxLength", () => {
  assert.throws(
    () =>
      v3.createV3Registry([
        {
          type: "custom.bad-icon",
          label: "Bad Icon",
          tier: "core",
          role: "body",
          variants: [
            {
              id: "v1",
              label: "V1",
              description: "Empty icon choices",
              fields: [{ key: "ico", label: "Icon", kind: "icon", choices: [], required: true }],
            },
          ],
        },
      ]),
    /empty or invalid choices/,
  );

  assert.throws(
    () =>
      v3.createV3Registry([
        {
          type: "custom.bad-link",
          label: "Bad Link",
          tier: "core",
          role: "body",
          variants: [
            {
              id: "v1",
              label: "V1",
              description: "Empty link allowedTypes",
              fields: [{ key: "cta", label: "Link", kind: "link", allowedTypes: [] }],
            },
          ],
        },
      ]),
    /empty allowedTypes/,
  );

  assert.throws(
    () =>
      v3.createV3Registry([
        {
          type: "custom.bad-maxlen",
          label: "Bad MaxLen",
          tier: "core",
          role: "body",
          variants: [
            {
              id: "v1",
              label: "V1",
              description: "Zero maxLength",
              fields: [{ key: "heading", label: "Heading", kind: "text", maxLength: 0 }],
            },
          ],
        },
      ]),
    /maxLength/,
  );
});

test("v3 operations: changeVariant preserves lists with newly added optional item fields and blocks invalid target output", () => {
  const customRegistry = v3.createV3Registry([
    ...v3.STARTER_V3_COMPONENTS,
    {
      type: "custom.catalog",
      label: "Catalog",
      tier: "core",
      role: "body",
      variants: [
        {
          id: "basic",
          label: "Basic",
          description: "Basic list",
          fields: [
            {
              key: "items",
              label: "Items",
              kind: "list",
              minItems: 1,
              maxItems: 5,
              itemFields: [{ key: "title", label: "Title", kind: "text", required: true }],
            },
          ],
        },
        {
          id: "detailed",
          label: "Detailed",
          description: "Adds optional subtitle field to existing items",
          fields: [
            {
              key: "items",
              label: "Items",
              kind: "list",
              minItems: 1,
              maxItems: 5,
              itemFields: [
                { key: "title", label: "Title", kind: "text", required: true },
                { key: "subtitle", label: "Subtitle", kind: "text", required: false },
              ],
            },
          ],
        },
        {
          id: "corrupt-migrator",
          label: "Corrupt",
          description: "Produces invalid required item structure that must fail safely",
          fields: [
            {
              key: "items",
              label: "Items",
              kind: "list",
              minItems: 2,
              maxItems: 5,
              itemFields: [
                { key: "title", label: "Title", kind: "text", required: true },
                { key: "requiredCode", label: "Code", kind: "text", required: true },
              ],
            },
          ],
          migrateData: () => ({
            items: [{ id: "only-one", title: "", requiredCode: "" }],
          }),
        },
      ],
    },
  ]);

  const blueprint = makeSampleBlueprint();
  let doc = v3.materializeBlueprint(blueprint, { websiteId: "site_var_opt", registry: customRegistry });
  doc = v3.addSection(doc, "page-home", "custom.catalog", "basic", {
    registry: customRegistry,
    starterData: {
      items: [
        { id: "cat-1", title: "Courtyard Study" },
        { id: "cat-2", title: "Timber Joinery" },
      ],
    },
  });

  const addedId = doc.pages[0].sections[doc.pages[0].sections.length - 1].id;

  // Switching basic -> detailed preserves existing list items even though detailed adds optional `subtitle`.
  const detailedDoc = v3.changeVariant(doc, "page-home", addedId, "detailed", { registry: customRegistry });
  const detailedSection = detailedDoc.pages[0].sections.find((s) => s.id === addedId);
  assert.equal(detailedSection.variant, "detailed");
  assert.equal(detailedSection.data.items.length, 2);
  assert.equal(detailedSection.data.items[0].title, "Courtyard Study");
  assert.equal(detailedSection.data.items[1].title, "Timber Joinery");
  assert.equal(v3.parseWebsiteDocumentV3(detailedDoc, customRegistry).ok, true);

  // Switching to variant whose migrator emits invalid items rejects corrupt data and guarantees strict validity.
  const nextDoc = v3.changeVariant(detailedDoc, "page-home", addedId, "corrupt-migrator", {
    registry: customRegistry,
  });
  const afterSwap = nextDoc.pages[0].sections.find((s) => s.id === addedId);
  assert.equal(v3.parseWebsiteDocumentV3(nextDoc, customRegistry).ok, true);
  assert.equal(afterSwap.data.items.some((i) => i.id === "only-one"), false);
});

test("v3 resolution: direct resolveV3MediaUrl and resolveV3LinkTarget reject ASCII control chars", () => {
  const doc = v3.materializeBlueprint(makeSampleBlueprint(), { websiteId: "site_ctrl_resolve" });

  assert.equal(v3.resolveV3MediaUrl("https://example.com/photo\u0000.jpg"), "");
  assert.equal(v3.resolveV3MediaUrl({ url: "java\tscript:alert(1)", alt: "x" }), "");
  assert.equal(v3.resolveV3MediaUrl({ url: "/images/hero\n.jpg", alt: "ok" }), "");
  assert.equal(v3.resolveV3MediaUrl({ url: "/v3-demo/atelier-split.jpg", alt: "ok" }), "/v3-demo/atelier-split.jpg");

  assert.equal(
    v3.resolveV3LinkTarget({ type: "url", value: "java\tscript:alert(1)" }, doc, "page-home"),
    null,
  );
  assert.equal(
    v3.resolveV3LinkTarget({ type: "url", value: "https://example.com/\r\npath" }, doc, "page-home"),
    null,
  );
  assert.equal(
    v3.resolveV3LinkTarget({ type: "section", value: "sec-hero", pageId: "page-home\u0000" }, doc, "page-home"),
    null,
  );
  assert.deepEqual(
    v3.resolveV3LinkTarget({ type: "page", value: "page-about" }, doc, "page-home"),
    { kind: "page", pageId: "page-about", slug: "/about" },
  );
});

