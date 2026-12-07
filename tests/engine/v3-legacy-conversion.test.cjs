// Phase C tests for lossless V2 -> V3 conversion, safe one-site storage upgrade,
// recovery backups, origin preservation, quota rollback, siteStatus, and snapshot resolution.

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const OUT = process.env.TEST_OUT;
const req = (p) => require(path.join(OUT, p));

req("templates/index.js");
const LegacyToV3 = req("site/legacyToV3.js");
const Storage = req("site/editor/websiteStorage.js");
const Library = req("site/editor/websiteLibrary.js");
const SiteStatus = req("site/editor/siteStatus.js");
const Snapshot = req("site/snapshot.js");
const V3 = req("site/v3/index.js");
const { buildLegacyV2Document, storeLegacyV2Envelope, makeHistoricalV2SnapshotFragment } = require("./fixtures/legacyV2Fixtures.cjs");

const NOW = new Date("2026-12-03T12:00:00.000Z");
const SAMPLE_DATA_IMAGE =
  "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=";

class MemStore {
  constructor() {
    this.m = new Map();
    this.writes = 0;
  }
  getItem(k) {
    return this.m.has(k) ? this.m.get(k) : null;
  }
  setItem(k, v) {
    this.writes++;
    this.m.set(k, v);
  }
  removeItem(k) {
    this.m.delete(k);
  }
  keys() {
    return [...this.m.keys()];
  }
}

function makeQuotaError() {
  const err = new Error("Quota exceeded");
  err.name = "QuotaExceededError";
  return err;
}

function makeCustomizedSmithDentalV2(websiteId = "site_smith_custom") {
  const doc = buildLegacyV2Document("smithdental", websiteId, { brandName: "Harbor Dental" });
  doc.brand.phone = "(503) 555-0198";
  doc.brand.email = "care@harbordental.example";
  doc.brand.linkedin = "https://linkedin.com/company/harbor-dental";
  doc.brand.instagram = "https://instagram.com/harbordental";
  doc.brand.facebook = "https://facebook.com/harbordental";
  doc.brandTheme = { preset: "ivory-forest", primary: "#1F4D3D", accent: "#C06B47" };
  doc.headingFont = "serif";
  doc.theme = "dark";

  const hero = doc.sections.find((s) => s.type === "hero");
  hero.props.eyebrow = "HARBOR FAMILY PRACTICE";
  hero.props.heading = "Gentle dental care in downtown Portland";
  hero.props.description = "Same-week appointments for cleanings, implants, and restorative visits.";
  hero.props.imageUrl = SAMPLE_DATA_IMAGE;
  hero.buttons = {
    ...(hero.buttons || {}),
    primary: {
      style: "outline",
      shape: "pill",
      size: "large",
      color: "custom",
      customColor: "#1F4D3D",
      icon: { name: "calendar", position: "left" },
      link: { type: "url", value: "https://harbordental.example/book" },
    },
  };

  const about = doc.sections.find((s) => s.type === "about");
  about.props.heading = "Meet Dr. Priya Nair";
  about.props.item1Title = "20 years of calm dentistry";
  about.props.imageUrl = SAMPLE_DATA_IMAGE;

  const services = doc.sections.find((s) => s.type === "services");
  services.props.heading = "Personalized Treatments";
  services.props.card1Title = "Preventive Cleanings";
  services.props.card1Body = "Detailed periodontal checkups and cleanings.";

  // Duplicate services and reorder sections + point hero secondary CTA to duplicated section
  const dupServices = structuredClone(services);
  dupServices.id = "services-dup";
  dupServices.props.heading = "Cosmetic Care";
  dupServices.style = { tone: "soft", spacing: "roomy" };
  hero.buttons.secondary = { link: { type: "section", value: "services-dup" } };

  const location = doc.sections.find((s) => s.type === "location");
  location.props.row1Label = "Address";
  location.props.row1Value = "412 NW Couch St, Portland, OR";
  location.props.row2Label = "Phone";
  location.props.row2Value = doc.brand.phone;
  location.props.row3Label = "Email";
  location.props.row3Value = doc.brand.email;
  location.props.row4Label = "Hours";
  location.props.row4Value = "Mon–Fri 8am–6pm";

  doc.sections = [
    hero,
    dupServices,
    about,
    services,
    ...doc.sections.filter((s) => !["header", "hero", "about", "services", "location", "footer"].includes(s.type)),
    location,
  ];
  // Re-attach header and footer around body sections
  const orig = buildLegacyV2Document("smithdental", websiteId, { brandName: "Harbor Dental" });
  doc.sections = [orig.sections[0], ...doc.sections, orig.sections[orig.sections.length - 1]];

  doc.pageCopy = {
    privacy: {
      eyebrow: "LEGAL & PRIVACY",
      title: "Harbor Privacy Notice",
      lastUpdated: "December 2026",
      intro: "How Harbor Dental handles patient information.",
      sections: [
        {
          heading: "Patient Confidentiality",
          body: "Patient records remain confidential under Oregon dental privacy standards.",
        },
      ],
    },
  };
  return doc;
}

function makeCustomizedRestaurantV2(websiteId = "site_rest_custom") {
  const doc = buildLegacyV2Document("restaurant", websiteId, { brandName: "Cedar & Rye" });
  doc.brand.phone = "(206) 555-0144";
  doc.brand.email = "tables@cedarandrye.example";
  doc.theme = "dark";
  doc.brandTheme = { preset: "warm-heritage" };

  const hero = doc.sections.find((s) => s.type === "hero");
  hero.props.heading = "Wood-fired Pacific Northwest supper club";
  hero.props.imageUrl = SAMPLE_DATA_IMAGE;

  const about = doc.sections.find((s) => s.type === "about");
  about.props.imageUrl = SAMPLE_DATA_IMAGE;
  about.props.item1Body = "Seasonal produce roasted over orchard alder.";

  const menu = doc.sections.find((s) => s.type === "menu");
  menu.props.cat1Title = "Starters";
  menu.props.cat1Item1Name = "Charred Leek Soup";
  menu.props.cat1Item1Price = "$14";
  menu.props.cat1Item1Desc = "Smoked creme fraiche";
  menu.props.cat2Title = "Mains";
  menu.props.cat2Item1Name = "King Salmon";
  menu.props.cat2Item1Price = "$38";
  menu.props.cat2Item1Desc = "Fennel pollen and herb butter";

  const location = doc.sections.find((s) => s.type === "location");
  location.props.row1Label = "Address";
  location.props.row1Value = "88 Pine St, Seattle, WA";
  location.props.row2Label = "Phone";
  location.props.row2Value = doc.brand.phone;
  location.props.row3Label = "Email";
  location.props.row3Value = doc.brand.email;
  location.props.row4Label = "Dinner";
  location.props.row4Value = "Tue–Sun 5pm–10pm";

  return doc;
}

function makeCustomizedLegalV2(websiteId = "site_legal_custom") {
  const doc = buildLegacyV2Document("legal", websiteId, { brandName: "Kestrel Law LLP" });
  doc.brand.phone = "(312) 555-0170";
  doc.brand.email = "counsel@kestrellaw.example";
  doc.headingFont = "sans";

  const team = doc.sections.find((s) => s.type === "team");
  team.props.member1Name = "Jordan Alvarez, Partner";
  team.props.member1Image = SAMPLE_DATA_IMAGE;

  doc.pageCopy = {
    privacy: {
      eyebrow: "PRIVACY",
      title: "Client Confidentiality",
      lastUpdated: "December 2026",
      intro: "Confidentiality framework.",
      sections: [{ heading: "Attorney-Client Privilege", body: "Protected communications policy." }],
    },
    terms: {
      eyebrow: "TERMS",
      title: "Engagement Terms",
      lastUpdated: "December 2026",
      intro: "Website notice.",
      sections: [{ heading: "Scope", body: "Formal representation begins with a signed letter." }],
    },
  };
  return doc;
}

function makeCustomizedFormaV2(websiteId = "site_forma_custom") {
  const doc = buildLegacyV2Document("forma", websiteId, { brandName: "Atrium Residences" });
  doc.brand.email = "studio@atriumresidences.example";
  doc.brand.phone = "+44 20 7946 0921";
  doc.brandTheme = { preset: "midnight-luxury", primary: "#18181B", accent: "#B4833E" };

  const hero = doc.sections.find((s) => s.type === "hero");
  hero.props.heading = "Timeless limestone townhouses";
  hero.props.description = ""; // explicit Forma split-photo empty-description case
  hero.props.imageUrl = SAMPLE_DATA_IMAGE;

  const figures = doc.sections.find((s) => s.type === "facts");
  assert.ok(figures, "expected forma figures facts/table");
  figures.props.row1Label = "28";
  figures.props.row1Value = "TOWNHOUSES";

  const residencesCards = doc.sections.find((s) => s.type === "properties");
  assert.ok(residencesCards, "expected forma properties/cards");
  residencesCards.props.card1Name = "Courtyard House";
  residencesCards.props.card1Image = SAMPLE_DATA_IMAGE;

  const footer = doc.sections.find((s) => s.type === "footer");
  footer.props.link1 = "Private architectural living";
  footer.props.link2 = "Crafted for generational permanence";

  return doc;
}

// ---- 1. Lossless customized V2 -> V3 conversion for all 4 legacy templates -----

test("convertV2ToV3Document preserves customized data across smithdental, restaurant, legal, and forma", () => {
  const smithV2 = makeCustomizedSmithDentalV2();
  const smithSnapshotBefore = JSON.stringify(smithV2);
  const smithRes = LegacyToV3.convertV2ToV3Document(smithV2);
  assert.equal(smithRes.ok, true, smithRes.ok ? "" : smithRes.reason);
  assert.equal(JSON.stringify(smithV2), smithSnapshotBefore, "input V2 document must not be mutated");

  const parsedSmith = V3.parseWebsiteDocumentV3(smithRes.doc);
  assert.equal(parsedSmith.ok, true, parsedSmith.ok ? "" : parsedSmith.reason);
  const sDoc = parsedSmith.doc;
  assert.equal(sDoc.websiteId, smithV2.websiteId);
  assert.equal(sDoc.brand.name, "Harbor Dental");
  assert.equal(sDoc.brand.phone, "(503) 555-0198");
  assert.equal(sDoc.brand.address, "412 NW Couch St, Portland, OR");
  assert.equal(sDoc.brand.hours, "Mon–Fri 8am–6pm");
  assert.equal(sDoc.brand.linkedin, "https://linkedin.com/company/harbor-dental");
  assert.equal(sDoc.design.theme, "dark");
  assert.equal(sDoc.design.brandTheme.preset, "ivory-forest");
  assert.equal(sDoc.design.brandTheme.primary, "#1F4D3D");
  assert.equal(sDoc.design.headingFont, "serif");

  const home = sDoc.pages.find((p) => p.id === sDoc.homePageId);
  const heroV3 = home.sections[0];
  assert.equal(heroV3.type, "core.hero");
  assert.equal(heroV3.data.heading, "Gentle dental care in downtown Portland");
  assert.equal(heroV3.data.media.url, SAMPLE_DATA_IMAGE);
  assert.equal(heroV3.buttons.primary.shape, "pill");
  assert.equal(heroV3.buttons.primary.customColor, "#1F4D3D");
  assert.deepEqual(heroV3.buttons.primary.icon, { name: "calendar", position: "left" });
  assert.deepEqual(heroV3.buttons.primary.link, { type: "url", value: "https://harbordental.example/book" });

  // Secondary button targeted duplicated services section; link must map to the new V3 section ID!
  const dupSection = home.sections[1];
  assert.equal(dupSection.type, "core.services");
  assert.equal(dupSection.data.heading, "Cosmetic Care");
  assert.deepEqual(dupSection.style, { tone: "soft", spacing: "roomy" });
  assert.equal(heroV3.buttons.secondary.link.type, "section");
  assert.equal(heroV3.buttons.secondary.link.value, dupSection.id);

  // Page copy preserved on /privacy
  const privacyPage = sDoc.pages.find((p) => p.slug === "/privacy");
  assert.ok(privacyPage);
  assert.equal(privacyPage.title, "Harbor Privacy Notice");
  assert.equal(privacyPage.sections[0].data.heading, "Harbor Privacy Notice");
  assert.equal(
    privacyPage.sections[0].data.clauses[0].body,
    "Patient records remain confidential under Oregon dental privacy standards.",
  );

  // Pitch bindings resolve cleanly on converted V3 document
  const pitchFields = V3.inspectV3PitchBindings(sDoc);
  assert.ok(pitchFields.length > 0);
  assert.ok(pitchFields.every((f) => f.status === "bound"), "every rebuilt pitch binding must stay bound");

  // Restaurant
  const restRes = LegacyToV3.convertV2ToV3Document(makeCustomizedRestaurantV2());
  assert.equal(restRes.ok, true, restRes.ok ? "" : restRes.reason);
  assert.equal(V3.parseWebsiteDocumentV3(restRes.doc).ok, true);
  assert.equal(restRes.doc.design.theme, "dark");
  assert.equal(restRes.doc.brand.address, "88 Pine St, Seattle, WA");
  assert.equal(restRes.doc.brand.hours, "Dinner · Tue–Sun 5pm–10pm");
  const restHome = restRes.doc.pages.find((p) => p.id === restRes.doc.homePageId);
  const menuV3 = restHome.sections.find((s) => s.type === "industry.menu");
  assert.ok(menuV3.data.items.some((it) => it.name === "King Salmon" && it.price === "$38"));

  // Legal
  const legalRes = LegacyToV3.convertV2ToV3Document(makeCustomizedLegalV2());
  assert.equal(legalRes.ok, true, legalRes.ok ? "" : legalRes.reason);
  assert.equal(V3.parseWebsiteDocumentV3(legalRes.doc).ok, true);
  assert.equal(legalRes.doc.design.headingFont, "sans");
  const legalHome = legalRes.doc.pages.find((p) => p.id === legalRes.doc.homePageId);
  const teamV3 = legalHome.sections.find((s) => s.type === "core.team");
  assert.equal(teamV3.data.items[0].name, "Jordan Alvarez, Partner");
  assert.equal(teamV3.data.items[0].image.url, SAMPLE_DATA_IMAGE);
  const termsPage = legalRes.doc.pages.find((p) => p.slug === "/terms");
  assert.equal(termsPage.sections[0].data.heading, "Engagement Terms");

  // Forma multi-page + swapped figures + paired visual-portfolio + editorial signature
  const formaV2 = makeCustomizedFormaV2();
  const formaRes = LegacyToV3.convertV2ToV3Document(formaV2);
  assert.equal(formaRes.ok, true, formaRes.ok ? "" : formaRes.reason);
  assert.equal(V3.parseWebsiteDocumentV3(formaRes.doc).ok, true);
  assert.equal(formaRes.doc.pages.length, 6);
  const formaHome = formaRes.doc.pages.find((p) => p.id === formaRes.doc.homePageId);
  assert.equal(formaHome.sections[0].data.body, "");
  assert.equal(formaHome.sections[0].data.media.url, SAMPLE_DATA_IMAGE);
  const statsV3 = formaHome.sections.find((s) => s.type === "core.stats");
  assert.equal(statsV3.data.items[0].value, "28");
  assert.equal(statsV3.data.items[0].label, "TOWNHOUSES");
  const portfolioV3 = formaHome.sections.find((s) => s.type === "core.services" && s.variant === "visual-portfolio");
  assert.ok(portfolioV3);
  assert.equal(portfolioV3.data.items[0].title, "Courtyard House");
  assert.equal(portfolioV3.data.items[0].image.url, SAMPLE_DATA_IMAGE);
  assert.equal(
    formaRes.doc.chrome.footer.data.summary,
    "Private architectural living\nCrafted for generational permanence",
  );
});

// ---- 2. Strict unsupported detection (never silently discard user edits) ----

test("convertV2ToV3Document declines cleanly with explicit limitations on unsupported variants or fields", () => {
  const cases = [
    ["hero/split-form", (d) => {
      const h = d.sections.find((s) => s.type === "hero");
      h.variant = "split-form";
    }],
    ["hero/split-image", (d) => {
      const h = d.sections.find((s) => s.type === "hero");
      h.variant = "split-image";
    }],
    ["services/split-list", (d) => {
      const s = d.sections.find((sec) => sec.type === "services");
      s.variant = "split-list";
    }],
    ["cta/split", (d) => {
      const bodyEnd = d.sections.length - 1;
      d.sections.splice(bodyEnd, 0, {
        id: "cta-split-1",
        type: "cta",
        variant: "split",
        props: { heading: "Talk to us", description: "Fast reply", primaryLabel: "Call" },
      });
    }],
    ["standalone page/title", (d) => {
      const bodyEnd = d.sections.length - 1;
      d.sections.splice(bodyEnd, 0, {
        id: "orphan-title",
        type: "page",
        variant: "title",
        props: { heading: "Orphan Heading" },
      });
    }],
    ["custom footer newsletter", (d) => {
      const legal = makeCustomizedLegalV2();
      const f = legal.sections.find((s) => s.type === "footer");
      f.props.newsletterLabel = "Custom newsletter prompt";
      return legal;
    }],
    ["non-default unlinked footer link", (d) => {
      const f = d.sections.find((s) => s.type === "footer");
      f.props.link3 = "Careers & Culture";
    }],
    ["custom location row label", (d) => {
      const l = d.sections.find((s) => s.type === "location");
      l.props.row4Label = "Parking";
      l.props.row4Value = "Rear lot access";
    }],
    ["duplicate location section", (d) => {
      const l = structuredClone(d.sections.find((s) => s.type === "location"));
      l.id = "location-2";
      d.sections.splice(d.sections.length - 1, 0, l);
    }],
    ["diverging location phone vs brand.phone", (d) => {
      const l = d.sections.find((s) => s.type === "location");
      l.props.row2Value = "(999) 111-2222";
    }],
    ["styled buttons.directions on location", (d) => {
      const legal = makeCustomizedLegalV2();
      const l = legal.sections.find((s) => s.type === "location");
      l.buttons = { directions: { style: "outline", color: "accent" } };
      return legal;
    }],
    ["custom services/six-cards linkLabel", (d) => {
      const s = d.sections.find((sec) => sec.type === "services");
      s.props.linkLabel = "Explore All Guides";
    }],
    ["hero/centered secondary button", (d) => {
      const h = d.sections.find((s) => s.type === "hero");
      h.variant = "centered";
      h.props.secondaryLabel = "Compare options";
    }],
    ["hero/centered non-center buttonGroups align", (d) => {
      const h = d.sections.find((s) => s.type === "hero");
      h.variant = "centered";
      h.props.secondaryLabel = "";
      h.buttonGroups = { actions: { align: "left" } };
    }],
    ["5th custom enquiry field", (d) => {
      const f = makeCustomizedFormaV2();
      f.sections.splice(f.sections.length - 1, 0, {
        id: "custom-form",
        type: "form",
        variant: "enquiry",
        props: { heading: "Enquire", field1: "Name", field2: "Email", field5: "Budget Tier" },
      });
      return f;
    }],
    ["missing required hero image", (d) => {
      const h = d.sections.find((s) => s.type === "hero");
      h.props.imageUrl = "";
    }],
    ["unknown pageCopy key", (d) => {
      d.pageCopy = {
        customExtraPage: { eyebrow: "", title: "Extra", lastUpdated: "", intro: "", sections: [] },
      };
    }],
    ["unknown brandTheme preset", (d) => {
      d.brandTheme = { preset: "nonexistent-preset-v99" };
    }],
  ];

  for (const [label, mutate] of cases) {
    const base = makeCustomizedSmithDentalV2();
    const doc = mutate(base) || base;
    const before = JSON.stringify(doc);
    const res = LegacyToV3.convertV2ToV3Document(doc);
    assert.equal(res.ok, false, `expected unsupported rejection for "${label}"`);
    assert.ok(Array.isArray(res.limitations) && res.limitations.length > 0, `expected explicit limitations for "${label}"`);
    assert.equal(JSON.stringify(doc), before, `input doc mutated on failure for "${label}"`);
  }
});

// ---- 3. Safe one-site storage upgrade, idempotency, origin, and rollback ------

test("upgradeStoredWebsiteV2ToV3 backs up raw V2, upgrades safely, preserves siteStatus & dashboard visibility, and is idempotent", () => {
  const store = new MemStore();
  const siteId = "site_legacy_worked";
  const v2 = makeCustomizedSmithDentalV2(siteId);
  const originalRaw = storeLegacyV2Envelope(store, siteId, v2, NOW);
  store.setItem(Storage.originKey(siteId), `${Storage.TEMPLATE_ORIGIN}old-v2-fp`);
  SiteStatus.markPublished(store, siteId, NOW);

  // Stored legacy V2 record loads cleanly as legacy-v2 and published status is intact
  const preLoad = Storage.loadWebsite(store, siteId);
  assert.equal(preLoad.kind, "legacy-v2");
  assert.equal(
    SiteStatus.siteStatus(store, { id: siteId, templateId: v2.templateId, brandName: v2.brand.name }),
    "published",
  );

  const up1 = Storage.upgradeStoredWebsiteV2ToV3(store, siteId, new Date("2026-12-03T13:00:00.000Z"));
  assert.equal(up1.status, "upgraded");
  assert.ok(up1.recoveryKey.startsWith(`fastwebs.recovery.v1.pre-v3-${siteId}.`));
  assert.equal(store.getItem(up1.recoveryKey), originalRaw, "raw V2 envelope preserved verbatim in recovery");

  const loaded = Storage.loadWebsite(store, siteId);
  assert.equal(loaded.kind, "ok");
  assert.equal(Storage.isV3Document(loaded.doc), true);
  assert.equal(loaded.doc.websiteId, siteId);
  assert.equal(Library.storedWebsiteIds(store).length, 1, "no duplicate website entries created");
  assert.equal(Library.hasBeenWorkedOn(store, loaded.doc), true, "worked-on site stays visible on dashboard");
  assert.equal(
    SiteStatus.siteStatus(store, {
      id: siteId,
      templateId: loaded.doc.provenance.blueprintId,
      brandName: loaded.doc.brand.name,
    }),
    "published",
    "siteStatus remains preserved after V2->V3 upgrade",
  );

  // Idempotent second call: zero writes, zero extra recovery keys
  const writesBefore = store.writes;
  const recoveryCountBefore = store.keys().filter((k) => k.startsWith("fastwebs.recovery.v1.")).length;
  const up2 = Storage.upgradeStoredWebsiteV2ToV3(store, siteId, new Date("2026-12-03T14:00:00.000Z"));
  assert.equal(up2.status, "already-v3");
  assert.equal(store.writes, writesBefore, "second call must not write anything");
  assert.equal(
    store.keys().filter((k) => k.startsWith("fastwebs.recovery.v1.")).length,
    recoveryCountBefore,
    "no duplicate recovery keys",
  );
});

test("upgradeStoredWebsiteV2ToV3 preserves dashboard visibility for upgraded V2 websites and COPY_ORIGIN for duplicates", () => {
  const store = new MemStore();

  // Case A: upgraded V2 site without prior V3 baseline remains safely visible on dashboard
  const noOriginSiteId = "site_legacy_noorigin";
  const builtV2 = buildLegacyV2Document("legal", noOriginSiteId);
  storeLegacyV2Envelope(store, noOriginSiteId, builtV2, NOW);
  const upNoOrigin = Storage.upgradeStoredWebsiteV2ToV3(store, noOriginSiteId, NOW);
  assert.equal(upNoOrigin.status, "upgraded");
  assert.equal(Library.hasBeenWorkedOn(store, upNoOrigin.doc), true);

  // Case B: edited V2 site without originKey stays worked-on after conversion
  const workedNoOriginId = "site_worked_noorigin";
  const workedV2 = makeCustomizedLegalV2(workedNoOriginId);
  storeLegacyV2Envelope(store, workedNoOriginId, workedV2, NOW);
  const upWorked = Storage.upgradeStoredWebsiteV2ToV3(store, workedNoOriginId, NOW);
  assert.equal(upWorked.status, "upgraded");
  assert.equal(Library.hasBeenWorkedOn(store, upWorked.doc), true);

  // Case C: COPY_ORIGIN stays COPY_ORIGIN
  const copyId = "site_copy_v2";
  const copyV2 = buildLegacyV2Document("smithdental", copyId);
  storeLegacyV2Envelope(store, copyId, copyV2, NOW);
  store.setItem(Storage.originKey(copyId), Storage.COPY_ORIGIN);
  const upCopy = Storage.upgradeStoredWebsiteV2ToV3(store, copyId, NOW);
  assert.equal(upCopy.status, "upgraded");
  assert.equal(store.getItem(Storage.originKey(copyId)), Storage.COPY_ORIGIN);
  assert.equal(Library.hasBeenWorkedOn(store, upCopy.doc), true);
});

test("upgradeStoredWebsiteV2ToV3 does not modify storage on unsupported docs or quota failures", () => {
  const store = new MemStore();
  const unsupportedId = "site_unsupported_v2";
  const badV2 = makeCustomizedSmithDentalV2(unsupportedId);
  badV2.sections.splice(badV2.sections.length - 1, 0, {
    id: "orphan-title",
    type: "page",
    variant: "title",
    props: { heading: "Custom Page Heading" },
  });
  storeLegacyV2Envelope(store, unsupportedId, badV2, NOW);
  const rawUnsupported = store.getItem(Storage.websiteKey(unsupportedId));
  const writesBeforeUnsupported = store.writes;

  const unsupportedRes = Storage.upgradeStoredWebsiteV2ToV3(store, unsupportedId, NOW);
  assert.equal(unsupportedRes.status, "unsupported");
  assert.ok(unsupportedRes.limitations.length > 0);
  assert.equal(unsupportedRes.raw, rawUnsupported, "returns raw JSON so UI can offer recovery download");
  assert.equal(store.writes, writesBeforeUnsupported, "unsupported V2 site must not write backup or overwrite site");

  // Quota error during backup
  const quotaBackupId = "site_quota_backup";
  const v2a = makeCustomizedSmithDentalV2(quotaBackupId);
  const rawA = storeLegacyV2Envelope(store, quotaBackupId, v2a, NOW);
  const quotaOnBackupStore = {
    getItem: (k) => store.getItem(k),
    setItem: (k, v) => {
      if (k.startsWith("fastwebs.recovery.v1.")) throw makeQuotaError();
      store.setItem(k, v);
    },
  };
  const errBackup = Storage.upgradeStoredWebsiteV2ToV3(quotaOnBackupStore, quotaBackupId, NOW);
  assert.equal(errBackup.status, "error");
  assert.equal(errBackup.reason, "quota");
  assert.equal(store.getItem(Storage.websiteKey(quotaBackupId)), rawA, "original V2 record untouched on backup quota error");

  // Quota error during final writeEnvelopeVerified overwrite
  const quotaSaveId = "site_quota_save";
  const v2b = makeCustomizedRestaurantV2(quotaSaveId);
  const rawB = storeLegacyV2Envelope(store, quotaSaveId, v2b, NOW);
  const quotaOnSaveStore = {
    getItem: (k) => store.getItem(k),
    setItem: (k, v) => {
      if (k === Storage.websiteKey(quotaSaveId)) throw makeQuotaError();
      store.setItem(k, v);
    },
  };
  const errSave = Storage.upgradeStoredWebsiteV2ToV3(quotaOnSaveStore, quotaSaveId, NOW);
  assert.equal(errSave.status, "error");
  assert.equal(errSave.reason, "quota");
  assert.equal(store.getItem(Storage.websiteKey(quotaSaveId)), rawB, "original V2 record remains intact when overwrite hits quota");
});

// ---- 4. Snapshot non-mutating V3 resolution & legacy compatibility notice ----

test("openSnapshot upgrades lossless V2 snapshots to V3 and reports compatibility notice for unsupported V2 snapshots", async () => {
  const v2 = makeCustomizedSmithDentalV2("site_snap_v2");
  const snapshotBefore = JSON.stringify(v2);
  const legacyFrag = await makeHistoricalV2SnapshotFragment(v2, "2026-12-03T12:00:00.000Z");

  const upgraded = await Snapshot.openSnapshot(`#${legacyFrag}`);
  assert.equal(upgraded.ok, true, upgraded.ok ? "" : upgraded.reason);
  assert.equal(upgraded.upgradedFromV2, true);
  assert.equal(upgraded.doc.schemaVersion, 3);
  assert.equal(upgraded.doc.brand.name, "Harbor Dental");
  assert.equal(V3.parseWebsiteDocumentV3(upgraded.doc).ok, true);
  assert.equal(JSON.stringify(v2), snapshotBefore, "snapshot resolution must not mutate caller V2 document");

  // Native V3 snapshot passes straight through without upgradedFromV2 flag
  const nativeFrag = await Snapshot.makeSnapshot(upgraded.doc, "2026-12-03T12:00:00.000Z");
  assert.equal(nativeFrag.ok, true);
  const nativeOpen = await Snapshot.openSnapshot(`#${nativeFrag.fragment}`);
  assert.equal(nativeOpen.ok, true);
  assert.equal(nativeOpen.upgradedFromV2, undefined);
  assert.equal(nativeOpen.doc.schemaVersion, 3);

  // Unsupported historical V2 snapshot surfaces explicit compatibility notice rather than requiring retired V2 renderer
  const unsupportedV2 = makeCustomizedLegalV2("site_snap_unsupported");
  unsupportedV2.sections.find((s) => s.type === "hero").variant = "split-image";
  const unsupportedFrag = await makeHistoricalV2SnapshotFragment(unsupportedV2, "2026-12-03T12:00:00.000Z");
  const rejected = await Snapshot.openSnapshot(`#${unsupportedFrag}`);
  assert.equal(rejected.ok, false);
  assert.equal(rejected.unsupportedLegacy, true);
  assert.match(rejected.reason, /earlier Fastwebs format|no longer supported/i);
  assert.ok(Array.isArray(rejected.limitations) && rejected.limitations.length > 0);
});
