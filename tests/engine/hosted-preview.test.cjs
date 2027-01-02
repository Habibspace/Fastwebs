// Hosted client preview links tests (URL routing, slug validation, immutable snapshots,
// Edge Function token/slug validation, owner-scoped media signing, cross-account isolation,
// multi-page preview navigation, and historical /draft compatibility).
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
const { PUBLIC_TEMPLATE_IDS } = require("./fixtures/public-catalogue.cjs");
const path = require("node:path");

const out = process.env.TEST_OUT;
const req = (p) => require(path.join(out, p));

req("templates/index.js");
const v3 = req("site/v3/index.js");
const {
  derivePreviewSlug,
  validatePreviewSlug,
  validatePreviewToken,
  formatHostedPreviewPath,
  formatHostedPreviewUrl,
  parseHostedPreviewLocation,
  resolveHostedPreviewPageId,
  hostedPreviewPageParam,
  createHostedPreview,
  updateHostedPreview,
  listHostedPreviews,
  revokeHostedPreview,
  RESERVED_PREVIEW_SLUGS,
} = req("site/hostedPreview.js");
const { createHostedPreviewMediaResolver } = req("site/hostedPreviewMedia.js");
const { makeSnapshot, openSnapshot } = req("site/snapshot.js");
const { handlePreviewSnapshotRequest } = req("_edge/handler.js");

function createMockPreviewDb(initialSessionUserId = "owner_alpha") {
  let sessionUserId = initialSessionUserId;
  let seq = 1;
  let tick = 1000;
  const rows = new Map();

  const nextTime = () => new Date(1750000000000 + tick++ * 1000).toISOString();

  const adapter = {
    async getSessionUserId() {
      return sessionUserId;
    },
    async listPreviews(ownerId, websiteId) {
      const list = Array.from(rows.values())
        .filter((r) => r.owner_id === ownerId && r.website_id === websiteId)
        .map((r) => ({
          id: r.id,
          website_id: r.website_id,
          owner_id: r.owner_id,
          slug: r.slug,
          token: r.token,
          created_at: r.created_at,
          revoked_at: r.revoked_at,
        }));
      return { ok: true, data: list };
    },
    async getPreviewDocument(ownerId, previewId) {
      const row = rows.get(previewId);
      if (!row || row.owner_id !== ownerId) return { ok: true, data: null };
      return { ok: true, data: structuredClone(row.document) };
    },
    async createPreview(input) {
      const id = `prev-uuid-${seq}`;
      const token = `tok_${String(seq).padStart(4, "0")}_securePreviewTokenValue`;
      seq += 1;
      const row = {
        id,
        website_id: input.website_id,
        owner_id: input.owner_id,
        slug: input.slug,
        token,
        document: structuredClone(input.document),
        created_at: nextTime(),
        revoked_at: null,
      };
      rows.set(id, row);
      return {
        ok: true,
        data: {
          id: row.id,
          website_id: row.website_id,
          owner_id: row.owner_id,
          slug: row.slug,
          token: row.token,
          created_at: row.created_at,
          revoked_at: row.revoked_at,
        },
      };
    },
    async updatePreview(input) {
      const row = rows.get(input.preview_id);
      if (!row || row.owner_id !== input.owner_id || row.website_id !== input.website_id || row.revoked_at) {
        return { ok: false, error: { message: "Active preview not found.", code: "PREVIEW_NOT_FOUND", status: 404 } };
      }
      row.document = structuredClone(input.document);
      return {
        ok: true,
        data: {
          id: row.id,
          website_id: row.website_id,
          owner_id: row.owner_id,
          slug: row.slug,
          token: row.token,
          created_at: row.created_at,
          revoked_at: row.revoked_at,
        },
      };
    },
    async revokePreview(ownerId, previewId, revokedAtIso) {
      const row = rows.get(previewId);
      if (!row || row.owner_id !== ownerId) return { ok: true, data: null };
      if (!row.revoked_at) {
        row.revoked_at = revokedAtIso;
      }
      return {
        ok: true,
        data: {
          id: row.id,
          website_id: row.website_id,
          owner_id: row.owner_id,
          slug: row.slug,
          token: row.token,
          created_at: row.created_at,
          revoked_at: row.revoked_at,
        },
      };
    },
  };

  function createEdgeBackend(signCalls = []) {
    return {
      async findPreviewByTokenAndSlug(token, slug) {
        for (const row of rows.values()) {
          if (row.token === token && row.slug === slug) {
            return {
              ok: true,
              record: {
                website_id: row.website_id,
                owner_id: row.owner_id,
                slug: row.slug,
                document: structuredClone(row.document),
                created_at: row.created_at,
                revoked_at: row.revoked_at,
              },
            };
          }
        }
        return { ok: true, record: null };
      },
      async createSignedUrls(objectPaths, expiresInSeconds) {
        signCalls.push({ objectPaths: [...objectPaths], expiresInSeconds });
        return {
          ok: true,
          urls: objectPaths.map((p, idx) => ({
            path: p,
            signedUrl: `https://storage.supabase.test/object/sign/website-media/${p}?sig=${idx}&exp=${expiresInSeconds}`,
          })),
        };
      },
    };
  }

  return {
    adapter,
    rows,
    setSessionUserId(id) {
      sessionUserId = id;
    },
    createEdgeBackend,
  };
}

function buildSampleDoc({
  websiteId = "web_sample_01",
  blueprintId = "smithdental",
  brandName = "Smith Dental Studio",
  heroImageUrl,
} = {}) {
  const entry = v3.getV3BlueprintEntry(blueprintId);
  assert.ok(entry && entry.valid, `Expected valid blueprint for ${blueprintId}`);
  const base = v3.materializeBlueprint(entry.blueprint, {
    websiteId,
    createdAt: "2026-12-01T10:00:00.000Z",
  });
  let doc = v3.applyBrandValuesToV3Document(base, { name: brandName });
  if (heroImageUrl) {
    const heroSection = doc.pages[0].sections[0];
    doc = {
      ...doc,
      pages: doc.pages.map((p, idx) =>
        idx !== 0
          ? p
          : {
              ...p,
              sections: p.sections.map((s) =>
                s.id === heroSection.id
                  ? {
                      ...s,
                      data: {
                        ...s.data,
                        media: { url: heroImageUrl, alt: "Custom studio photo" },
                      },
                    }
                  : s,
              ),
            },
      ),
    };
  }
  const parsed = v3.parseWebsiteDocumentV3(JSON.parse(JSON.stringify(doc)));
  assert.ok(parsed.ok, parsed.reason);
  return parsed.doc;
}

test("slug derivation uses business name (not template id) and handles reserved words", () => {
  assert.equal(derivePreviewSlug("Smith Dental Clinic"), "smith-dental-clinic");
  assert.equal(derivePreviewSlug("Café Lumière & Co."), "cafe-lumiere-co");
  assert.equal(derivePreviewSlug(""), "client-site");
  assert.equal(derivePreviewSlug("Dashboard"), "dashboard-site");
  assert.equal(derivePreviewSlug("Preview"), "preview-site");
  assert.equal(derivePreviewSlug("xn--punycode"), "xn-punycode");
});

test("slug validation rejects invalid format, bounds, and reserved platform routes", () => {
  assert.deepEqual(validatePreviewSlug("smithdental"), { ok: true, slug: "smithdental" });
  assert.deepEqual(validatePreviewSlug("  Apex-Legal-24 "), { ok: true, slug: "apex-legal-24" });

  assert.equal(validatePreviewSlug("").ok, false);
  assert.equal(validatePreviewSlug("a").ok, false);
  assert.equal(validatePreviewSlug("a".repeat(64)).ok, false);
  assert.equal(validatePreviewSlug("-smith").ok, false);
  assert.equal(validatePreviewSlug("smith-").ok, false);
  assert.equal(validatePreviewSlug("smith--dental").ok, false);
  assert.equal(validatePreviewSlug("smith_dental").ok, false);
  assert.equal(validatePreviewSlug("smith/dental").ok, false);
  assert.equal(validatePreviewSlug("xn--test").ok, false);

  for (const reserved of ["dashboard", "editor", "websites", "templates", "preview", "draft", "signin", "api", "www", "admin"]) {
    assert.ok(RESERVED_PREVIEW_SLUGS.has(reserved));
    assert.equal(validatePreviewSlug(reserved).ok, false, `Expected ${reserved} to be rejected`);
  }
});

test("preview URL generation and parsing support both path mode and custom subdomain mode", () => {
  const token = "AbCdEf1234567890_xyz";
  assert.ok(validatePreviewToken(token));

  const devUrl = formatHostedPreviewUrl(
    { slug: "smithdental", token },
    { mode: "path", origin: "https://fastwebs.vercel.app" },
  );
  assert.equal(devUrl, `https://fastwebs.vercel.app/smithdental/preview?k=${token}`);
  assert.equal(devUrl.includes("#"), false);
  assert.equal(devUrl.includes("data:image"), false);

  const devParsed = parseHostedPreviewLocation(new URL(devUrl));
  assert.deepEqual(devParsed, {
    ok: true,
    slug: "smithdental",
    token,
    mode: "path",
  });

  const subUrl = formatHostedPreviewUrl(
    { slug: "smithdental", token, page: "services", sectionId: "pricing" },
    { mode: "subdomain", baseDomain: "fastwebs.in" },
  );
  assert.equal(subUrl, `https://smithdental.fastwebs.in/preview?k=${token}&page=services#pricing`);

  const subParsed = parseHostedPreviewLocation(new URL(subUrl), { baseDomain: "fastwebs.in" });
  assert.deepEqual(subParsed, {
    ok: true,
    slug: "smithdental",
    token,
    page: "services",
    mode: "subdomain",
  });

  assert.equal(
    parseHostedPreviewLocation({ hostname: "fastwebs.vercel.app", pathname: "/smithdental/preview", search: "" }).reason,
    "missing-token",
  );
  assert.equal(
    parseHostedPreviewLocation({ hostname: "fastwebs.vercel.app", pathname: "/dashboard/preview", search: `?k=${token}` }).reason,
    "invalid-slug",
  );
  assert.equal(
    parseHostedPreviewLocation({ hostname: "fastwebs.vercel.app", pathname: "/smithdental/preview", search: "?k=short" }).reason,
    "invalid-token",
  );
  assert.equal(
    parseHostedPreviewLocation({ hostname: "fastwebs.vercel.app", pathname: "/smithdental/preview/forma", search: `?k=${token}` }).reason,
    "invalid-route",
  );
  assert.equal(
    parseHostedPreviewLocation({ hostname: "a.b.fastwebs.in", pathname: "/preview", search: `?k=${token}` }, { baseDomain: "fastwebs.in" }).reason,
    "invalid-route",
  );
});

test("hosted snapshot creation freezes document, preserves stable cloud media URIs, and isolates later edits", async () => {
  const db = createMockPreviewDb("owner_alpha");
  const cloudUri = "storage://website-media/owner_alpha/web_dental_01/hero_01.webp";
  const docV1 = buildSampleDoc({
    websiteId: "web_dental_01",
    blueprintId: "smithdental",
    brandName: "Smith Dental Original",
    heroImageUrl: cloudUri,
  });

  const created1 = await createHostedPreview(db.adapter, "owner_alpha", {
    websiteId: "web_dental_01",
    slug: "smith-dental",
    doc: docV1,
  });
  assert.equal(created1.ok, true);
  assert.equal(created1.preview.slug, "smith-dental");
  assert.equal(created1.preview.active, true);

  // Stored document preserves canonical storage:// reference (never Base64 or signed URL).
  const stored1 = db.rows.get(created1.preview.id);
  assert.ok(stored1);
  assert.deepEqual(v3.collectCloudMediaUris(stored1.document), [cloudUri]);

  // Simulate later live edits by the freelancer + creating a second preview version.
  const docV2 = v3.updateBrand(docV1, { name: "Smith Dental Rebranded" });
  const created2 = await createHostedPreview(db.adapter, "owner_alpha", {
    websiteId: "web_dental_01",
    slug: "smith-rebranded",
    doc: docV2,
  });
  assert.equal(created2.ok, true);
  assert.notEqual(created1.preview.token, created2.preview.token);

  // Fetching v1 via the Edge Function still returns the original frozen brand name.
  const signCalls = [];
  const backend = db.createEdgeBackend(signCalls);
  const res1 = await handlePreviewSnapshotRequest(
    new Request("https://edge.test/preview-snapshot", {
      method: "POST",
      body: JSON.stringify({ slug: "smith-dental", token: created1.preview.token }),
    }),
    backend,
  );
  assert.equal(res1.status, 200);
  const body1 = await res1.json();
  assert.equal(body1.ok, true);
  assert.equal(body1.document.brand.name, "Smith Dental Original");
  assert.equal(body1.signedMediaUrls[cloudUri].startsWith("https://storage.supabase.test/"), true);
  assert.equal("owner_id" in body1, false);
  assert.equal("id" in body1, false);
  assert.equal("token" in body1, false);
  assert.equal(res1.headers.get("cache-control"), "no-store, no-cache, must-revalidate, max-age=0");
  assert.equal(res1.headers.get("x-robots-tag"), "noindex, nofollow, noarchive");
  assert.equal(res1.headers.get("referrer-policy"), "no-referrer");

  // Fetching v2 returns the updated snapshot.
  const res2 = await handlePreviewSnapshotRequest(
    new Request("https://edge.test/preview-snapshot", {
      method: "POST",
      body: JSON.stringify({ slug: "smith-rebranded", token: created2.preview.token }),
    }),
    backend,
  );
  assert.equal(res2.status, 200);
  const body2 = await res2.json();
  assert.equal(body2.document.brand.name, "Smith Dental Rebranded");
});

test("Edge Function rejects invalid tokens, mismatched slugs, revoked links, and stops media refresh", async () => {
  const db = createMockPreviewDb("owner_alpha");
  const cloudUri = "storage://website-media/owner_alpha/web_dental_02/img_01.jpg";
  const doc = buildSampleDoc({
    websiteId: "web_dental_02",
    brandName: "Bright Dental",
    heroImageUrl: cloudUri,
  });

  const created = await createHostedPreview(db.adapter, "owner_alpha", {
    websiteId: "web_dental_02",
    slug: "bright-dental",
    doc,
  });
  assert.equal(created.ok, true);

  const signCalls = [];
  const backend = db.createEdgeBackend(signCalls);

  // Wrong slug paired with real token -> 404.
  const wrongSlug = await handlePreviewSnapshotRequest(
    new Request("https://edge.test/preview-snapshot", {
      method: "POST",
      body: JSON.stringify({ slug: "other-clinic", token: created.preview.token }),
    }),
    backend,
  );
  assert.equal(wrongSlug.status, 404);
  assert.equal(signCalls.length, 0);

  // Unknown token -> 404.
  const unknownToken = await handlePreviewSnapshotRequest(
    new Request("https://edge.test/preview-snapshot", {
      method: "POST",
      body: JSON.stringify({ slug: "bright-dental", token: "nonexistent_token_value_12345" }),
    }),
    backend,
  );
  assert.equal(unknownToken.status, 404);
  assert.equal(signCalls.length, 0);

  // Resolver works while active and refreshes on expiration.
  let nowMs = 1_000_000;
  let unavailableCount = 0;
  const resolver = createHostedPreviewMediaResolver({
    initialSignedMediaUrls: { [cloudUri]: "https://storage.supabase.test/initial.jpg" },
    expiresInSeconds: 120,
    now: () => nowMs,
    refreshSnapshot: async () => {
      const r = await handlePreviewSnapshotRequest(
        new Request("https://edge.test/preview-snapshot", {
          method: "POST",
          body: JSON.stringify({ slug: "bright-dental", token: created.preview.token }),
        }),
        backend,
      );
      const data = await r.json();
      if (!r.ok || !data.ok) {
        return {
          ok: false,
          kind: r.status === 410 ? "revoked" : "not_found",
          message: data.message,
        };
      }
      return {
        ok: true,
        signedMediaUrls: data.signedMediaUrls,
        mediaExpiresInSeconds: data.mediaExpiresInSeconds,
      };
    },
    onUnavailable: () => {
      unavailableCount += 1;
    },
  });

  assert.equal(resolver.getCachedUrl(cloudUri), "https://storage.supabase.test/initial.jpg");
  nowMs += 90_000; // within refresh buffer
  assert.equal(resolver.getCachedUrl(cloudUri), null);

  const refreshedUrl = await resolver.resolveSignedUrl(cloudUri);
  assert.ok(refreshedUrl && refreshedUrl.startsWith("https://storage.supabase.test/object/sign/"));
  assert.equal(signCalls.length, 1);

  // Revoke preview -> subsequent retrieval and refresh fail cleanly and do not sign new URLs.
  const revoked = await revokeHostedPreview(db.adapter, "owner_alpha", created.preview.id);
  assert.equal(revoked.ok, true);
  assert.equal(revoked.preview.active, false);

  const afterRevokeRes = await handlePreviewSnapshotRequest(
    new Request("https://edge.test/preview-snapshot", {
      method: "POST",
      body: JSON.stringify({ slug: "bright-dental", token: created.preview.token }),
    }),
    backend,
  );
  assert.equal(afterRevokeRes.status, 410);
  assert.equal(signCalls.length, 1);

  const failedRefresh = await resolver.resolveSignedUrl(cloudUri, { forceRefresh: true });
  assert.equal(failedRefresh, null);
  assert.equal(unavailableCount, 1);
  assert.equal(signCalls.length, 1);

  // Deleted preview -> 404.
  db.rows.delete(created.preview.id);
  const deletedRes = await handlePreviewSnapshotRequest(
    new Request("https://edge.test/preview-snapshot", {
      method: "POST",
      body: JSON.stringify({ slug: "bright-dental", token: created.preview.token }),
    }),
    backend,
  );
  assert.equal(deletedRes.status, 404);
});

test("cross-account isolation blocks preview listing, creation, revocation, and foreign media references", async () => {
  const db = createMockPreviewDb("owner_alpha");
  const alphaDoc = buildSampleDoc({ websiteId: "web_alpha_01", brandName: "Alpha Co" });

  const created = await createHostedPreview(db.adapter, "owner_alpha", {
    websiteId: "web_alpha_01",
    slug: "alpha-co",
    doc: alphaDoc,
  });
  assert.equal(created.ok, true);

  // Switch session to owner_beta
  db.setSessionUserId("owner_beta");

  const listBeta = await listHostedPreviews(db.adapter, "owner_beta", "web_alpha_01");
  assert.equal(listBeta.ok, true);
  assert.equal(listBeta.previews.length, 0);

  const revokeCross = await revokeHostedPreview(db.adapter, "owner_beta", created.preview.id);
  assert.equal(revokeCross.ok, false);

  // Snapshot creation rejects embedding another account's cloud media URI.
  const foreignUri = "storage://website-media/owner_alpha/web_alpha_01/secret.jpg";
  const betaWithForeignMedia = buildSampleDoc({
    websiteId: "web_beta_01",
    brandName: "Beta Co",
    heroImageUrl: foreignUri,
  });
  const blockedCreate = await createHostedPreview(db.adapter, "owner_beta", {
    websiteId: "web_beta_01",
    slug: "beta-co",
    doc: betaWithForeignMedia,
  });
  assert.equal(blockedCreate.ok, false);
  assert.equal(blockedCreate.reason, "auth");

  // Server-side Edge Function ALSO strictly rejects signing foreign/malformed storage refs
  // and ignores arbitrary paths injected in the request body.
  const ownedUri = "storage://website-media/owner_alpha/web_alpha_01/owned.png";
  const foreignFromBetaUri = "storage://website-media/owner_beta/web_beta_01/secret.jpg";
  const mixedDoc = buildSampleDoc({
    websiteId: "web_alpha_02",
    brandName: "Mixed Media Test",
    heroImageUrl: ownedUri,
  });
  const foreignAboutSection = {
    id: "tampered-sec-1",
    type: "core.about",
    variant: "split",
    data: {
      media: { url: foreignFromBetaUri, alt: "Foreign ref", responsive: { mobile: { url: "storage://website-media/owner_alpha/web_alpha_01/responsive.png" }, tablet: { url: "storage://website-media/owner_beta/web_beta_01/private-responsive.png" } } },
      secondaryImage: {
        url: "storage://website-media/../private/leak.png",
        alt: "Traversal attempt",
      },
    },
  };
  mixedDoc.pages[0].sections.push(foreignAboutSection);

  db.rows.set("prev-mixed", {
    id: "prev-mixed",
    website_id: "web_alpha_02",
    owner_id: "owner_alpha",
    slug: "mixed-media",
    token: "tok_mixed_1234567890abcdef",
    document: mixedDoc,
    created_at: "2026-12-08T00:00:00.000Z",
    revoked_at: null,
  });

  const signCalls = [];
  const backend = db.createEdgeBackend(signCalls);
  const res = await handlePreviewSnapshotRequest(
    new Request("https://edge.test/preview-snapshot", {
      method: "POST",
      body: JSON.stringify({
        slug: "mixed-media",
        token: "tok_mixed_1234567890abcdef",
        mediaPaths: ["owner_beta/other_site/private.jpg"],
      }),
    }),
    backend,
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(signCalls.length, 1);
  assert.deepEqual(signCalls[0].objectPaths, ["owner_alpha/web_alpha_01/owned.png", "owner_alpha/web_alpha_01/responsive.png"]);
  assert.ok(body.signedMediaUrls["storage://website-media/owner_alpha/web_alpha_01/responsive.png"]);
  assert.equal(body.signedMediaUrls["storage://website-media/owner_beta/web_beta_01/private-responsive.png"], undefined);
  assert.ok(body.signedMediaUrls[ownedUri]);
  assert.equal(body.signedMediaUrls[foreignFromBetaUri], undefined);
});

test("multi-page navigation resolves pages across all V3 blueprints and preserves preview token access", () => {
  const entries = v3.listAvailableV3Blueprints();
  assert.deepEqual(entries.map(({ id }) => id).sort(), PUBLIC_TEMPLATE_IDS);

  for (const entry of entries) {
    const doc = buildSampleDoc({ websiteId: `web_${entry.id.replace(/[^a-z0-9]/gi, "")}_1`, blueprintId: entry.id, brandName: "Test Co" });
    assert.ok(doc.pages.length >= 1);

    assert.equal(resolveHostedPreviewPageId(doc, undefined), doc.homePageId);
    assert.equal(hostedPreviewPageParam(doc, doc.homePageId), undefined);

    if (doc.pages.length > 1) {
      const secondPage = doc.pages.find((p) => p.id !== doc.homePageId);
      assert.ok(secondPage);
      const param = hostedPreviewPageParam(doc, secondPage.id);
      assert.ok(param);
      assert.equal(resolveHostedPreviewPageId(doc, param), secondPage.id);
      assert.equal(resolveHostedPreviewPageId(doc, secondPage.id), secondPage.id);

      const nextPath = formatHostedPreviewPath({
        slug: "test-co",
        token: "AbCdEf1234567890_xyz",
        page: param,
        mode: "path",
      });
      const parsed = parseHostedPreviewLocation({
        hostname: "fastwebs.vercel.app",
        pathname: nextPath.split("?")[0],
        search: `?${nextPath.split("?")[1]}`,
      });
      assert.equal(parsed.ok, true);
      assert.equal(parsed.token, "AbCdEf1234567890_xyz");
      assert.equal(parsed.page, param);
    }
  }
});

test("historical /draft snapshot links stay compatible", async () => {
  const doc = buildSampleDoc({ websiteId: "web_draft_compat", brandName: "Legacy Draft Studio" });
  const made = await makeSnapshot(doc, "2026-12-08T00:00:00.000Z");
  assert.equal(made.ok, true);
  const opened = await openSnapshot(`#${made.fragment}`);
  assert.equal(opened.ok, true);
  assert.equal(opened.doc.websiteId, "web_draft_compat");
});

test("Edge Function media parser matches canonical mediaRef.ts for live site_ IDs and rejects invalid paths", async () => {
  const { parseCloudMediaRef } = req("site/v3/mediaRef.js");
  const { parseCloudMediaRefStrict } = req("_edge/handler.js");

  const liveOwnerUuid = "550e8400-e29b-41d4-a716-446655440000";
  const otherOwnerUuid = "660e8400-e29b-41d4-a716-446655440999";
  const liveWebsiteId = "site_284930a9da8376369abcdef1";
  const liveMediaUri = `storage://website-media/${liveOwnerUuid}/${liveWebsiteId}/img_a1b2c3d4.webp`;
  const foreignLiveUri = `storage://website-media/${otherOwnerUuid}/${liveWebsiteId}/img_foreign.jpg`;

  const clientParsed = parseCloudMediaRef(liveMediaUri);
  const edgeParsed = parseCloudMediaRefStrict(liveMediaUri);
  assert.ok(clientParsed);
  assert.ok(edgeParsed);
  assert.equal(edgeParsed.ownerId, clientParsed.ownerId);
  assert.equal(edgeParsed.websiteId, clientParsed.websiteId);
  assert.equal(edgeParsed.fileName, clientParsed.fileName);
  assert.equal(edgeParsed.objectPath, clientParsed.objectPath);
  assert.equal(edgeParsed.uri, clientParsed.uri);

  // Verify parity on invalid/traversal/smuggling candidates
  const invalidUris = [
    `storage://website-media/${liveOwnerUuid}/../photo.jpg`,
    `storage://website-media/${liveOwnerUuid}/site.dot/photo.jpg`,
    `storage://website-media/${liveOwnerUuid}/${liveWebsiteId}/photo.svg`,
    `storage://website-media/${liveOwnerUuid}/${liveWebsiteId}/photo.jpg?download=1`,
    `storage://website-media/${liveOwnerUuid}/${liveWebsiteId}/photo.jpg#frag`,
    `storage://website-media/${liveOwnerUuid}/${liveWebsiteId}/sub/photo.jpg`,
    `storage://website-media/${liveOwnerUuid}/`,
  ];
  for (const bad of invalidUris) {
    assert.equal(parseCloudMediaRef(bad), null, `mediaRef.ts should reject ${bad}`);
    assert.equal(parseCloudMediaRefStrict(bad), null, `handler.ts should reject ${bad}`);
  }

  // End-to-end Edge Function signing with live site_ ID + UUID owner + cross-account rejection
  const db = createMockPreviewDb(liveOwnerUuid);
  const doc = buildSampleDoc({
    websiteId: liveWebsiteId,
    blueprintId: "smithdental",
    brandName: "Live Storage Dental",
    heroImageUrl: liveMediaUri,
  });
  doc.pages[0].sections.push({
    id: "tampered-sec-live",
    type: "core.about",
    variant: "split",
    data: {
      media: { url: foreignLiveUri, alt: "Foreign site_ ref" },
    },
  });

  db.rows.set("prev-live-site-id", {
    id: "prev-live-site-id",
    website_id: liveWebsiteId,
    owner_id: liveOwnerUuid,
    slug: "live-storage-dental",
    token: "tok_live_site_284930a9da8376369",
    document: doc,
    created_at: "2026-12-08T05:00:00.000Z",
    revoked_at: null,
  });

  const signCalls = [];
  const res = await handlePreviewSnapshotRequest(
    new Request("https://edge.test/preview-snapshot", {
      method: "POST",
      body: JSON.stringify({
        slug: "live-storage-dental",
        token: "tok_live_site_284930a9da8376369",
      }),
    }),
    db.createEdgeBackend(signCalls),
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(signCalls.length, 1);
  assert.deepEqual(signCalls[0].objectPaths, [
    `${liveOwnerUuid}/${liveWebsiteId}/img_a1b2c3d4.webp`,
  ]);
  assert.ok(body.signedMediaUrls[liveMediaUri]);
  assert.equal(body.signedMediaUrls[foreignLiveUri], undefined);
});

test("runInitialHostedShareFlow: flushes edits, preserves one stable active link, updates its document in place, and guards StrictMode", async () => {
  const { runInitialHostedShareFlow } = req("site/hostedShareFlow.js");
  const { areWebsiteDocumentsEqual } = req("site/hostedPreview.js");
  const db = createMockPreviewDb("owner_alpha");
  const doc = buildSampleDoc({
    websiteId: "web_auto_share_1",
    blueprintId: "smithdental",
    brandName: "Royal Dental",
  });

  // 1. First open with no previews: flush pending edits, then create the first hosted link.
  const events = [];
  const firstOpen = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc,
    ensureSaved: async () => {
      events.push("flush-1");
      return { ok: true };
    },
  });

  assert.equal(firstOpen.kind, "ready");
  assert.equal(firstOpen.reused, false);
  assert.equal(firstOpen.updated, false);
  assert.equal(firstOpen.previews.length, 1);
  assert.equal(firstOpen.preview.slug, "royal-dental");
  assert.equal(firstOpen.previews[0].id, firstOpen.preview.id);
  assert.deepEqual(events, ["flush-1"]);

  // 2. An unchanged document reuses the exact active preview.
  const row1 = db.rows.get(firstOpen.preview.id);
  assert.ok(row1);
  row1.document = Object.fromEntries(Object.entries(row1.document).reverse());
  assert.equal(areWebsiteDocumentsEqual(row1.document, doc), true);

  let secondFlushCalled = false;
  const secondOpen = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc,
    ensureSaved: async () => {
      secondFlushCalled = true;
      return { ok: true };
    },
  });
  assert.equal(secondOpen.kind, "ready");
  assert.equal(secondOpen.reused, true);
  assert.equal(secondOpen.updated, false);
  assert.equal(secondFlushCalled, true);
  assert.equal(secondOpen.previews.length, 1);
  assert.equal(secondOpen.preview.id, firstOpen.preview.id);

  // 3. Edited business content replaces the stored document behind the same URL/token.
  const editedContentDoc = v3.updateBrand(doc, { address: "450 Market St, San Francisco" });
  assert.notEqual(areWebsiteDocumentsEqual(row1.document, editedContentDoc), true);
  const thirdOpen = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: editedContentDoc,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(thirdOpen.kind, "ready");
  assert.equal(thirdOpen.reused, false);
  assert.equal(thirdOpen.updated, true);
  assert.equal(thirdOpen.previews.length, 1);
  assert.equal(thirdOpen.preview.id, firstOpen.preview.id);
  assert.equal(thirdOpen.preview.token, firstOpen.preview.token);
  assert.equal(thirdOpen.preview.slug, firstOpen.preview.slug);
  assert.equal(db.rows.size, 1);
  assert.equal(db.rows.get(firstOpen.preview.id).document.brand.address, "450 Market St, San Francisco");

  // 4. Renaming the business also preserves the exact existing URL; its readable slug is stable.
  const renamedDoc = v3.updateBrand(editedContentDoc, { name: "Royal Care Clinic" });
  const fourthOpen = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: renamedDoc,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(fourthOpen.kind, "ready");
  assert.equal(fourthOpen.updated, true);
  assert.equal(fourthOpen.previews.length, 1);
  assert.equal(fourthOpen.preview.id, firstOpen.preview.id);
  assert.equal(fourthOpen.preview.token, firstOpen.preview.token);
  assert.equal(fourthOpen.preview.slug, "royal-dental");
  assert.equal(db.rows.get(firstOpen.preview.id).document.brand.name, "Royal Care Clinic");

  // 5. Revoking the active link disables it; the next share creates a fresh link from the new name.
  const revoked = await revokeHostedPreview(db.adapter, "owner_alpha", fourthOpen.preview.id);
  assert.equal(revoked.ok, true);
  const fifthOpen = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: renamedDoc,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(fifthOpen.kind, "ready");
  assert.equal(fifthOpen.reused, false);
  assert.equal(fifthOpen.updated, false);
  assert.equal(fifthOpen.preview.active, true);
  assert.notEqual(fifthOpen.preview.id, fourthOpen.preview.id);
  assert.equal(fifthOpen.preview.slug, "royal-care-clinic");
  assert.equal(fifthOpen.previews.length, 2);

  // 6. Save flush failure blocks update/display and never changes the existing stored document.
  const countBeforeFlushFail = db.rows.size;
  const savedNameBeforeFailure = db.rows.get(fifthOpen.preview.id).document.brand.name;
  const failedFlush = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: v3.updateBrand(renamedDoc, { name: "Unsaved Rename" }),
    ensureSaved: async () => ({ ok: false, message: "Database save failed." }),
  });
  assert.equal(failedFlush.kind, "error");
  assert.equal(failedFlush.message, "Database save failed.");
  assert.equal(failedFlush.previews.length, 2);
  assert.equal(db.rows.size, countBeforeFlushFail);
  assert.equal(db.rows.get(fifthOpen.preview.id).document.brand.name, savedNameBeforeFailure);

  // 7. StrictMode / duplicate-claim & stale-mount guards prevent duplicate creation.
  const freshDoc = buildSampleDoc({
    websiteId: "web_auto_share_2",
    blueprintId: "smithdental",
    brandName: "Maple Dental",
  });
  const staleMountAbort = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: freshDoc,
    canContinue: () => false,
  });
  assert.equal(staleMountAbort.kind, "aborted");

  let claimed = false;
  const claimOnce = () => {
    if (claimed) return false;
    claimed = true;
    return true;
  };
  const attemptA = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: freshDoc,
    claimPrepare: claimOnce,
  });
  const attemptB = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: freshDoc,
    claimPrepare: claimOnce,
  });
  assert.equal(attemptA.kind, "ready");
  assert.equal(attemptA.reused, false);
  assert.equal(attemptA.updated, false);
  assert.equal(attemptB.kind, "aborted");
  const listFresh = await listHostedPreviews(db.adapter, "owner_alpha", "web_auto_share_2");
  assert.equal(listFresh.previews.length, 1);
});


test("simplified ShareDraftDialog & SharePreviewBody preserve Manage links secondary view and stateless concept sharing", () => {
  const fs = require("node:fs");
  const root = path.resolve(__dirname, "..", "..");
  const draftDialogSrc = fs.readFileSync(path.join(root, "src/pages/ShareDraftDialog.tsx"), "utf8");
  const previewBodySrc = fs.readFileSync(path.join(root, "src/pages/SharePreviewBody.tsx"), "utf8");
  const conceptDialogSrc = fs.readFileSync(path.join(root, "src/pages/ShareConceptDialog.tsx"), "utf8");

  // Primary share view no longer renders slug input, manual version box, version notices, or inline history.
  assert.equal(draftDialogSrc.includes("hosted-preview-slug"), false);
  assert.equal(draftDialogSrc.includes("Create preview link"), false);
  assert.equal(draftDialogSrc.includes("Create new version"), false);
  assert.equal(draftDialogSrc.includes("Selected existing hosted link"), false);
  assert.equal(draftDialogSrc.includes("Previously created previews"), false);

  // Discreet secondary management view & revocation remain present.
  assert.equal(draftDialogSrc.includes("Manage links"), true);
  assert.equal(draftDialogSrc.includes('view === "manage"'), true);
  assert.equal(draftDialogSrc.includes("revokeHostedPreview"), true);

  // Layout-matched skeleton and retry support exist in SharePreviewBody.
  assert.equal(previewBodySrc.includes("fw-skeleton"), true);
  assert.equal(previewBodySrc.includes("onRetryLink"), true);

  // Stateless concept sharing still passes brandInput into previewUrl untouched.
  assert.equal(conceptDialogSrc.includes("previewUrl(origin, template.id, brandInput)"), true);
});

test("hosted preview update in place covers Pitch Mode edits, Build Mode customization, and Edge Function reload with unchanged URL", async () => {
  const { runInitialHostedShareFlow } = req("site/hostedShareFlow.js");
  const { areWebsiteDocumentsEqual } = req("site/hostedPreview.js");
  const db = createMockPreviewDb("owner_alpha");
  const baseDoc = buildSampleDoc({
    websiteId: "web_pitch_build_1",
    blueprintId: "smithdental",
    brandName: "Harbor Dental",
  });

  // Initial share creates the single active preview.
  const initial = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: baseDoc,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(initial.kind, "ready");
  assert.equal(initial.updated, false);
  const originalUrl = formatHostedPreviewUrl(
    { slug: initial.preview.slug, token: initial.preview.token },
    { mode: "path", origin: "https://fastwebs.vercel.app" },
  );

  // Pitch Mode edit: update brand details/contact copy.
  const pitchDoc = v3.updateBrand(baseDoc, {
    name: "Harbor Dental Care",
    phone: "+1 555-0199",
    address: "120 Pier Ave",
  });
  const afterPitch = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: pitchDoc,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(afterPitch.kind, "ready");
  assert.equal(afterPitch.updated, true);
  assert.equal(afterPitch.reused, false);
  assert.equal(db.rows.size, 1);
  const pitchUrl = formatHostedPreviewUrl(
    { slug: afterPitch.preview.slug, token: afterPitch.preview.token },
    { mode: "path", origin: "https://fastwebs.vercel.app" },
  );
  assert.equal(pitchUrl, originalUrl);
  assert.equal(afterPitch.preview.id, initial.preview.id);
  assert.equal(afterPitch.preview.token, initial.preview.token);
  assert.equal(afterPitch.preview.slug, initial.preview.slug);

  // Build Mode customization: change design theme and hero section content.
  const heroId = pitchDoc.pages[0].sections[0].id;
  const customizedDoc = v3.updateSectionData(
    v3.updateDesign(pitchDoc, { theme: "dark" }),
    pitchDoc.pages[0].id,
    heroId,
    "heading",
    "Precision Dentistry Reimagined",
  );
  assert.equal(areWebsiteDocumentsEqual(db.rows.get(initial.preview.id).document, customizedDoc), false);

  const afterBuild = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: customizedDoc,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(afterBuild.kind, "ready");
  assert.equal(afterBuild.updated, true);
  assert.equal(db.rows.size, 1);
  assert.equal(
    formatHostedPreviewUrl(
      { slug: afterBuild.preview.slug, token: afterBuild.preview.token },
      { mode: "path", origin: "https://fastwebs.vercel.app" },
    ),
    originalUrl,
  );

  // Reopening the exact same preview URL through the Edge Function returns the updated Build Mode doc.
  const res = await handlePreviewSnapshotRequest(
    new Request("https://edge.test/preview-snapshot", {
      method: "POST",
      body: JSON.stringify({
        slug: initial.preview.slug,
        token: initial.preview.token,
      }),
    }),
    db.createEdgeBackend(),
  );
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.document.brand.name, "Harbor Dental Care");
  assert.equal(body.document.brand.address, "120 Pier Ave");
  assert.equal(body.document.design.theme, "dark");
  assert.equal(body.document.pages[0].sections[0].data.heading, "Precision Dentistry Reimagined");
});

test("hosted preview errors distinguish operation/cause, never create duplicates on update failure, and Retry updates in place", async () => {
  const { runInitialHostedShareFlow } = req("site/hostedShareFlow.js");
  const db = createMockPreviewDb("owner_alpha");
  const docV1 = buildSampleDoc({
    websiteId: "web_err_flow_1",
    blueprintId: "smithdental",
    brandName: "Cedar Dental",
  });

  const first = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: docV1,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(first.kind, "ready");
  const docV2 = v3.updateBrand(docV1, { address: "900 Oak St" });

  let createCalls = 0;
  let nextUpdateError = null;
  const flakyAdapter = {
    ...db.adapter,
    async createPreview(input) {
      createCalls += 1;
      return db.adapter.createPreview(input);
    },
    async updatePreview(input) {
      if (nextUpdateError) {
        return { ok: false, error: nextUpdateError };
      }
      return db.adapter.updatePreview(input);
    },
  };

  // 1. 403 / 42501 permission denied on update must report update-specific permission error & preserve existing preview.
  nextUpdateError = { message: "permission denied for table website_previews", code: "42501", status: 403 };
  const permFail = await runInitialHostedShareFlow({
    adapter: flakyAdapter,
    userId: "owner_alpha",
    doc: docV2,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(permFail.kind, "error");
  assert.equal(permFail.operation, "update");
  assert.match(permFail.message, /permission to update this preview link/i);
  assert.match(permFail.message, /left unchanged/i);
  assert.equal(permFail.message.includes("access this website"), false);
  assert.equal(createCalls, 0);
  assert.equal(db.rows.size, 1);
  assert.notEqual(db.rows.get(first.preview.id).document.brand.address, "900 Oak St");

  // 2. 404 / PREVIEW_NOT_FOUND reports not-found / revoked accurately without creating duplicate.
  nextUpdateError = { message: "The active preview link could not be found.", code: "PREVIEW_NOT_FOUND", status: 404 };
  const notFoundFail = await runInitialHostedShareFlow({
    adapter: flakyAdapter,
    userId: "owner_alpha",
    doc: docV2,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(notFoundFail.kind, "error");
  assert.equal(notFoundFail.operation, "update");
  assert.match(notFoundFail.message, /no longer active or was revoked/i);
  assert.equal(createCalls, 0);
  assert.equal(db.rows.size, 1);

  // 3. 500 server error reports unavailable cleanly with no duplicate and unchanged stored row.
  nextUpdateError = { message: "internal db error", code: "XX000", status: 500 };
  const serverFail = await runInitialHostedShareFlow({
    adapter: flakyAdapter,
    userId: "owner_alpha",
    doc: docV2,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(serverFail.kind, "error");
  assert.equal(serverFail.operation, "update");
  assert.match(serverFail.message, /unable to update the existing preview link/i);
  assert.equal(serverFail.message.includes("internal db error"), false);
  assert.equal(createCalls, 0);
  assert.equal(db.rows.size, 1);

  // 4. Network error on update reports network failure without duplicate.
  nextUpdateError = { message: "Failed to fetch" };
  const netFail = await runInitialHostedShareFlow({
    adapter: flakyAdapter,
    userId: "owner_alpha",
    doc: docV2,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(netFail.kind, "error");
  assert.equal(netFail.operation, "update");
  assert.match(netFail.message, /network error/i);
  assert.equal(createCalls, 0);
  assert.equal(db.rows.size, 1);

  // 5. Validation error on update reports validation failure cleanly.
  nextUpdateError = { message: "violates check constraint", code: "23514", status: 400 };
  const valFail = await runInitialHostedShareFlow({
    adapter: flakyAdapter,
    userId: "owner_alpha",
    doc: docV2,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(valFail.kind, "error");
  assert.equal(valFail.operation, "update");
  assert.match(valFail.message, /failed validation/i);
  assert.equal(createCalls, 0);
  assert.equal(db.rows.size, 1);

  // 6. Retry after failure updates the existing active preview in place with zero duplicates.
  nextUpdateError = null;
  const retried = await runInitialHostedShareFlow({
    adapter: flakyAdapter,
    userId: "owner_alpha",
    doc: docV2,
    ensureSaved: async () => ({ ok: true }),
  });
  assert.equal(retried.kind, "ready");
  assert.equal(retried.updated, true);
  assert.equal(createCalls, 0);
  assert.equal(db.rows.size, 1);
  assert.equal(retried.preview.id, first.preview.id);
  assert.equal(retried.preview.token, first.preview.token);
  assert.equal(retried.preview.slug, first.preview.slug);
  assert.equal(db.rows.get(first.preview.id).document.brand.address, "900 Oak St");

  // 7. Rejected ensureSaved promise is caught cleanly with operation: "save".
  const rejectedSave = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: v3.updateBrand(docV2, { name: "Unsaved Rejected" }),
    ensureSaved: async () => {
      throw new Error("boom");
    },
  });
  assert.equal(rejectedSave.kind, "error");
  assert.equal(rejectedSave.operation, "save");
  assert.match(rejectedSave.message, /unable to save/i);
  assert.equal(db.rows.get(first.preview.id).document.brand.name, "Cedar Dental");
});

test("hosted preview enforces cross-user isolation, auth expiry errors, and operation-specific list/create/inspect/revoke errors", async () => {
  const { runInitialHostedShareFlow } = req("site/hostedShareFlow.js");
  const { getHostedPreviewDocument } = req("site/hostedPreview.js");
  const db = createMockPreviewDb("owner_alpha");
  const doc = buildSampleDoc({
    websiteId: "web_iso_1",
    blueprintId: "smithdental",
    brandName: "Birch Dental",
  });

  const created = await createHostedPreview(db.adapter, "owner_alpha", {
    websiteId: doc.websiteId,
    slug: "birch-dental",
    doc,
  });
  assert.equal(created.ok, true);

  // Switch active user to owner_beta: cannot list, inspect, or update owner_alpha's preview.
  db.setSessionUserId("owner_beta");
  const betaList = await listHostedPreviews(db.adapter, "owner_beta", doc.websiteId);
  assert.equal(betaList.ok, true);
  assert.equal(betaList.previews.length, 0);

  const betaInspect = await getHostedPreviewDocument(db.adapter, "owner_beta", created.preview.id);
  assert.equal(betaInspect.ok, true);
  assert.equal(betaInspect.document, null);

  const betaUpdate = await updateHostedPreview(
    db.adapter,
    "owner_beta",
    created.preview.id,
    v3.updateBrand(doc, { name: "Hijacked" }),
  );
  assert.equal(betaUpdate.ok, false);
  assert.equal(betaUpdate.reason, "not-found");
  assert.equal(db.rows.get(created.preview.id).document.brand.name, "Birch Dental");

  // Missing session returns auth error cleanly.
  db.setSessionUserId(null);
  const missingAuth = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc,
  });
  assert.equal(missingAuth.kind, "error");
  assert.equal(missingAuth.operation, "list");
  assert.match(missingAuth.message, /session expired/i);

  // 401 / PGRST301 expired JWT returns auth error cleanly on list/create/inspect/revoke.
  db.setSessionUserId("owner_alpha");
  const jwtErr = { ok: false, error: { message: "JWT expired", code: "PGRST301", status: 401 } };
  const errAdapter = {
    async getSessionUserId() { return "owner_alpha"; },
    async listPreviews() { return jwtErr; },
    async getPreviewDocument() { return jwtErr; },
    async createPreview() { return jwtErr; },
    async updatePreview() { return jwtErr; },
    async revokePreview() { return jwtErr; },
  };
  assert.equal((await listHostedPreviews(errAdapter, "owner_alpha", doc.websiteId)).reason, "auth");
  assert.equal((await getHostedPreviewDocument(errAdapter, "owner_alpha", created.preview.id)).reason, "auth");
  assert.equal((await createHostedPreview(errAdapter, "owner_alpha", { websiteId: doc.websiteId, slug: "birch-dental", doc })).reason, "auth");
  assert.equal((await updateHostedPreview(errAdapter, "owner_alpha", created.preview.id, doc)).reason, "auth");
  assert.equal((await revokeHostedPreview(errAdapter, "owner_alpha", created.preview.id)).reason, "auth");

  // 403 / 42501 returns operation-specific permission messages for list/create/inspect/revoke.
  const permErr = { ok: false, error: { message: "permission denied", code: "42501", status: 403 } };
  const permAdapter = {
    async getSessionUserId() { return "owner_alpha"; },
    async listPreviews() { return permErr; },
    async getPreviewDocument() { return permErr; },
    async createPreview() { return permErr; },
    async updatePreview() { return permErr; },
    async revokePreview() { return permErr; },
  };
  assert.match((await listHostedPreviews(permAdapter, "owner_alpha", doc.websiteId)).message, /view preview links/i);
  assert.match((await getHostedPreviewDocument(permAdapter, "owner_alpha", created.preview.id)).message, /inspect this preview link/i);
  assert.match((await createHostedPreview(permAdapter, "owner_alpha", { websiteId: doc.websiteId, slug: "birch-dental", doc })).message, /create a preview link/i);
  assert.match((await updateHostedPreview(permAdapter, "owner_alpha", created.preview.id, doc)).message, /update this preview link/i);
  assert.match((await revokeHostedPreview(permAdapter, "owner_alpha", created.preview.id)).message, /revoke this preview link/i);
});

