-- Número del botón de WhatsApp del sitio, editable desde Configuración.
alter table settings add column whatsapp text not null default '';

-- Límite de mensajes del chat del sitio: cada uno puede consumir IA.
create function chat_allowed(p_ip_hash text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not is_service() then raise exception 'No autorizado' using errcode = '42501'; end if;
  delete from web_requests where created_at < now() - interval '1 day';
  if (select count(*) from web_requests where ip_hash = 'chat:' || p_ip_hash and created_at > now() - interval '1 hour') >= 40 then return false; end if;
  insert into web_requests (ip_hash) values ('chat:' || p_ip_hash);
  return true;
end $$;
revoke all on function chat_allowed(text) from public, anon, authenticated;
grant execute on function chat_allowed(text) to service_role;
