-- Mader Arte: esquema base (tablas, claves foráneas, índices)
create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create type user_role as enum ('admin', 'comercial', 'tecnico', 'contabilidad');
create type furniture_type as enum ('cocina', 'closet', 'puerta', 'bano', 'estudio', 'personalizado');
create type lead_stage as enum ('nuevo', 'contactado', 'visita', 'cotizado', 'negociacion', 'ganado', 'perdido');
create type material_tier as enum ('media', 'premium');
create type cost_kind as enum ('material', 'herraje', 'mano_obra', 'transporte', 'otro');
create type unit_kind as enum ('m2', 'ml', 'lamina', 'unidad', 'juego', 'hora', 'dia');
create type quote_status as enum ('borrador', 'enviada', 'aprobada', 'rechazada', 'vencida');
create type contract_status as enum ('pendiente', 'firmado', 'anulado');
create type project_status as enum ('cotizacion', 'contrato', 'produccion', 'entregado', 'cancelado');
create type production_stage as enum
  ('pendiente', 'corte', 'armado', 'acabados', 'listo_instalacion', 'instalacion', 'entregado');
create type appointment_type as enum ('visita', 'medicion', 'instalacion', 'entrega');
create type appointment_status as enum
  ('solicitada', 'programada', 'en_curso', 'completada', 'incumplida', 'cancelada');
create type payment_kind as enum ('anticipo', 'abono', 'saldo');
create type payment_status as enum ('por_validar', 'validado', 'rechazado');
create type payment_method as enum ('transferencia', 'efectivo', 'tarjeta', 'cheque', 'otro');
create type document_kind as enum ('foto', 'plano', 'evidencia', 'comprobante', 'audio', 'otro');

-- Perfil de cada persona del equipo. Sin fila aquí, una cuenta de Auth no ve nada.
create table users (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 2 and 120),
  email text not null unique,
  phone text,
  role user_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Datos de la empresa y reglas del negocio (una sola fila).
create table settings (
  id boolean primary key default true check (id),
  company_name text not null default 'Mader Arte',
  tax_id text not null default '',
  address text not null default '',
  city text not null default '',
  phone text not null default '',
  email text not null default '',
  margin_media numeric(5, 2) not null default 35 check (margin_media >= 0 and margin_media < 95),
  margin_premium numeric(5, 2) not null default 42 check (margin_premium >= 0 and margin_premium < 95),
  tax_rate numeric(5, 2) not null default 19 check (tax_rate between 0 and 50),
  quote_valid_days int not null default 15 check (quote_valid_days between 1 and 180),
  delivery_days int not null default 35 check (delivery_days between 1 and 365),
  warning_days int not null default 5 check (warning_days between 0 and 60),
  reminder_hours int not null default 24 check (reminder_hours between 1 and 168),
  workday_start time not null default '08:00',
  workday_end time not null default '17:00',
  work_days int[] not null default '{1,2,3,4,5,6}', -- 1 = lunes … 7 = domingo
  timezone text not null default 'America/Bogota',
  contract_terms text not null default '',
  check (workday_end > workday_start)
);

create table counters (
  prefix text not null,
  year int not null,
  last_value int not null default 0,
  primary key (prefix, year)
);

create table clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  document text,
  phone text not null unique check (phone ~ '^[0-9]{7,15}$'),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  address text,
  city text,
  notes text,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enlace privado del cliente. Tabla aparte para que Técnico y Contabilidad no vean el token,
-- porque con él se aprueba la cotización y se firma el contrato.
create table client_portals (
  client_id uuid primary key references clients (id) on delete cascade,
  token text not null unique,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create table leads (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  client_id uuid not null references clients (id) on delete restrict,
  furniture_type furniture_type not null,
  description text not null default '',
  stage lead_stage not null default 'nuevo',
  source text not null default 'otro'
    check (source in ('web', 'whatsapp', 'referido', 'redes', 'local', 'otro')),
  initial_measures jsonb not null default '[]' check (jsonb_typeof(initial_measures) = 'array'),
  final_measures jsonb not null default '[]' check (jsonb_typeof(final_measures) = 'array'),
  final_measures_at timestamptz,
  final_measures_by uuid references users (id) on delete set null,
  site_address text,
  assigned_to uuid references users (id) on delete set null,
  lost_reason text,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (stage <> 'perdido' or length(trim(coalesce(lost_reason, ''))) > 0)
);

-- Nace con la primera cotización de la oportunidad. El cliente se obtiene de la oportunidad.
create table projects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  lead_id uuid not null unique references leads (id) on delete restrict,
  name text not null check (length(trim(name)) between 2 and 160),
  status project_status not null default 'cotizacion',
  delivered_at timestamptz,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table materials (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 2 and 160),
  kind cost_kind not null default 'material' check (kind in ('material', 'herraje')),
  tier material_tier not null,
  unit unit_kind not null,
  unit_cost numeric(14, 2) not null check (unit_cost >= 0),
  supplier text,
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (name, tier)
);

create table quotes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  project_id uuid not null references projects (id) on delete restrict,
  version int not null default 1,
  tier material_tier not null,
  status quote_status not null default 'borrador',
  scope text not null default '',
  margin_percent numeric(5, 2) not null check (margin_percent >= 0 and margin_percent < 95),
  tax_rate numeric(5, 2) not null check (tax_rate between 0 and 50),
  deposit_percent int not null default 50 check (deposit_percent in (50, 60)),
  delivery_days int not null check (delivery_days between 1 and 365),
  valid_until date,
  -- Totales: siempre los calcula la base de datos a partir de quote_items.
  cost_material numeric(14, 2) not null default 0,
  cost_hardware numeric(14, 2) not null default 0,
  cost_labor numeric(14, 2) not null default 0,
  cost_transport numeric(14, 2) not null default 0,
  cost_other numeric(14, 2) not null default 0,
  cost_total numeric(14, 2) not null default 0,
  subtotal numeric(14, 2) not null default 0,
  tax_amount numeric(14, 2) not null default 0,
  total numeric(14, 2) not null default 0,
  deposit_amount numeric(14, 2) not null default 0,
  balance_amount numeric(14, 2) not null default 0,
  estimated_profit numeric(14, 2) not null default 0,
  sent_at timestamptz,
  approved_at timestamptz,
  approved_by_name text,
  approved_via text check (approved_via in ('enlace', 'presencial', 'whatsapp', 'correo')),
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, version)
);
create unique index quotes_una_aprobada on quotes (project_id) where status = 'aprobada';

create table quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references quotes (id) on delete cascade,
  position int not null default 0,
  kind cost_kind not null,
  material_id uuid references materials (id) on delete set null,
  description text not null check (length(trim(description)) between 1 and 200),
  width_cm numeric(8, 2) check (width_cm > 0),
  height_cm numeric(8, 2) check (height_cm > 0),
  depth_cm numeric(8, 2) check (depth_cm > 0),
  quantity numeric(12, 3) not null check (quantity > 0),
  unit unit_kind not null,
  unit_cost numeric(14, 2) not null check (unit_cost >= 0),
  billed_quantity numeric(14, 4) not null default 0,
  line_cost numeric(14, 2) not null default 0
);

create table contracts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  project_id uuid not null references projects (id) on delete restrict,
  quote_id uuid not null unique references quotes (id) on delete restrict,
  status contract_status not null default 'pendiente',
  snapshot jsonb not null,       -- texto y valores exactos que el cliente firma
  content_hash text not null,    -- SHA-256 del snapshot
  signer_name text,
  signer_document text,
  signature_image text,
  signer_ip text,
  signer_user_agent text,
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  check (status <> 'firmado' or (signer_name is not null and signer_document is not null
    and signature_image is not null and signed_at is not null))
);

create table work_orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  project_id uuid not null unique references projects (id) on delete restrict,
  quote_id uuid not null references quotes (id) on delete restrict,
  stage production_stage not null default 'pendiente',
  responsible_id uuid references users (id) on delete set null,
  start_date date not null,
  due_date date not null,
  notes text not null default '',
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_date >= start_date)
);

-- Historial de cada etapa por la que pasa la OT.
create table production_stages (
  id uuid primary key default gen_random_uuid(),
  work_order_id uuid not null references work_orders (id) on delete cascade,
  stage production_stage not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  note text,
  updated_by uuid references users (id) on delete set null
);
create unique index production_stages_actual on production_stages (work_order_id) where finished_at is null;

create table appointments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete restrict,
  type appointment_type not null,
  status appointment_status not null default 'programada',
  assigned_to uuid references users (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  address text,
  notes text,
  check_in_at timestamptz,
  finished_at timestamptz,
  result_note text,
  reminder_at timestamptz,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at and ends_at - starts_at <= interval '12 hours'),
  check (status in ('solicitada', 'cancelada') or assigned_to is not null),
  -- La base de datos impide dos citas cruzadas para la misma persona.
  constraint appointments_sin_cruces exclude using gist (
    assigned_to with =, tstzrange(starts_at, ends_at) with &&
  ) where (status in ('programada', 'en_curso'))
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete restrict,
  kind payment_kind not null,
  amount numeric(14, 2) not null check (amount > 0),
  method payment_method not null,
  reference text,
  paid_on date not null,
  status payment_status not null default 'por_validar',
  validated_by uuid references users (id) on delete set null,
  validated_at timestamptz,
  rejection_reason text,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects (id) on delete restrict,
  category cost_kind not null,
  description text not null check (length(trim(description)) between 2 and 200),
  amount numeric(14, 2) not null check (amount > 0),
  spent_on date not null,
  supplier text,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Archivos cargados. Los PDF no se guardan: se generan siempre desde los datos vigentes.
create table documents (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads (id) on delete restrict,
  kind document_kind not null,
  name text not null check (length(name) between 1 and 200),
  storage_path text not null unique,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  production_stage_id uuid references production_stages (id) on delete set null,
  payment_id uuid references payments (id) on delete cascade,
  expense_id uuid references expenses (id) on delete cascade,
  visible_to_client boolean not null default false,
  created_by uuid references users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (kind <> 'comprobante' or not visible_to_client)
);

create table activity_logs (
  id bigint generated always as identity primary key,
  entity text not null,
  entity_id uuid not null,
  lead_id uuid references leads (id) on delete cascade,
  action text not null,
  summary text not null,
  actor_id uuid references users (id) on delete set null,
  actor_name text not null,
  created_at timestamptz not null default now()
);

-- Bandeja de salida hacia n8n: cada evento se guarda junto con el cambio que lo causó.
create table outbox_events (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  payload jsonb not null,
  dedupe_key text unique,
  attempts int not null default 0,
  next_attempt_at timestamptz not null default now(),
  delivered_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

-- Límite de solicitudes del formulario público (guarda solo un hash de la IP).
create table web_requests (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index on clients (lower(name));
create index on leads (client_id);
create index on leads (stage);
create index on leads (assigned_to);
create index on projects (status);
create index on quotes (project_id);
create index on quotes (status);
create index on quote_items (quote_id, position);
create index on quote_items (material_id);
create index on contracts (project_id);
create index on work_orders (stage);
create index on work_orders (due_date) where stage <> 'entregado';
create index on work_orders (responsible_id);
create index on production_stages (work_order_id, started_at);
create index on appointments (lead_id);
create index on appointments (starts_at);
create index on payments (project_id);
create index on payments (status);
create index on payments (paid_on);
create index on expenses (project_id);
create index on expenses (spent_on);
create index on documents (lead_id);
create index on documents (payment_id) where payment_id is not null;
create index on documents (expense_id) where expense_id is not null;
create index on activity_logs (lead_id, created_at desc);
create index on activity_logs (created_at desc);
create index on outbox_events (next_attempt_at) where delivered_at is null;
create index on web_requests (ip_hash, created_at);

insert into settings (contract_terms) values (
'1. Objeto. LA EMPRESA fabricará e instalará el mobiliario descrito en este documento, según las medidas, materiales y acabados aprobados por EL CLIENTE en la cotización indicada.
2. Precio y forma de pago. EL CLIENTE pagará el anticipo indicado para iniciar la fabricación y el saldo restante contra entrega e instalación.
3. Plazo. El plazo de entrega se cuenta desde el día en que LA EMPRESA confirma el ingreso del anticipo. Si EL CLIENTE solicita cambios o el sitio no está listo para instalar, las partes acordarán una nueva fecha por escrito.
4. Medidas y cambios. La fabricación se hace con las medidas definitivas tomadas en sitio. Todo cambio posterior a la firma se cotiza y aprueba por separado.
5. Condiciones del sitio. EL CLIENTE entregará el espacio libre, con acabados de pisos, muros y puntos hidráulicos y eléctricos terminados.
6. Garantía. LA EMPRESA responde por defectos de fabricación e instalación conforme a la ley. La garantía no cubre humedad del inmueble, uso inadecuado ni modificaciones hechas por terceros.
7. Aceptación electrónica. EL CLIENTE acepta firmar este documento por medios electrónicos y reconoce como propia la firma registrada en su enlace privado.');
