// E1: pure Pages workspace protections.
// Uses the existing npm test engine compiler.

const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const workspace = require(
  path.join(
    process.env.TEST_OUT,
    "site/editor/v3/pageWorkspace.js",
  ),
);

const makeDoc = () => ({
  homePageId: "home",
  pages: [
    {
      id: "home",
      title: "Home",
      slug: "/",
      sections: [],
    },
    {
      id: "services",
      title: "Services",
      slug: "/services",
      sections: [],
    },
  ],
  chrome: {
    header: { buttons: {}, data: {} },
    footer: { buttons: {}, data: {} },
    navigation: [],
  },
});

test(
  "page workspace: unique slugs remain valid and never conflict",
  () => {
    const doc = makeDoc();

    assert.equal(
      workspace.pageSlugFromTitle("Our   Services!"),
      "/our-services",
    );

    assert.equal(
      workspace.uniquePageSlug(doc, "Services"),
      "/services-2",
    );

    assert.equal(
      workspace.uniquePageSlug(doc, "About us"),
      "/about-us",
    );

    assert.equal(
      workspace.validatePageDetails(
        doc,
        "services",
        "Renamed",
        "/services",
      ),
      null,
    );

    assert.match(
      workspace.validatePageDetails(
        doc,
        "home",
        "Home",
        "/home",
      ),
      /home page/i,
    );

    assert.equal(
      workspace.validatePageDetails(
        doc,
        "home",
        "Home",
        "/",
      ),
      null,
    );

    assert.match(
      workspace.validatePageDetails(
        doc,
        "new",
        "New",
        "/services",
      ),
      /already/,
    );

    assert.match(
      workspace.validatePageDetails(
        doc,
        "new",
        "New",
        "/Bad Path",
      ),
      /lowercase/,
    );
  },
);

test(
  "page workspace: protect pages referenced in navigation, content, buttons, section pageId or Pitch",
  () => {
    const doc = makeDoc();

    doc.chrome.navigation.push({
      id: "nav-services",
      label: "Services",
      target: {
        type: "page",
        value: "services",
      },
    });

    doc.chrome.mobileActionBar = {
      enabled: true,
      primaryLabel: "Book",
      primaryTarget: {
        type: "section",
        value: "booking",
        pageId: "services",
      },
    };

    doc.pages[0].sections.push({
      id: "hero",
      data: {
        cta: {
          type: "page",
          value: "services",
        },
        anchorCta: {
          type: "section",
          value: "pricing",
          pageId: "services",
        },
      },
      buttons: {
        primary: {
          link: {
            type: "page",
            value: "services",
          },
        },
      },
    });

    doc.pitchBindings = {
      service: {
        pageId: "services",
        sectionId: "x",
        fieldPath: "title",
      },
    };

    const result = workspace.findPageReferences(doc, "services");

    assert.equal(result.navigation, 1);
    assert.equal(result.mobileAction, 1);
    assert.equal(result.content, 2);
    assert.equal(result.buttons, 1);
    assert.equal(result.pitchBindings, 1);
    assert.equal(result.total, 6);

    assert.equal(
      workspace.findPageReferences(doc, "home").total,
      0,
    );
  },
);
