# Mader Arte

Plataforma para vender, cotizar, fabricar y entregar muebles a medida: sitio público con formulario, gestión interna por roles, enlace privado para cada cliente y WhatsApp conectado con n8n.

| Parte | Tecnología |
| --- | --- |
| Aplicación web instalable (PWA) | Next.js 16, React 19, TypeScript, Tailwind 4 |
| Base de datos, usuarios y archivos | Supabase (Postgres, Auth, Storage, RLS) |
| WhatsApp, asistente con IA y recordatorios | n8n |

Más detalle en [Arquitectura](docs/arquitectura.md), [API y eventos](docs/api.md) y [n8n y WhatsApp](docs/n8n.md).

## Probar con Docker y Supabase

La aplicación corre en tu equipo con Docker y la base queda en tu proyecto de Supabase. No necesitas instalar Node.js. Usa un proyecto de Supabase nuevo, solo para pruebas.

1. Descarga el código y crea el archivo de configuración.

   ```bash
   git clone https://github.com/Santiagopm2000/maderaarte.git
   cd maderaarte
   cp .env.example .env
   ```

2. Completa `.env`. Deja vacías las variables de n8n si aún no lo usas.

   | Variable | Dónde está |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys, la que empieza por `sb_publishable_` |
   | `SUPABASE_SECRET_KEY` | Project Settings → API Keys, la que empieza por `sb_secret_` |
   | `APP_URL` | `http://localhost:3000` para probar en tu equipo |
   | `SUPABASE_DB_URL` | Botón **Connect** → **Session pooler**. Cambia `[YOUR-PASSWORD]` por la contraseña de la base |
   | `DEMO_PASSWORD` | La que quieras para las cuentas de prueba, de 10 caracteres o más y sin `$` |

   Si la contraseña de la base tiene símbolos como `@`, `#`, `/` o `$`, cámbiala por una de letras y números en **Project Settings → Database**.

3. Crea las tablas, reglas y permisos.

   ```bash
   docker compose run --rm herramientas npm run migrar
   ```

4. Carga los datos de prueba.

   ```bash
   docker compose run --rm herramientas npm run demo -- --confirmar
   ```

5. Inicia la aplicación.

   ```bash
   docker compose up -d --build
   ```

6. Abre `http://localhost:3000/ingresar` y entra con `admin@demo.maderarte.test` y tu `DEMO_PASSWORD`. También existen `comercial`, `tecnico`, `tecnico2` y `contabilidad`.

7. En Supabase, abre **Authentication → Sign In / Providers** y desactiva el registro de usuarios nuevos.

Para empezar sin datos ficticios, cambia el paso 4 por `docker compose run --rm herramientas npm run crear-admin -- "Nombre Apellido" correo@empresa.com`.

| Si ocurre esto | Haz esto |
| --- | --- |
| Cambiaste algo en `.env` | `docker compose up -d` |
| El puerto 3000 está ocupado | Cambia `PUERTO` y `APP_URL` en `.env` y repite el paso 5 |
| Quieres ver los errores | `docker compose logs -f app` |
| Descargaste una versión nueva | `docker compose build herramientas` y repite los pasos 3 y 5 |
| Vas a abrirla desde otro equipo o celular | Pon en `APP_URL` la dirección que usarán. La instalación como app exige HTTPS |

## Poner en marcha sin Docker

Necesitas Node.js 22.9 o superior y un proyecto de [Supabase](https://supabase.com).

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
| `N8N_WEBHOOK_SECRET` | Clave con la que se firman los avisos y el chat |
| `N8N_CHAT_WEBHOOK_URL` | Webhook de n8n que responde el chat del sitio |
| `NEXT_PUBLIC_WHATSAPP` | Número del botón de WhatsApp del sitio. También se escribe en **Configuración**, que tiene prioridad |

Sin las variables de n8n la plataforma funciona, pero no salen mensajes de WhatsApp. El chat del sitio sigue visible: responde las preguntas frecuentes y, para lo demás, lleva a WhatsApp o al formulario.

## Publicar

Sirve cualquier alojamiento compatible con Next.js. En Vercel, importa el repositorio, carga las variables anteriores y publica. En un servidor propio:

```bash
npm run build
npm start
```

Cuando tengas la dirección definitiva, actualiza `APP_URL` y vuelve a publicar.

### En Easypanel

1. Crea un servicio **App** con origen en este repositorio, rama `main`, y construcción con **Dockerfile**.
2. En **Environment** agrega las variables obligatorias: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` y `APP_URL` (la dirección completa, con `https://`). Las de n8n pueden esperar.
3. En **Domains** apunta el dominio al puerto `3000`.
4. Despliega y abre `/ingresar`. Si falta algo, esa página dice qué es.

Las tablas se crean aparte, desde tu equipo, con el paso 3 de [Probar con Docker y Supabase](#probar-con-docker-y-supabase). Al cambiar una variable basta con volver a desplegar.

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
- Las imágenes de `public/sitio` son ilustraciones 3D. Para usar fotos reales, reemplázalas con el mismo nombre y proporción. `heroe` necesita fondo transparente. Las que terminan en `-m` son la versión de 960 px para celular.
- Revisa márgenes (35 % y 42 %), IVA (19 %) y precios de materiales: son valores iniciales.
- Activa las copias de seguridad en Supabase.
