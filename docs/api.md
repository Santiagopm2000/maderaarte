# API y eventos

## API para n8n

Dirección base: `APP_URL/api/v1`. Todas las llamadas llevan `Authorization: Bearer N8N_API_KEY`.

| Método y ruta | Qué hace |
| --- | --- |
| `GET /empresa` | Datos, horario, tipos de mueble y proceso |
| `GET /clientes/{telefono}` | Proyectos, cotizaciones enviadas, producción, saldo, citas y enlace del cliente |
| `POST /prospectos` | Registra una oportunidad |
| `POST /prospectos/{id}/archivos` | Adjunta foto, PDF o audio |
| `GET /disponibilidad` | Horarios libres |
| `POST /citas` | Solicita una visita, por confirmar |
| `GET /pendientes` | Resumen para el equipo |
| `POST /tareas` | Marca vencimientos, crea recordatorios y envía avisos. Cada 10 minutos |

No existe ninguna ruta para aprobar pagos, cambiar precios ni confirmar fechas. Eso lo hace una persona en la plataforma.

### POST /prospectos

```json
{
  "nombre": "Ana Ruiz",
  "telefono": "3001234567",
  "correo": "ana@example.com",
  "ciudad": "Bogotá",
  "tipo_mueble": "closet",
  "descripcion": "Clóset con puertas corredizas",
  "medidas": [{ "nombre": "Muro", "ancho": 200, "alto": 240, "fondo": 60 }]
}
```

Obligatorios: `nombre`, `telefono` y `tipo_mueble` (`cocina`, `closet`, `puerta`, `bano`, `estudio`, `moldura` o `personalizado`). `origen` es opcional: `whatsapp` (por defecto) o `web`. Medidas en centímetros. Responde `{ "oportunidad": { "id": "…", "codigo": "OP-2026-0001" } }`.

### POST /prospectos/{id}/archivos

`multipart/form-data` con `archivo` y `telefono`. Acepta JPG, PNG, WebP, PDF, OGG, MP3 y M4A de hasta 15 MB. El teléfono debe ser el del cliente de esa oportunidad.

### GET /disponibilidad

Parámetros opcionales: `fecha` (`AAAA-MM-DD`, hoy por defecto), `dias` (1 a 14, por defecto 5) y `duracion` en minutos (por defecto 60).

### POST /citas

```json
{
  "telefono": "573001234567",
  "oportunidad_id": "…",
  "tipo": "visita",
  "inicio": "2027-01-12T14:00:00Z",
  "direccion": "Calle 10 # 20-30"
}
```

`tipo` es `visita` o `medicion`, e `inicio` uno de los que devuelve `/disponibilidad`. Solo se admite una solicitud abierta por proyecto.

### Errores

Formato `{ "error": "mensaje", "detalles": [] }`.

| Código | Significado |
| --- | --- |
| 400 | El cuerpo no se puede leer |
| 401 | Clave no válida |
| 404 | No existe, o no pertenece a ese teléfono |
| 409 | La regla de negocio no lo permite, por ejemplo un horario ocupado |
| 413, 415 | Archivo muy grande o de un tipo no admitido |
| 422 | Faltan datos o no son válidos |
| 503 | Falta configurar `N8N_API_KEY` |

## Eventos hacia n8n

La plataforma envía un `POST` a `N8N_WEBHOOK_URL` por cada evento.

```json
{
  "id": "…",
  "tipo": "cotizacion.enviada",
  "fecha": "2027-01-10T15:00:00Z",
  "datos": {
    "cliente": { "nombre": "Ana Ruiz", "telefono": "573001234567", "correo": null },
    "oportunidad": { "id": "…", "codigo": "OP-2026-0001", "tipo_mueble": "closet" },
    "proyecto": { "id": "…", "codigo": "PR-2026-0001", "nombre": "Clóset principal" },
    "cotizacion": { "codigo": "COT-2026-0001", "total": 4500000, "vence": "2027-01-25" },
    "enlace_cliente": "https://…/c/…"
  }
}
```

| Evento | Datos propios |
| --- | --- |
| `prospecto.creado` | `origen`, `descripcion` |
| `cotizacion.enviada`, `cotizacion.pendiente` | `cotizacion` {codigo, total, vence} |
| `cotizacion.aprobada` | `cotizacion` {codigo, total, anticipo}, `contrato` {codigo} |
| `contrato.firmado` | `contrato` {codigo} |
| `ot.creada`, `ot.fecha` | `ot` {codigo, entrega} |
| `ot.etapa` | `ot` {codigo, etapa, entrega} |
| `ot.atrasada` | `ot` {codigo, etapa, entrega, dias} |
| `cita.solicitada`, `cita.programada`, `cita.cancelada`, `cita.incumplida`, `cita.recordatorio` | `cita` {id, tipo, inicio, inicio_local, direccion, responsable} |
| `pago.validado` | `pago` {valor, tipo, saldo} |
| `saldo.recordatorio` | `saldo` |

### Verificar la firma

- `x-maderarte-timestamp`: segundos desde 1970.
- `x-maderarte-signature`: HMAC-SHA256 en hexadecimal de `timestamp + "." + cuerpo`, con `N8N_WEBHOOK_SECRET`.

Calcula la firma sobre el cuerpo original, sin volver a convertirlo, y rechaza marcas de más de cinco minutos.

### Chat del sitio

Cada mensaje llega a `N8N_CHAT_WEBHOOK_URL` como `{ "sesion": "…", "mensaje": "…" }`, con la misma firma. Responde `{ "respuesta": "…" }` en menos de 45 segundos.

### Confirmar la entrega

Responde `200` con `{ "ok": true }` en menos de 10 segundos. Cualquier otra respuesta, incluso un `200` vacío, cuenta como fallo y se reintenta. Un evento puede llegar más de una vez; `id` permite reconocerlo.
