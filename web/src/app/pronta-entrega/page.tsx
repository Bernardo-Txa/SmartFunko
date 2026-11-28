import type { Metadata } from "next";
import { ReadyStockSelectionPanel } from "@/components/ready-stock/ready-stock-selection-panel";
import { StorefrontCollectionShell } from "@/components/storefront/storefront-collection-shell";
import { readyStockCampaign } from "@/lib/ready-stock-campaign";
import { getCurrentUser } from "@/server/auth/get-current-user";
import { ReadyStockService } from "@/server/ready-stock/ready-stock-service";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: readyStockCampaign.pageTitle,
  description: readyStockCampaign.description,
};

export default async function ReadyStockPage({ searchParams }: { searchParams: Promise<{ category?: string; franchise?: string; q?: string }> }) {
  const params = await searchParams;
  const [currentUser, items] = await Promise.all([
    getCurrentUser().catch(() => null),
    new ReadyStockService().listPublicItems(params),
  ]);
  return <StorefrontCollectionShell
    mode="ready"
    eyebrow={readyStockCampaign.badge}
    title={readyStockCampaign.headline}
    description={readyStockCampaign.description}
    countLabel={`${items.length} produto(s)`}
    highlights={[
      "Estoque real e envio após a confirmação do pagamento.",
      "Reserva por 30 minutos durante o checkout.",
      "Itens esgotados continuam visíveis e bloqueados.",
    ]}
  >
      <form className="mb-6 grid gap-3 rounded-lg border border-cyan-300/18 bg-slate-950/52 p-4 shadow-[0_18px_44px_rgba(2,6,23,0.14)] sm:grid-cols-[1fr_220px_auto]"><input name="q" defaultValue={params.q ?? ""} placeholder="Nome, produto ou código" className="h-11 rounded-md border border-cyan-300/18 bg-[#071124]/88 px-3 text-sm outline-none focus:border-cyan-200/70" /><input name="franchise" defaultValue={params.franchise ?? ""} placeholder="Franquia ou linha" className="h-11 rounded-md border border-cyan-300/18 bg-[#071124]/88 px-3 text-sm outline-none focus:border-cyan-200/70" /><button className="h-11 rounded-md bg-yellow-300 px-5 text-sm font-black text-slate-950 hover:bg-yellow-200">Filtrar</button></form>
      {items.length ? <ReadyStockSelectionPanel canBuy={Boolean(currentUser?.customer)} items={items} loginHref={`/login?next=${encodeURIComponent("/pronta-entrega")}`} /> : <p className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[var(--muted)]">Nenhum produto disponível no momento.</p>}
  </StorefrontCollectionShell>;
}
