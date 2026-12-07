-- Fase 63 · Una solicitud cubre varios consumos
--
-- LO QUE PIDIÓ. «Estoy haciendo la SP de 2 consumos de TC Corp. En ENLACE
-- OPCIONAL A CONSUMO DE TC solo me permite seleccionar 1 consumo, debería
-- poder seleccionarse varios.»
--
-- LO QUE HABÍA. `pagos.consumo_id`: UN consumo por solicitud. Esa columna
-- tiene un solo lector en toda la aplicación --la lista de Consumos TC, que
-- la usa para marcar «saldado por SP-xxxx»-- y ningún lector en la base.
-- Hoy hay 3 solicitudes que la usan.
--
-- Y HABÍA UN SEGUNDO DAÑO, PEOR, QUE ELLA VIO EN LA CAPTURA. Al elegir un
-- consumo el formulario SOBRESCRIBÍA el monto con el de ese consumo. Su
-- solicitud cubría VCH-0027 y VCH-0028; al enlazar VCH-0028 el monto pasó a
-- ser el de VCH-0028 solo. El enlace «opcional» le estaba cambiando la cifra
-- que se iba a pagar, en silencio.
--
-- POR QUÉ UNA TABLA Y NO UNA COLUMNA MÁS. «Qué consumos cubre esta
-- solicitud» es una relación de muchos a muchos y merece decirse así. Meter
-- un segundo `consumo_id_2` es apostar a que nunca serán tres.
--
-- LA RELACIÓN CON LA BANDEJA. `pagos_notificaciones` ya ata N avisos a una
-- solicitud, y para un aviso de Consumos TC su `origen_id` ES el consumo. O
-- sea: para las solicitudes nacidas de la bandeja, el vínculo ya existía y
-- nadie lo leía. Esta tabla se rellena de las dos fuentes --la bandeja y la
-- selección a mano-- y pasa a ser EL lugar donde se pregunta qué cubre una
-- solicitud. `pagos_notificaciones` sigue siendo lo que siempre fue: el
-- rastro de qué aviso se atendió, no el inventario de lo que se pagó.

create table if not exists public.pagos_consumos (
  pago_id    uuid not null references public.pagos(id)       on delete cascade,
  consumo_id uuid not null references public.tc_consumos(id) on delete cascade,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  primary key (pago_id, consumo_id)
);

comment on table public.pagos_consumos is
  'Qué consumos de tarjeta cubre cada solicitud de pago. Reemplaza a '
  '«pagos.consumo_id», que solo admitía uno.';

create index if not exists pagos_consumos_consumo_idx
  on public.pagos_consumos(consumo_id);

comment on column public.pagos.consumo_id is
  'OBSOLETA desde la fase 63: una solicitud puede cubrir varios consumos y '
  'eso vive en «pagos_consumos». Se conserva por historia; no se lee ni se '
  'escribe desde la aplicación.';

-- ══════════════════════════════════════════════════════════════════════
-- RLS · igual que `pagos`, que es de quien cuelga
-- ══════════════════════════════════════════════════════════════════════
-- Invariante 3: ninguna tabla de `public` sin RLS. Quien puede tocar una
-- solicitud puede decir qué cubre; nadie más. El firmante no entra: la hoja
-- que él recibe arma su detalle con los avisos congelados, no con esto.

alter table public.pagos_consumos enable row level security;

drop policy if exists pagos_consumos_read   on public.pagos_consumos;
drop policy if exists pagos_consumos_modify on public.pagos_consumos;

create policy pagos_consumos_read on public.pagos_consumos
  for select using (auth_rol() = any (array['admin'::app_rol, 'asistente'::app_rol]));

create policy pagos_consumos_modify on public.pagos_consumos
  for all
  using      (auth_rol() = any (array['admin'::app_rol, 'asistente'::app_rol]))
  with check (auth_rol() = any (array['admin'::app_rol, 'asistente'::app_rol]));

-- ══════════════════════════════════════════════════════════════════════
-- Traer lo que ya existía, de las dos fuentes
-- ══════════════════════════════════════════════════════════════════════
-- Nada se pierde al cambiar de mecanismo. Y lo de la bandeja entra por
-- primera vez: ese vínculo existía desde siempre y nunca se leyó, así que
-- hay consumos pagados que la lista de Consumos TC nunca marcó.

insert into public.pagos_consumos (pago_id, consumo_id)
select p.id, p.consumo_id
  from public.pagos p
 where p.deleted_at is null and p.consumo_id is not null
on conflict do nothing;

insert into public.pagos_consumos (pago_id, consumo_id)
select n.pago_id, n.origen_id
  from public.pagos_notificaciones n
  join public.pagos p on p.id = n.pago_id and p.deleted_at is null
  join public.tc_consumos c on c.id = n.origen_id
 where n.origen_tipo = 'consumo_tc' and n.pago_id is not null
on conflict do nothing;

-- ══════════════════════════════════════════════════════════════════════
-- Comprobación
-- ══════════════════════════════════════════════════════════════════════

do $$
declare
  v_mal text := '';
  v_rep text := '';
  v_n   int;
begin
  if not exists (select 1 from information_schema.tables
                  where table_schema='public' and table_name='pagos_consumos') then
    raise exception 'NO QUEDO BIEN: no se creo la tabla';
  end if;

  -- Invariante 3, medida y no supuesta.
  if not (select relrowsecurity from pg_class
           where oid = 'public.pagos_consumos'::regclass) then
    v_mal := v_mal || 'pagos_consumos sin RLS; ';
  end if;
  select count(*) into v_n from pg_policies
   where schemaname='public' and tablename='pagos_consumos';
  if v_n < 2 then
    v_mal := v_mal || format('solo %s politicas; ', v_n);
  end if;

  -- Ni un enlace viejo perdido en el camino.
  select count(*) into v_n
    from public.pagos p
   where p.deleted_at is null and p.consumo_id is not null
     and not exists (select 1 from public.pagos_consumos x
                      where x.pago_id = p.id and x.consumo_id = p.consumo_id);
  if v_n > 0 then
    v_mal := v_mal || format('%s enlaces de consumo_id no migraron; ', v_n);
  end if;

  -- Ni un aviso de Consumos TC ya atendido que se quede fuera.
  select count(*) into v_n
    from public.pagos_notificaciones n
    join public.pagos p on p.id = n.pago_id and p.deleted_at is null
    join public.tc_consumos c on c.id = n.origen_id
   where n.origen_tipo = 'consumo_tc' and n.pago_id is not null
     and not exists (select 1 from public.pagos_consumos x
                      where x.pago_id = n.pago_id and x.consumo_id = n.origen_id);
  if v_n > 0 then
    v_mal := v_mal || format('%s avisos de consumo no migraron; ', v_n);
  end if;

  -- La clave primaria tiene que impedir el duplicado. Se prueba, no se supone.
  begin
    insert into public.pagos_consumos (pago_id, consumo_id)
    select pago_id, consumo_id from public.pagos_consumos limit 1;
    if found then
      v_mal := v_mal || 'SE PUDO DUPLICAR UN ENLACE; ';
    end if;
  exception when unique_violation then
    v_rep := v_rep || 'el duplicado se rechaza; ';
  end;

  select count(*) into v_n from public.pagos_consumos;
  v_rep := v_rep || format('enlaces migrados: %s', v_n);

  if v_mal <> '' then
    raise exception 'NO QUEDO BIEN: % || %', v_mal, v_rep;
  end if;
  raise notice 'OK || %', v_rep;
end $$;

NOTIFY pgrst, 'reload schema';
