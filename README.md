# Mader Arte

Plataforma para vender, cotizar, fabricar y entregar muebles a medida: sitio público con formulario, gestión interna por roles, enlace privado para cada cliente y WhatsApp conectado con n8n.

| Parte | Tecnología |
| --- | --- |
| Aplicación web instalable (PWA) | Next.js 16, React 19, TypeScript, Tailwind 4 |
| Base de datos, usuarios y archivos | Supabase (Postgres, Auth, Storage, RLS) |
| WhatsApp, asistente con IA y recordatorios | n8n |

Más detalle en [Arquitectura](docs/arquitectura.md), [API y eventos](docs/api.md) y [n8n y WhatsApp](docs/n8n.md).

## Poner en marcha

Necesitas Node.js 22 o superior y un proyecto de [Supabase](https://supabase.com).

1. Instala las dependencias.

   ```bash
   npm install
   ```

2. Crea las tablas, reglas y permisos en tu proyecto.

   ```bash
   npx supabase login
   npx supabase link --project-ref TU_PROYECTO
   npx supabase db push
   ```

3. En Supabase, abre **Authentication → Sign In / Providers** y desactiva el registro de usuarios nuevos. Las cuentas se crean desde la plataforma.

4. Copia `.env.example` a `.env.local` y complétalo.

   ```bash
   cp .env.example .env.local
   ```

5. Crea la primera cuenta de administrador. Te pide la contraseña.

   ```bash
   npm run crear-admin -- "Nombre Apellido" correo@empresa.com
   ```

6. Inicia la aplicación y entra en `http://localhost:3000/ingresar`.

   ```bash
   npm run dev
   ```

7. En **Configuración** completa los datos de la empresa, el horario, los márgenes, el IVA y las condiciones del contrato. Después crea las cuentas del equipo y revisa los precios en **Materiales**.

### Variables de entorno

| Variable | Para qué sirve |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Dirección del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave pública. Lo que permite lo decide la base de datos |
| `SUPABASE_SECRET_KEY` | Clave secreta. Solo en el servidor |
| `APP_URL` | Dirección pública; se usa en los enlaces de los clientes |
| `N8N_API_KEY` | Clave con la que n8n usa la API. Mínimo 24 caracteres |
| `N8N_WEBHOOK_URL` | Webhook de n8n que recibe los avisos |
| `N8N_WEBHOOK_SECRET` | Clave con la que se firman los avisos |
| `NEXT_PUBLIC_WHATSAPP` | Número del botón de WhatsApp del sitio. Opcional |

Sin las tres variables de n8n la plataforma funciona completa, pero no salen mensajes de WhatsApp.

## Publicar

Sirve cualquier alojamiento compatible con Next.js. En Vercel, importa el repositorio, carga las variables anteriores y publica. En un servidor propio:

```bash
npm run build
npm start
```

Cuando tengas la dirección definitiva, actualiza `APP_URL` y vuelve a publicar.

## Datos de demostración

Solo para una base **vacía** y de prueba. Define `DEMO_PASSWORD` en `.env.local` y ejecuta:

```bash
npm run demo                  # Supabase local
npm run demo -- --confirmar   # proyecto de prueba en la nube
```

Crea las cuentas `admin`, `comercial`, `tecnico`, `tecnico2` y `contabilidad` en `@demo.maderarte.test`, con clientes, cotizaciones, órdenes, citas y pagos ficticios.

## Desarrollo y pruebas

```bash
npx supabase start     # Supabase local, requiere Docker
npm run typecheck
npm test               # requiere Supabase local, datos demo y la aplicación en marcha
```

Las pruebas se niegan a correr contra una base que no sea local.

## Antes de usarla con clientes

- Un abogado debe revisar las condiciones del contrato que vienen de ejemplo. La firma es electrónica simple: guarda nombre, documento, trazo, fecha, IP y una huella del contenido.
- Confirma los textos del sitio público, en especial las gamas y el proceso.
- Revisa márgenes (35 % y 42 %), IVA (19 %) y precios de materiales: son valores iniciales.
- Activa las copias de seguridad en Supabase.
