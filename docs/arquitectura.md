# Arquitectura

```mermaid
flowchart LR
  V[Visitante] --> S[Sitio público]
  E[Equipo] --> P[Plataforma interna]
  C[Cliente] --> L[Enlace privado]
  C <--> W[WhatsApp]
  W <--> N[n8n + IA]
  subgraph App[Next.js]
    S
    P
    L
    A[API /api/v1]
    O[Envío de avisos]
  end
  N --> A
  O --> N
  S & P & L & A --> D[(Supabase)]
  D --> O
```

## Dónde vive cada cosa

| Carpeta | Contenido |
| --- | --- |
| `app/(sitio)` | Página pública y formulario |
| `app/app` | Módulos internos: inicio, ventas, cotizaciones, producción, agenda, finanzas, clientes, materiales, configuración |
| `app/c/[token]` | Seguimiento del cliente: aprobar, firmar, ver avances y descargar PDF |
| `app/api/v1` | API para n8n |
| `lib/actions` | Acciones de cada módulo |
| `lib/pdf` | PDF de cotización, contrato y orden de trabajo |
| `supabase/migrations` | Tablas, reglas y permisos |
| `n8n` | Flujos para importar |

## Las reglas están en la base de datos

La pantalla, la API y n8n pasan por las mismas funciones de Postgres, así que ninguna puede saltarse una regla.

- **Orden de trabajo.** Nace sola cuando se cumplen tres condiciones: cotización aprobada, contrato firmado y anticipo completo validado.
- **Cotización.** El precio sale del costo y el margen. Al enviarla queda cerrada; un cambio exige una versión nueva.
- **Contrato.** Guarda una copia de lo aprobado y su huella. Una vez firmado no se modifica.
- **Agenda.** Una restricción impide que una persona tenga dos citas cruzadas, incluso si dos usuarios agendan a la vez.
- **Pagos.** Solo cuentan los validados por Contabilidad o el Administrador.
- **Actividad.** Los cambios importantes quedan registrados con autor y fecha.

## Roles

| | Administrador | Comercial | Técnico | Contabilidad |
| --- | :-: | :-: | :-: | :-: |
| Ventas y clientes | ✓ | ✓ | | |
| Cotizaciones y contratos | ✓ | ✓ | | consulta |
| Producción | ✓ | consulta | registra avances | consulta |
| Agenda | ✓ | ✓ | ✓ | |
| Finanzas y pagos | ✓ | | | ✓ |
| Configuración y usuarios | ✓ | | | |

Los permisos se aplican en Postgres con RLS y permisos por columna; ocultar un botón es solo comodidad. Costos y márgenes no llegan a técnicos ni a clientes.

## Enlace privado del cliente

Cada cliente tiene un enlace con un código aleatorio de 48 caracteres. Quien tenga el enlace ve los proyectos de ese cliente, por eso no aparece en buscadores y se puede reemplazar desde la ficha del cliente si se comparte por error.

## Avisos a n8n

Los cambios guardan un aviso en `outbox_events` dentro de la misma operación. Luego se envía firmado a n8n. Si falla, se reintenta con espera creciente hasta 12 veces. Un aviso con más de dos días ya no se envía.
