-- Mader Arte: reglas del negocio. Viven en la base de datos para que la app, el enlace del
-- cliente y n8n pasen siempre por las mismas validaciones.

-- ───────────── Utilidades ─────────────
create function app_role() returns user_role language sql stable security definer set search_path = public as $$
  select role from users where id = auth.uid() and active
$$;

create function is_service() returns boolean language sql stable set search_path = public as $$
  select coalesce(auth.role(), '') = 'service_role' or (auth.uid() is null and session_user in ('postgres', 'supabase_admin'))
$$;

create function has_role(variadic roles user_role[]) returns boolean language sql stable set search_path = public as $$
  select is_service() or coalesce(app_role() = any (roles), false)
$$;

create function require_role(variadic roles user_role[]) returns void language plpgsql stable set search_path = public as $$
begin
  if not has_role(variadic roles) then
    raise exception 'No tienes permiso para realizar esta acción' using errcode = '42501';
  end if;
end $$;

create function fail(msg text) returns void language plpgsql as $$
begin raise exception '%', msg using errcode = 'P0001'; end $$;

create function local_today() returns date language sql stable security definer set search_path = public as $$
  select (now() at time zone (select timezone from settings))::date
$$;

create function next_code(p_prefix text) returns text language plpgsql security definer set search_path = public as $$
declare y int := extract(year from local_today()); n int;
begin
  insert into counters (prefix, year, last_value) values (p_prefix, y, 1)
  on conflict (prefix, year) do update set last_value = counters.last_value + 1
  returning last_value into n;
  return p_prefix || '-' || y || '-' || lpad(n::text, 4, '0');
end $$;

create function actor_name() returns text language sql stable security definer set search_path = public as $$
  select coalesce(
    (select full_name from users where id = auth.uid()),
    nullif(current_setting('app.actor', true), ''),
    case when auth.role() = 'service_role'
      then nullif(nullif(current_setting('request.headers', true), '')::json ->> 'x-actor', '') end,
    'Sistema')
$$;

create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger t_touch before update on clients for each row execute function touch_updated_at();
create trigger t_touch before update on leads for each row execute function touch_updated_at();
create trigger t_touch before update on projects for each row execute function touch_updated_at();
create trigger t_touch before update on materials for each row execute function touch_updated_at();
create trigger t_touch before update on work_orders for each row execute function touch_updated_at();
create trigger t_touch before update on appointments for each row execute function touch_updated_at();

create function set_created_by() returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null then new.created_by := auth.uid(); end if;
  return new;
end $$;
create trigger t_author before insert on clients for each row execute function set_created_by();
create trigger t_author before insert on leads for each row execute function set_created_by();
create trigger t_author before insert on quotes for each row execute function set_created_by();
create trigger t_author before insert on appointments for each row execute function set_created_by();
create trigger t_author before insert on payments for each row execute function set_created_by();
create trigger t_author before insert on expenses for each row execute function set_created_by();
create trigger t_author before insert on documents for each row execute function set_created_by();

-- Celulares de Colombia sin indicativo se guardan con 57, igual que los entrega WhatsApp.
create function normalize_phone(p text) returns text language sql immutable as $$
  select case when d ~ '^3[0-9]{9}$' then '57' || d else d end
  from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') d) x
$$;

create function clients_before() returns trigger language plpgsql set search_path = public as $$
begin
  new.name := trim(new.name);
  new.phone := normalize_phone(new.phone);
  new.email := nullif(lower(trim(new.email)), '');
  return new;
end $$;
create trigger t_normalize before insert or update on clients for each row execute function clients_before();

create function clients_portal() returns trigger language plpgsql security definer set search_path = public, extensions as $$
begin
  insert into client_portals (client_id, token) values (new.id, encode(gen_random_bytes(24), 'hex'));
  return new;
end $$;
create trigger t_portal after insert on clients for each row execute function clients_portal();

create function users_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'admin' and old.active and (tg_op = 'DELETE' or new.role <> 'admin' or not new.active)
     and not exists (select 1 from users where role = 'admin' and active and id <> old.id) then
    perform fail('Debe quedar al menos un administrador activo');
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
create trigger t_guard before update or delete on users for each row execute function users_guard();

-- ───────────── Eventos para n8n y registro de actividades ─────────────
create function lead_context(p_lead uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'cliente', jsonb_build_object('nombre', c.name, 'telefono', c.phone, 'correo', c.email),
    'oportunidad', jsonb_build_object('id', l.id, 'codigo', l.code, 'tipo_mueble', l.furniture_type),
    'proyecto', case when p.id is null then null
      else jsonb_build_object('id', p.id, 'codigo', p.code, 'nombre', p.name) end,
    'portal_token', t.token)
  from leads l join clients c on c.id = l.client_id
  left join client_portals t on t.client_id = c.id
  left join projects p on p.lead_id = l.id
  where l.id = p_lead
$$;

create function emit_event(p_type text, p_lead uuid, p_data jsonb, p_dedupe text default null)
returns void language sql security definer set search_path = public as $$
  insert into outbox_events (type, payload, dedupe_key)
  values (p_type, coalesce(lead_context(p_lead), '{}') || p_data, p_dedupe)
  on conflict (dedupe_key) do nothing
$$;

create function log_activity(p_entity text, p_id uuid, p_lead uuid, p_action text, p_summary text)
returns void language sql security definer set search_path = public as $$
  insert into activity_logs (entity, entity_id, lead_id, action, summary, actor_id, actor_name)
  values (p_entity, p_id, p_lead, p_action, p_summary,
    (select id from users where id = auth.uid()), actor_name())
$$;

create function format_cop(n numeric) returns text language sql immutable as $$
  select '$' || replace(to_char(round(n), 'FM999G999G999G990'), ',', '.')
$$;

-- Nombre legible de etapas y tipos para el historial.
create function label(v anyelement) returns text language sql immutable as $$
  select case v::text when 'negociacion' then 'negociación' when 'instalacion' then 'instalación' when 'medicion' then 'medición'
    when 'visita' then 'visita técnica' when 'listo_instalacion' then 'listo para instalación' when 'en_curso' then 'en curso' else v::text end
$$;

-- ───────────── Módulo 1: oportunidades ─────────────
create function leads_before() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.code := next_code('OP');
    if new.stage not in ('nuevo', 'contactado') then new.stage := 'nuevo'; end if;
    new.final_measures := '[]';
  else
    new.code := old.code;
    if new.stage is distinct from old.stage then
      if new.stage = 'ganado' and not exists (
        select 1 from projects p join contracts k on k.project_id = p.id
        where p.lead_id = new.id and k.status = 'firmado') then
        perform fail('La oportunidad pasa a Ganado cuando el cliente firma el contrato');
      end if;
      if old.stage = 'ganado' then perform fail('Una oportunidad ganada no cambia de etapa'); end if;
      if new.stage <> 'perdido' then new.lost_reason := null; end if;
    end if;
  end if;
  return new;
end $$;
create trigger t_rules before insert or update on leads for each row execute function leads_before();

create function leads_after() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform log_activity('leads', new.id, new.id, 'crear', 'Creó la oportunidad ' || new.code);
    perform emit_event('prospecto.creado', new.id, jsonb_build_object('origen', new.source, 'descripcion', new.description));
  elsif new.stage is distinct from old.stage then
    perform log_activity('leads', new.id, new.id, 'etapa',
      'Pasó la oportunidad ' || new.code || ' de ' || label(old.stage) || ' a ' || label(new.stage));
  end if;
  return null;
end $$;
create trigger t_log after insert or update on leads for each row execute function leads_after();

-- Avanza la etapa comercial sin devolverla nunca.
create function advance_lead(p_lead uuid, p_stage lead_stage) returns void language sql security definer set search_path = public as $$
  update leads set stage = p_stage where id = p_lead and (stage < p_stage or stage = 'perdido') and stage <> 'ganado'
$$;

create function save_final_measures(p_lead uuid, p_measures jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_stage production_stage;
begin
  perform require_role('admin', 'tecnico');
  select w.stage into v_stage from work_orders w join projects p on p.id = w.project_id where p.lead_id = p_lead;
  if v_stage is not null and v_stage <> 'pendiente' then
    perform fail('Las medidas definitivas no se pueden cambiar después de iniciar el corte');
  end if;
  update leads set final_measures = p_measures, final_measures_at = now(), final_measures_by = auth.uid() where id = p_lead;
  if not found then perform fail('No se encontró la oportunidad'); end if;
  perform log_activity('leads', p_lead, p_lead, 'medidas', 'Registró las medidas definitivas');
end $$;

-- ───────────── Módulo 2: cotizaciones y contratos ─────────────
create function projects_before() returns trigger language plpgsql security definer set search_path = public as $$
begin new.code := next_code('PR'); return new; end $$;
create trigger t_code before insert on projects for each row execute function projects_before();

create function quote_items_before() returns trigger language plpgsql security definer set search_path = public as $$
declare v_status quote_status;
begin
  select status into v_status from quotes where id = case when tg_op = 'DELETE' then old.quote_id else new.quote_id end;
  if v_status is not null and v_status <> 'borrador' then
    perform fail('Esta cotización ya se envió. Crea una nueva versión para cambiarla');
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if new.unit = 'm2' then
    if new.width_cm is null or new.height_cm is null then
      perform fail('Indica ancho y alto en los materiales que se cobran por m²: ' || new.description);
    end if;
    new.billed_quantity := round(new.width_cm * new.height_cm / 10000 * new.quantity, 4);
  elsif new.unit = 'ml' then
    if new.width_cm is null then
      perform fail('Indica el largo en los materiales que se cobran por metro lineal: ' || new.description);
    end if;
    new.billed_quantity := round(new.width_cm / 100 * new.quantity, 4);
  else
    new.billed_quantity := new.quantity;
  end if;
  new.line_cost := round(new.billed_quantity * new.unit_cost, 2);
  return new;
end $$;
create trigger t_rules before insert or update or delete on quote_items for each row execute function quote_items_before();

create function quotes_before() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.code := next_code('COT');
    new.version := coalesce((select max(version) from quotes where project_id = new.project_id), 0) + 1;
    new.status := 'borrador';
  elsif old.status <> 'borrador' and
    (new.project_id, new.tier, new.scope, new.margin_percent, new.tax_rate, new.deposit_percent, new.delivery_days)
    is distinct from
    (old.project_id, old.tier, old.scope, old.margin_percent, old.tax_rate, old.deposit_percent, old.delivery_days) then
    perform fail('Esta cotización ya se envió. Crea una nueva versión para cambiarla');
  end if;
  select coalesce(sum(line_cost) filter (where kind = 'material'), 0),
         coalesce(sum(line_cost) filter (where kind = 'herraje'), 0),
         coalesce(sum(line_cost) filter (where kind = 'mano_obra'), 0),
         coalesce(sum(line_cost) filter (where kind = 'transporte'), 0),
         coalesce(sum(line_cost) filter (where kind = 'otro'), 0)
    into new.cost_material, new.cost_hardware, new.cost_labor, new.cost_transport, new.cost_other
    from quote_items where quote_id = new.id;
  new.cost_total := new.cost_material + new.cost_hardware + new.cost_labor + new.cost_transport + new.cost_other;
  new.subtotal := round(new.cost_total / (1 - new.margin_percent / 100));
  new.tax_amount := round(new.subtotal * new.tax_rate / 100);
  new.total := new.subtotal + new.tax_amount;
  new.deposit_amount := round(new.total * new.deposit_percent / 100);
  new.balance_amount := new.total - new.deposit_amount;
  new.estimated_profit := new.subtotal - new.cost_total;
  new.updated_at := now();
  return new;
end $$;
create trigger t_rules before insert or update on quotes for each row execute function quotes_before();

create function quote_items_after() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update quotes set updated_at = now()
  where id in (select distinct quote_id from changed);
  return null;
end $$;
create trigger t_totals_i after insert on quote_items referencing new table as changed for each statement execute function quote_items_after();
create trigger t_totals_u after update on quote_items referencing new table as changed for each statement execute function quote_items_after();
create trigger t_totals_d after delete on quote_items referencing old table as changed for each statement execute function quote_items_after();

create function quotes_no_delete() returns trigger language plpgsql set search_path = public as $$
begin
  if old.status <> 'borrador' then perform fail('Solo se pueden eliminar cotizaciones en borrador'); end if;
  return old;
end $$;
create trigger t_no_delete before delete on quotes for each row execute function quotes_no_delete();

-- Guarda la cotización completa (encabezado e ítems) en una sola transacción.
create function save_quote(p_quote uuid, p_lead uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_project uuid; v_id uuid := p_quote; s settings; v_tier material_tier := (p ->> 'tier')::material_tier;
begin
  perform require_role('admin', 'comercial');
  select * into s from settings;
  if coalesce(jsonb_array_length(p -> 'items'), 0) = 0 then perform fail('Agrega al menos un ítem a la cotización'); end if;
  if v_id is null then
    if not exists (select 1 from leads where id = p_lead) then perform fail('No se encontró la oportunidad'); end if;
    insert into projects (code, lead_id, name) values ('', p_lead, trim(p ->> 'project_name'))
      on conflict (lead_id) do nothing;
    select id into v_project from projects where lead_id = p_lead for update;
    if exists (select 1 from projects where id = v_project and status not in ('cotizacion')) then
      perform fail('Este proyecto ya tiene una cotización aprobada o está cerrado');
    end if;
    insert into quotes (code, project_id, tier, scope, margin_percent, tax_rate, deposit_percent, delivery_days)
    values ('', v_project, v_tier, coalesce(p ->> 'scope', ''),
      coalesce((p ->> 'margin_percent')::numeric, case v_tier when 'media' then s.margin_media else s.margin_premium end),
      coalesce((p ->> 'tax_rate')::numeric, s.tax_rate), (p ->> 'deposit_percent')::int,
      coalesce((p ->> 'delivery_days')::int, s.delivery_days))
    returning id into v_id;
  else
    perform 1 from quotes where id = v_id and status = 'borrador' for update;
    if not found then perform fail('Esta cotización ya se envió. Crea una nueva versión para cambiarla'); end if;
    update quotes set tier = v_tier, scope = coalesce(p ->> 'scope', ''),
      margin_percent = coalesce((p ->> 'margin_percent')::numeric, margin_percent),
      tax_rate = coalesce((p ->> 'tax_rate')::numeric, tax_rate),
      deposit_percent = (p ->> 'deposit_percent')::int,
      delivery_days = coalesce((p ->> 'delivery_days')::int, delivery_days)
    where id = v_id;
    delete from quote_items where quote_id = v_id;
  end if;
  insert into quote_items (quote_id, position, kind, material_id, description, width_cm, height_cm, depth_cm, quantity, unit, unit_cost)
  select v_id, ord, (i ->> 'kind')::cost_kind, (i ->> 'material_id')::uuid, trim(i ->> 'description'),
    (i ->> 'width_cm')::numeric, (i ->> 'height_cm')::numeric, (i ->> 'depth_cm')::numeric,
    (i ->> 'quantity')::numeric, (i ->> 'unit')::unit_kind, (i ->> 'unit_cost')::numeric
  from jsonb_array_elements(p -> 'items') with ordinality as t (i, ord);
  if exists (select 1 from quote_items q join materials m on m.id = q.material_id
             join quotes c on c.id = q.quote_id where c.id = v_id and m.tier <> c.tier) then
    perform fail('Hay materiales que no corresponden a la gama elegida');
  end if;
  return v_id;
end $$;

create function duplicate_quote(p_quote uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare q quotes; v_id uuid;
begin
  perform require_role('admin', 'comercial');
  select * into q from quotes where id = p_quote;
  if not found then perform fail('No se encontró la cotización'); end if;
  if (select status from projects where id = q.project_id for update) <> 'cotizacion' then
    perform fail('Este proyecto ya tiene una cotización aprobada o está cerrado');
  end if;
  insert into quotes (code, project_id, tier, scope, margin_percent, tax_rate, deposit_percent, delivery_days)
  values ('', q.project_id, q.tier, q.scope, q.margin_percent, q.tax_rate, q.deposit_percent, q.delivery_days) returning id into v_id;
  insert into quote_items (quote_id, position, kind, material_id, description, width_cm, height_cm, depth_cm, quantity, unit, unit_cost)
  select v_id, position, kind, material_id, description, width_cm, height_cm, depth_cm, quantity, unit, unit_cost
  from quote_items where quote_id = p_quote;
  return v_id;
end $$;

create function send_quote(p_quote uuid) returns void language plpgsql security definer set search_path = public as $$
declare q quotes; p projects;
begin
  perform require_role('admin', 'comercial');
  select * into q from quotes where id = p_quote for update;
  if not found or q.status <> 'borrador' then perform fail('Solo se pueden enviar cotizaciones en borrador'); end if;
  if q.total <= 0 then perform fail('La cotización debe tener un valor mayor que cero'); end if;
  select * into p from projects where id = q.project_id for update;
  if p.status <> 'cotizacion' then perform fail('Este proyecto ya tiene una cotización aprobada o está cerrado'); end if;
  update quotes set status = 'enviada', sent_at = now(),
    valid_until = local_today() + (select quote_valid_days from settings) where id = p_quote returning * into q;
  perform advance_lead(p.lead_id, 'cotizado');
  perform log_activity('quotes', q.id, p.lead_id, 'enviar', 'Envió la cotización ' || q.code || ' por ' || format_cop(q.total));
  perform emit_event('cotizacion.enviada', p.lead_id,
    jsonb_build_object('cotizacion', jsonb_build_object('codigo', q.code, 'total', q.total, 'vence', q.valid_until)));
end $$;

create function approve_quote(p_quote uuid, p_name text, p_via text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare q quotes; p projects; c clients; l leads; s settings; v_snapshot jsonb; v_contract uuid; v_code text;
begin
  perform require_role('admin', 'comercial');
  if length(trim(coalesce(p_name, ''))) < 3 then perform fail('Escribe el nombre de quien aprueba'); end if;
  select * into p from projects where id = (select project_id from quotes where id = p_quote) for update;
  select * into q from quotes where id = p_quote for update;
  if q.id is null then perform fail('No se encontró la cotización'); end if;
  if q.status <> 'enviada' then perform fail('Solo se puede aprobar una cotización enviada y vigente'); end if;
  if q.valid_until < local_today() then perform fail('La cotización venció. Solicita una actualización'); end if;
  if p.status <> 'cotizacion' then perform fail('Este proyecto ya tiene una cotización aprobada o está cerrado'); end if;
  update quotes set status = 'aprobada', approved_at = now(), approved_by_name = trim(p_name), approved_via = p_via where id = q.id;
  update quotes set status = 'rechazada' where project_id = p.id and id <> q.id and status in ('borrador', 'enviada');
  update projects set status = 'contrato' where id = p.id;
  select * into l from leads where id = p.lead_id;
  select * into c from clients where id = l.client_id;
  select * into s from settings;
  v_code := next_code('CT');
  v_snapshot := jsonb_build_object(
    'codigo', v_code, 'fecha', local_today(),
    'empresa', jsonb_build_object('nombre', s.company_name, 'nit', s.tax_id, 'direccion', s.address, 'ciudad', s.city, 'telefono', s.phone, 'correo', s.email),
    'cliente', jsonb_build_object('nombre', c.name, 'documento', c.document, 'telefono', c.phone, 'correo', c.email, 'direccion', coalesce(l.site_address, c.address), 'ciudad', c.city),
    'proyecto', jsonb_build_object('codigo', p.code, 'nombre', p.name, 'tipo', l.furniture_type),
    'cotizacion', jsonb_build_object('codigo', q.code, 'gama', q.tier, 'alcance', q.scope, 'dias_entrega', q.delivery_days,
      'subtotal', q.subtotal, 'iva_porcentaje', q.tax_rate, 'iva', q.tax_amount, 'total', q.total,
      'anticipo_porcentaje', q.deposit_percent, 'anticipo', q.deposit_amount, 'saldo', q.balance_amount),
    'items', (select jsonb_agg(jsonb_build_object('tipo', kind, 'descripcion', description, 'ancho', width_cm, 'alto', height_cm,
      'fondo', depth_cm, 'cantidad', quantity, 'unidad', unit) order by position) from quote_items where quote_id = q.id and kind in ('material', 'herraje')),
    'condiciones', s.contract_terms);
  insert into contracts (code, project_id, quote_id, snapshot, content_hash)
  values (v_code, p.id, q.id, v_snapshot, encode(digest(v_snapshot::text, 'sha256'), 'hex')) returning id into v_contract;
  perform advance_lead(p.lead_id, 'negociacion');
  perform log_activity('quotes', q.id, p.lead_id, 'aprobar', trim(p_name) || ' aprobó la cotización ' || q.code);
  perform emit_event('cotizacion.aprobada', p.lead_id,
    jsonb_build_object('cotizacion', jsonb_build_object('codigo', q.code, 'total', q.total, 'anticipo', q.deposit_amount), 'contrato', jsonb_build_object('codigo', v_code)));
  return v_contract;
end $$;

create function reject_quote(p_quote uuid) returns void language plpgsql security definer set search_path = public as $$
declare q quotes;
begin
  perform require_role('admin', 'comercial');
  update quotes set status = 'rechazada' where id = p_quote and status = 'enviada' returning * into q;
  if not found then perform fail('Solo se puede rechazar una cotización enviada'); end if;
  perform log_activity('quotes', q.id, (select lead_id from projects where id = q.project_id), 'rechazar', 'Marcó como rechazada la cotización ' || q.code);
end $$;

-- ───────────── Módulo 3: OT automática y producción ─────────────
-- Tres condiciones: cotización aprobada, contrato firmado y anticipo validado completo.
create function try_create_work_order(p_project uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare p projects; q quotes; v_paid numeric; w work_orders;
begin
  select * into p from projects where id = p_project for update;
  if p.status <> 'contrato' or exists (select 1 from work_orders where project_id = p.id) then return null; end if;
  select * into q from quotes where project_id = p.id and status = 'aprobada';
  if q.id is null or not exists (select 1 from contracts where quote_id = q.id and status = 'firmado') then return null; end if;
  select coalesce(sum(amount), 0) into v_paid from payments where project_id = p.id and status = 'validado';
  if v_paid < q.deposit_amount then return null; end if;
  insert into work_orders (code, project_id, quote_id, start_date, due_date)
  values (next_code('OT'), p.id, q.id, local_today(), local_today() + q.delivery_days) returning * into w;
  insert into production_stages (work_order_id, stage, updated_by) values (w.id, 'pendiente', (select id from users where id = auth.uid()));
  update projects set status = 'produccion' where id = p.id;
  perform log_activity('work_orders', w.id, p.lead_id, 'crear', 'Se generó la orden de trabajo ' || w.code);
  perform emit_event('ot.creada', p.lead_id, jsonb_build_object('ot', jsonb_build_object('codigo', w.code, 'entrega', w.due_date)));
  return w.id;
end $$;

create function sign_contract(p_contract uuid, p_name text, p_document text, p_signature text, p_ip text, p_user_agent text)
returns void language plpgsql security definer set search_path = public as $$
declare k contracts; v_lead uuid;
begin
  if not is_service() then perform fail('El contrato se firma desde el enlace privado del cliente'); end if;
  if length(trim(coalesce(p_name, ''))) < 3 then perform fail('Escribe el nombre completo de quien firma'); end if;
  if length(trim(coalesce(p_document, ''))) < 5 then perform fail('Escribe el número de documento de quien firma'); end if;
  if p_signature is null or p_signature !~ '^data:image/png;base64,[A-Za-z0-9+/=]+$' or length(p_signature) > 400000 then
    perform fail('La firma no es válida. Bórrala y firma de nuevo'); end if;
  select lead_id into v_lead from projects where id = (select project_id from contracts where id = p_contract) for update;
  select * into k from contracts where id = p_contract for update;
  if k.id is null or k.status <> 'pendiente' then perform fail('Este contrato ya no está pendiente de firma'); end if;
  update contracts set status = 'firmado', signer_name = trim(p_name), signer_document = trim(p_document),
    signature_image = p_signature, signer_ip = p_ip, signer_user_agent = left(p_user_agent, 300), signed_at = now() where id = k.id;
  perform advance_lead(v_lead, 'ganado');
  perform log_activity('contracts', k.id, v_lead, 'firmar', trim(p_name) || ' firmó el contrato ' || k.code);
  perform emit_event('contrato.firmado', v_lead, jsonb_build_object('contrato', jsonb_build_object('codigo', k.code)));
  perform try_create_work_order(k.project_id);
end $$;

create function contracts_guard() returns trigger language plpgsql set search_path = public as $$
begin
  if (new.snapshot, new.content_hash, new.quote_id, new.code) is distinct from (old.snapshot, old.content_hash, old.quote_id, old.code)
     or (old.status = 'firmado' and (new.signer_name, new.signer_document, new.signature_image, new.signed_at)
         is distinct from (old.signer_name, old.signer_document, old.signature_image, old.signed_at)) then
    perform fail('El contenido de un contrato no se puede modificar');
  end if;
  return new;
end $$;
create trigger t_guard before update on contracts for each row execute function contracts_guard();

create function set_production_stage(p_work_order uuid, p_stage production_stage, p_note text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare w work_orders; l leads; v_step int; v_id uuid; v_paid numeric; v_total numeric;
begin
  perform require_role('admin', 'tecnico');
  select * into w from work_orders where id = p_work_order for update;
  if w.id is null then perform fail('No se encontró la orden de trabajo'); end if;
  if (select status from projects where id = w.project_id) = 'cancelado' then perform fail('El proyecto está cancelado'); end if;
  if w.stage = 'entregado' then perform fail('Esta orden ya se entregó'); end if;
  if w.stage = p_stage then return null; end if;
  select x.* into l from leads x join projects p on p.lead_id = x.id where p.id = w.project_id;
  v_step := array_position(enum_range(null::production_stage), p_stage) - array_position(enum_range(null::production_stage), w.stage);
  if v_step > 1 then perform fail('Avanza una etapa a la vez para conservar el historial'); end if;
  if v_step < 0 and length(trim(coalesce(p_note, ''))) < 3 then perform fail('Explica por qué la orden regresa a una etapa anterior'); end if;
  if w.stage = 'pendiente' then
    if jsonb_array_length(l.final_measures) = 0 then perform fail('Registra las medidas definitivas antes de iniciar el corte'); end if;
    if w.responsible_id is null then perform fail('Asigna un responsable de fabricación antes de iniciar el corte'); end if;
  end if;
  update production_stages set finished_at = now() where work_order_id = w.id and finished_at is null;
  insert into production_stages (work_order_id, stage, note, updated_by, finished_at)
  values (w.id, p_stage, nullif(trim(p_note), ''), (select id from users where id = auth.uid()),
    case when p_stage = 'entregado' then now() end) returning id into v_id;
  update work_orders set stage = p_stage, delivered_at = case when p_stage = 'entregado' then now() end where id = w.id;
  if p_stage = 'entregado' then
    update projects set status = 'entregado', delivered_at = now() where id = w.project_id;
  end if;
  perform log_activity('work_orders', w.id, l.id, 'etapa', 'Pasó ' || w.code || ' de ' || label(w.stage) || ' a ' || label(p_stage));
  perform emit_event('ot.etapa', l.id, jsonb_build_object('ot', jsonb_build_object('codigo', w.code, 'etapa', p_stage, 'entrega', w.due_date)));
  return v_id;
end $$;

create function work_orders_after() returns trigger language plpgsql security definer set search_path = public as $$
declare v_lead uuid := (select lead_id from projects where id = new.project_id);
begin
  if new.due_date is distinct from old.due_date then
    perform log_activity('work_orders', new.id, v_lead, 'fecha', 'Cambió la entrega de ' || new.code || ' del ' || to_char(old.due_date, 'DD/MM/YYYY') || ' al ' || to_char(new.due_date, 'DD/MM/YYYY'));
    perform emit_event('ot.fecha', v_lead, jsonb_build_object('ot', jsonb_build_object('codigo', new.code, 'entrega', new.due_date)));
  end if;
  if new.responsible_id is distinct from old.responsible_id then
    perform log_activity('work_orders', new.id, v_lead, 'responsable', 'Asignó ' || new.code || ' a ' || coalesce((select full_name from users where id = new.responsible_id), 'nadie'));
  end if;
  return null;
end $$;
create trigger t_log after update on work_orders for each row execute function work_orders_after();

create function cancel_project(p_project uuid, p_reason text) returns void language plpgsql security definer set search_path = public as $$
declare p projects;
begin
  perform require_role('admin');
  if length(trim(coalesce(p_reason, ''))) < 3 then perform fail('Escribe el motivo de la cancelación'); end if;
  select * into p from projects where id = p_project for update;
  if p.id is null or p.status in ('entregado', 'cancelado') then perform fail('Este proyecto ya está cerrado'); end if;
  update projects set status = 'cancelado', cancel_reason = trim(p_reason) where id = p.id;
  update quotes set status = 'rechazada' where project_id = p.id and status in ('borrador', 'enviada');
  update contracts set status = 'anulado' where project_id = p.id and status = 'pendiente';
  update appointments set status = 'cancelada' where lead_id = p.lead_id and status in ('solicitada', 'programada');
  update leads set stage = 'perdido', lost_reason = trim(p_reason) where id = p.lead_id and stage <> 'ganado';
  perform log_activity('projects', p.id, p.lead_id, 'cancelar', 'Canceló el proyecto ' || p.code || ': ' || trim(p_reason));
end $$;

-- Materiales de la OT sin costos, para el taller.
create function work_order_items(p_work_order uuid)
returns table (kind cost_kind, description text, width_cm numeric, height_cm numeric, depth_cm numeric, quantity numeric, unit unit_kind)
language plpgsql stable security definer set search_path = public as $$
begin
  perform require_role('admin', 'comercial', 'tecnico');
  return query select i.kind, i.description, i.width_cm, i.height_cm, i.depth_cm, i.quantity, i.unit
    from quote_items i join work_orders w on w.quote_id = i.quote_id
    where w.id = p_work_order and i.kind in ('material', 'herraje') order by i.position;
end $$;

-- ───────────── Módulo 4: agenda ─────────────
create function appointments_before() returns trigger language plpgsql security definer set search_path = public as $$
declare s settings; a timestamp; b timestamp;
begin
  select * into s from settings;
  if tg_op = 'UPDATE' then
    if old.status in ('completada', 'cancelada') and new.status <> old.status then perform fail('Esta cita ya está cerrada'); end if;
    if new.status is distinct from old.status then
      if not (old.status, new.status) in (('solicitada', 'programada'), ('solicitada', 'cancelada'), ('programada', 'en_curso'),
        ('programada', 'cancelada'), ('programada', 'incumplida'), ('en_curso', 'completada'), ('incumplida', 'programada'), ('incumplida', 'cancelada'), ('incumplida', 'en_curso')) then
        perform fail('Ese cambio de estado no es válido para la cita');
      end if;
      if new.status = 'en_curso' then new.check_in_at := now(); end if;
      if new.status = 'completada' then new.finished_at := now(); end if;
    end if;
    if new.starts_at is distinct from old.starts_at then new.reminder_at := null; end if;
  elsif new.status not in ('solicitada', 'programada') then
    new.status := 'programada';
  end if;
  if new.status in ('solicitada', 'programada') and (tg_op = 'INSERT' or new.starts_at is distinct from old.starts_at
      or new.ends_at is distinct from old.ends_at or old.status = 'incumplida') then
    a := new.starts_at at time zone s.timezone; b := new.ends_at at time zone s.timezone;
    if new.starts_at < now() - interval '5 minutes' then perform fail('Elige una fecha y hora futuras'); end if;
    if a::date <> b::date or not extract(isodow from a)::int = any (s.work_days)
       or a::time < s.workday_start or b::time > s.workday_end then
      perform fail('La cita está fuera del horario de trabajo');
    end if;
  end if;
  if new.assigned_to is not null and (tg_op = 'INSERT' or new.assigned_to is distinct from old.assigned_to)
     and not exists (select 1 from users where id = new.assigned_to and active and role <> 'contabilidad') then
    perform fail('Elige un responsable activo');
  end if;
  return new;
end $$;
create trigger t_rules before insert or update on appointments for each row execute function appointments_before();

create function appointments_after() returns trigger language plpgsql security definer set search_path = public as $$
declare s settings; v_when text; v_data jsonb;
begin
  select * into s from settings;
  v_when := to_char(new.starts_at at time zone s.timezone, 'DD/MM/YYYY HH24:MI');
  v_data := jsonb_build_object('cita', jsonb_build_object('id', new.id, 'tipo', new.type, 'estado', new.status, 'inicio', new.starts_at,
    'inicio_local', v_when, 'direccion', new.address, 'responsable', (select full_name from users where id = new.assigned_to)));
  if tg_op = 'INSERT' then
    perform log_activity('appointments', new.id, new.lead_id, 'crear',
      case when new.status = 'solicitada' then 'Solicitó ' else 'Programó ' end || label(new.type) || ' para el ' || v_when);
  elsif new.status is distinct from old.status then
    perform log_activity('appointments', new.id, new.lead_id, 'estado', 'La cita de ' || label(new.type) || ' del ' || v_when || ' quedó ' || label(new.status));
  elsif new.starts_at is distinct from old.starts_at then
    perform log_activity('appointments', new.id, new.lead_id, 'reprogramar', 'Reprogramó ' || label(new.type) || ' para el ' || v_when);
  end if;
  if new.status = 'solicitada' and tg_op = 'INSERT' then
    perform emit_event('cita.solicitada', new.lead_id, v_data);
  elsif new.status = 'programada' and (tg_op = 'INSERT' or old.status <> 'programada' or new.starts_at is distinct from old.starts_at) then
    perform emit_event('cita.programada', new.lead_id, v_data);
    if new.type in ('visita', 'medicion') then perform advance_lead(new.lead_id, 'visita'); end if;
  elsif tg_op = 'UPDATE' and new.status = 'cancelada' and old.status = 'programada' then
    perform emit_event('cita.cancelada', new.lead_id, v_data);
  elsif tg_op = 'UPDATE' and new.status = 'incumplida' and old.status <> 'incumplida' then
    perform emit_event('cita.incumplida', new.lead_id, v_data);
  end if;
  return null;
end $$;
create trigger t_log after insert or update on appointments for each row execute function appointments_after();

-- Solo horarios libres: jornada laboral menos citas de la persona. Sin persona, basta con
-- que quede un técnico libre después de descontar las solicitudes sin confirmar.
create function available_slots(p_date date, p_minutes int default 60, p_user uuid default null, p_ignore uuid default null)
returns table (starts_at timestamptz, ends_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare s settings;
begin
  perform require_role('admin', 'comercial', 'tecnico');
  select * into s from settings;
  if p_minutes not between 15 and 720 then perform fail('Duración no válida'); end if;
  if not extract(isodow from p_date)::int = any (s.work_days) then return; end if;
  return query
  select g.a, g.a + make_interval(mins => p_minutes)
  from (select (p_date + s.workday_start + make_interval(mins => 30 * n)) at time zone s.timezone as a
        from generate_series(0, 47) n
        where make_interval(mins => 30 * n + p_minutes) <= s.workday_end - s.workday_start) g
  where g.a > now() and case when p_user is not null then
    not exists (select 1 from appointments x where x.assigned_to = p_user and x.status in ('programada', 'en_curso')
      and x.id is distinct from p_ignore
      and tstzrange(x.starts_at, x.ends_at) && tstzrange(g.a, g.a + make_interval(mins => p_minutes)))
  else
    (select count(*) from users u where u.active and u.role = 'tecnico' and not exists (
      select 1 from appointments x where x.assigned_to = u.id and x.status in ('programada', 'en_curso')
      and tstzrange(x.starts_at, x.ends_at) && tstzrange(g.a, g.a + make_interval(mins => p_minutes))))
    > (select count(*) from appointments x where x.status = 'solicitada' and x.assigned_to is null
      and tstzrange(x.starts_at, x.ends_at) && tstzrange(g.a, g.a + make_interval(mins => p_minutes)))
  end order by g.a;
end $$;

-- ───────────── Módulo 5: pagos y gastos ─────────────
create function payments_before() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.status := 'por_validar'; new.validated_by := null; new.validated_at := null; new.rejection_reason := null;
  if not exists (select 1 from quotes where project_id = new.project_id and status = 'aprobada') then
    perform fail('El proyecto necesita una cotización aprobada para recibir pagos');
  end if;
  if new.paid_on > local_today() then perform fail('La fecha del pago no puede ser futura'); end if;
  return new;
end $$;
create trigger t_rules before insert on payments for each row execute function payments_before();

create function payments_after() returns trigger language plpgsql security definer set search_path = public as $$
declare v_lead uuid := (select lead_id from projects where id = new.project_id);
begin
  if tg_op = 'INSERT' then
    perform log_activity('payments', new.id, v_lead, 'crear', 'Registró un pago de ' || format_cop(new.amount) || ' por validar');
  end if;
  return null;
end $$;
create trigger t_log after insert on payments for each row execute function payments_after();

create function review_payment(p_payment uuid, p_approve boolean, p_reason text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare y payments; v_lead uuid; v_paid numeric; v_total numeric; v_order uuid;
begin
  -- Validar dinero es siempre decisión de una persona con sesión, nunca de n8n ni de la IA.
  if auth.uid() is null or app_role() is null or app_role() not in ('admin', 'contabilidad') then
    raise exception 'No tienes permiso para validar pagos' using errcode = '42501';
  end if;
  select lead_id into v_lead from projects where id = (select project_id from payments where id = p_payment) for update;
  select * into y from payments where id = p_payment for update;
  if y.id is null or y.status <> 'por_validar' then perform fail('Este pago ya fue revisado'); end if;
  if p_approve then
    select total into v_total from quotes where project_id = y.project_id and status = 'aprobada';
    select coalesce(sum(amount), 0) into v_paid from payments where project_id = y.project_id and status = 'validado';
    if v_paid + y.amount > v_total then
      perform fail('El pago supera el saldo pendiente de ' || format_cop(v_total - v_paid));
    end if;
    update payments set status = 'validado', validated_by = auth.uid(), validated_at = now() where id = y.id;
    perform log_activity('payments', y.id, v_lead, 'validar', 'Validó el pago de ' || format_cop(y.amount));
    perform emit_event('pago.validado', v_lead, jsonb_build_object('pago', jsonb_build_object('valor', y.amount, 'tipo', y.kind, 'saldo', v_total - v_paid - y.amount)));
    v_order := try_create_work_order(y.project_id);
  else
    if length(trim(coalesce(p_reason, ''))) < 3 then perform fail('Escribe el motivo del rechazo'); end if;
    update payments set status = 'rechazado', validated_by = auth.uid(), validated_at = now(), rejection_reason = trim(p_reason) where id = y.id;
    perform log_activity('payments', y.id, v_lead, 'rechazar', 'Rechazó el pago de ' || format_cop(y.amount) || ': ' || trim(p_reason));
  end if;
  return v_order;
end $$;

create function expenses_after() returns trigger language plpgsql security definer set search_path = public as $$
declare r expenses := case when tg_op = 'DELETE' then old else new end;
begin
  perform log_activity('expenses', r.id, (select lead_id from projects where id = r.project_id), lower(tg_op),
    case tg_op when 'INSERT' then 'Registró' when 'UPDATE' then 'Modificó' else 'Eliminó' end || ' un gasto de ' || format_cop(r.amount) || ': ' || r.description);
  return null;
end $$;
create trigger t_log after insert or update or delete on expenses for each row execute function expenses_after();

-- ───────────── Vistas: una sola fuente para tableros y reportes ─────────────
create view project_overview with (security_invoker = true) as
select p.id, p.code, p.name, p.status, p.created_at, p.delivered_at, p.lead_id,
  l.furniture_type, l.assigned_to, c.id as client_id, c.name as client_name, c.phone as client_phone,
  w.id as work_order_id, w.code as work_order_code, w.stage, w.responsible_id, w.start_date, w.due_date,
  case when p.status = 'produccion' then w.stage::text else p.status::text end as board_column,
  case
    when p.status <> 'produccion' then null
    when w.due_date < local_today() then 'rojo'
    when w.due_date <= local_today() + (select warning_days from settings) then 'amarillo'
    else 'verde' end as traffic_light
from projects p join leads l on l.id = p.lead_id join clients c on c.id = l.client_id
left join work_orders w on w.project_id = p.id;

create view project_finance with (security_invoker = true) as
select p.id, p.code, p.name, p.status, c.name as client_name, c.phone as client_phone, q.approved_at,
  k.signed_at,
  q.total as sold_total, q.subtotal as sold_subtotal, q.deposit_amount, q.cost_total as estimated_cost, q.estimated_profit,
  y.collected, y.deposits, y.in_review, q.total - y.collected as receivable,
  e.material as real_material, e.hardware as real_hardware, e.labor as real_labor, e.transport as real_transport, e.other as real_other,
  e.total as real_cost, q.subtotal - e.total as real_profit,
  case when q.subtotal > 0 then round((q.subtotal - e.total) / q.subtotal * 100, 1) end as real_margin
from projects p
join leads l on l.id = p.lead_id join clients c on c.id = l.client_id
join quotes q on q.project_id = p.id and q.status = 'aprobada'
left join contracts k on k.quote_id = q.id
cross join lateral (select
  coalesce(sum(amount) filter (where status = 'validado'), 0) as collected,
  coalesce(sum(amount) filter (where status = 'validado' and kind = 'anticipo'), 0) as deposits,
  coalesce(sum(amount) filter (where status = 'por_validar'), 0) as in_review
  from payments where project_id = p.id) y
cross join lateral (select
  coalesce(sum(amount) filter (where category = 'material'), 0) as material,
  coalesce(sum(amount) filter (where category = 'herraje'), 0) as hardware,
  coalesce(sum(amount) filter (where category = 'mano_obra'), 0) as labor,
  coalesce(sum(amount) filter (where category = 'transporte'), 0) as transport,
  coalesce(sum(amount) filter (where category = 'otro'), 0) as other,
  coalesce(sum(amount), 0) as total
  from expenses where project_id = p.id) e
where has_role('admin', 'contabilidad') and p.status <> 'cancelado';

-- ───────────── Formulario público y agente de WhatsApp ─────────────
create function register_prospect(p jsonb, p_ip_hash text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_client uuid; v_lead leads; v_phone text := normalize_phone(p ->> 'phone');
begin
  if not is_service() then raise exception 'No autorizado' using errcode = '42501'; end if;
  if p_ip_hash is not null then
    delete from web_requests where created_at < now() - interval '1 day';
    if (select count(*) from web_requests where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 5 then
      perform fail('Recibimos varias solicitudes desde tu conexión. Intenta de nuevo en una hora');
    end if;
    insert into web_requests (ip_hash) values (p_ip_hash);
  end if;
  -- Si el teléfono ya existe se reutiliza el cliente y no se tocan sus datos.
  insert into clients (name, phone, email, city) values (p ->> 'name', v_phone, p ->> 'email', p ->> 'city')
    on conflict (phone) do nothing;
  select id into v_client from clients where phone = v_phone;
  insert into leads (code, client_id, furniture_type, description, source, initial_measures)
  values ('', v_client, (p ->> 'furniture_type')::furniture_type, coalesce(p ->> 'description', ''), p ->> 'source', coalesce(p -> 'initial_measures', '[]'))
  returning * into v_lead;
  return jsonb_build_object('id', v_lead.id, 'codigo', v_lead.code);
end $$;

create function regenerate_portal(p_client uuid) returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  perform require_role('admin', 'comercial');
  update client_portals set token = encode(gen_random_bytes(24), 'hex'), last_seen_at = null where client_id = p_client;
end $$;

-- ───────────── Tareas automáticas ─────────────
create function run_jobs() returns jsonb language plpgsql security definer set search_path = public as $$
declare s settings; r record; v_missed int := 0; v_expired int := 0; v_rem int := 0; v_today date := local_today();
begin
  if not is_service() then raise exception 'No autorizado' using errcode = '42501'; end if;
  select * into s from settings;
  update appointments set status = 'incumplida' where status = 'programada' and ends_at < now();
  get diagnostics v_missed = row_count;
  update quotes set status = 'vencida' where status = 'enviada' and valid_until < v_today;
  get diagnostics v_expired = row_count;
  for r in select a.*, u.full_name, u.phone as user_phone from appointments a left join users u on u.id = a.assigned_to
    where a.status = 'programada' and a.reminder_at is null and a.starts_at between now() and now() + make_interval(hours => s.reminder_hours) loop
    perform emit_event('cita.recordatorio', r.lead_id, jsonb_build_object('cita', jsonb_build_object('id', r.id, 'tipo', r.type, 'inicio', r.starts_at,
      'inicio_local', to_char(r.starts_at at time zone s.timezone, 'DD/MM/YYYY HH24:MI'), 'direccion', r.address, 'responsable', r.full_name, 'telefono_responsable', r.user_phone)));
    update appointments set reminder_at = now() where id = r.id;
    v_rem := v_rem + 1;
  end loop;
  for r in select q.*, p.lead_id from quotes q join projects p on p.id = q.project_id where q.status = 'enviada' and q.sent_at < now() - interval '3 days' loop
    perform emit_event('cotizacion.pendiente', r.lead_id, jsonb_build_object('cotizacion', jsonb_build_object('codigo', r.code, 'total', r.total, 'vence', r.valid_until)), 'cotizacion.pendiente:' || r.id);
  end loop;
  for r in select w.*, p.lead_id from work_orders w join projects p on p.id = w.project_id where p.status = 'produccion' and w.due_date < v_today loop
    perform emit_event('ot.atrasada', r.lead_id, jsonb_build_object('ot', jsonb_build_object('codigo', r.code, 'etapa', r.stage, 'entrega', r.due_date, 'dias', v_today - r.due_date)), 'ot.atrasada:' || r.id || ':' || v_today);
  end loop;
  -- Saldo: se recuerda una vez por semana desde que el mueble está listo para instalar.
  for r in select p.id, p.lead_id, f.receivable from projects p join work_orders w on w.project_id = p.id join project_finance f on f.id = p.id
    where w.stage in ('listo_instalacion', 'instalacion', 'entregado') and f.receivable > 0 loop
    perform emit_event('saldo.recordatorio', r.lead_id, jsonb_build_object('saldo', r.receivable), 'saldo:' || r.id || ':' || to_char(v_today, 'IYYY-IW'));
  end loop;
  delete from outbox_events where delivered_at < now() - interval '90 days' and dedupe_key is null;
  return jsonb_build_object('citas_incumplidas', v_missed, 'cotizaciones_vencidas', v_expired, 'recordatorios', v_rem);
end $$;

-- Toma un lote sin que dos procesos envíen el mismo evento a la vez.
create function claim_events(p_limit int default 20) returns setof outbox_events language sql security definer set search_path = public as $$
  update outbox_events set attempts = attempts + 1, next_attempt_at = now() + make_interval(mins => least(power(2, attempts)::int, 360))
  where id in (select id from outbox_events where delivered_at is null and next_attempt_at <= now() and attempts < 12
    order by created_at limit p_limit for update skip locked)
  returning *
$$;
