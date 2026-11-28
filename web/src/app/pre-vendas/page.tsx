import type { Metadata } from "next";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { PreorderSelectionPanel } from "@/components/preorders/preorder-selection-panel";
import { StorefrontCollectionShell } from "@/components/storefront/storefront-collection-shell";
import { ogImages } from "@/lib/seo";
import { getCurrentUser } from "@/server/auth/get-current-user";
import { PreorderService, type PreorderItem } from "@/server/preorders/preorder-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    absolute: "Pre-vendas Smart Funkos",
  },
  description: "Selecione itens temporarios de pre-venda e acompanhe o pedido pela sua conta Smart Funkos.",
  alternates: {
    canonical: "/pre-vendas",
  },
  openGraph: {
    description: "Selecione itens temporarios de pre-venda e acompanhe o pedido pela sua conta Smart Funkos.",
    images: ogImages(),
    title: "Pre-vendas Smart Funkos",
    type: "website",
    url: "/pre-vendas",
  },
  twitter: {
    card: "summary_large_image",
    description: "Selecione itens temporarios de pre-venda e acompanhe o pedido pela sua conta Smart Funkos.",
    images: ["/og/smart-funkos-og.png"],
    title: "Pre-vendas Smart Funkos",
  },
};

export default async function PreordersPage({ searchParams }: { searchParams: Promise<{ franchise?: string; q?: string }> }) {
  const params = await searchParams;
  const filters = {
    franchise: params.franchise?.trim() || undefined,
    q: params.q?.trim() || undefined,
  };
  const [currentUser, itemsResult] = await Promise.allSettled([
    getCurrentUser(),
    new PreorderService().listPublicPreorderItems(filters),
  ]);
  const current = currentUser.status === "fulfilled" ? currentUser.value : null;
  const items = itemsResult.status === "fulfilled" ? itemsResult.value : [] as PreorderItem[];
  const loadError = itemsResult.status === "rejected";
  const canRequest = Boolean(current?.customer);
  const loginHref = `/login?next=${encodeURIComponent("/pre-vendas")}`;

  if (loadError) {
    console.error("[PreordersPage] failed to load public preorders", itemsResult.reason);
  }

  return (
    <StorefrontCollectionShell
      mode="preorder"
      eyebrow="Pré-Venda Smart"
      title="Escolha agora. Acompanhe até chegar."
      description="Reserve lançamentos em um checkout simples e acompanhe tudo pela sua conta Smart Funkos."
      countLabel={`${items.length} produto(s)`}
      highlights={[
        "Selecione um ou mais lançamentos no mesmo carrinho.",
        "Pagamento confirmado aparece em Meus pedidos.",
        "Prazo previsto e status ficam visíveis em cada item.",
      ]}
    >
      <section id="pre-vendas">
        <div className="mb-6">
          <h2 className="text-2xl font-black text-[var(--foreground)]">Pre-vendas abertas</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Selecione um ou mais produtos para gerar um pagamento unico de pre-venda.
          </p>
        </div>

        <form className="mb-6 grid gap-3 rounded-lg border border-cyan-300/18 bg-slate-950/52 p-4 shadow-[0_18px_44px_rgba(2,6,23,0.14)] sm:grid-cols-[minmax(0,1fr)_220px_auto]">
          <label className="relative block">
            <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
            <input
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Buscar produto ou codigo"
              className="h-11 w-full rounded-md border border-cyan-300/18 bg-[#071124]/88 pl-10 pr-3 text-sm outline-none focus:border-cyan-200/70"
            />
          </label>
          <input
            name="franchise"
            defaultValue={params.franchise ?? ""}
            placeholder="Franquia ou linha"
            className="h-11 rounded-md border border-cyan-300/18 bg-[#071124]/88 px-3 text-sm outline-none focus:border-cyan-200/70"
          />
          <div className="flex gap-2">
            <button className="h-11 flex-1 rounded-md bg-yellow-300 px-5 text-sm font-black text-slate-950 hover:bg-yellow-200">Buscar</button>
            {filters.q || filters.franchise ? (
              <Link href="/pre-vendas#pre-vendas" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-strong)]" aria-label="Limpar pesquisa">
                <X size={17} aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </form>

        {loadError ? (
          <p className="rounded-lg border border-red-300/25 bg-red-500/10 p-4 text-sm font-semibold text-red-200">
            Nao foi possivel carregar as pre-vendas agora.
          </p>
        ) : items.length > 0 ? (
          <PreorderSelectionPanel
            canRequest={canRequest}
            items={items}
            loginHref={loginHref}
          />
        ) : (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-sm text-[var(--muted)]">
            <p>{filters.q || filters.franchise ? "Nenhuma pre-venda encontrada com esses filtros." : "Nenhuma pre-venda aberta no momento."}</p>
            {filters.q || filters.franchise ? <Link href="/pre-vendas#pre-vendas" className="mt-3 inline-flex font-bold text-[var(--accent)] hover:underline">Limpar pesquisa</Link> : null}
          </div>
        )}
      </section>
    </StorefrontCollectionShell>
  );
}
