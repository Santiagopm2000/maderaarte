# n8n y WhatsApp

La carpeta [`n8n`](../n8n) trae cuatro flujos para importar.

| Flujo | Qué hace |
| --- | --- |
| `1-avisos-whatsapp.json` | Recibe los avisos de la plataforma, comprueba la firma y envía la plantilla de WhatsApp |
| `2-tareas-programadas.json` | Llama a la plataforma cada 10 minutos para vencimientos, recordatorios y reintentos |
| `3-asistente-whatsapp.json` | Atiende a los clientes con IA y responde al equipo con los pendientes |
| `4-chat-sitio.json` | Responde con IA el chat de ayuda de la página pública |

Se probaron en n8n 1.123 con la plataforma real y con WhatsApp, Claude y OpenAI simulados. Falta probarlos con las cuentas reales.

## Qué necesitas

- n8n con dirección pública HTTPS.
- Una app de Meta con **WhatsApp Business** y un número que no esté en uso en la app de WhatsApp.
- Una clave de Anthropic para el asistente.
- Una clave de OpenAI para transcribir audios. Sin ella, el asistente pide al cliente que escriba.

## Credenciales en n8n

| Tipo | Datos | Dónde se usa |
| --- | --- | --- |
| Header Auth | Nombre `Authorization`, valor `Bearer` + espacio + `N8N_API_KEY` | Nodos que llaman a la plataforma |
| WhatsApp API | Token permanente de un usuario del sistema y el ID de la cuenta | Nodos que envían mensajes o descargan archivos |
| WhatsApp OAuth API | ID y clave secreta de la app de Meta | Disparador del flujo 3 |
| Anthropic | Clave de API | Nodo **Claude** |
| OpenAI | Clave de API | Nodo **Transcribir audio** |

## Pasos

1. Importa los cuatro archivos en n8n.
2. Asigna las credenciales. En los flujos 3 y 4 llévalas también a cada herramienta del asistente.
3. Completa el nodo **Configuración** de los flujos 1, 3 y 4, y la dirección en **Ejecutar tareas** del flujo 2. Los teléfonos van con indicativo y sin signos: `573001234567`.
4. En la plataforma, define `N8N_API_KEY`, `N8N_WEBHOOK_SECRET` y `N8N_WEBHOOK_URL` con la dirección de **producción** del webhook del flujo 1, que termina en `/webhook/maderarte-eventos`.
   Para el chat del sitio, define `N8N_CHAT_WEBHOOK_URL` con la dirección de producción del flujo 4, que termina en `/webhook/maderarte-chat`.
5. Crea las plantillas en Meta y espera su aprobación.
6. Activa los flujos y registra un prospecto de prueba en el sitio público. Debe llegar un WhatsApp al teléfono del equipo.

Meta permite un solo webhook por app: el disparador del flujo 3 lo registra al activarse. Si n8n avisa que ya hay otro, quítalo primero en la app de Meta.

## Plantillas de WhatsApp

Meta solo deja iniciar conversaciones con plantillas aprobadas. Créalas en español (`es`), categoría **Utilidad**, con estos nombres y el mismo orden de variables. Si eliges otro idioma, cámbialo en **Configuración**.

| Nombre | Texto |
| --- | --- |
| `cotizacion_enviada` | Hola {{1}}, su cotización {{2}} por {{3}} está lista y vence el {{4}}. Puede revisarla y aprobarla en {{5}} o escribirnos por aquí. |
| `cotizacion_recordatorio` | Hola {{1}}, su cotización {{2}} sigue disponible hasta el {{3}}. Puede verla en {{4}} o contarnos sus dudas por aquí. |
| `produccion_iniciada` | Hola {{1}}, su proyecto entró a producción con la orden {{2}}. Entrega estimada: {{3}}. Siga el avance en {{4}} cuando quiera. |
| `avance_proyecto` | Hola {{1}}, su mueble está {{2}}. Vea las fotos y el avance en {{3}} cuando quiera. |
| `fecha_entrega` | Hola {{1}}, la entrega estimada de su proyecto es ahora el {{2}}. Más detalles en {{3}} o por este chat. |
| `cita_confirmada` | Hola {{1}}, su {{2}} quedó confirmada para el {{3}} en {{4}}. Si necesita cambiarla, escríbanos. |
| `cita_recordatorio` | Hola {{1}}, le recordamos su {{2}} el {{3}} en {{4}}. Si necesita cambiarla, escríbanos. |
| `cita_cancelada` | Hola {{1}}, su {{2}} del {{3}} fue cancelada. Escríbanos para agendar de nuevo. |
| `pago_recibido` | Hola {{1}}, confirmamos su pago de {{2}}. Saldo pendiente: {{3}}. Consulte el detalle en {{4}} cuando quiera. |
| `saldo_pendiente` | Hola {{1}}, su proyecto tiene un saldo pendiente de {{2}}. Consulte el detalle en {{3}} o escríbanos. |
| `equipo_aviso` | Aviso de Mader Arte: {{1}}. Detalle: {{2}}. Revíselo en la plataforma. |

## Quién recibe cada aviso

- **Cliente:** cotización enviada y pendiente, inicio y avance de producción, cambio de fecha, citas confirmadas, canceladas y próximas, pagos y saldo.
- **Equipo:** prospecto nuevo, cotización aprobada, contrato firmado, orden atrasada, visita por confirmar y cita sin completar.

## Límites del asistente

- El teléfono sale del mensaje de WhatsApp, no de la IA. Una persona no puede pedir los datos de otra.
- Consulta, registra prospectos y solicita visitas. Las visitas quedan por confirmar.
- No tiene herramientas para precios, pagos, contratos ni fechas de entrega.
- Los números de `telefonos_equipo` no hablan con la IA: reciben el resumen de pendientes, que incluye saldos. Mantén esa lista al día.
- La conversación se recuerda mientras n8n esté encendido. Al reiniciarlo, el asistente vuelve a consultar el proyecto.

## Chat del sitio

El chat no necesita WhatsApp ni Meta: basta con n8n, la clave de Anthropic y el flujo 4. Puede ser lo primero que actives.

- Informa, registra prospectos y solicita visitas, que quedan por confirmar.
- No consulta datos de clientes, porque en una página web no se puede comprobar quién escribe.
- Admite 40 mensajes por hora desde la misma conexión.
- Si n8n no responde, ofrece WhatsApp y el formulario.

## Si algo no llega

La causa del último fallo está en Supabase:

```sql
select type, attempts, last_error, created_at
from outbox_events where delivered_at is null order by created_at desc;
```
