import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
// @ts-expect-error Node's strip-types runner requires the explicit extension.
import { decodeCatalogV2Cursor, encodeCatalogV2Cursor } from "../src/server/catalog-v2/catalog-v2-cursor.ts";

test("catalog V2 cursor round-trips the stable newest boundary", () => {
  const boundary = {
    createdAt: "2026-11-28T12:00:00.000Z",
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  };

  const decoded = decodeCatalogV2Cursor(encodeCatalogV2Cursor(boundary));
  assert.deepEqual(decoded, { ...boundary, version: 1 });
});

test("catalog V2 cursor rejects malformed or unsupported payloads", () => {
  assert.throws(() => decodeCatalogV2Cursor("not-a-cursor"));
  assert.throws(() => decodeCatalogV2Cursor(Buffer.from(JSON.stringify({
    createdAt: "2026-11-28T12:00:00.000Z",
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    version: 2,
  })).toString("base64url")));
});

test("catalog V2 remains opt-in and keeps a cursor-based response contract", async () => {
  const [route, service, migration] = await Promise.all([
    readFile(new URL("../src/app/api/v2/public/products/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../src/server/catalog-v2/catalog-v2-service.ts", import.meta.url), "utf8"),
    readFile(new URL("../../supabase/migrations/20261128155014_catalog_read_model_v2.sql", import.meta.url), "utf8"),
  ]);

  assert.match(route, /isCatalogV2Enabled/);
  assert.match(service, /nextCursor/);
  assert.doesNotMatch(service, /\.range\(/);
  assert.match(migration, /search_document tsvector/);
  assert.match(migration, /enable row level security/);
  assert.match(migration, /security definer/);
  assert.match(migration, /revoke all on function private\.sync_catalog_product_card_v2/);
});
