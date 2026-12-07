-- Fase 64 · A Pagos se manda una sola vez
--
-- LO QUE PIDIÓ. «El botón de ENVIAR A PAGOS no se bloquea. Si doy click en
-- enviar un consumo a Pagos y luego por error vuelvo a dar click, me lo
-- vuelve a enviar. Esto no debería suceder a menos que se revierta la
-- notificación. También pasa en liquidaciones. Revisa todos los orígenes.»
--
-- LO QUE ENCONTRÉ, Y NO ES HIPOTÉTICO. En producción, hoy:
--
--   consumo_tc  835ace9f…  CUATRO avisos del mismo consumo
--   consumo_tc  4c90f561…  dos
--   consumo_tc  f2908e07…  dos
--   liquidacion 2c5af225…  dos, y UNO DE ELLOS YA ERA SP-2026-0011
--
-- Ninguno llegó a pagarse dos veces porque se revirtieron a tiempo. El
-- agujero, no el daño, es lo que hay que cerrar.
--
-- LOS CINCO ORÍGENES, Y CÓMO ESTABAN:
--
--   liquidacion            UI bloqueada  ✓   (la única)
--   consumo_tc             sin guarda    ✗
--   combustible            sin guarda    ✗
--   combustible_vehiculos  sin guarda    ✗   (`comb_enviar_a_pagos`)
--   avn_liquidacion        sin guarda    ✗   (`avn_liquidacion_enviar_a_pagos`)
--
-- Las dos funciones de la base validan el ESTADO del documento --que el
-- control esté cerrado, que la liquidación esté revisada-- pero ninguna
-- mira la bandeja antes de insertar.
--
-- POR QUÉ LA GUARDA VA AQUÍ Y NO SOLO EN EL BOTÓN. Un botón deshabilitado
-- es una cortesía: no sobrevive a un doble click rápido, a dos pestañas
-- abiertas, ni al próximo origen que alguien agregue y olvide proteger.
-- Son cinco caminos distintos hacia la misma tabla; la regla vive donde
-- todos pasan. El botón también se bloquea --eso va en la aplicación-- pero
-- para que ella lo VEA, no para que sea verdad.
--
-- CUÁNDO SÍ SE PUEDE VOLVER A MANDAR. Cuando el aviso anterior fue
-- revertido: queda `procesado` pero SIN pago, y eso no estorba. Es
-- exactamente lo que ella pide --«a menos que se revierta la
-- notificación»-- y es la misma distinción que la bandeja ya hacía.

-- ══════════════════════════════════════════════════════════════════════
-- 1 · El candado duro: un solo aviso pendiente por documento
-- ══════════════════════════════════════════════════════════════════════
-- Un índice, no un disparador: es lo único que aguanta dos clicks a la vez.
-- Un disparador lee, decide y escribe, y entre lo uno y lo otro cabe el
-- segundo click.

create unique index if not exists pagos_notificaciones_un_pendiente_por_doc
  on public.pagos_notificaciones (origen_tipo, origen_id)
  where not procesado;

comment on index public.pagos_notificaciones_un_pendiente_por_doc is
  'Un documento no puede tener dos avisos esperando en la bandeja a la vez. '
  'Los revertidos quedan «procesado» y no cuentan, que es lo que permite '
  'volver a mandarlo a proposito.';

-- ══════════════════════════════════════════════════════════════════════
-- 2 · El que habla claro, y el que cubre «ya es una SP»
-- ══════════════════════════════════════════════════════════════════════
-- El índice protege; este disparador EXPLICA, y además cubre el caso que el
-- índice no ve: el documento cuyo aviso ya se convirtió en solicitud de
-- pago. Ese aviso está `procesado`, así que para el índice no existe.
--
-- SECURITY DEFINER a propósito: quien manda un reporte de combustible solo
-- puede leer los avisos de combustible, y la guarda tiene que ver la tabla
-- entera o deja de guardar. No abre ninguna puerta: lo único que devuelve
-- es un error sobre un documento que esa persona ya tiene en la mano.

create or replace function public.pagos_notificacion_sin_duplicar()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_serial text;
  v_pendiente boolean;
begin
  select p.serial, (not n.procesado)
    into v_serial, v_pendiente
    from public.pagos_notificaciones n
    left join public.pagos p on p.id = n.pago_id and p.deleted_at is null
   where n.origen_tipo = new.origen_tipo
     and n.origen_id   = new.origen_id
     and n.id is distinct from new.id
     -- Vivo = esperando en la bandeja, o ya convertido en una SP que existe.
     -- Un aviso revertido --procesado y sin pago-- no cuenta.
     and (not n.procesado or p.id is not null)
   order by (not n.procesado) desc
   limit 1;

  if not found then
    return new;
  end if;

  if v_pendiente then
    raise exception
      'Esto ya está en la bandeja de Pagos esperando su solicitud. Si lo '
      'quieres mandar de nuevo, primero usa «Revertir» en la bandeja.';
  else
    raise exception
      'Esto ya viajó en la solicitud de pago %. No se manda dos veces.',
      coalesce(v_serial, '(sin correlativo)');
  end if;
end $$;

comment on function public.pagos_notificacion_sin_duplicar() is
  'Impide mandar a Pagos un documento que ya esta en la bandeja o que ya se '
  'convirtio en solicitud. Lo revertido si se puede volver a mandar.';

drop trigger if exists pagos_notificacion_sin_duplicar on public.pagos_notificaciones;
create trigger pagos_notificacion_sin_duplicar
  before insert on public.pagos_notificaciones
  for each row execute function public.pagos_notificacion_sin_duplicar();

-- ══════════════════════════════════════════════════════════════════════
-- Comprobación
-- ══════════════════════════════════════════════════════════════════════
-- No basta con que el candado exista: tiene que SALTAR. Se prueba contra un
-- documento real, de los dos lados --pendiente y ya-en-SP-- y se comprueba
-- que lo revertido sigue pudiendo mandarse, que es la salida que ella pidio.

do $$
declare
  v_mal text := '';
  v_rep text := '';
  v_n   int;
  v_doc uuid;
  v_sp  uuid;
begin
  -- Nadie con dos avisos pendientes del mismo documento: si los hubiera, el
  -- indice no se habria creado y esto lo diria.
  select count(*) into v_n from (
    select 1 from public.pagos_notificaciones
     where not procesado group by origen_tipo, origen_id having count(*) > 1) z;
  if v_n > 0 then
    v_mal := v_mal || format('%s documentos con dos avisos pendientes; ', v_n);
  end if;

  if not exists (select 1 from pg_class where relname='pagos_notificaciones_un_pendiente_por_doc') then
    v_mal := v_mal || 'no se creo el indice; ';
  end if;
  if not exists (
    select 1 from pg_trigger t join pg_class c on c.oid=t.tgrelid
     where c.relname='pagos_notificaciones' and t.tgname='pagos_notificacion_sin_duplicar'
       and not t.tgisinternal) then
    v_mal := v_mal || 'no se creo el disparador; ';
  end if;

  -- ── Caso 1: ya esta PENDIENTE en la bandeja ────────────────────────
  select origen_id into v_doc from public.pagos_notificaciones
   where origen_tipo = 'consumo_tc' and not procesado limit 1;
  if v_doc is not null then
    begin
      insert into public.pagos_notificaciones (origen_tipo, origen_id, resumen)
      values ('consumo_tc', v_doc, 'PRUEBA duplicado pendiente');
      v_mal := v_mal || 'EL CANDADO NO SALTO con un aviso pendiente; ';
    exception when others then
      v_rep := v_rep || 'rechaza duplicar lo pendiente; ';
    end;
  else
    v_rep := v_rep || 'sin aviso pendiente para medir el caso 1; ';
  end if;

  -- ── Caso 2: el aviso ya se volvio una SP ───────────────────────────
  select n.origen_id, n.pago_id into v_doc, v_sp
    from public.pagos_notificaciones n
    join public.pagos p on p.id = n.pago_id and p.deleted_at is null
   where n.procesado limit 1;
  if v_doc is not null then
    begin
      insert into public.pagos_notificaciones (origen_tipo, origen_id, resumen)
      select n.origen_tipo, v_doc, 'PRUEBA duplicado con SP'
        from public.pagos_notificaciones n where n.origen_id = v_doc limit 1;
      v_mal := v_mal || 'EL CANDADO NO SALTO con un documento ya en una SP; ';
    exception when others then
      v_rep := v_rep || 'rechaza duplicar lo que ya es SP; ';
    end;
  else
    v_rep := v_rep || 'sin aviso con SP para medir el caso 2; ';
  end if;

  -- ── Caso 3: LO REVERTIDO SI SE PUEDE VOLVER A MANDAR ───────────────
  -- Esta es la salida que ella pidio, y una guarda que la cierre seria peor
  -- que no tener guarda: dejaria documentos inservibles para siempre.
  select n.origen_id into v_doc
    from public.pagos_notificaciones n
    left join public.pagos p on p.id = n.pago_id and p.deleted_at is null
   where n.procesado and p.id is null
     and not exists (
       select 1 from public.pagos_notificaciones o
       left join public.pagos q on q.id = o.pago_id and q.deleted_at is null
        where o.origen_id = n.origen_id and (not o.procesado or q.id is not null))
   limit 1;
  if v_doc is not null then
    begin
      insert into public.pagos_notificaciones (origen_tipo, origen_id, resumen)
      select n.origen_tipo, v_doc, 'PRUEBA reenvio permitido'
        from public.pagos_notificaciones n where n.origen_id = v_doc limit 1;
      v_rep := v_rep || 'lo revertido si se puede reenviar; ';
      delete from public.pagos_notificaciones
       where origen_id = v_doc and resumen = 'PRUEBA reenvio permitido';
    exception when others then
      v_mal := v_mal || format('EL CANDADO BLOQUEO UN REENVIO LEGITIMO: %s; ', sqlerrm);
    end;
  else
    v_rep := v_rep || 'sin aviso revertido para medir el caso 3; ';
  end if;

  select count(*) into v_n from public.pagos_notificaciones where not procesado;
  v_rep := v_rep || format('avisos pendientes ahora: %s', v_n);

  if v_mal <> '' then
    raise exception 'NO QUEDO BIEN: % || %', v_mal, v_rep;
  end if;
  raise notice 'OK || %', v_rep;
end $$;

NOTIFY pgrst, 'reload schema';
