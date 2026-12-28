import type { ReactNode } from "react";
import type { Enums } from "@/lib/db";

// Muebles dibujados de frente y a escala (1 unidad = 1 cm), con el mismo lenguaje del logo:
// volúmenes claros separados por ranuras del color del fondo.
type Tone = { body: string; panel: string };
export const TONES: Record<"navy" | "light", Tone> = {
  navy: { body: "#f7eee1", panel: "#d9cebc" },
  light: { body: "#1e2a3a", panel: "#4d617c" },
};
type Kind = Enums<"furniture_type">;
export const SIZE: Record<Kind, { w: number; h: number }> = {
  cocina: { w: 300, h: 225 }, closet: { w: 240, h: 240 }, puerta: { w: 95, h: 215 },
  bano: { w: 120, h: 190 }, estudio: { w: 210, h: 240 }, moldura: { w: 300, h: 210 }, personalizado: { w: 200, h: 100 },
};

const R = ({ x, y, w, h, f, r = 1.5 }: { x: number; y: number; w: number; h: number; f: string; r?: number }) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill={f} />
);

/** Dibujo con el piso en y = 0 (hacia arriba es negativo) y el borde izquierdo en x = 0. */
export function Furniture({ kind, tone }: { kind: Kind; tone: Tone }): ReactNode {
  const { body: a, panel: b } = tone;
  switch (kind) {
    case "cocina":
      return (
        <g>
          {[0, 61, 122].map((x) => <R key={x} x={x} y={-225} w={58} h={70} f={a} />)}
          <path d="M190 -155 L200 -178 H228 V-225 H245 V-178 H273 L283 -155Z" fill={b} />
          <R x={0} y={-92} w={300} h={5} f={b} r={1} />
          {[0, 61].map((x) => <R key={x} x={x} y={-84} w={58} h={74} f={a} />)}
          {[-84, -59, -34].map((y) => <R key={y} x={122} y={y} w={58} h={22} f={a} />)}
          <R x={183} y={-84} w={66} h={74} f={b} />
          <R x={190} y={-68} w={52} h={40} f={a} r={3} />
          <R x={252} y={-84} w={48} h={74} f={a} />
          <path d="M88 -92 V-112 Q88 -120 96 -120 Q104 -120 104 -112 V-108" fill="none" stroke={a} strokeWidth={3} />
          <R x={6} y={-7} w={288} h={7} f={b} r={0} />
        </g>
      );
    case "closet":
      return (
        <g>
          <R x={0} y={-240} w={240} h={34} f={b} />
          <R x={0} y={-203} w={76} h={196} f={a} />
          <R x={164} y={-203} w={76} h={196} f={a} />
          <R x={79} y={-203} w={82} h={4} f={b} r={0} />
          <R x={84} y={-190} w={72} h={3} f={a} r={0} />
          {[90, 103, 116, 129, 142].map((x, i) => (
            <path key={x} d={`M${x} -187 l-5 7 v${[62, 74, 58, 70, 64][i]} h10 v-${[62, 74, 58, 70, 64][i]}z`} fill={i % 2 ? a : b} />
          ))}
          {[-92, -70, -48, -26].map((y) => <R key={y} x={79} y={y} w={82} h={19} f={a} />)}
          <R x={70} y={-115} w={2.5} h={26} f={b} r={1} />
          <R x={167.5} y={-115} w={2.5} h={26} f={b} r={1} />
          <R x={6} y={-4} w={228} h={4} f={b} r={0} />
        </g>
      );
    case "puerta":
      return (
        <g>
          <path d="M0 0 V-215 H95 V0 H88 V-208 H7 V0Z" fill={b} />
          <R x={10} y={-205} w={75} h={205} f={a} />
          {[-190, -152, -114, -76, -38].map((y) => <R key={y} x={20} y={y} w={55} h={2.5} f={b} r={0} />)}
          <R x={74} y={-105} w={3} h={22} f={b} r={1.5} />
        </g>
      );
    case "bano":
      return (
        <g>
          <circle cx={60} cy={-150} r={40} fill={b} />
          <path d="M32 -150 a28 28 0 0 1 28 -28" fill="none" stroke={a} strokeWidth={3} strokeLinecap="round" />
          <path d="M35 -90 H85 L79 -78 H41Z" fill={a} />
          <R x={0} y={-76} w={120} h={5} f={b} r={1} />
          <R x={0} y={-68} w={120} h={20} f={a} />
          <R x={0} y={-45} w={120} h={20} f={a} />
          <path d="M60 -90 V-100 Q60 -105 66 -105 H72" fill="none" stroke={a} strokeWidth={3} />
        </g>
      );
    case "estudio":
      return (
        <g>
          <path d="M0 0 V-240 H210 V0 H204 V-234 H6 V0Z" fill={a} />
          {[-185, -136, -87].map((y) => <R key={y} x={6} y={y} w={198} h={5} f={a} r={0} />)}
          <R x={72} y={-234} w={4} h={150} f={a} r={0} />
          <R x={138} y={-234} w={4} h={150} f={a} r={0} />
          {[[12, 34], [20, 40], [28, 30], [84, 38], [92, 32], [100, 42], [108, 36], [180, 40], [188, 34]].map(([x, h]) => (
            <R key={x} x={x} y={-185 - h} w={6} h={h} f={b} r={0.5} />
          ))}
          {[[14, 36], [22, 30], [150, 40], [158, 34], [166, 38], [174, 30]].map(([x, h]) => (
            <R key={`b${x}`} x={x} y={-136 - h} w={6} h={h} f={b} r={0.5} />
          ))}
          {[[84, 32], [92, 38], [100, 28]].map(([x, h]) => <R key={`c${x}`} x={x} y={-87 - h} w={6} h={h} f={b} r={0.5} />)}
          <R x={9} y={-79} w={62} h={76} f={b} />
          <R x={74} y={-79} w={62} h={76} f={b} />
          <R x={139} y={-79} w={62} h={76} f={b} />
        </g>
      );
    case "moldura":
      return (
        <g>
          {[[0, -210, 62, 210], [76, -210, 148, 128], [76, -68, 148, 68], [238, -210, 62, 210]].map(([x, y, w, h]) => (
            <g key={`${x}${y}`} fill="none" strokeLinejoin="miter">
              <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} stroke={a} strokeWidth={6} />
              <rect x={x + 8.5} y={y + 8.5} width={w - 17} height={h - 17} stroke={b} strokeWidth={2} />
            </g>
          ))}
        </g>
      );
    case "personalizado":
      return (
        <g>
          <R x={0} y={-76} w={200} h={7} f={a} r={2} />
          <path d="M22 -66 H34 L24 0 H18Z M166 -66 H178 L182 0 H176Z" fill={a} />
          <R x={44} y={-66} w={112} h={12} f={b} />
          <path d="M84 -76 V-92 Q84 -96 88 -96 H102 Q106 -96 106 -92 V-76Z" fill={b} />
        </g>
      );
  }
}

/** Cota: línea con topes y medida. */
export function Dimension({ x1, y1, x2, y2, text, color }: { x1: number; y1: number; x2: number; y2: number; text: string; color: string }) {
  const vertical = x1 === x2;
  const t = 4;
  return (
    <g stroke={color} strokeWidth={1}>
      <path pathLength={1} fill="none" d={`M${x1} ${y1} L${x2} ${y2}`} />
      <path d={vertical ? `M${x1 - t} ${y1}h${2 * t}M${x2 - t} ${y2}h${2 * t}` : `M${x1} ${y1 - t}v${2 * t}M${x2} ${y2 - t}v${2 * t}`} />
      <text
        x={(x1 + x2) / 2} y={(y1 + y2) / 2} dy={vertical ? -5 : 15} textAnchor="middle" stroke="none" fill={color}
        fontSize={11} fontWeight={500} transform={vertical ? `rotate(-90 ${x1} ${(y1 + y2) / 2})` : undefined}
      >{text}</text>
    </g>
  );
}

export function Drawing({ kind, on, className }: { kind: Kind; on: "navy" | "light"; className?: string }) {
  const { w, h } = SIZE[kind];
  return (
    <svg viewBox={`-2 ${-h - 2} ${w + 4} ${h + 4}`} className={className} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <Furniture kind={kind} tone={TONES[on]} />
    </svg>
  );
}
