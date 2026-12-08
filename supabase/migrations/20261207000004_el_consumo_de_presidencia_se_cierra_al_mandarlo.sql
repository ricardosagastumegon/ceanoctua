-- Fase 66 · 2026-12-07 · El consumo de presidencia se cierra al mandarlo
--
-- LO QUE PIDIÓ. «Necesito un botón de PAGADO en cada uno de los consumos de
-- TC PRES. Cuando se hacen consumos en las TC de Presidencia, al finalizar el
-- consumo se reportan a la asistente 1 de Presidencia y ella se encarga de
-- pagarlos; esos procesos los maneja exclusivamente ella y de forma
-- confidencial, por ende NUNCA tengo comprobante de pago porque paga el total
-- de sus tarjetas. Este botón hoy te lo pido como PAGADO, pero creo que debe
-- ser ENVIAR A SECRETARÍA 1, y al ejecutarlo debe darse por cerrado el
-- consumo. Secretaría 1 es Zonia Orellana, a quien quiero crearle un usuario
-- como se lo hemos creado a Victor.»
--
-- Y SE CORRIGIÓ SOLA, CON RAZÓN. El acto que ella ejecuta es MANDAR, no
-- pagar: nunca ve el pago. Un botón que dijera «Pagado» haría que el sistema
-- afirmara un hecho que nadie le contó. Así que lo que se guarda es lo que de
-- verdad pasó --el consumo salió de sus manos-- y el consumo se cierra por
-- eso, no por un pago.
--
-- POR QUÉ ESTO NO ES UNA COLUMNA NUEVA EN `tc_consumos`.
--
-- El módulo ya tiene escrita la regla, de la fase en que se arregló el badge
-- de vencimiento: «No hace falta una columna nueva: la solicitud ya sabe si
-- está pagada, y duplicar ese dato en el consumo abriría la puerta a que se
-- contradigan.» Aquí es igual. El consumo está cerrado PORQUE existe un
-- envío vivo a Secretaría 1. Consecuencias que salen gratis:
--
--   · Retirar el envío reabre el consumo. Sin código que lo deshaga.
--   · Si Zonia lo DEVUELVE, el consumo reaparece pendiente --que es
--     exactamente lo que significa «esto no es mío».
--   · Borrar el consumo se lleva su envío, porque `envios_vivos` ya lo
--     resuelve al mirarlo.
--
-- POR QUÉ VA POR `envios` Y NO POR UN AVISO MÁS.
--
-- `envios` es la única puerta entre espacios de usuario, y la regla que la
-- creó es de ella: «cada usuario es independiente… podremos enviarnos y
-- recibir documentos o avisos, pero cada quien en su rol y perfil». Zonia
-- maneja esto de forma confidencial; lo correcto es que lo que cruce sea una
-- COPIA CONGELADA del consumo y nada más. Ella no lee `tc_consumos`, no lee
-- las tarjetas y no lee los pagos.
--
-- LOS DOS CAMINOS NO SE CRUZAN. Un consumo de presidencia puede ir a Pagos
-- --la SP sin entidad que recibe el administrador de esas cuentas-- o puede
-- ir a Secretaría 1. Nunca los dos: sería pedir dos veces el mismo dinero.
-- La guarda va en la base, donde los dos caminos pasan, no en los botones.
-- Hoy en producción hay cuatro consumos de presidencia que ya viajaron en
-- SP-2026-0048: esos quedan bloqueados para Secretaría 1, con su motivo.

-- ══════════════════════════════════════════════════════════════════════
-- 0 · El rol de Secretaría 1
-- ══════════════════════════════════════════════════════════════════════
-- Va primero y NO SE USA en esta migración: un valor nuevo de enum no puede
-- emplearse en la misma transacción en que se agrega. Mismo motivo por el
-- que `tesoreria` entró sola en la fase 45.
--
-- POR QUÉ UN ROL NUEVO Y NO `tesoreria`. Lo que hace falta es un rol que NO
-- caiga en ('admin','asistente','solo_lectura'), que son los tres que abren
-- las seis tablas financieras completas. `tesoreria` cumple eso, pero
-- significa otra cosa: quien lo tiene aparece en «enviar a tesorería» y
-- recibiría solicitudes de vale de combustible. Zonia paga tarjetas de
-- presidencia; no es la tesorería de nadie.
--
-- Se midió antes de agregarlo: ninguna política de `public` prueba el rol en
-- negativo --ni un `not in`, ni un `<>`-- así que un valor nuevo no hereda
-- acceso a nada. Lo único que Zonia verá entra por `envios`.

do $$
begin
  if not exists (
    select 1 from pg_enum e
      join pg_type t on t.oid = e.enumtypid
     where t.typname = 'app_rol' and e.enumlabel = 'secretaria'
  ) then
    alter type public.app_rol add value 'secretaria';
  end if;
end $$;

-- ══════════════════════════════════════════════════════════════════════
-- 1 · Su módulo
-- ══════════════════════════════════════════════════════════════════════
-- Aditivo: la lista entera se vuelve a escribir porque un CHECK no se
-- extiende, se reemplaza. Los dieciocho que ya estaban siguen estando.

alter table public.usuario_modulos
  drop constraint if exists usuario_modulos_modulo_chk;
alter table public.usuario_modulos
  add constraint usuario_modulos_modulo_chk
  check (modulo = any (array[
    'dashboard','tt','cea','finanzas','caja_chica','miel_sj','admin',
    'combustible','tesoreria','aeronaves','avn_liquidacion','secretaria',
    'maa','ja','la','jm','aa','eg','pe'
  ]));

-- ══════════════════════════════════════════════════════════════════════
-- 2 · El consumo de tarjeta, como documento que viaja
-- ══════════════════════════════════════════════════════════════════════

alter table public.envios drop constraint if exists envios_doc_tipo_check;
alter table public.envios
  add constraint envios_doc_tipo_check
  check (doc_tipo = any (array[
    'comb_solicitud',   -- solicitud de vale de combustible -> emite el vale
    'comb_reporte',     -- control de vales de la quincena
    'pago',             -- solicitud de pago ya firmada
    'cc_vale',          -- vale de dinero de caja chica
    'cc_liquidacion',   -- liquidacion de caja chica
    'avn_liquidacion',  -- liquidacion del piloto
    'tc_consumo'        -- consumo de TC de presidencia -> Secretaria 1
  ]));

-- Y que la vista no lo pierda cuando el consumo se borre.
--
-- SECURITY DEFINER, y esto importa: `envios_vivos` es `security_invoker`, así
-- que este predicado corre con los permisos de quien mira. Zonia no puede
-- leer `tc_consumos` --ni debe--, y si la pregunta se le hiciera a ella
-- daría falso para todo y la vista le devolvería CERO FILAS. Ya pasó con
-- Victor en la fase 59; de ahí viene esta función.

create or replace function public.envio_documento_vive(p_tipo text, p_id uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $$
  select case p_tipo
    when 'comb_solicitud'  then exists (select 1 from public.comb_solicitudes         d where d.id = p_id and d.deleted_at is null)
    when 'comb_reporte'    then exists (select 1 from public.comb_reportes            d where d.id = p_id and d.deleted_at is null)
    when 'pago'            then exists (select 1 from public.pagos                    d where d.id = p_id and d.deleted_at is null)
    when 'cc_vale'         then exists (select 1 from public.caja_chica_vales         d where d.id = p_id and d.deleted_at is null)
    when 'cc_liquidacion'  then exists (select 1 from public.caja_chica_liquidaciones d where d.id = p_id and d.deleted_at is null)
    when 'avn_liquidacion' then exists (select 1 from public.avn_liquidaciones        d where d.id = p_id and d.deleted_at is null)
    when 'tc_consumo'      then exists (select 1 from public.tc_consumos              d where d.id = p_id and d.deleted_at is null)
    -- Un tipo que no conocemos no se esconde: se deja ver y ya se mirara.
    else true
  end;
$$;

-- `anon` TAMBIEN: es un predicado dentro de una vista que lee cualquiera con
-- sesion, y si anon no puede ejecutarlo la consulta devuelve 401 en vez de
-- cero filas. Ya se rompio asi en las fases 54, 57 y 58.
revoke execute on function public.envio_documento_vive(text, uuid) from public;
grant  execute on function public.envio_documento_vive(text, uuid) to anon, authenticated;

-- ══════════════════════════════════════════════════════════════════════
-- 3 · Si un consumo está en Secretaría 1, y en qué envío
-- ══════════════════════════════════════════════════════════════════════
-- Una sola definición de «está cerrado», que usan las dos guardas de abajo.
-- Vale tanto `enviado` como `aceptado`: para el consumo da igual que Zonia ya
-- lo haya mirado --salió de sus manos en los dos casos--. Lo `rechazado` no
-- cuenta, y por eso devolver reabre.
--
-- Cerrada a todo el mundo: es una pieza de las guardas, no una puerta. Las
-- dos funciones que la llaman son `security definer` y la ejecutan como su
-- dueño.

create or replace function public.consumo_tc_en_secretaria(p_consumo uuid)
returns text
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(e.serial, '(sin correlativo)')
    from public.envios e
   where e.doc_tipo = 'tc_consumo'
     and e.doc_id   = p_consumo
     and e.deleted_at is null
     and e.estado in ('enviado', 'aceptado')
   order by e.enviado_at desc
   limit 1;
$$;

comment on function public.consumo_tc_en_secretaria(uuid) is
  'El correlativo del envio vivo de un consumo a Secretaria 1, o nulo. Es la '
  'definicion unica de «este consumo ya esta cerrado»: no hay columna que lo '
  'diga, lo dice el envio.';

revoke execute on function public.consumo_tc_en_secretaria(uuid) from public, anon, authenticated;

-- ══════════════════════════════════════════════════════════════════════
-- 4 · Un consumo no viaja dos veces, ni por los dos caminos
-- ══════════════════════════════════════════════════════════════════════
-- El índice es el candado duro --lo único que aguanta dos clicks a la vez--
-- y el disparador es el que explica. La misma pareja de la fase 64.

create unique index if not exists envios_tc_consumo_uno_vivo
  on public.envios (doc_id)
  where doc_tipo = 'tc_consumo'
    and deleted_at is null
    and estado in ('enviado', 'aceptado');

comment on index public.envios_tc_consumo_uno_vivo is
  'Un consumo de TC no puede estar en dos bandejas de Secretaria a la vez. Lo '
  'rechazado y lo retirado no cuentan: por eso se puede volver a mandar.';

create or replace function public.envio_tc_consumo_sin_cruzar()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_tipo   text;
  v_envio  text;
  v_sp     text;
  v_pend   boolean;
begin
  if new.doc_tipo <> 'tc_consumo' then
    return new;
  end if;

  if not exists (
    select 1 from public.tc_consumos c
     where c.id = new.doc_id and c.deleted_at is null
  ) then
    raise exception 'Ese consumo no existe o ya se borró.';
  end if;

  -- Que sea de una tarjeta de presidencia. PERMISIVO A PROPÓSITO: `card_id`
  -- es texto libre y hay filas viejas sin `tarjeta_id`, así que solo se niega
  -- lo que SE SABE que es corporativo. Un consumo cuya tarjeta no se pudo
  -- amarrar no se bloquea --no se inventa el dato que falta.
  select t.tipo into v_tipo
    from public.tc_consumos c
    join public.tarjetas_credito t on t.id = c.tarjeta_id
   where c.id = new.doc_id;

  if v_tipo is not null and v_tipo <> 'presidencia' then
    raise exception
      'Secretaría 1 paga las tarjetas de presidencia. El consumo de una '
      'tarjeta corporativa va a Pagos, no aquí.';
  end if;

  v_envio := public.consumo_tc_en_secretaria(new.doc_id);
  if v_envio is not null then
    raise exception
      'Este consumo ya está en Secretaría 1, en el envío %. Para volver a '
      'mandarlo, retira ese primero.', v_envio;
  end if;

  -- El otro camino. Vivo = esperando en la bandeja de Pagos, o ya convertido
  -- en una SP que existe. Un aviso revertido no estorba.
  select p.serial, (not n.procesado)
    into v_sp, v_pend
    from public.pagos_notificaciones n
    left join public.pagos p on p.id = n.pago_id and p.deleted_at is null
   where n.origen_tipo = 'consumo_tc'
     and n.origen_id   = new.doc_id
     and (not n.procesado or p.id is not null)
   order by (not n.procesado) desc
   limit 1;

  if found then
    if v_pend then
      raise exception
        'Este consumo está esperando en la bandeja de Pagos. Si va para '
        'Secretaría 1, primero usa «Revertir» en la bandeja.';
    else
      raise exception
        'Este consumo ya viajó en la solicitud de pago %. No se pide dos '
        'veces el mismo dinero.', coalesce(v_sp, '(sin correlativo)');
    end if;
  end if;

  return new;
end $$;

comment on function public.envio_tc_consumo_sin_cruzar() is
  'Antes de mandar un consumo a Secretaria 1: que exista, que sea de '
  'presidencia, que no este ya alla, y que no este en Pagos. Los dos caminos '
  'son excluyentes porque los dos piden el mismo dinero.';

drop trigger if exists envio_tc_consumo_sin_cruzar on public.envios;
create trigger envio_tc_consumo_sin_cruzar
  before insert on public.envios
  for each row execute function public.envio_tc_consumo_sin_cruzar();

-- ── Y el espejo: lo que está en Secretaría 1 no se manda a Pagos ──────
--
-- Se reescribe la guarda de la fase 64 COMPLETA, con un bloque nuevo al
-- principio. El resto queda palabra por palabra: lo que hace ya está
-- comprobado contra documentos reales y no se toca.

create or replace function public.pagos_notificacion_sin_duplicar()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_serial text;
  v_pendiente boolean;
  v_envio text;
begin
  -- Fase 66: el consumo que ya salió para Secretaría 1 no vuelve por Pagos.
  if new.origen_tipo = 'consumo_tc' then
    v_envio := public.consumo_tc_en_secretaria(new.origen_id);
    if v_envio is not null then
      raise exception
        'Este consumo ya se mandó a Secretaría 1 en el envío %. Si en '
        'realidad va por Pagos, retira ese envío primero.', v_envio;
    end if;
  end if;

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
  'Impide mandar a Pagos un documento que ya esta en la bandeja, que ya se '
  'convirtio en solicitud, o --si es un consumo de TC-- que ya salio para '
  'Secretaria 1. Lo revertido si se puede volver a mandar.';

-- ══════════════════════════════════════════════════════════════════════
-- 5 · Cómo se retira
-- ══════════════════════════════════════════════════════════════════════
-- `envio_retirar` se NIEGA si no encuentra `envio_retiro_{doc_tipo}`, para no
-- dejar un documento varado diciendo que está en una bandeja que ya no
-- existe. Esta no tiene nada que deshacer, y hay que decirlo igual: el
-- silencio sería indistinguible del olvido.

create or replace function public.envio_retiro_tc_consumo(e public.envios)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  -- A PROPÓSITO NO HACE NADA.
  --
  -- Mandar un consumo no le cambia ninguna columna: queda cerrado PORQUE
  -- existe el envío. Así que el `deleted_at` que `envio_retirar` le pone al
  -- envío justo después de llamar aquí ya es el deshacer completo, y el
  -- consumo vuelve solo a la lista de pendientes.
  --
  -- Si algún día el envío sí mueve algo del consumo --una fecha, un estado--
  -- esta función es donde se devuelve.
  return;
end $$;

comment on function public.envio_retiro_tc_consumo(public.envios) is
  'No hace nada a proposito: el consumo esta cerrado porque existe el envio, '
  'asi que retirar el envio ya lo reabre. Existe porque envio_retirar exige '
  'saber como devolver cada tipo.';

revoke execute on function public.envio_retiro_tc_consumo(public.envios) from public, anon, authenticated;

-- NO SE ESCRIBE `envio_despacho_tc_consumo`, y también a propósito. Aceptar
-- es un acuse de recibo: el consumo ya estaba cerrado al mandarse, porque
-- ella nunca ve el pago. `envio_aceptar` llama al despacho SOLO SI EXISTE,
-- así que su ausencia es la respuesta correcta y no un olvido.

-- ══════════════════════════════════════════════════════════════════════
-- Comprobación · PROVOCANDO CADA FALLO
-- ══════════════════════════════════════════════════════════════════════
-- Que las funciones existan no dice nada. Lo que hay que ver es que las
-- guardas SALTEN contra documentos reales de producción, y --lo que importa
-- más-- que NO salten contra el caso legítimo.

do $$
declare
  v_mal   text := '';
  v_rep   text := '';
  v_admin uuid;
  v_libre uuid;
  v_enSP  uuid;
  v_corp  uuid;
  v_probe uuid;
  v_n     int;
begin
  -- `rol::text` y no `rol`: el enum se acaba de ampliar en esta misma
  -- transacción y conviene no evaluarlo hasta que el cambio esté confirmado.
  select id into v_admin from public.usuarios where rol::text = 'admin' limit 1;

  -- ── Las piezas ─────────────────────────────────────────────────────
  if not exists (select 1 from pg_enum e join pg_type t on t.oid = e.enumtypid
                  where t.typname = 'app_rol' and e.enumlabel = 'secretaria') then
    v_mal := v_mal || 'el rol secretaria no entro en app_rol; ';
  end if;

  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.usuario_modulos'::regclass
       and conname  = 'usuario_modulos_modulo_chk'
       and pg_get_constraintdef(oid) like '%''secretaria''%'
  ) then
    v_mal := v_mal || 'el modulo secretaria no entro en el CHECK; ';
  end if;

  -- Los dieciocho de antes siguen: si se cayo uno, alguien pierde su menu.
  select count(*) into v_n from (
    select m from unnest(array['dashboard','tt','cea','finanzas','caja_chica',
      'miel_sj','admin','combustible','tesoreria','aeronaves','avn_liquidacion',
      'maa','ja','la','jm','aa','eg','pe']) m) z
   where not exists (
     select 1 from pg_constraint
      where conrelid = 'public.usuario_modulos'::regclass
        and conname  = 'usuario_modulos_modulo_chk'
        and pg_get_constraintdef(oid) like '%''' || z.m || '''%');
  if v_n > 0 then
    v_mal := v_mal || format('se cayeron %s modulos del CHECK; ', v_n);
  end if;

  if not exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace
                  and proname = 'envio_retiro_tc_consumo') then
    v_mal := v_mal || 'falta envio_retiro_tc_consumo: no se podria retirar; ';
  end if;
  if exists (select 1 from pg_proc where pronamespace = 'public'::regnamespace
              and proname = 'envio_despacho_tc_consumo') then
    v_mal := v_mal || 'aparecio un despacho que no deberia existir; ';
  end if;
  if not exists (select 1 from pg_trigger g join pg_class c on c.oid = g.tgrelid
                  where c.relname = 'envios' and g.tgname = 'envio_tc_consumo_sin_cruzar'
                    and not g.tgisinternal) then
    v_mal := v_mal || 'no se creo el disparador; ';
  end if;
  if not exists (select 1 from pg_class where relname = 'envios_tc_consumo_uno_vivo') then
    v_mal := v_mal || 'no se creo el indice; ';
  end if;
  if has_function_privilege('authenticated', 'public.consumo_tc_en_secretaria(uuid)', 'execute') then
    v_mal := v_mal || 'consumo_tc_en_secretaria quedo abierta; ';
  end if;
  if not has_function_privilege('anon', 'public.envio_documento_vive(text, uuid)', 'execute') then
    v_mal := v_mal || 'anon no puede ejecutar el predicado de la vista (daria 401); ';
  end if;

  -- ── Los documentos con que se prueba ───────────────────────────────
  -- Un consumo de presidencia libre, uno que ya viajo en una SP, y uno
  -- corporativo. Si alguno no existe, se dice: una comprobacion que no pudo
  -- medir no es una comprobacion que paso.
  select c.id into v_libre
    from public.tc_consumos c
    join public.tarjetas_credito t on t.id = c.tarjeta_id and t.tipo = 'presidencia'
   where c.deleted_at is null
     and not exists (
       select 1 from public.pagos_notificaciones n
       left join public.pagos p on p.id = n.pago_id and p.deleted_at is null
        where n.origen_tipo = 'consumo_tc' and n.origen_id = c.id
          and (not n.procesado or p.id is not null))
   order by c.fecha limit 1;

  select c.id into v_enSP
    from public.tc_consumos c
    join public.tarjetas_credito t on t.id = c.tarjeta_id and t.tipo = 'presidencia'
    join public.pagos_notificaciones n on n.origen_tipo = 'consumo_tc' and n.origen_id = c.id
    join public.pagos p on p.id = n.pago_id and p.deleted_at is null
   where c.deleted_at is null limit 1;

  select c.id into v_corp
    from public.tc_consumos c
    join public.tarjetas_credito t on t.id = c.tarjeta_id and t.tipo = 'corporativa'
   where c.deleted_at is null limit 1;

  -- ── Provocación 1: el corporativo no entra ─────────────────────────
  if v_corp is not null and v_admin is not null then
    begin
      insert into public.envios (destinatario_id, doc_tipo, doc_id, nota)
      values (v_admin, 'tc_consumo', v_corp, 'PRUEBA corporativa');
      v_mal := v_mal || 'ACEPTO UN CONSUMO CORPORATIVO en Secretaria; ';
      delete from public.envios where doc_id = v_corp and nota = 'PRUEBA corporativa';
    exception when others then
      v_rep := v_rep || 'rechaza el consumo corporativo; ';
    end;
  else
    v_rep := v_rep || 'sin consumo corporativo para medir; ';
  end if;

  -- ── Provocación 2: el que ya viajó en una SP no entra ──────────────
  if v_enSP is not null and v_admin is not null then
    begin
      insert into public.envios (destinatario_id, doc_tipo, doc_id, nota)
      values (v_admin, 'tc_consumo', v_enSP, 'PRUEBA ya en SP');
      v_mal := v_mal || 'ACEPTO UN CONSUMO QUE YA ES SP; ';
      delete from public.envios where doc_id = v_enSP and nota = 'PRUEBA ya en SP';
    exception when others then
      v_rep := v_rep || 'rechaza el que ya viajo en una SP; ';
    end;
  else
    v_rep := v_rep || 'sin consumo en SP para medir; ';
  end if;

  -- ── El caso LEGÍTIMO, que es el que de verdad importa ──────────────
  if v_libre is not null and v_admin is not null then
    begin
      insert into public.envios (destinatario_id, doc_tipo, doc_id, nota)
      values (v_admin, 'tc_consumo', v_libre, 'PRUEBA envio legitimo')
      returning id into v_probe;
      v_rep := v_rep || 'deja mandar un consumo libre; ';
    exception when others then
      v_mal := v_mal || format('BLOQUEO UN ENVIO LEGITIMO: %s; ', sqlerrm);
    end;
  else
    v_rep := v_rep || 'sin consumo libre para medir; ';
  end if;

  if v_probe is not null then
    -- 3 · Queda cerrado, y la vista lo ve.
    if public.consumo_tc_en_secretaria(v_libre) is null then
      v_mal := v_mal || 'el consumo mandado no quedo cerrado; ';
    end if;
    if not public.envio_documento_vive('tc_consumo', v_libre) then
      v_mal := v_mal || 'la vista no reconoce el consumo: el envio seria invisible; ';
    end if;
    if not exists (select 1 from public.envios_vivos v where v.id = v_probe) then
      v_mal := v_mal || 'envios_vivos no devuelve el envio recien hecho; ';
    end if;

    -- 4 · No se manda dos veces.
    begin
      insert into public.envios (destinatario_id, doc_tipo, doc_id, nota)
      values (v_admin, 'tc_consumo', v_libre, 'PRUEBA duplicado');
      v_mal := v_mal || 'LO ACEPTO DOS VECES; ';
      delete from public.envios where doc_id = v_libre and nota = 'PRUEBA duplicado';
    exception when others then
      v_rep := v_rep || 'rechaza mandarlo dos veces; ';
    end;

    -- 5 · Y el espejo: ya no se puede mandar a Pagos.
    begin
      insert into public.pagos_notificaciones (origen_tipo, origen_id, resumen)
      values ('consumo_tc', v_libre, 'PRUEBA cruce a Pagos');
      v_mal := v_mal || 'LO DEJO IR A PAGOS estando en Secretaria; ';
      delete from public.pagos_notificaciones
       where origen_id = v_libre and resumen = 'PRUEBA cruce a Pagos';
    exception when others then
      v_rep := v_rep || 'rechaza mandarlo a Pagos estando en Secretaria; ';
    end;

    -- 6 · Y retirarlo lo reabre. Es la salida, y sin ella un click por error
    --     cerraria un consumo para siempre.
    --
    -- `envio_retirar` exige sesion y rol, y el PAT no tiene ninguna de las
    -- dos: desde aqui daria siempre «hace falta una sesion» y no se mediria
    -- nada. Asi que se asume la identidad de la administradora, que es la
    -- unica forma de probar lo que ella va a hacer. Mismo patron que la
    -- comprobacion de la fase 59.
    begin
      set local role authenticated;
      perform set_config('request.jwt.claims',
        json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);

      perform public.envio_retirar(v_probe);

      reset role;
      perform set_config('request.jwt.claims', null, true);

      if public.consumo_tc_en_secretaria(v_libre) is not null then
        v_mal := v_mal || 'se retiro el envio y el consumo siguio cerrado; ';
      else
        v_rep := v_rep || 'retirarlo lo reabre; ';
      end if;
    exception when others then
      reset role;
      perform set_config('request.jwt.claims', null, true);
      v_mal := v_mal || format('NO SE PUDO RETIRAR: %s; ', sqlerrm);
    end;

    -- No se deja basura pase lo que pase.
    delete from public.envios where id = v_probe;
    if public.consumo_tc_en_secretaria(v_libre) is not null then
      v_mal := v_mal || 'QUEDO UN ENVIO DE PRUEBA VIVO; ';
    end if;
  end if;

  -- ── Y que nada de esto le haya tocado el camino a lo demas ─────────
  select count(*) into v_n from public.envios
   where deleted_at is null and doc_tipo <> 'tc_consumo';
  v_rep := v_rep || format('envios de otros tipos intactos: %s', v_n);

  if v_mal <> '' then
    raise exception 'NO QUEDO BIEN: % || %', v_mal, v_rep;
  end if;
  raise notice 'OK || %', v_rep;
end $$;

NOTIFY pgrst, 'reload schema';
