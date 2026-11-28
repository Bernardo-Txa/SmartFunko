import { isCatalogV2Enabled } from "@/lib/env";
import { catalogV2QuerySchema, listCatalogV2 } from "@/server/catalog-v2/catalog-v2-service";
import { corsPreflightResponse, withCors } from "@/server/http/cors";
import { handleApi } from "@/server/http/responses";

export async function GET(request: Request) {
  return handleApi(async () => {
    if (!isCatalogV2Enabled()) {
      return withCors(request, Response.json(
        { error: { code: "not_found", message: "Catalogo V2 indisponivel" } },
        { status: 404 },
      ));
    }

    const params = new URL(request.url).searchParams;
    const query = catalogV2QuerySchema.parse({
      cursor: params.get("cursor") ?? undefined,
      franchise: params.get("franchise") ?? undefined,
      limit: params.get("limit") ?? undefined,
      mode: params.get("mode") ?? undefined,
      q: params.get("q") ?? undefined,
      supplier: params.get("supplier") ?? undefined,
    });
    const result = await listCatalogV2(query);

    return withCors(request, Response.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }));
  });
}

export function OPTIONS(request: Request) {
  return corsPreflightResponse(request);
}
