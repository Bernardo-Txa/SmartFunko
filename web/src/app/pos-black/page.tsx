import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldCheck, Sparkles, Truck } from "lucide-react";
import { HomeBannerCarousel } from "@/components/storefront/home-banner-carousel";
import { isCatalogV2Enabled, isStorefrontV2PreviewEnabled } from "@/lib/env";
import { listCatalogV2 } from "@/server/catalog-v2/catalog-v2-service";
import { getPublicHomeBanners } from "@/server/home-banners/home-banner-service";
import styles from "./storefront-v2.module.css";

export const metadata: Metadata = {
  robots: { follow: false, index: false },
  title: "Laboratório Storefront V2",
};

const collections = ["Anime & Games", "Disney", "Filmes & Séries", "Heróis", "Música"];
const previewFallbackProducts = Array.from({ length: 5 }, (_, index) => ({
  id: `fallback-${index}`,
  imageUrl: null as string | null,
  name: `Produto colecionável em destaque #${index + 1}`,
  price: 199.9,
  slug: "",
}));

export default async function PostBlackPreviewPage() {
  if (!isStorefrontV2PreviewEnabled()) {
    notFound();
  }

  const [products, homeBanners] = await Promise.all([
    isCatalogV2Enabled()
      ? listCatalogV2({ limit: 10, mode: "ready" })
          .then((result) => result.data)
          .catch(() => previewFallbackProducts)
      : Promise.resolve(previewFallbackProducts),
    getPublicHomeBanners().catch(() => []),
  ]);

  return (
    <div className={styles.root}>
      <div className="border-b border-[var(--v2-border)] bg-[var(--v2-highlight)] px-4 py-2 text-center text-xs font-black text-slate-950">
        Laboratório interno · Storefront pós-Black
      </div>

      <main>
        <section className="mx-auto grid max-w-[1440px] gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1.45fr_0.55fr] lg:px-8 lg:py-10">
          <div className="rounded-3xl border border-[var(--v2-border)] bg-[linear-gradient(120deg,#102b43,#0d1b2c_62%,#173a4b)] p-7 sm:p-10">
            <span className="inline-flex rounded-full bg-[var(--v2-highlight)] px-3 py-1 text-xs font-black text-slate-950">NOVA SMART FUNKOS</span>
            <h1 className="mt-5 max-w-2xl text-4xl font-black leading-tight sm:text-5xl">A loja feita para encontrar sua próxima peça.</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-[var(--v2-muted)]">Busca rápida, disponibilidade clara e a mesma experiência entre pronta-entrega e pré-venda.</p>
            <button type="button" className="mt-7 rounded-xl bg-[var(--v2-primary)] px-5 py-3 text-sm font-black text-slate-950">Explorar catálogo</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-2xl border border-[var(--v2-border)] bg-[var(--v2-surface)] p-5"><Sparkles className="text-[var(--v2-highlight)]" /><strong className="mt-4 block">Pré-vendas em destaque</strong><p className="mt-1 text-sm text-[var(--v2-muted)]">Reserve lançamentos sem perder o acompanhamento.</p></div>
            <div className="rounded-2xl border border-[var(--v2-border)] bg-[var(--v2-surface)] p-5"><Truck className="text-[var(--v2-primary)]" /><strong className="mt-4 block">Envio imediato</strong><p className="mt-1 text-sm text-[var(--v2-muted)]">Estoque real e status direto no card.</p></div>
          </div>
        </section>

        {homeBanners.length > 0 ? (
          <section aria-labelledby="collabs-campaigns-title" className="pb-10">
            <div className="mx-auto max-w-[1440px] px-4 pb-5 sm:px-6 lg:px-8">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--v2-primary)]">Campanhas e collabs</p>
              <h2 id="collabs-campaigns-title" className="mt-2 text-2xl font-black">Destaques da Smart</h2>
            </div>
            <HomeBannerCarousel banners={homeBanners} />
          </section>
        ) : null}

        <section className="mx-auto max-w-[1440px] px-4 pb-10 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div><p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--v2-primary)]">Navegue por universo</p><h2 className="mt-2 text-2xl font-black">Coleções em destaque</h2></div>
            <span className="text-sm font-bold text-[var(--v2-muted)]">Ver todas</span>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {collections.map((collection) => <div key={collection} className="rounded-2xl border border-[var(--v2-border)] bg-[var(--v2-surface)] p-5 text-sm font-black">{collection}</div>)}
          </div>
        </section>

        <section className="border-y border-[var(--v2-border)] bg-[var(--v2-surface)]">
          <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--v2-primary)]">Pronta-entrega</p>
            <h2 className="mt-2 text-2xl font-black">Disponíveis para envio</h2>
            <div className={`${styles.productGrid} mt-6`}>
              {products.map((product) => (
                <article key={product.id} className="overflow-hidden rounded-2xl border border-[var(--v2-border)] bg-[var(--v2-bg)]">
                  <div
                    className="aspect-square bg-[linear-gradient(145deg,#e7f5f8,#bfdde4)] bg-contain bg-center bg-no-repeat"
                    style={product.imageUrl ? { backgroundImage: `url(${product.imageUrl})` } : undefined}
                  />
                  <div className="p-4">
                    <span className="text-[10px] font-black uppercase tracking-wide text-[var(--v2-primary)]">Pronta-entrega</span>
                    <h3 className="mt-2 line-clamp-2 min-h-10 text-sm font-bold">{product.name}</h3>
                    <strong className="mt-4 block text-lg">{product.price === null ? "Consulte" : product.price.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong>
                    <button type="button" className="mt-4 w-full rounded-lg bg-[var(--v2-primary)] py-2.5 text-xs font-black text-slate-950">Adicionar</button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-[1440px] gap-3 px-4 py-8 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex gap-3 rounded-2xl border border-[var(--v2-border)] p-4"><ShieldCheck className="shrink-0 text-[var(--v2-primary)]" /><p className="text-sm"><strong className="block">Compra protegida</strong><span className="text-[var(--v2-muted)]">Pagamento e pedido acompanhados.</span></p></div>
          <div className="flex gap-3 rounded-2xl border border-[var(--v2-border)] p-4"><Truck className="shrink-0 text-[var(--v2-primary)]" /><p className="text-sm"><strong className="block">Envio para todo Brasil</strong><span className="text-[var(--v2-muted)]">Prazos claros em cada modalidade.</span></p></div>
          <div className="flex gap-3 rounded-2xl border border-[var(--v2-border)] p-4"><Sparkles className="shrink-0 text-[var(--v2-highlight)]" /><p className="text-sm"><strong className="block">Curadoria Smart</strong><span className="text-[var(--v2-muted)]">Colecionáveis e lançamentos selecionados.</span></p></div>
        </section>
      </main>
    </div>
  );
}
