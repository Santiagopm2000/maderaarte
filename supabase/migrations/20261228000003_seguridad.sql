-- Mader Arte: permisos y Row Level Security. Sin política que lo permita, nadie ve ni cambia nada.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
grant usage on schema public to authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

grant execute on function app_role(), is_service(), has_role(user_role[]), require_role(user_role[]), fail(text), local_today(),
  normalize_phone(text), format_cop(numeric),
  save_final_measures(uuid, jsonb), save_quote(uuid, uuid, jsonb), duplicate_quote(uuid), send_quote(uuid),
  approve_quote(uuid, text, text), reject_quote(uuid), set_production_stage(uuid, production_stage, text),
  cancel_project(uuid, text), work_order_items(uuid), available_slots(date, int, uuid, uuid),
  review_payment(uuid, boolean, text), regenerate_portal(uuid) to authenticated;

-- Equipo y configuración
grant select on users, settings to authenticated;
grant update (full_name, phone, role, active) on users to authenticated;
grant update on settings to authenticated;
create policy ver on users for select to authenticated using ((select app_role()) is not null);
create policy editar on users for update to authenticated using ((select app_role()) = 'admin') with check ((select app_role()) = 'admin');
create policy ver on settings for select to authenticated using ((select app_role()) is not null);
create policy editar on settings for update to authenticated using ((select app_role()) = 'admin') with check ((select app_role()) = 'admin');

-- Clientes y oportunidades
grant select, insert on clients, leads to authenticated;
grant update (name, document, phone, email, address, city, notes) on clients to authenticated;
grant update (furniture_type, description, stage, source, initial_measures, site_address, assigned_to, lost_reason) on leads to authenticated;
create policy ver on clients for select to authenticated using ((select app_role()) is not null);
create policy crear on clients for insert to authenticated with check ((select app_role()) in ('admin', 'comercial'));
create policy editar on clients for update to authenticated using ((select app_role()) in ('admin', 'comercial'));
create policy ver on leads for select to authenticated using ((select app_role()) is not null);
create policy crear on leads for insert to authenticated with check ((select app_role()) in ('admin', 'comercial'));
create policy editar on leads for update to authenticated using ((select app_role()) in ('admin', 'comercial'));
grant select on client_portals to authenticated;
create policy ver on client_portals for select to authenticated using ((select app_role()) in ('admin', 'comercial'));

-- Proyectos: los crean y cambian las funciones del negocio
grant select on projects to authenticated;
grant update (name) on projects to authenticated;
create policy ver on projects for select to authenticated using ((select app_role()) is not null);
create policy editar on projects for update to authenticated using ((select app_role()) in ('admin', 'comercial'));

-- Catálogo, cotizaciones y contratos: tienen costos, el técnico no los ve
grant select, insert, update on materials to authenticated;
create policy ver on materials for select to authenticated using ((select app_role()) in ('admin', 'comercial', 'contabilidad'));
create policy crear on materials for insert to authenticated with check ((select app_role()) = 'admin');
create policy editar on materials for update to authenticated using ((select app_role()) = 'admin');
grant select, delete on quotes to authenticated;
grant select on quote_items, contracts to authenticated;
create policy ver on quotes for select to authenticated using ((select app_role()) in ('admin', 'comercial', 'contabilidad'));
create policy borrar on quotes for delete to authenticated using ((select app_role()) in ('admin', 'comercial'));
create policy ver on quote_items for select to authenticated using ((select app_role()) in ('admin', 'comercial', 'contabilidad'));
create policy ver on contracts for select to authenticated using ((select app_role()) in ('admin', 'comercial', 'contabilidad'));

-- Producción
grant select on work_orders, production_stages to authenticated;
grant update (responsible_id, start_date, due_date, notes) on work_orders to authenticated;
create policy ver on work_orders for select to authenticated using ((select app_role()) is not null);
create policy editar on work_orders for update to authenticated using ((select app_role()) = 'admin');
create policy ver on production_stages for select to authenticated using ((select app_role()) in ('admin', 'comercial', 'tecnico'));

-- Agenda
grant select, insert on appointments to authenticated;
grant update (status, assigned_to, starts_at, ends_at, address, notes, result_note) on appointments to authenticated;
create policy ver on appointments for select to authenticated using ((select app_role()) in ('admin', 'comercial', 'tecnico'));
create policy crear on appointments for insert to authenticated with check ((select app_role()) in ('admin', 'comercial', 'tecnico'));
create policy editar on appointments for update to authenticated using ((select app_role()) in ('admin', 'comercial', 'tecnico'));

-- Finanzas
grant select, insert on payments to authenticated;
grant select, insert, delete on expenses to authenticated;
create policy ver on payments for select to authenticated using ((select app_role()) in ('admin', 'contabilidad'));
create policy crear on payments for insert to authenticated with check ((select app_role()) in ('admin', 'contabilidad'));
create policy ver on expenses for select to authenticated using ((select app_role()) in ('admin', 'contabilidad'));
create policy crear on expenses for insert to authenticated with check ((select app_role()) in ('admin', 'contabilidad'));
create policy borrar on expenses for delete to authenticated using ((select app_role()) in ('admin', 'contabilidad'));

-- Archivos: los comprobantes son de finanzas; el resto, de ventas y taller
grant select, insert, delete on documents to authenticated;
grant update (visible_to_client) on documents to authenticated;
create function can_use_document(k document_kind) returns boolean language sql stable set search_path = public as $$
  select case when k = 'comprobante' then app_role() in ('admin', 'contabilidad') else app_role() in ('admin', 'comercial', 'tecnico') end
$$;
grant execute on function can_use_document(document_kind) to authenticated;
create policy ver on documents for select to authenticated using (can_use_document(kind));
create policy crear on documents for insert to authenticated with check (can_use_document(kind));
create policy editar on documents for update to authenticated using (can_use_document(kind));
create policy borrar on documents for delete to authenticated using (kind <> 'comprobante' and can_use_document(kind) and ((select app_role()) = 'admin' or created_by = auth.uid()));

-- Registro de actividades: solo lectura. El técnico no ve movimientos de dinero.
grant select on activity_logs to authenticated;
create policy ver on activity_logs for select to authenticated using (
  case (select app_role())
    when 'admin' then true
    when 'comercial' then entity not in ('payments', 'expenses')
    when 'contabilidad' then entity in ('quotes', 'contracts', 'payments', 'expenses', 'projects', 'work_orders')
    when 'tecnico' then entity in ('leads', 'appointments', 'work_orders', 'projects')
    else false end);
grant select on outbox_events to authenticated;
create policy ver on outbox_events for select to authenticated using ((select app_role()) = 'admin');

grant select on project_overview, project_finance to authenticated;

-- Almacenamiento privado. La primera carpeta de la ruta es el tipo de documento.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('archivos', 'archivos', false, 15728640, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/webm'])
on conflict (id) do nothing;
create function storage_kind(path text) returns document_kind language sql stable set search_path = public as $$
  select case when split_part(path, '/', 1) = any (enum_range(null::document_kind)::text[]) then split_part(path, '/', 1)::document_kind end
$$;
grant execute on function storage_kind(text) to authenticated, service_role;
create policy "archivos ver" on storage.objects for select to authenticated using (bucket_id = 'archivos' and public.can_use_document(public.storage_kind(name)));
create policy "archivos crear" on storage.objects for insert to authenticated with check (bucket_id = 'archivos' and public.can_use_document(public.storage_kind(name)));
create policy "archivos borrar" on storage.objects for delete to authenticated using (bucket_id = 'archivos' and public.can_use_document(public.storage_kind(name))
  and (public.app_role() = 'admin' or owner_id = auth.uid()::text));

-- Citas incumplidas, cotizaciones vencidas y recordatorios cada 10 minutos, sin depender de n8n.
do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('maderarte-tareas', '*/10 * * * *', 'select public.run_jobs()');
exception when others then
  raise notice 'pg_cron no está disponible: programa POST /api/v1/tareas desde n8n (%).', sqlerrm;
end $$;
