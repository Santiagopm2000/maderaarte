import "server-only";
import path from "node:path";
import { Document, Font, Image, Page, Path, StyleSheet, Svg, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { CHAIR_BASE, CHAIR_BODY, CHAIR_PANEL, CHAIR_VIEWBOX, WORDMARK, WORDMARK_VIEWBOX } from "../logo-paths";
import type { Enums, Measure } from "../db";
import { date, dateTime, measureText, money, number, percent, phoneText } from "../format";
import { FURNITURE, TIER, units } from "../labels";

const file = (n: string) => path.join(process.cwd(), "lib/pdf/fonts", n);
Font.register({ family: "Montserrat", fonts: [{ src: file("montserrat-latin-400-normal.ttf"), fontWeight: 400 }, { src: file("montserrat-latin-600-normal.ttf"), fontWeight: 600 }] });
Font.register({ family: "Oranienbaum", src: file("oranienbaum-latin-400-normal.ttf") });
Font.registerHyphenationCallback((w) => [w]);

const navy = "#1e2a3a", cream = "#f7eee1", slate = "#586475", line = "#e5dccd";
const s = StyleSheet.create({
  page: { fontFamily: "Montserrat", fontSize: 9, color: navy, paddingTop: 118, paddingBottom: 56, paddingHorizontal: 40, lineHeight: 1.45 },
  band: { position: "absolute", top: 0, left: 0, right: 0, height: 92, backgroundColor: navy, color: cream, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 40 },
  footer: { position: "absolute", bottom: 24, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: slate, borderTop: `1 solid ${line}`, paddingTop: 8 },
  h2: { fontFamily: "Oranienbaum", fontSize: 15, lineHeight: 1.2, marginTop: 16, marginBottom: 6 },
  row: { flexDirection: "row", borderBottom: `1 solid ${line}`, paddingVertical: 5 },
  muted: { color: slate },
  bold: { fontWeight: 600 },
});

export type Company = { nombre: string; nit?: string; direccion?: string; ciudad?: string; telefono?: string; correo?: string };
export type Client = { nombre: string; documento?: string | null; telefono: string; correo?: string | null; direccion?: string | null; ciudad?: string | null };
type Item = { descripcion: string; ancho: number | null; alto: number | null; fondo: number | null; cantidad: number; unidad: Enums<"unit_kind"> };

const join = (...v: (string | null | undefined)[]) => v.filter(Boolean).join(", ");

function Sheet({ title, code, detail, company, children }: { title: string; code: string; detail: string; company: Company; children: React.ReactNode }) {
  return (
    <Document title={`${title} ${code}`} author={company.nombre} language="es-CO">
      <Page size="LETTER" style={s.page}>
        <View style={s.band} fixed>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Svg viewBox={CHAIR_VIEWBOX} style={{ width: 46, height: 50 }}><Path d={CHAIR_BODY} fill={cream} /><Path d={CHAIR_BASE} fill={cream} /><Path d={CHAIR_PANEL} fill="#faf7f0" /></Svg>
            <Svg viewBox={WORDMARK_VIEWBOX} style={{ width: 120, height: 28 }}><Path d={WORDMARK} fill={cream} /></Svg>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontFamily: "Oranienbaum", fontSize: 19, lineHeight: 1.2 }}>{title}</Text>
            <Text style={s.bold}>{code}</Text><Text style={{ fontSize: 8 }}>{detail}</Text>
          </View>
        </View>
        {children}
        <View style={s.footer} fixed>
          <Text>{join(company.nombre, company.nit && `NIT ${company.nit}`, company.direccion, company.ciudad, company.telefono, company.correo)}</Text>
          <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

const Pairs = ({ items }: { items: [string, string][] }) => (
  <View style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 8 }}>
    {items.filter(([, v]) => v).map(([k, v]) => <View key={k} style={{ width: "50%", paddingRight: 12 }}><Text style={[s.muted, { fontSize: 8 }]}>{k}</Text><Text style={s.bold}>{v}</Text></View>)}
  </View>
);

const ClientBlock = ({ c, project, type }: { c: Client; project: string; type: Enums<"furniture_type"> }) => (
  <Pairs items={[["Cliente", c.nombre], ["Proyecto", project], ["Teléfono", phoneText(c.telefono)], ["Tipo de trabajo", FURNITURE[type]], ["Dirección", join(c.direccion, c.ciudad)], ["Documento", c.documento ?? ""]]} />
);

const pieces = (i: Item) => (i.unidad === "m2" || i.unidad === "ml" ? `${number(i.cantidad)} ${i.cantidad === 1 ? "pieza" : "piezas"}` : units(i.cantidad, i.unidad));
const Items = ({ items }: { items: Item[] }) => (
  <View>
    <View style={[s.row, s.muted]} minPresenceAhead={40}><Text style={{ flex: 3 }}>Descripción</Text><Text style={{ flex: 2.6 }}>Medidas</Text><Text style={{ flex: 1, textAlign: "right" }}>Cantidad</Text></View>
    {items.map((i, n) => (
      <View key={n} style={s.row} wrap={false}><Text style={[s.bold, { flex: 3 }]}>{i.descripcion}</Text><Text style={{ flex: 2.6 }}>{i.ancho || i.alto || i.fondo ? measureText({ width: i.ancho, height: i.alto, depth: i.fondo }, i.unidad) : ""}</Text><Text style={{ flex: 1, textAlign: "right" }}>{pieces(i)}</Text></View>
    ))}
  </View>
);

type Values = { subtotal: number; iva_porcentaje: number; iva: number; total: number; anticipo_porcentaje: number; anticipo: number; saldo: number };
const Totals = ({ v }: { v: Values }) => (
  <View style={{ marginTop: 14, alignSelf: "flex-end", width: 250 }} wrap={false}>
    {([["Precio antes de IVA", v.subtotal], [`IVA ${percent(v.iva_porcentaje)}`, v.iva]] as [string, number][]).map(([k, n]) => <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 }}><Text style={s.muted}>{k}</Text><Text>{money(n)}</Text></View>)}
    <View style={{ flexDirection: "row", justifyContent: "space-between", backgroundColor: navy, color: cream, padding: 8, marginVertical: 4, fontSize: 12, fontWeight: 600 }}><Text>Total</Text><Text>{money(v.total)}</Text></View>
    {([[`Anticipo ${percent(v.anticipo_porcentaje)}`, v.anticipo], ["Saldo contra entrega", v.saldo]] as [string, number][]).map(([k, n]) => <View key={k} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 }}><Text style={s.muted}>{k}</Text><Text style={s.bold}>{money(n)}</Text></View>)}
  </View>
);

export type QuotePdf = { company: Company; client: Client; project: string; type: Enums<"furniture_type">; code: string; issued: string; validUntil: string | null; draft: boolean; tier: Enums<"material_tier">; scope: string; days: number; items: Item[]; values: Values };
export const quotePdf = (d: QuotePdf) => renderToBuffer(
  <Sheet title={d.draft ? "Cotización (borrador)" : "Cotización"} code={d.code} detail={d.validUntil ? `Válida hasta el ${date(d.validUntil)}` : date(d.issued)} company={d.company}>
    <ClientBlock c={d.client} project={d.project} type={d.type} />
    {!!d.scope && <><Text style={s.h2}>Qué incluye</Text><Text>{d.scope}</Text></>}
    <Text style={s.h2} minPresenceAhead={60}>Materiales y herrajes, {TIER[d.tier]}</Text><Items items={d.items} />
    <Totals v={d.values} />
    <View wrap={false}><Text style={s.h2}>Condiciones</Text>
      <Text>El precio incluye fabricación, transporte e instalación según lo descrito. El plazo de entrega es de {d.days} días desde que se confirma el anticipo del {percent(d.values.anticipo_porcentaje)}. Las medidas finales se verifican en el sitio antes de fabricar.</Text></View>
  </Sheet>,
);

export type ContractSnapshot = {
  codigo: string; fecha: string; empresa: Company; cliente: Client; proyecto: { codigo: string; nombre: string; tipo: Enums<"furniture_type"> };
  cotizacion: Values & { codigo: string; gama: Enums<"material_tier">; alcance: string; dias_entrega: number }; items: Item[] | null; condiciones: string;
};
export type Signature = { name: string; document: string; image: string; at: string; ip: string | null } | null;
export const contractPdf = (c: ContractSnapshot, hash: string, sign: Signature) => renderToBuffer(
  <Sheet title="Contrato de fabricación" code={c.codigo} detail={date(c.fecha)} company={c.empresa}>
    <ClientBlock c={c.cliente} project={c.proyecto.nombre} type={c.proyecto.tipo} />
    <Text style={s.h2}>Objeto y valor</Text>
    <Text>{c.empresa.nombre}{c.empresa.nit ? `, NIT ${c.empresa.nit}` : ""} (LA EMPRESA) y {c.cliente.nombre}{c.cliente.documento ? `, documento ${c.cliente.documento}` : ""} (EL CLIENTE) acuerdan la fabricación e instalación del proyecto {c.proyecto.nombre}, según la cotización {c.cotizacion.codigo}, en {TIER[c.cotizacion.gama]}, con entrega en {c.cotizacion.dias_entrega} días desde la confirmación del anticipo.</Text>
    {!!c.cotizacion.alcance && <Text style={{ marginTop: 6 }}>{c.cotizacion.alcance}</Text>}
    {!!c.items?.length && <><Text style={s.h2} minPresenceAhead={60}>Materiales y herrajes</Text><Items items={c.items} /></>}
    <Totals v={c.cotizacion} />
    <Text style={s.h2} minPresenceAhead={40}>Condiciones</Text>
    {c.condiciones.split("\n").filter(Boolean).map((p, i) => <Text key={i} style={{ marginBottom: 5 }}>{p}</Text>)}
    <View style={{ marginTop: 20, borderTop: `1 solid ${line}`, paddingTop: 12 }} wrap={false}>
      {sign ? (
        <View style={{ flexDirection: "row", gap: 20 }}>
          <View style={{ width: 200 }}><Image src={sign.image} style={{ height: 70, objectFit: "contain", objectPosition: "left bottom" }} /><View style={{ borderTop: `1 solid ${navy}`, paddingTop: 4 }}><Text style={s.bold}>{sign.name}</Text><Text>Documento {sign.document}</Text><Text>EL CLIENTE</Text></View></View>
          <View style={{ flex: 1, fontSize: 7.5, color: slate }}><Text style={[s.bold, { color: navy }]}>Constancia de firma electrónica</Text><Text>Fecha: {dateTime(sign.at)} (hora de Colombia)</Text>{sign.ip && <Text>Dirección IP: {sign.ip}</Text>}<Text>Huella del contenido (SHA-256):</Text><Text>{hash.slice(0, 32)}</Text><Text>{hash.slice(32)}</Text></View>
        </View>
      ) : <Text style={[s.bold, { color: "#8f5d0f" }]}>Pendiente de firma del cliente</Text>}
    </View>
  </Sheet>,
);

export type OrderPdf = { company: Company; client: Client; project: string; type: Enums<"furniture_type">; code: string; responsible: string | null; start: string; due: string; stage: string; measures: Measure[]; items: Item[]; notes: string; request: string; cost: number | null; photos: { src: string; name: string }[]; plans: string[] };
export const orderPdf = (d: OrderPdf) => renderToBuffer(
  <Sheet title="Orden de trabajo" code={d.code} detail={`Entrega: ${date(d.due)}`} company={d.company}>
    <ClientBlock c={{ ...d.client, documento: null }} project={d.project} type={d.type} />
    <View style={{ marginTop: 8 }}><Pairs items={[["Responsable", d.responsible ?? "Sin asignar"], ["Etapa", d.stage], ["Inicio", date(d.start)], ["Entrega comprometida", date(d.due)], ...(d.cost != null ? [["Costo estimado", money(d.cost)] as [string, string]] : [])]} /></View>
    <Text style={s.h2}>Medidas definitivas</Text>
    {d.measures.length ? d.measures.map((m, i) => <View key={i} style={s.row}><Text style={[s.bold, { flex: 1 }]}>{m.label}</Text><Text style={{ flex: 2 }}>{measureText(m)}</Text></View>) : <Text style={s.muted}>Pendientes. No iniciar el corte.</Text>}
    <Text style={s.h2} minPresenceAhead={60}>Materiales y herrajes</Text><Items items={d.items} />
    {!!(d.notes || d.request) && <><Text style={s.h2}>Indicaciones</Text>{!!d.request && <Text style={{ marginBottom: 4 }}>{d.request}</Text>}{!!d.notes && <Text>{d.notes}</Text>}</>}
    {!!d.plans.length && <><Text style={s.h2}>Planos adjuntos en la plataforma</Text>{d.plans.map((p) => <Text key={p}>{p}</Text>)}</>}
    {!!d.photos.length && <><Text style={s.h2} minPresenceAhead={150}>Fotografías y planos</Text><View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>{d.photos.map((p) => <Image key={p.name + p.src.length} src={p.src} style={{ width: 170, height: 128, objectFit: "cover" }} />)}</View></>}
  </Sheet>,
);
