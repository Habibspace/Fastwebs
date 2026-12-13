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
  GLOBAL_TEXT_FIELDS,
  GLOBAL_TEXT_LIMITS,
  GLOBAL_TEXT_MULTILINE,
  globalTextField,
  readGlobalText,
  applyGlobalText,
} = require(path.join(OUT, "site/v3/preview/globalText.js"));
const {
  resolveInlineText,
  resolveInlineFieldPath,
  applyInlineText,
  parseInlineTextMessage,
} = require(path.join(OUT, "site/v3/preview/inlineText.js"));

test("global text: globalTextField resolves valid brand keys safely and rejects unknown or prototype keys", () => {
  assert.deepEqual([...GLOBAL_TEXT_FIELDS], ["name", "phone", "email", "address", "hours"]);

  for (const field of GLOBAL_TEXT_FIELDS) {
    assert.equal(globalTextField(`brand.${field}`), field);
  }

  for (const invalid of [
    "",
    "heading",
    "brand",
    "brand.",
    "brand.linkedin",
    "brand.instagram",
    "brand.facebook",
    "brand.__proto__",
    "brand.constructor",
    "brand.toString",
    "brand.valueOf",
    "__proto__",
    "constructor",
    "brand.name.extra",
  ]) {
    assert.equal(globalTextField(invalid), null);
  }
});

test("global text: enforces validator limits, single-line rules, multiline preservation, and stale checks", () => {
  let doc = v3.createMaisonWebsiteDocument();

  assert.equal(GLOBAL_TEXT_LIMITS.name, v3.MAX_TEXT_LENGTH_V3);
  assert.equal(GLOBAL_TEXT_LIMITS.phone, 200);
  assert.equal(GLOBAL_TEXT_LIMITS.email, 320);
  assert.equal(GLOBAL_TEXT_LIMITS.address, v3.MAX_TEXT_LENGTH_V3);
  assert.equal(GLOBAL_TEXT_LIMITS.hours, v3.MAX_TEXT_LENGTH_V3);

  assert.equal(GLOBAL_TEXT_MULTILINE.name, false);
  assert.equal(GLOBAL_TEXT_MULTILINE.phone, false);
  assert.equal(GLOBAL_TEXT_MULTILINE.email, false);
  assert.equal(GLOBAL_TEXT_MULTILINE.address, true);
  assert.equal(GLOBAL_TEXT_MULTILINE.hours, true);

  // Rejects newlines for name, phone, email
  for (const field of ["name", "phone", "email"]) {
    const cur = readGlobalText(doc, field);
    assert.equal(applyGlobalText(doc, { field, previous: cur, value: "Line 1\nLine 2" }), doc);
    assert.equal(applyGlobalText(doc, { field, previous: cur, value: "Line 1\rLine 2" }), doc);
  }

  // Rejects over-limit values
  assert.equal(
    applyGlobalText(doc, {
      field: "phone",
      previous: doc.brand.phone,
      value: "5".repeat(201),
    }),
    doc,
  );
  assert.equal(
    applyGlobalText(doc, {
      field: "email",
      previous: doc.brand.email,
      value: `${"a".repeat(310)}@example.com`,
    }),
    doc,
  );
  assert.equal(
    applyGlobalText(doc, {
      field: "name",
      previous: doc.brand.name,
      value: "x".repeat(v3.MAX_TEXT_LENGTH_V3 + 1),
    }),
    doc,
  );

  // Normalizes CRLF to LF for address and hours
  const nextAddress = "410 Mercer Street\r\nSuite 2B\rSeattle, WA 98109";
  doc = applyGlobalText(doc, {
    field: "address",
    previous: doc.brand.address ?? "",
    value: nextAddress,
  });
  assert.equal(doc.brand.address, "410 Mercer Street\nSuite 2B\nSeattle, WA 98109");

  doc = applyGlobalText(doc, {
    field: "hours",
    previous: doc.brand.hours ?? "",
    value: "Mon–Fri 9am–6pm\r\nSat by appointment",
  });
  assert.equal(doc.brand.hours, "Mon–Fri 9am–6pm\nSat by appointment");

  // Stale previous & identical no-op return exact document reference
  assert.equal(
    applyGlobalText(doc, {
      field: "hours",
      previous: "Outdated hours",
      value: "Daily 8am–5pm",
    }),
    doc,
  );
  assert.equal(
    applyGlobalText(doc, {
      field: "hours",
      previous: doc.brand.hours,
      value: doc.brand.hours,
    }),
    doc,
  );
  assert.equal(v3.parseWebsiteDocumentV3(doc).ok, true);
});

test("global text: syncs matching phone and email links across sections while preserving custom overrides", () => {
  let doc = v3.createMaisonWebsiteDocument();
  const originalPhone = doc.brand.phone;
  const originalEmail = doc.brand.email;
  const page = doc.pages.find((p) => p.id === doc.homePageId);
  const contactPage = doc.pages.find((p) => p.sections.some((s) => s.type === "core.contact")) ?? page;
  const targetSection = contactPage.sections[0];

  // Put both a matching email link (mixed case) and a custom email link override into section buttons/data
  doc = {
    ...doc,
    chrome: {
      ...doc.chrome,
      navigation: [
        ...doc.chrome.navigation,
        {
          id: "nav-email",
          label: "Email Studio",
          target: { type: "email", value: originalEmail.toUpperCase() },
        },
        {
          id: "nav-press-email",
          label: "Press",
          target: { type: "email", value: "press@custom.example" },
        },
      ],
    },
    pages: doc.pages.map((p) =>
      p.id !== contactPage.id
        ? p
        : {
            ...p,
            sections: p.sections.map((s) =>
              s.id !== targetSection.id
                ? s
                : {
                    ...s,
                    buttons: {
                      ...s.buttons,
                      cta: {
                        ...(s.buttons?.cta ?? { label: "Email Us" }),
                        link: { type: "email", value: originalEmail },
                      },
                    },
                  },
            ),
          },
    ),
  };

  const nextEmail = "studio@atelier-new.example";
  const nextPhone = "+1 (206) 555-0199";

  let updated = applyInlineText(doc, {
    pageId: doc.homePageId,
    sectionId: doc.chrome.header.id,
    field: "brand.email",
    variant: doc.chrome.header.variant,
    previous: originalEmail,
    value: nextEmail,
  });

  updated = applyInlineText(updated, {
    pageId: doc.homePageId,
    sectionId: doc.chrome.header.id,
    field: "brand.phone",
    variant: doc.chrome.header.variant,
    previous: originalPhone,
    value: nextPhone,
  });

  assert.equal(updated.brand.email, nextEmail);
  assert.equal(updated.brand.phone, nextPhone);
  assert.equal(updated.chrome.navigation.find((n) => n.id === "nav-email").target.value, nextEmail);
  assert.equal(
    updated.chrome.navigation.find((n) => n.id === "nav-press-email").target.value,
    "press@custom.example",
  );
  const updatedContactSection = updated.pages
    .find((p) => p.id === contactPage.id)
    .sections.find((s) => s.id === targetSection.id);
  assert.equal(updatedContactSection.buttons.cta.link.value, nextEmail);
  assert.equal(v3.parseWebsiteDocumentV3(updated).ok, true);
});

test("global text: resolves through inlineText across header/footer/contact, enforces Build gating, and creates single history entry", () => {
  const doc = v3.createMaisonWebsiteDocument();
  const pageId = doc.homePageId;
  const headerId = doc.chrome.header.id;
  const footerId = doc.chrome.footer.id;

  const headerName = resolveInlineFieldPath(doc, pageId, headerId, "brand.name");
  assert.ok(headerName);
  assert.equal(headerName.globalField, "name");
  assert.equal(headerName.value, doc.brand.name);
  assert.equal(headerName.multiline, false);

  const footerHours = resolveInlineFieldPath(doc, pageId, footerId, "brand.hours");
  assert.ok(footerHours);
  assert.equal(footerHours.globalField, "hours");
  assert.equal(footerHours.multiline, true);

  // List syntax is invalid for global fields
  assert.equal(
    resolveInlineText(doc, {
      pageId,
      sectionId: headerId,
      field: "brand.name",
      itemId: "x",
      itemField: "y",
    }),
    null,
  );

  // Build-only selectable gate in parseInlineTextMessage
  const rawMsg = {
    type: "v3-preview:inline-text",
    pageId,
    sectionId: headerId,
    field: "brand.name",
    variant: headerName.variant,
    previous: doc.brand.name,
    value: "Atelier North",
  };
  assert.equal(parseInlineTextMessage(rawMsg, { doc, pageId, selectable: false }), null);
  const parsedMsg = parseInlineTextMessage(rawMsg, { doc, pageId, selectable: true });
  assert.ok(parsedMsg);

  // Rejects disallowed newline in brand.name message
  assert.equal(
    parseInlineTextMessage(
      { ...rawMsg, value: "Atelier\nNorth" },
      { doc, pageId, selectable: true },
    ),
    null,
  );

  // Single undo/redo history step
  let history = v3.createV3History(doc);
  history = v3.commitV3History(history, (d) => applyInlineText(d, parsedMsg), null);
  assert.equal(history.past.length, 1);
  assert.equal(history.present.brand.name, "Atelier North");

  history = v3.undoV3History(history);
  assert.equal(history.past.length, 0);
  assert.equal(history.present.brand.name, doc.brand.name);

  history = v3.redoV3History(history);
  assert.equal(history.present.brand.name, "Atelier North");
});

test("global text & audit markers: header, footer, contact, and framed hero expose expected leaf DOM markers", () => {
  const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

  const headerSrc = read("src/site/v3/components/V3Header.tsx");
  const headerEdSrc = read("src/site/v3/components/V3HeaderEditorial.tsx");
  const footerSrc = read("src/site/v3/components/V3Footer.tsx");
  const footerEdSrc = read("src/site/v3/components/V3FooterEditorial.tsx");
  const contactSrc = read("src/site/v3/components/V3Contact.tsx");
  const heroCreativeSrc = read("src/site/v3/components/V3HeroCreative.tsx");

  for (const src of [headerSrc, headerEdSrc]) {
    assert.match(src, /data-v3-field="brand\.name"/);
    assert.match(src, /data-v3-field="brand\.phone"/);
  }

  for (const src of [footerSrc, footerEdSrc, contactSrc]) {
    assert.match(src, /data-v3-field="brand\.phone"/);
    assert.match(src, /data-v3-field="brand\.email"/);
  }

  assert.match(footerSrc, /data-v3-field="brand\.address"/);
  assert.match(footerSrc, /data-v3-field="brand\.hours"/);
  assert.match(footerSrc, /data-v3-field="brand\.hours"[^>]*whitespace-pre-line/);
  assert.match(footerEdSrc, /data-v3-field="brand\.address"/);
  assert.match(footerEdSrc, /data-v3-field="brand\.hours"[^>]*whitespace-pre-line/);

  // V3Contact leaf labels separated from * spans and brand.address/hours preserve whitespace-pre-line
  assert.match(contactSrc, /<span data-v3-field="nameLabel">\{nameLabel\}<\/span>/);
  assert.match(contactSrc, /<span data-v3-field="emailLabel">\{emailLabel\}<\/span>/);
  assert.match(contactSrc, /<span data-v3-field="phoneLabel">\{phoneLabel\}<\/span>/);
  assert.match(contactSrc, /<span data-v3-field="messageLabel">\{messageLabel\}<\/span>/);
  assert.match(contactSrc, /data-v3-field="brand\.address"/);
  assert.match(contactSrc, /data-v3-field="brand\.hours"/);

  // V3HeroCreative framed-cinematic figcaption should render caption text directly without an extra child span
  assert.doesNotMatch(
    heroCreativeSrc,
    /<figcaption[^>]*data-v3-field="caption"[^>]*>\s*<span>\{caption\}<\/span>\s*<\/figcaption>/,
  );
});
