import Link from "next/link";
import { Dimension, Drawing, Furniture, SIZE, TONES } from "@/components/drawings";
import { Chair, Logo, Wordmark } from "@/components/logo";
import { FURNITURE } from "@/lib/labels";
import type { Enums } from "@/lib/db";
import { ContactForm } from "./contact-form";

type Kind = Enums<"furniture_type">;

const ROW: Kind[] = ["puerta", "cocina", "closet", "bano", "estudio"];
const GAP = 52;

const LINES: { kind: Kind; text: string; cell: string; on: "navy" | "light"; bg: string }[] = [
  { kind: "cocina", text: "Muebles altos y bajos, islas y torres de hornos, ajustados a tus puntos de agua, gas y luz.", cell: "lg:col-span-4 lg:row-span-2", on: "navy", bg: "bg-navy text-cream" },
  { kind: "closet", text: "Interiores pensados para lo que de verdad guardas.", cell: "lg:col-span-2", on: "light", bg: "bg-cream" },
  { kind: "puerta", text: "De paso, de entrada y corredizas.", cell: "lg:col-span-2", on: "light", bg: "bg-white" },
  { kind: "bano", text: "Muebles para lavamanos y torres auxiliares.", cell: "lg:col-span-2", on: "light", bg: "bg-white" },
  { kind: "estudio", text: "Bibliotecas de piso a techo y escritorios.", cell: "lg:col-span-2", on: "navy", bg: "bg-navy-3 text-cream" },
  { kind: "personalizado", text: "Mesas, camas, muebles de TV o la pieza que tengas en mente.", cell: "lg:col-span-2", on: "light", bg: "bg-cream" },
];

const TIERS = [
  { name: "Gama Media", text: "Buen acabado con un presupuesto controlado.", rows: [["Tableros", "Melamina y MDF"], ["Frentes", "Lisos, en colores y texturas de catálogo"], ["Herrajes", "Cierre suave en puertas y cajones"]] },
  { name: "Gama Premium", text: "Maderas nobles y herrajes de alto desempeño.", rows: [["Tableros", "Madera maciza y enchapes naturales"], ["Frentes", "Lacados o en chapa, con veta continua"], ["Herrajes", "Extracción total y sistemas ocultos"]] },
];

const STEPS = [
  ["Visita y medidas", "Vamos a tu espacio, escuchamos qué necesitas y tomamos medidas."],
  ["Cotización", "Recibes el detalle de materiales, el valor total y el plazo. La apruebas desde tu celular."],
  ["Contrato y anticipo", "Firmas en línea y con el anticipo reservamos tu fabricación."],
  ["Fabricación", "Corte, armado y acabados. Sigues cada etapa desde tu enlace privado."],
  ["Instalación", "Instalamos en la fecha acordada y recibes tu mueble terminado."],
];

export default async function Home({ searchParams }: PageProps<"/">) {
  const { mueble } = await searchParams;
  const initial = typeof mueble === "string" && mueble in FURNITURE ? mueble : undefined;
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP;
  const total = ROW.reduce((s, k) => s + SIZE[k].w, 0) + GAP * (ROW.length - 1);
  let x = 0;

  return (
    <>
      <header className="bg-navy text-cream">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8" aria-label="Principal">
          <Chair className="h-11 w-auto" />
          <div className="flex items-center gap-1 text-sm font-medium sm:gap-2">
            <a href="#muebles" className="hidden min-h-11 items-center px-3 hover:underline md:inline-flex">Muebles</a>
            <a href="#gamas" className="hidden min-h-11 items-center px-3 hover:underline md:inline-flex">Gamas</a>
            <a href="#proceso" className="hidden min-h-11 items-center px-3 hover:underline md:inline-flex">Cómo trabajamos</a>
            <Link href="/ingresar" className="inline-flex min-h-11 items-center px-3 hover:underline">Ingresar</Link>
            <a href="#cotizar" className="btn bg-cream text-navy hover:bg-white">Cotizar</a>
          </div>
        </nav>

        <div className="mx-auto max-w-7xl px-5 pt-6 sm:px-8 sm:pt-10">
          <h1>
            <Wordmark className="w-full" title="Mader Arte" />
            <span className="mt-5 block max-w-xl text-lg leading-relaxed text-cream/85 sm:text-xl">
              Muebles de madera diseñados, fabricados e instalados a la medida de tu espacio.
            </span>
          </h1>
        </div>
        <div className="mt-8 overflow-hidden sm:mt-4">
          <svg viewBox={`-60 -275 ${total + 120} 305`} className="trazo mx-auto w-[260%] max-w-none sm:w-[150%] lg:w-full lg:max-w-7xl" role="img" aria-label="Puerta, cocina, clóset, mueble de baño y biblioteca dibujados a escala con sus medidas">
            {ROW.map((k) => {
              const at = x;
              x += SIZE[k].w + GAP;
              return (
                <g key={k} transform={`translate(${at} 0)`}>
                  <Furniture kind={k} tone={TONES.navy} />
                  <Dimension x1={0} y1={9} x2={SIZE[k].w} y2={9} text={`${SIZE[k].w} cm`} color="#b9b3a8" />
                  {(k === "puerta" || k === "estudio") && (
                    <Dimension x1={k === "puerta" ? -16 : SIZE[k].w + 20} y1={-SIZE[k].h} x2={k === "puerta" ? -16 : SIZE[k].w + 20} y2={0} text={`${SIZE[k].h} cm`} color="#b9b3a8" />
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <p className="font-display text-4xl leading-[1.12] sm:text-6xl lg:text-7xl">
            Medimos en tu espacio.<br />Fabricamos a tu medida.<br />Instalamos en tu casa.
          </p>
        </section>

        <section id="muebles" className="mx-auto max-w-7xl scroll-mt-6 px-5 sm:px-8">
          <h2 className="title sm:text-5xl">Qué hacemos</h2>
          <div className="mt-8 grid auto-rows-[minmax(17rem,auto)] gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {LINES.map((l) => (
              <Link key={l.kind} href={`/?mueble=${l.kind}#cotizar`} className={`group flex flex-col justify-between gap-6 overflow-hidden rounded-xl p-6 ${l.bg} ${l.cell}`}>
                <div>
                  <h3 className="font-display text-3xl">{FURNITURE[l.kind]}</h3>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed opacity-85">{l.text}</p>
                </div>
                <div className="flex items-end justify-between gap-4">
                  <span className="shrink-0 text-sm font-semibold underline decoration-current/40 underline-offset-4 group-hover:decoration-current">Cotizar</span>
                  <Drawing kind={l.kind} on={l.on} className={l.kind === "cocina" ? "h-44 w-auto min-w-0 sm:h-60 lg:h-96" : "h-36 w-auto min-w-0"} />
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section id="gamas" className="mx-auto max-w-7xl scroll-mt-6 px-5 py-20 sm:px-8 sm:py-28">
          <h2 className="title sm:text-5xl">Dos gamas, la misma medida exacta</h2>
          <div className="mt-8 grid gap-3 md:grid-cols-2">
            {TIERS.map((t, i) => (
              <div key={t.name} className={`rounded-xl p-6 sm:p-10 ${i ? "bg-navy text-cream" : "border border-line bg-white"}`}>
                <h3 className="font-display text-4xl">{t.name}</h3>
                <p className="mt-2 opacity-85">{t.text}</p>
                <dl className="mt-8">
                  {t.rows.map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[6rem_1fr] gap-4 border-t border-current/20 py-3 text-sm">
                      <dt className="opacity-75">{k}</dt><dd className="font-medium">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </section>

        <section id="proceso" className="scroll-mt-6 bg-cream">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
            <h2 className="title sm:text-5xl">Cómo trabajamos</h2>
            <ol>
              {STEPS.map(([t, d], i) => (
                <li key={t} className="grid grid-cols-[3rem_1fr] border-t border-navy/20 py-5">
                  <span className="font-display text-3xl leading-none">{i + 1}</span>
                  <div className="sm:grid sm:grid-cols-[11rem_1fr] sm:gap-6"><h3 className="font-semibold">{t}</h3><p className="mt-1 leading-relaxed text-navy/80 sm:mt-0">{d}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="cotizar" className="mx-auto grid max-w-7xl scroll-mt-6 gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="title sm:text-5xl">Cuéntanos qué quieres hacer</h2>
            <p className="mt-4 max-w-sm leading-relaxed text-slate">Te contactamos para agendar una visita y tomar medidas.</p>
            {whatsapp && <a href={`https://wa.me/${whatsapp}`} className="btn-plain mt-6">Escribir por WhatsApp</a>}
          </div>
          <ContactForm initial={initial} />
        </section>
      </main>

      <footer className="bg-navy text-cream">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-5 py-10 sm:px-8">
          <Logo />
          <p className="text-sm text-cream/80">Diseño exclusivo en muebles de madera</p>
          <Link href="/ingresar" className="text-sm font-medium underline underline-offset-4">Ingreso del equipo</Link>
        </div>
      </footer>
    </>
  );
}
