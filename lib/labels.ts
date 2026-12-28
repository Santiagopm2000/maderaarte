import type { Enums } from "./db";

export const FURNITURE: Record<Enums<"furniture_type">, string> = {
  cocina: "Cocina integral", closet: "Clóset o vestier", puerta: "Puertas",
  bano: "Mueble de baño", estudio: "Estudio o biblioteca", moldura: "Molduras decorativas",
  personalizado: "Mobiliario personalizado",
};
export const LEAD_STAGE: Record<Enums<"lead_stage">, string> = {
  nuevo: "Nuevo", contactado: "Contactado", visita: "Visita", cotizado: "Cotizado",
  negociacion: "Negociación", ganado: "Ganado", perdido: "Perdido",
};
export const SOURCE: Record<string, string> = {
  web: "Sitio web", whatsapp: "WhatsApp", referido: "Referido", redes: "Redes sociales", local: "Visita al local", otro: "Otro",
};
export const TIER: Record<Enums<"material_tier">, string> = { media: "Gama Media", premium: "Gama Premium" };
export const COST_KIND: Record<Enums<"cost_kind">, string> = {
  material: "Material", herraje: "Herraje", mano_obra: "Mano de obra", transporte: "Transporte", otro: "Otro",
};
export const UNIT: Record<Enums<"unit_kind">, string> = {
  m2: "m²", ml: "metro lineal", lamina: "lámina", unidad: "unidad", juego: "juego", hora: "hora", dia: "día",
};
/** Cantidad con su unidad: «9 láminas», «1 juego». */
export const units = (n: number, unit: Enums<"unit_kind">) => {
  const one = UNIT[unit];
  const many = { m2: "m²", ml: "metros lineales", lamina: "láminas", unidad: "unidades", juego: "juegos", hora: "horas", dia: "días" }[unit];
  return `${n.toLocaleString("es-CO", { maximumFractionDigits: 2 })} ${n === 1 ? one : many}`;
};
export const QUOTE_STATUS: Record<Enums<"quote_status">, string> = {
  borrador: "Borrador", enviada: "Enviada", aprobada: "Aprobada", rechazada: "Rechazada", vencida: "Vencida",
};
export const PROJECT_STATUS: Record<Enums<"project_status">, string> = {
  cotizacion: "Cotización", contrato: "Contrato y anticipo", produccion: "Producción", entregado: "Entregado", cancelado: "Cancelado",
};
export const STAGE: Record<Enums<"production_stage">, string> = {
  pendiente: "Pendiente", corte: "En corte", armado: "En armado", acabados: "En acabados",
  listo_instalacion: "Listo para instalación", instalacion: "En instalación", entregado: "Entregado",
};
export const STAGES = Object.keys(STAGE) as Enums<"production_stage">[];
export const APPOINTMENT: Record<Enums<"appointment_type">, string> = {
  visita: "Visita técnica", medicion: "Medición", instalacion: "Instalación", entrega: "Entrega",
};
export const APPOINTMENT_STATUS: Record<Enums<"appointment_status">, string> = {
  solicitada: "Por confirmar", programada: "Programada", en_curso: "En curso",
  completada: "Completada", incumplida: "Incumplida", cancelada: "Cancelada",
};
export const PAYMENT_KIND: Record<Enums<"payment_kind">, string> = { anticipo: "Anticipo", abono: "Abono", saldo: "Saldo final" };
export const PAYMENT_STATUS: Record<Enums<"payment_status">, string> = {
  por_validar: "Por validar", validado: "Validado", rechazado: "Rechazado",
};
export const PAYMENT_METHOD: Record<Enums<"payment_method">, string> = {
  transferencia: "Transferencia", efectivo: "Efectivo", tarjeta: "Tarjeta", cheque: "Cheque", otro: "Otro",
};
export const DOCUMENT_KIND: Record<Enums<"document_kind">, string> = {
  foto: "Foto", plano: "Plano", evidencia: "Evidencia", comprobante: "Comprobante", audio: "Audio", otro: "Otro",
};
export const ROLE: Record<Enums<"user_role">, string> = {
  admin: "Administrador", comercial: "Comercial", tecnico: "Técnico / Fabricación", contabilidad: "Contabilidad",
};
export const LIGHT: Record<string, string> = { verde: "A tiempo", amarillo: "Próximo a vencer", rojo: "Atrasado" };
