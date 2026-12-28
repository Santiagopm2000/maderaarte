-- Un aviso con más de dos días ya no se envía. Evita que, al conectar n8n por primera vez
-- o después de una caída larga, los clientes reciban de golpe mensajes viejos.
create or replace function claim_events(p_limit int default 20) returns setof outbox_events language sql security definer set search_path = public as $$
  update outbox_events set attempts = attempts + 1, next_attempt_at = now() + make_interval(mins => least(power(2, attempts)::int, 360))
  where id in (select id from outbox_events where delivered_at is null and next_attempt_at <= now() and attempts < 12
      and created_at > now() - interval '2 days'
    order by created_at limit p_limit for update skip locked)
  returning *;
$$;

-- Dos personas que agendan a la vez al mismo responsable pasan por turnos. La restricción
-- appointments_sin_cruces ya impedía el cruce, pero la segunda podía recibir un bloqueo de la base.
create function appointments_turn() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('agenda:' || new.assigned_to, 0));
  return new;
end $$;
revoke all on function appointments_turn() from public, anon, authenticated;
create trigger t_turno before insert or update on appointments for each row
  when (new.assigned_to is not null and new.status = 'programada') execute function appointments_turn();
