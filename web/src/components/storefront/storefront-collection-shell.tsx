import Link from "next/link";
import { CalendarClock, Grid3X3, PackageCheck } from "lucide-react";

type CollectionMode = "catalog" | "preorder" | "ready";

type Props = {
  children: React.ReactNode;
  countLabel?: string;
  description: string;
  eyebrow: string;
  highlights: string[];
  mode: CollectionMode;
  title: string;
};

const collectionLinks: Array<{ href: string; label: string; mode: CollectionMode }> = [
  { href: "/catalogo", label: "Catálogo", mode: "catalog" },
  { href: "/pronta-entrega", label: "Pronta-Entrega", mode: "ready" },
  { href: "/pre-vendas", label: "Pré-Venda", mode: "preorder" },
];

const modeIcons = {
  catalog: Grid3X3,
  preorder: CalendarClock,
  ready: PackageCheck,
};

export function StorefrontCollectionShell({
  children,
  countLabel,
  description,
  eyebrow,
  highlights,
  mode,
  title,
}: Props) {
  const ModeIcon = modeIcons[mode];

  return (
    <div>
      <section className="relative overflow-hidden border-b border-cyan-300/18 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_38%),linear-gradient(135deg,#06101f_0%,#0b1c2d_58%,#07111f_100%)]">
        <div aria-hidden="true" className="absolute -right-24 -top-40 h-96 w-96 rounded-full bg-yellow-300/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <nav aria-label="Vitrines da loja" className="mb-8 flex gap-2 overflow-x-auto pb-1">
            {collectionLinks.map((link) => {
              const isActive = link.mode === mode;

              return (
                <Link
                  key={link.mode}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`inline-flex h-10 shrink-0 items-center rounded-full border px-4 text-sm font-black transition ${
                    isActive
                      ? "border-yellow-200/70 bg-yellow-300 text-slate-950"
                      : "border-cyan-200/18 bg-slate-950/36 text-slate-200 hover:border-cyan-200/45 hover:bg-cyan-300/10"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <p className="inline-flex rounded-full border border-cyan-200/28 bg-cyan-300/10 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-cyan-100">
                  {eyebrow}
                </p>
                {countLabel ? (
                  <span className="rounded-full border border-white/10 bg-slate-950/42 px-3 py-1 text-xs font-bold text-slate-300">
                    {countLabel}
                  </span>
                ) : null}
              </div>
              <h1 className="mt-4 max-w-4xl text-4xl font-black leading-tight text-white sm:text-5xl">
                {title}
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">{description}</p>
            </div>

            <aside className="rounded-2xl border border-cyan-200/18 bg-slate-950/42 p-5 shadow-[0_24px_56px_rgba(2,6,23,0.28)] backdrop-blur">
              <ModeIcon size={25} className="text-yellow-300" aria-hidden="true" />
              <ul className="mt-4 grid gap-3 text-sm leading-6 text-slate-300">
                {highlights.map((highlight) => (
                  <li key={highlight} className="flex gap-2.5">
                    <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-300" />
                    <span>{highlight}</span>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
