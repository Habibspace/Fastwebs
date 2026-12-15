const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const outDir = process.env.TEST_OUT;
assert.ok(outDir, "TEST_OUT environment variable must be set");

const {
  deriveDisplayNameFromEmail,
  resolveUserDisplayInfo,
  validateDisplayNameForSave,
} = require(path.join(outDir, "auth/userDisplayName.js"));

const {
  PLATFORM_THEME_STORAGE_KEY,
  isPlatformThemeRoute,
  normalizePlatformTheme,
  readStoredPlatformTheme,
  writeStoredPlatformTheme,
} = require(path.join(outDir, "theme/platformTheme.js"));

describe("userDisplayName helpers", () => {
  it("derives readable names from common email patterns", () => {
    assert.equal(deriveDisplayNameFromEmail("alex.morgan@gmail.com"), "Alex Morgan");
    assert.equal(deriveDisplayNameFromEmail("sarah_jones+work@studio.co.uk"), "Sarah Jones");
    assert.equal(deriveDisplayNameFromEmail("johnDoe@company.io"), "John Doe");
    assert.equal(deriveDisplayNameFromEmail("bibash99@example.com"), "Bibash");
    assert.equal(deriveDisplayNameFromEmail("FIRST.LAST.1998@domain.com"), "First Last");
  });

  it("caps extracted word count cleanly and ignores numeric-only local parts", () => {
    assert.equal(deriveDisplayNameFromEmail("a.b.c.d@domain.com"), "A B C");
    assert.equal(deriveDisplayNameFromEmail("123456@domain.com"), "");
    assert.equal(deriveDisplayNameFromEmail("u1@domain.com"), "");
    assert.equal(deriveDisplayNameFromEmail(null), "");
    assert.equal(deriveDisplayNameFromEmail("invalid"), "");
  });

  it("prefers custom profile full_name, supports OAuth name, and honors explicit reset", () => {
    assert.deepEqual(
      resolveUserDisplayInfo({
        email: "info@acme.co",
        user_metadata: { full_name: "  Maya   Lin " },
      }),
      {
        displayName: "Maya Lin",
        email: "info@acme.co",
        source: "profile",
        isCustom: true,
      },
    );

    assert.deepEqual(
      resolveUserDisplayInfo({
        email: "alex@gmail.com",
        user_metadata: { name: "Alex Rivera" },
      }),
      {
        displayName: "Alex Rivera",
        email: "alex@gmail.com",
        source: "profile",
        isCustom: true,
      },
    );

    // Explicit reset sets full_name: "" and must fall back to email instead of stale OAuth name.
    assert.deepEqual(
      resolveUserDisplayInfo({
        email: "maya.lin@gmail.com",
        user_metadata: { full_name: "", name: "Stale Name" },
      }),
      {
        displayName: "Maya Lin",
        email: "maya.lin@gmail.com",
        source: "email",
        isCustom: false,
      },
    );

    assert.deepEqual(
      resolveUserDisplayInfo({
        email: "998877@domain.com",
        user_metadata: {},
      }),
      {
        displayName: "Account",
        email: "998877@domain.com",
        source: "fallback",
        isCustom: false,
      },
    );
  });

  it("validates custom display name input cleanly", () => {
    assert.deepEqual(validateDisplayNameForSave("  Studio   North "), {
      ok: true,
      value: "Studio North",
    });
    assert.equal(validateDisplayNameForSave("   ").ok, false);
    assert.equal(validateDisplayNameForSave("a".repeat(61)).ok, false);
  });
});

describe("platformTheme helpers", () => {
  it("applies platform theme only on platform routes and excludes client preview routes", () => {
    assert.equal(isPlatformThemeRoute("/"), true);
    assert.equal(isPlatformThemeRoute("/features"), true);
    assert.equal(isPlatformThemeRoute("/templates"), true);
    assert.equal(isPlatformThemeRoute("/templates/smithdental"), true);
    assert.equal(isPlatformThemeRoute("/dashboard"), true);
    assert.equal(isPlatformThemeRoute("/editor/site-123"), true);
    assert.equal(isPlatformThemeRoute("/websites/site-123/preview"), true);
    assert.equal(isPlatformThemeRoute("/signin"), true);

    assert.equal(isPlatformThemeRoute("/v3-frame"), false);
    assert.equal(isPlatformThemeRoute("/site-frame/smithdental"), false);
    assert.equal(isPlatformThemeRoute("/draft"), false);
    assert.equal(isPlatformThemeRoute("/preview"), false);
    assert.equal(isPlatformThemeRoute("/preview/forma"), false);
    assert.equal(isPlatformThemeRoute("/acme-co/preview"), false);
    assert.equal(isPlatformThemeRoute("/acme-co/preview/about"), false);
    assert.equal(isPlatformThemeRoute("/__v3-preview"), false);
    assert.equal(isPlatformThemeRoute("/__section-studio"), false);
  });

  it("reads and writes light/dark theme safely with light fallback", () => {
    const store = new Map();
    const mockStorage = {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => {
        store.set(k, v);
      },
    };

    assert.equal(readStoredPlatformTheme(mockStorage), "light");
    writeStoredPlatformTheme("dark", mockStorage);
    assert.equal(store.get(PLATFORM_THEME_STORAGE_KEY), "dark");
    assert.equal(readStoredPlatformTheme(mockStorage), "dark");

    store.set(PLATFORM_THEME_STORAGE_KEY, "invalid-value");
    assert.equal(readStoredPlatformTheme(mockStorage), "light");
    assert.equal(normalizePlatformTheme("dark"), "dark");
    assert.equal(normalizePlatformTheme("sepia"), null);
  });
});
