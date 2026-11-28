import "server-only";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { env, hasSupabasePublicEnv } from "@/lib/env";
import { badRequest, internalError } from "@/server/http/errors";
import { throwQueryError } from "@/server/supabase/query-error";
import { decodeCatalogV2Cursor, encodeCatalogV2Cursor } from "./catalog-v2-cursor";

const catalogModeSchema = z.enum(["all", "ready", "preorder", "order", "specials"]);

export const catalogV2QuerySchema = z.object({
  cursor: z.string().trim().min(1).optional(),
  franchise: z.string().trim().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(60).default(24),
  mode: catalogModeSchema.default("all"),
  q: z.string().trim().max(120).optional(),
  supplier: z.string().trim().max(120).optional(),
});

export type CatalogV2Query = z.infer<typeof catalogV2QuerySchema>;

type CatalogV2Row = {
  category_name: string | null;
  condition: string | null;
  created_at: string;
  franchise_name: string | null;
  franchise_slug: string | null;
  funko_number: string | null;
  gallery_image_url: string | null;
  has_order_variant: boolean;
  has_preorder_variant: boolean;
  has_ready_variant: boolean;
  has_special_variant: boolean;
  id: string;
  main_image_url: string | null;
  market_price: number | string | null;
  name: string;
  product_type: string | null;
  sale_price: number | string | null;
  sku: string | null;
  slug: string;
  source: string | null;
  special_label: string | null;
  special_tags: string[] | null;
  subcategory_name: string | null;
  supplier_name: string | null;
  supplier_slug: string | null;
  type: string | null;
  variant_id: string | null;
  variant_status: string | null;
};

const publicSelect = [
  "id", "name", "slug", "created_at", "product_type", "funko_number",
  "category_name", "subcategory_name", "main_image_url", "gallery_image_url",
  "franchise_name", "franchise_slug", "supplier_name", "supplier_slug",
  "variant_id", "sku", "condition", "type", "special_label", "special_tags",
  "source", "sale_price", "market_price", "variant_status", "has_ready_variant",
  "has_preorder_variant", "has_order_variant", "has_special_variant",
].join(",");

function getPublicClient() {
  if (!hasSupabasePublicEnv()) {
    throw internalError("Supabase publico nao configurado");
  }

  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function mapRow(row: CatalogV2Row) {
  return {
    badges: row.special_tags ?? [],
    category: row.category_name,
    condition: row.condition,
    createdAt: row.created_at,
    franchise: row.franchise_name
      ? { name: row.franchise_name, slug: row.franchise_slug }
      : null,
    funkoNumber: row.funko_number,
    id: row.id,
    imageUrl: row.main_image_url ?? row.gallery_image_url,
    marketPrice: row.market_price === null ? null : Number(row.market_price),
    modes: {
      order: row.has_order_variant,
      preorder: row.has_preorder_variant,
      ready: row.has_ready_variant,
      special: row.has_special_variant,
    },
    name: row.name,
    price: row.sale_price === null ? null : Number(row.sale_price),
    productType: row.product_type,
    sku: row.sku,
    slug: row.slug,
    source: row.source,
    specialLabel: row.special_label,
    status: row.variant_status,
    subcategory: row.subcategory_name,
    supplier: row.supplier_name
      ? { name: row.supplier_name, slug: row.supplier_slug }
      : null,
    type: row.type,
    variantId: row.variant_id,
  };
}

export async function listCatalogV2(input: CatalogV2Query) {
  const filters = catalogV2QuerySchema.parse(input);
  const supabase = getPublicClient();
  let query = supabase
    .from("catalog_product_cards_v2")
    .select(publicSelect)
    .eq("has_visible_variant", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(filters.limit + 1);

  if (filters.franchise) query = query.eq("franchise_slug", filters.franchise);
  if (filters.supplier) query = query.eq("supplier_slug", filters.supplier);
  if (filters.mode === "ready") query = query.eq("has_ready_variant", true);
  if (filters.mode === "preorder") query = query.eq("has_preorder_variant", true);
  if (filters.mode === "order") query = query.eq("has_order_variant", true);
  if (filters.mode === "specials") query = query.eq("has_special_variant", true);
  if (filters.q) {
    query = query.textSearch("search_document", filters.q, {
      config: "simple",
      type: "websearch",
    });
  }

  if (filters.cursor) {
    let cursor;
    try {
      cursor = decodeCatalogV2Cursor(filters.cursor);
    } catch {
      throw badRequest("Cursor de catalogo invalido");
    }
    query = query.or(
      `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`,
    );
  }

  const { data, error } = await query;
  if (error) throwQueryError(error, "Falha ao listar catalogo V2");

  const rows = (data ?? []) as unknown as CatalogV2Row[];
  const hasMore = rows.length > filters.limit;
  const visibleRows = hasMore ? rows.slice(0, filters.limit) : rows;
  const last = visibleRows.at(-1);

  return {
    data: visibleRows.map(mapRow),
    meta: {
      hasMore,
      limit: filters.limit,
      nextCursor: hasMore && last
        ? encodeCatalogV2Cursor({ createdAt: last.created_at, id: last.id })
        : null,
    },
  };
}
