import Link from "next/link";
import { CatalogFilter } from "@/components/storefront/catalog-filter";
import { ProductGrid } from "@/components/storefront/product-grid";
import { StorefrontCollectionShell } from "@/components/storefront/storefront-collection-shell";
import {
  getCatalogCategories,
  getCatalogFranchises,
  getCatalogProductsPage,
  normalizeCatalogTokenValue,
  type CatalogProductSort,
} from "@/lib/catalog";

export type CatalogPageSearchParams = {
  category?: string;
  franchise?: string;
  page?: string;
  productType?: string;
  q?: string;
  sort?: CatalogProductSort;
  subcategory?: string;
};

function buildHref(
  pathname: string,
  params: Record<string, string | number | undefined>,
) {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }

  const query = search.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function normalizeSort(value: string | undefined): CatalogProductSort {
  if (
    value === "newest" ||
    value === "price_asc" ||
    value === "price_desc" ||
    value === "name" ||
    value === "specials_first"
  ) {
    return value;
  }

  return "relevance";
}

export async function CatalogPageContent({
  searchParams,
}: {
  searchParams?: Promise<CatalogPageSearchParams>;
}) {
  const params = await searchParams;
  const category = normalizeCatalogTokenValue(params?.category);
  const franchise = normalizeCatalogTokenValue(params?.franchise);
  const page = Number(params?.page ?? 1);
  const productType = params?.productType ?? "";
  const query = params?.q ?? "";
  const sort = normalizeSort(params?.sort);
  const subcategory = normalizeCatalogTokenValue(params?.subcategory);

  const [categories, franchises, productPage] = await Promise.all([
    getCatalogCategories(),
    getCatalogFranchises(),
    getCatalogProductsPage({
      category,
      franchise,
      page,
      pageSize: 24,
      productType,
      query,
      sort,
      subcategory,
    }),
  ]);

  return (
    <StorefrontCollectionShell
      mode="catalog"
      eyebrow="Smart Funkos"
      title="Todo o catálogo em um só lugar."
      description="Busque por nome, SKU, franquia ou categoria e refine os resultados sem trocar de experiência."
      countLabel={`${productPage.meta.total} produto(s)`}
      highlights={[
        "Produtos de todas as modalidades em uma única busca.",
        "Filtros por categoria, linha, franquia e tipo.",
        "Ordenação por relevância, novidade, nome ou preço.",
      ]}
    >
      <section className="mb-6">
        <CatalogFilter
          key={[category, franchise, productType, sort, subcategory, query].join(":")}
          categories={categories}
          currentCategory={category}
          currentFranchise={franchise}
          currentProductType={productType}
          currentSort={sort}
          currentSubcategory={subcategory}
          franchises={franchises}
          pathname="/catalogo"
          query={query}
        />
      </section>

      <p className="mb-4 text-xs font-semibold text-[var(--muted)]">
        Página {productPage.meta.page} de{" "}
        {productPage.meta.totalPages}.
      </p>

      <ProductGrid
        emptyActionHref="/catalogo"
        emptyActionLabel="Limpar filtros"
        emptyDescription="Nenhum produto encontrado. Tente ajustar a busca, categoria ou linha."
        emptyTitle="Nenhum produto encontrado."
        products={productPage.data}
      />

      <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Paginação">
        <Link
          href={buildHref("/catalogo", {
            category,
            franchise,
            page: Math.max(1, productPage.meta.page - 1),
            productType,
            q: query,
            sort,
            subcategory,
          })}
          prefetch={false}
          aria-disabled={productPage.meta.page <= 1}
          className="inline-flex h-11 items-center rounded-full border border-[var(--border)] bg-slate-950/40 px-4 text-sm font-semibold text-[var(--foreground)] hover:bg-cyan-400/10 aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          Anterior
        </Link>
        <span className="rounded-full border border-white/10 bg-slate-950/40 px-3 py-2 text-sm font-semibold text-[var(--muted)]">
          {productPage.meta.page} / {productPage.meta.totalPages}
        </span>
        <Link
          href={buildHref("/catalogo", {
            category,
            franchise,
            page: Math.min(productPage.meta.totalPages, productPage.meta.page + 1),
            productType,
            q: query,
            sort,
            subcategory,
          })}
          prefetch={false}
          aria-disabled={productPage.meta.page >= productPage.meta.totalPages}
          className="inline-flex h-11 items-center rounded-full border border-[var(--border)] bg-slate-950/40 px-4 text-sm font-semibold text-[var(--foreground)] hover:bg-cyan-400/10 aria-disabled:pointer-events-none aria-disabled:opacity-50"
        >
          Próxima
        </Link>
      </nav>
    </StorefrontCollectionShell>
  );
}
