import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Dimension, Furniture, SIZE, TONES } from "@/components/drawings";
import { Logo, Wordmark } from "@/components/logo";
import type { Enums } from "@/lib/db";
import { phoneText } from "@/lib/format";
import { FURNITURE } from "@/lib/labels";
import { siteInfo } from "@/lib/site";
import { ChatWidget } from "./chat-widget";
import { ContactForm } from "./contact-form";
import { Escena } from "./escena";
import { Nav } from "./menu";
import "./sitio.css";

type Kind = Enums<"furniture_type">;

/** Opacidad que sube al entrar en `a` y baja al llegar a `b` del recorrido de la escena. */
const between = (a: number, b: number, soft = 0.05) =>
  ({ "--o": `min(clamp(0, (var(--p) - ${a}) / ${soft}, 1), clamp(0, (${b} - var(--p)) / ${soft}, 1))` }) as CSSProperties;
const from = (a: number, soft = 0.08) => ({ opacity: `clamp(0, (var(--p) - ${a}) / ${soft}, 1)` }) as CSSProperties;

const Photo = ({ name, alt = "", className, wide, eager, style }: { name: string; alt?: string; className?: string; wide?: boolean; eager?: boolean; style?: CSSProperties }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`/sitio/${name}.webp`} srcSet={wide ? `/sitio/${name}-m.webp 960w, /sitio/${name}.webp 1920w` : undefined} sizes={wide ? "(max-aspect-ratio: 1/1) 160vh, 100vw" : undefined}
    alt={alt} className={className} style={style} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />
);

const PIECES: { kind: Kind; photo: string; text: string; wide?: boolean }[] = [
  { kind: "cocina", photo: "cocina", text: "Muebles altos y bajos, islas y torres de hornos, ajustados a tus puntos de agua, gas y luz." },
  { kind: "closet", photo: "closet", text: "Interiores pensados para lo que de verdad guardas." },
  { kind: "puerta", photo: "puerta", text: "De paso, de entrada y corredizas." },
  { kind: "bano", photo: "bano", text: "Muebles para lavamanos y torres auxiliares." },
  { kind: "estudio", photo: "estudio", text: "Bibliotecas de piso a techo y escritorios." },
  { kind: "personalizado", photo: "medida", text: "Mesas, camas, muebles de TV o la pieza que tengas en mente." },
  { kind: "moldura", photo: "moldura", text: "Marcos y molduras de madera para darles forma a tus paredes, a la vista o para pintar.", wide: true },
];

const STEPS = [
  { title: "Visita y medidas", text: "Vamos a tu espacio, escuchamos qué necesitas y tomamos medidas.", photo: "vacio" },
  { title: "Cotización", text: "Recibes el detalle de materiales, el valor total y el plazo. La apruebas desde tu celular.", photo: "boceto" },
  { title: "Contrato y fabricación", text: "Firmas en línea y con el anticipo empezamos. Sigues cada etapa desde tu enlace privado.", photo: "armado" },
  { title: "Instalación", text: "Instalamos en la fecha acordada y recibes el trabajo terminado.", photo: "dia" },
];

const TIERS = [
  { name: "Gama Media", text: "Buen acabado con un presupuesto controlado.", rows: [["Tableros", "Melamina y MDF"], ["Frentes", "Lisos, en colores y texturas de catálogo"], ["Herrajes", "Cierre suave en puertas y cajones"]] },
  { name: "Gama Premium", text: "Maderas nobles y herrajes de alto desempeño.", rows: [["Tableros", "Madera maciza y enchapes naturales"], ["Frentes", "Lacados o en chapa, con veta continua"], ["Herrajes", "Extracción total y sistemas ocultos"]] },
];

const STORY = "Primero medimos. Después dibujamos, cotizamos y fabricamos cada pieza para el lugar exacto donde va a quedar. Sin módulos estándar, sin rellenos y sin espacios perdidos. Desde el primer trazo hasta la instalación sigues todo el avance en tu celular.".split(" ");

/** Plano de un mueble con sus medidas, o un detalle si se indica `view`. */
function Plan({ kind, view, className = "" }: { kind: Kind; view?: string; className?: string }) {
  const { w, h } = SIZE[kind];
  return (
    <div className={`grid place-items-center overflow-hidden border border-line bg-white p-3 ${className}`}>
      <svg viewBox={view ?? `-34 ${-h - 10} ${w + 48} ${h + 38}`} className="size-full" role="img" aria-label={view ? `Detalle de ${FURNITURE[kind].toLowerCase()}` : `Plano de ${FURNITURE[kind].toLowerCase()}, ${w} por ${h} centímetros`}>
        <g className="plano"><Furniture kind={kind} tone={TONES.light} /></g>
        {!view && <><Dimension x1={0} y1={10} x2={w} y2={10} text={`${w} cm`} color="#586475" /><Dimension x1={-14} y1={-h} x2={-14} y2={0} text={`${h} cm`} color="#586475" /></>}
      </svg>
    </div>
  );
}
/** Medidas tomadas sobre la foto del muro vacío (1600 × 1000). */
const WallSizes = () => (
  <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" className="capa" aria-hidden="true">
    <rect x={228} y={137} width={1145} height={646} fill="none" stroke="#1e2a3a" strokeWidth={2} strokeDasharray="10 10" opacity={0.55} />
    <g stroke="#1e2a3a" strokeWidth={2.5}><path d="M228 220H1373M228 206v28M1373 206v28M650 137V783M636 137h28M636 783h28" /></g>
    <g fill="#1e2a3a" fontSize={34} fontWeight={500} textAnchor="middle"><text x={860} y={270}>460 cm</text><text transform="rotate(-90 630 480)" x={630} y={480}>262 cm</text></g>
  </svg>
);
const Big = ({ children, style }: { children: ReactNode; style: CSSProperties }) => (
  <p className="frase px-6 text-4xl leading-[1.08] font-medium tracking-tight sm:text-6xl lg:text-7xl" style={style}>{children}</p>
);

export default async function Home({ searchParams }: PageProps<"/">) {
  const { mueble } = await searchParams;
  const initial = typeof mueble === "string" && mueble in FURNITURE ? mueble : undefined;
  const info = await siteInfo();

  return (
    <>
      <Nav />
      <main>
        <Escena id="inicio" className="portada h-[260svh]" label="Mader Arte">
          <div className="fija">
            <h1><Wordmark className="nombre" title="Mader Arte" /></h1>
            <Photo name="closet" className="lado left-0" />
            <Photo name="puerta" className="lado left-[15.5%]" />
            <Photo name="bano" className="lado right-[15.5%]" />
            <Photo name="estudio" className="lado right-0" />
            <div className="centro"><Photo name="heroe" wide eager className="capa" alt="Cocina a medida en nogal y azul noche con repisas, torre de hornos y mesón claro" /></div>
            <p className="lema absolute inset-x-6 bottom-[max(5svh,1.5rem)] text-center text-xl leading-snug sm:text-3xl">Muebles de madera<br />a la medida de tu espacio.</p>
          </div>
        </Escena>

        <Escena className="h-[260svh]" label="Cómo lo hacemos">
          <div className="fija">
            <Big style={between(-0.2, 0.33)}>Medimos en tu espacio.</Big>
            <Big style={between(0.35, 0.65)}>Fabricamos a tu medida.</Big>
            <Big style={between(0.67, 1.3)}>Instalamos en tu casa.</Big>
          </div>
        </Escena>
        <p className="mx-auto max-w-5xl px-6 pb-24 text-center text-2xl leading-snug text-slate sm:pb-32 sm:text-3xl">
          Diseñamos cocinas, clósets, puertas, muebles de baño, bibliotecas y molduras decorativas al centímetro, para que cada pieza parezca haber estado siempre ahí.
        </p>

        <section aria-label="Planos" className="mx-auto max-w-7xl px-4 pb-24 sm:px-8 sm:pb-32">
          <div className="grid grid-flow-dense auto-rows-[9.5rem] grid-cols-2 gap-2.5 sm:auto-rows-[13rem] sm:gap-4 lg:grid-cols-4">
            <Plan kind="cocina" className="col-span-2 row-span-2" />
            <Plan kind="personalizado" />
            <Plan kind="bano" view="10 -118 100 72" />
            <Plan kind="puerta" className="row-span-2" />
            <Plan kind="estudio" view="2 -238 138 98" />
            <Plan kind="closet" className="lg:row-span-2" />
            <Plan kind="cocina" view="60 -130 130 90" />
            <Plan kind="bano" className="hidden lg:grid lg:row-span-2" />
            <Plan kind="estudio" className="col-span-2 row-span-2 lg:row-span-1" />
            <Plan kind="moldura" className="col-span-2 row-span-2 lg:row-span-1" />
            <Plan kind="moldura" view="-8 -218 112 80" className="hidden lg:grid" />
            <Plan kind="closet" view="76 -118 90 100" />
          </div>
        </section>

        <Escena className="jornada h-[480svh] bg-navy text-ivory" label="La misma cocina durante el día">
          <div className="fija">
            <Photo name="closet" className="lado izq brightness-75" />
            <Photo name="bano" className="lado der brightness-75" />
            <div className="centro">
              <Photo name="amanecer" wide className="capa" alt="La misma cocina vista al amanecer, de día, al atardecer y de noche" />
              <Photo name="dia" wide className="capa brightness-[.62]" style={from(0.2)} />
              <Photo name="tarde" wide className="capa" style={from(0.45)} />
              <Photo name="noche" wide className="capa" style={from(0.7)} />
              <div className="absolute inset-0 bg-navy/25" />
            </div>
            <Big style={between(0.03, 0.25)}>Para el primer café.</Big>
            <Big style={between(0.3, 0.52)}>Para el uso<br />de todos los días.</Big>
            <Big style={between(0.57, 0.86)}>Para las noches<br />largas.</Big>
          </div>
        </Escena>

        <Escena className="h-[230svh] bg-navy text-cream" label="Nuestra forma de trabajar">
          <div className="fija grid place-items-center px-6">
            <p className="max-w-4xl text-[1.65rem] leading-[1.28] font-semibold tracking-tight sm:text-4xl sm:leading-[1.25] lg:text-5xl lg:leading-[1.22]">
              {STORY.map((w, i) => <span key={i} className="palabra" style={{ "--o": `clamp(0, (var(--p) - ${((i / STORY.length) * 0.8).toFixed(3)}) / .08, 1)` } as CSSProperties}>{w} </span>)}
            </p>
          </div>
        </Escena>

        <section id="proceso" className="scroll-mt-0 bg-navy px-4 pt-10 pb-24 text-navy sm:px-8 sm:pb-32">
          <h2 className="mx-auto max-w-6xl pb-10 text-3xl font-medium tracking-tight text-cream sm:text-5xl">Cómo trabajamos</h2>
          <ol className="mx-auto max-w-6xl space-y-[22svh]">
            {STEPS.map((s, i) => (
              <li key={s.title} className="sticky top-20 h-[78svh] overflow-hidden rounded-2xl bg-cream sm:top-24">
                <Photo name={s.photo} wide={s.photo === "dia"} className="capa" />
                {i === 0 && <WallSizes />}
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-navy/90 via-navy/60 to-transparent p-5 pt-28 text-ivory sm:p-10 sm:pt-36">
                  <h3 className="text-2xl font-medium tracking-tight sm:text-4xl">{i + 1}. {s.title}</h3>
                  <p className="mt-2 max-w-xl leading-relaxed sm:text-lg">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="muebles" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-8 sm:py-28">
          <h2 className="text-3xl font-medium tracking-tight sm:text-4xl">Lo que hacemos</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-6 lg:grid-cols-3 lg:gap-y-12">
            {PIECES.map((l) => (
              <Link key={l.kind} href={`/?mueble=${l.kind}#cotizar`} className={`group ${l.wide ? "col-span-2 lg:col-span-3" : ""}`}>
                <div className={`${l.wide ? "aspect-[4/3] sm:aspect-video lg:aspect-[2/1]" : "aspect-[2/3]"} overflow-hidden rounded-xl bg-cream`}><Photo name={l.photo} alt={`${FURNITURE[l.kind]} a medida`} className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" /></div>
                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="font-semibold sm:text-lg">{FURNITURE[l.kind]}</h3>
                  <span className="text-sm font-semibold underline decoration-navy/30 underline-offset-4 group-hover:decoration-navy">Cotizar</span>
                </div>
                <p className="mt-1 max-w-xs text-sm leading-relaxed text-slate">{l.text}</p>
              </Link>
            ))}
          </div>
        </section>

        <section aria-label="Medidas de la cocina de ejemplo">
          <Photo name="angulo" wide className="h-[60svh] w-full object-cover sm:h-[78svh]" alt="Vista en ángulo de la cocina de ejemplo con luz cálida en las repisas" />
          <dl className="grid grid-cols-2 border-b border-line lg:grid-cols-4">
            {[["Ancho", "460 cm"], ["Alto", "262 cm"], ["Fondo", "72 cm"], ["La tuya", "Lo que mida"]].map(([k, v], i) => (
              <div key={k} className={`border-line p-5 text-center sm:p-7 ${i ? "lg:border-l" : ""} ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""}`}>
                <dt className="text-sm text-slate">{k}</dt><dd className="mt-1 text-2xl font-medium tracking-tight sm:text-4xl">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="gamas" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 sm:px-8 sm:py-28">
          <h2 className="text-3xl font-medium tracking-tight sm:text-4xl">Dos gamas, la misma medida exacta</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {TIERS.map((t, i) => (
              <div key={t.name} className={`rounded-2xl p-6 sm:p-10 ${i ? "bg-navy text-cream" : "bg-cream"}`}>
                <h3 className="text-3xl font-medium tracking-tight">{t.name}</h3>
                <p className="mt-2 opacity-85">{t.text}</p>
                <dl className="mt-8">{t.rows.map(([k, v]) => <div key={k} className="grid grid-cols-[6rem_1fr] gap-4 border-t border-current/20 py-3 text-sm"><dt className="opacity-75">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
              </div>
            ))}
          </div>
        </section>

        <section className="relative h-svh overflow-hidden text-ivory">
          <Photo name="noche" wide className="capa" />
          <div className="absolute inset-0 bg-linear-to-t from-navy via-navy/50 via-35% to-transparent" />
          <p className="absolute inset-x-6 bottom-[14svh] mx-auto max-w-4xl text-center text-2xl text-balance leading-snug sm:text-4xl">Cuéntanos qué espacio tienes. Nosotros lo medimos y te mostramos lo que puede llegar a ser.</p>
        </section>

        <section id="cotizar" className="mx-auto grid max-w-7xl scroll-mt-20 gap-10 px-4 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="text-3xl font-medium tracking-tight sm:text-5xl">Pide tu visita</h2>
            <p className="mt-4 max-w-sm leading-relaxed text-slate">Te contactamos para agendarla y tomar medidas.</p>
            {info.whatsapp && <a href={info.whatsappUrl!} target="_blank" rel="noopener" className="btn-plain mt-6">Escribir por WhatsApp</a>}
          </div>
          <ContactForm initial={initial} />
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pt-16 pb-28 sm:grid-cols-2 sm:px-8 lg:grid-cols-[1.6fr_1fr_1fr_1.2fr]">
          <div><Logo on="light" /><p className="mt-4 max-w-xs text-sm leading-relaxed text-slate">Diseño exclusivo en muebles de madera: los diseñamos, fabricamos e instalamos a tu medida.</p><p className="mt-4 text-xs text-slate">Las imágenes son ilustraciones 3D de ejemplo.</p></div>
          <FootList title="Lo que hacemos">{PIECES.map((l) => <Link key={l.kind} href={`/?mueble=${l.kind}#cotizar`}>{FURNITURE[l.kind]}</Link>)}</FootList>
          <FootList title="Mader Arte"><a href="#proceso">Cómo trabajamos</a><a href="#gamas">Gamas</a><Link href="/ingresar">Ingreso del equipo</Link></FootList>
          <FootList title="Contacto">
            {info.whatsapp && <a href={info.whatsappUrl!} target="_blank" rel="noopener">WhatsApp {phoneText(info.whatsapp)}</a>}
            {info.email && <a href={`mailto:${info.email}`}>{info.email}</a>}
            {info.address && <span>{info.address}</span>}
            <a href="#cotizar">Pedir una visita</a>
          </FootList>
        </div>
      </footer>
      <ChatWidget whatsappUrl={info.whatsappUrl} topics={info.topics} />
    </>
  );
}

const FootList = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="text-sm"><h2 className="mb-2 font-semibold">{title}</h2><div className="flex flex-col items-start [&>*]:inline-flex [&>*]:min-h-9 [&>*]:items-center [&>*]:text-slate [&>a:hover]:text-navy">{children}</div></div>
);
