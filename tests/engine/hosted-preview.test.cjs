// Hosted client preview links tests (URL routing, slug validation, immutable snapshots,
// Edge Function token/slug validation, owner-scoped media signing, cross-account isolation,
// multi-page preview navigation, and historical /draft compatibility).
// Run with: npm test

const test = require("node:test");
const assert = require("node:assert/strict");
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
      media: { url: foreignFromBetaUri, alt: "Foreign ref" },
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
  assert.deepEqual(signCalls[0].objectPaths, ["owner_alpha/web_alpha_01/owned.png"]);
  assert.ok(body.signedMediaUrls[ownedUri]);
  assert.equal(body.signedMediaUrls[foreignFromBetaUri], undefined);
});

test("multi-page navigation resolves pages across all V3 blueprints and preserves preview token access", () => {
  const entries = v3.listAvailableV3Blueprints();
  assert.equal(entries.length, 7);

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

test("runInitialHostedShareFlow: auto-creates first preview once after save flush, never duplicates for already-shared websites", async () => {
  const { runInitialHostedShareFlow } = req("site/hostedShareFlow.js");
  const db = createMockPreviewDb("owner_alpha");
  const doc = buildSampleDoc({
    websiteId: "web_auto_share_1",
    blueprintId: "smithdental",
    brandName: "Royal Dental",
  });

  // 1. First open with 0 previews: flushes unsaved edits first, then creates 1 preview with brand slug.
  const events = [];
  let autoCreatedStarted = false;
  const firstOpen = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc,
    ensureSaved: async () => {
      events.push("flush");
      return { ok: true };
    },
    onAutoCreateStart: () => {
      autoCreatedStarted = true;
      events.push("auto-start");
    },
  });

  assert.equal(firstOpen.kind, "ready");
  assert.equal(autoCreatedStarted, true);
  assert.equal(firstOpen.autoCreated, true);
  assert.equal(firstOpen.createError, null);
  assert.equal(firstOpen.previews.length, 1);
  assert.equal(firstOpen.previews[0].slug, "royal-dental");
  assert.equal(firstOpen.selectedId, firstOpen.previews[0].id);
  assert.deepEqual(events, ["auto-start", "flush"]);

  // 2. Subsequent open with active preview: selects latest active immediately, never auto-creates or flushes.
  let secondFlushCalled = false;
  let secondAutoStartCalled = false;
  const secondOpen = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc,
    ensureSaved: async () => {
      secondFlushCalled = true;
      return { ok: true };
    },
    onAutoCreateStart: () => {
      secondAutoStartCalled = true;
    },
  });
  assert.equal(secondOpen.kind, "ready");
  assert.equal(secondOpen.autoCreated, false);
  assert.equal(secondOpen.previews.length, 1);
  assert.equal(secondOpen.selectedId, firstOpen.previews[0].id);
  assert.equal(secondFlushCalled, false);
  assert.equal(secondAutoStartCalled, false);

  // 3. Even when the only existing preview is revoked, never auto-creates a new frozen version.
  const revoked = await revokeHostedPreview(db.adapter, "owner_alpha", firstOpen.previews[0].id);
  assert.equal(revoked.ok, true);
  const thirdOpen = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc,
  });
  assert.equal(thirdOpen.kind, "ready");
  assert.equal(thirdOpen.autoCreated, false);
  assert.equal(thirdOpen.selectedId, null);
  assert.equal(thirdOpen.previews.length, 1);
  assert.equal(thirdOpen.previews[0].active, false);

  // 4. Unsaved-flush failure blocks preview creation and surfaces error clearly.
  const freshDoc = buildSampleDoc({
    websiteId: "web_auto_share_2",
    blueprintId: "smithdental",
    brandName: "Maple Dental",
  });
  const failedFlush = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: freshDoc,
    ensureSaved: async () => ({ ok: false, message: "Database save failed." }),
  });
  assert.equal(failedFlush.kind, "ready");
  assert.equal(failedFlush.autoCreated, false);
  assert.equal(failedFlush.createError, "Database save failed.");
  assert.equal(failedFlush.previews.length, 0);
  const afterFailedFlushList = await listHostedPreviews(db.adapter, "owner_alpha", "web_auto_share_2");
  assert.equal(afterFailedFlushList.previews.length, 0);

  // 5. StrictMode / duplicate-claim guard prevents double inserts across two calls in one opening.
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
    claimAutoCreate: claimOnce,
  });
  const freshDocListCheck = await runInitialHostedShareFlow({
    adapter: db.adapter,
    userId: "owner_alpha",
    doc: { ...freshDoc, websiteId: "web_auto_share_3" },
    claimAutoCreate: claimOnce,
  });
  assert.equal(attemptA.autoCreated, true);
  assert.equal(freshDocListCheck.autoCreated, false);
  assert.equal(freshDocListCheck.previews.length, 0);
});


