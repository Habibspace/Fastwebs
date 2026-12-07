const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const out = process.env.TEST_OUT;
const {
  DEFAULT_AUTH_REDIRECT,
  buildSignInUrl,
  clearPendingReturnTo,
  consumePendingReturnTo,
  evaluateAuthGuard,
  sanitizeReturnTo,
  savePendingReturnTo,
} = require(path.join(out, "auth/redirectSafety.js"));
const { formatAuthError } = require(path.join(out, "auth/authErrors.js"));
const {
  canAccountAccessLocalWebsite,
  claimLocalWebsiteOwner,
  readLocalOwnerMap,
  releaseLocalWebsiteOwner,
} = require(path.join(out, "site/editor/localAccountScope.js"));
const {
  createWebsite,
  legacyDraftKey,
  loadWebsite,
  resolveAccountCompatEntry,
  websiteKey,
} = require(path.join(out, "site/editor/websiteStorage.js"));
const {
  deleteWebsite,
  duplicateWebsite,
  renameWebsite,
} = require(path.join(out, "site/editor/websiteLibrary.js"));
const {
  markConceptSent,
  markPublished,
  siteStatus,
} = require(path.join(out, "site/editor/siteStatus.js"));

require(path.join(out, "templates/index.js"));

function memoryStore(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => {
      data.set(k, String(v));
    },
    removeItem: (k) => {
      data.delete(k);
    },
    keys: () => Array.from(data.keys()),
  };
}

test("evaluateAuthGuard waits during initialization and redirects unauthenticated routes safely", () => {
  assert.deepEqual(
    evaluateAuthGuard({
      loading: true,
      authenticated: false,
      pathname: "/dashboard",
    }),
    { action: "loading" },
  );

  const newSiteGuard = evaluateAuthGuard({
    loading: false,
    authenticated: false,
    pathname: "/websites/new",
    search: "?template=smithdental&name=Apex+Dental&phone=555-0100",
    hash: "#step1",
  });
  assert.equal(newSiteGuard.action, "redirect");
  assert.equal(
    newSiteGuard.to,
    "/signin?redirect=%2Fwebsites%2Fnew%3Ftemplate%3Dsmithdental%26name%3DApex%2BDental%26phone%3D555-0100%23step1",
  );

  assert.deepEqual(
    evaluateAuthGuard({
      loading: false,
      authenticated: true,
      pathname: "/editor/site_123",
    }),
    { action: "allow" },
  );
});

test("sanitizeReturnTo preserves template context and rejects open redirects or auth loops", () => {
  const validTarget = "/websites/new?template=restaurant&name=Marigold%20Bistro#hero";
  assert.equal(sanitizeReturnTo(validTarget), validTarget);
  assert.equal(sanitizeReturnTo("/editor/site_abc/publish"), "/editor/site_abc/publish");

  const unsafeInputs = [
    "",
    "   ",
    "https://evil.example/phish",
    "http://localhost:8080/dashboard",
    "//evil.example/dashboard",
    "/\\evil.example",
    "/%2fevil.example",
    "/%5cevil.example",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "/dashboard\nhttps://evil.example",
    "/signin",
    "/signin?redirect=/dashboard",
    "/auth/callback?code=123",
    "/signup",
    "/forgot-password",
  ];

  for (const input of unsafeInputs) {
    assert.equal(sanitizeReturnTo(input), DEFAULT_AUTH_REDIRECT, `Expected fallback for ${JSON.stringify(input)}`);
  }

  assert.equal(
    buildSignInUrl("/websites/new", "?template=legal&name=Mercer", ""),
    "/signin?redirect=%2Fwebsites%2Fnew%3Ftemplate%3Dlegal%26name%3DMercer",
  );
});

test("pending OAuth return destination storage validates and consumes once", () => {
  const session = memoryStore();
  assert.equal(savePendingReturnTo("https://evil.example", session), null);
  assert.equal(session.keys().length, 0);

  const saved = savePendingReturnTo("/websites/new?template=forma&name=Studio+K", session);
  assert.equal(saved, "/websites/new?template=forma&name=Studio+K");
  assert.equal(consumePendingReturnTo(session), "/websites/new?template=forma&name=Studio+K");
  assert.equal(consumePendingReturnTo(session), DEFAULT_AUTH_REDIRECT);

  savePendingReturnTo("/dashboard", session);
  clearPendingReturnTo(session);
  assert.equal(consumePendingReturnTo(session), DEFAULT_AUTH_REDIRECT);
});

test("local website drafts remain isolated per signed-in account without deleting pre-auth data", () => {
  const store = memoryStore();

  // Pre-auth unowned website and legacy v1 draft in browser storage
  const unownedCreated = createWebsite(store, "smithdental", new Date("2026-01-01T00:00:00Z"), {
    brandName: "Legacy Clinic",
  });
  assert.equal(unownedCreated.ok, true);
  const unownedId = unownedCreated.websiteId;
  const legacyKey = legacyDraftKey("smithdental");
  store.setItem(legacyKey, JSON.stringify({ templateId: "smithdental", brand: { name: "Old Draft" } }));

  // Signed-in Account A cannot see pre-auth unowned sites or import legacy draft automatically
  assert.equal(canAccountAccessLocalWebsite(store, unownedId, "user-a"), false);
  const compatA = resolveAccountCompatEntry(store, "smithdental", "user-a");
  assert.equal(compatA.kind, "created");
  assert.notEqual(compatA.websiteId, unownedId);

  // Pre-auth website & legacy draft remain completely intact in storage
  assert.equal(loadWebsite(store, unownedId).kind, "ok");
  assert.ok(store.getItem(legacyKey) !== null);

  // Account A creates & edits a website
  const aCreated = createWebsite(store, "smithdental", new Date("2026-01-02T00:00:00Z"), {
    brandName: "User A Dental",
  });
  assert.equal(aCreated.ok, true);
  claimLocalWebsiteOwner(store, aCreated.websiteId, "user-a");
  assert.equal(canAccountAccessLocalWebsite(store, aCreated.websiteId, "user-a"), true);

  // Account B cannot access, duplicate, rename, or delete Account A's website
  assert.equal(canAccountAccessLocalWebsite(store, aCreated.websiteId, "user-b"), false);
  assert.equal(duplicateWebsite(store, aCreated.websiteId, new Date(), "user-b").ok, false);
  assert.equal(renameWebsite(store, aCreated.websiteId, "Hijacked Name", new Date(), "user-b").ok, false);
  assert.equal(deleteWebsite(store, aCreated.websiteId, "user-b").ok, false);
  assert.equal(loadWebsite(store, aCreated.websiteId).kind, "ok");

  // Account A can duplicate, rename, and keep separate status from Account B
  const dupA = duplicateWebsite(store, aCreated.websiteId, new Date(), "user-a");
  assert.equal(dupA.ok, true);
  assert.equal(canAccountAccessLocalWebsite(store, dupA.websiteId, "user-a"), true);
  assert.equal(canAccountAccessLocalWebsite(store, dupA.websiteId, "user-b"), false);

  markConceptSent(store, "smithdental", "User A Dental", new Date(), "user-a");
  markPublished(store, aCreated.websiteId, new Date(), "user-a");
  assert.equal(siteStatus(store, { id: aCreated.websiteId, templateId: "smithdental", brandName: "User A Dental" }, "user-a"), "published");
  assert.equal(siteStatus(store, { id: aCreated.websiteId, templateId: "smithdental", brandName: "User A Dental" }, "user-b"), "draft");

  // Account A deleting its own copy cleans its ownership key without harming pre-auth or other sites
  assert.equal(deleteWebsite(store, dupA.websiteId, "user-a").ok, true);
  assert.equal(store.getItem(websiteKey(dupA.websiteId)), null);
  assert.equal(readLocalOwnerMap(store)[dupA.websiteId], undefined);
  assert.equal(loadWebsite(store, unownedId).kind, "ok");
  releaseLocalWebsiteOwner(store, unownedId, "user-b");
  assert.equal(loadWebsite(store, unownedId).kind, "ok");
});

test("formatAuthError maps common provider errors into clear user-facing copy", () => {
  assert.match(formatAuthError({ message: "Invalid login credentials" }), /Incorrect email or password/);
  assert.match(formatAuthError({ message: "Email not confirmed" }), /confirm your email/);
  assert.match(formatAuthError({ message: "User already registered" }), /already exists/);
  assert.match(formatAuthError({ message: "otp_expired" }), /expired/);
});
