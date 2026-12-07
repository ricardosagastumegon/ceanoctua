-- Fase 62 · El año que se tecleó mal
--
-- DE DÓNDE SALIÓ. Al revisar por qué VCH-0017 imprimía «0202-11-13», el
-- barrido de TODAS las columnas `date` del esquema devolvió once filas con
-- un año imposible, en siete tablas distintas:
--
--   tc_consumos.fecha                  0202-11-13    VCH-0017
--   tc_consumos.fecha                  12026-11-19   VCH-0025
--   att_hoteles.fecha_cargo            0202-11-13    AC MARRIOTT HOTEL
--   att_hoteles.fecha_cargo            12026-11-19   AC MARRIOTT HOTEL
--   cea_todos.fecha                    20266-10-28
--   cea_todos.fecha                    20266-09-25
--   avn_liquidacion_gastos.fecha       20266-10-02
--   comb_solicitudes.recibo_fecha      12026-11-06   SV-2026-0021
--   comb_solicitudes.recibo_fecha      0202-10-22    SV-2026-0045
--   att_ticket_segments.fecha_llegada  20266-10-18
--   comb_facturas.fecha                0202-10-06    factura 2157158939
--
-- TRES FORMAS DEL MISMO ACCIDENTE: un «1» de más adelante --12026--, un «6»
-- de más atrás --20266--, o el año revuelto --0202--. En las once el MES Y
-- EL DÍA están intactos. Lo único que se rompió es el año, y se rompió en la
-- casilla del año de un `<input type="date">`, que acepta hasta seis dígitos
-- sin protestar y entrega el valor tal cual. Nada avisó: se guardó bien, se
-- leyó bien, y salió impreso con un año de cuatro cifras equivocadas.
--
-- CÓMO SE DEDUCE EL AÑO CORRECTO, SIN TECLEAR NINGUNO. Cada fila trae su
-- `created_at`: el día en que se capturó. Un documento se captura el mismo
-- mes o el siguiente, nunca con mil años de diferencia. Así que el año bueno
-- es el del `created_at`, y el arreglo es «deja el mes y el día, pon ese
-- año». Ninguna de las once fechas se escribe a mano aquí.
--
-- Y SE COMPRUEBA SOLO. La fecha reconstruida tiene que caer dentro de los
-- 180 días alrededor de su captura. Si no cae, esta migración NO la toca y
-- falla diciéndolo: prefiere dejar una fecha mal a inventar una que parezca
-- bien. En las once de hoy la distancia mayor es de 45 días.
--
-- LO QUE NO SE SALTA. El ensayo en seco descubrió que una de las once vive
-- dentro de una liquidación de aeronaves YA ENVIADA A SP, y la base lo
-- impide: «la liquidación está en Enviada a SP y sus gastos no se pueden
-- cambiar desde aquí». Esa regla existe para que un documento en vuelo no
-- cambie por detrás, y vale más que la pulcritud de esta migración. Se
-- intenta, se registra el rechazo con su motivo, y se deja intacta.
--
-- LO QUE ESTA MIGRACIÓN TAMPOCO HACE: cerrarle la puerta al teclazo. Son 105
-- columnas `date` en 56 tablas y 86 campos de fecha en la interfaz; eso es
-- una decisión aparte y se consulta antes de tomarla.

do $$
declare
  r        record;
  j        jsonb;
  v_mal    text := '';
  v_rep    text := '';
  v_arregl int  := 0;
  v_bloq   int  := 0;
  v_vieja  date;
  v_nueva  date;
  v_creada timestamptz;
begin
  for r in
    select c.table_name as t, c.column_name as c
      from information_schema.columns c
      join information_schema.tables x
        on x.table_schema = c.table_schema and x.table_name = c.table_name
       and x.table_type = 'BASE TABLE'
     where c.table_schema = 'public' and c.data_type = 'date'
  loop
    -- Sin `created_at` no hay de dónde deducir el año, y adivinarlo no es
    -- una opción. Hoy las once lo tienen.
    if not exists (
      select 1 from information_schema.columns
       where table_schema='public' and table_name=r.t and column_name='created_at'
    ) then
      continue;
    end if;

    for j in execute format(
      'select to_jsonb(x) from public.%I x where x.%I < date ''2015-01-01'' or x.%I > date ''2035-12-31''',
      r.t, r.c, r.c)
    loop
      v_vieja  := (j->>r.c)::date;
      v_creada := (j->>'created_at')::timestamptz;
      v_nueva  := make_date(
        extract(year  from v_creada)::int,
        extract(month from v_vieja)::int,
        extract(day   from v_vieja)::int);

      if abs(v_nueva - v_creada::date) > 180 then
        v_mal := v_mal || format('%s.%s=%s no se pudo deducir (capturada %s); ',
                                 r.t, r.c, v_vieja, v_creada::date);
        continue;
      end if;

      -- Si una regla de negocio se opone, gana la regla. No se desactiva
      -- ningún disparador para «terminar el trabajo»: se anota por qué no se
      -- pudo y se sigue.
      begin
        execute format('update public.%I set %I = $1 where id = $2', r.t, r.c)
          using v_nueva, (j->>'id')::uuid;
        v_arregl := v_arregl + 1;
        v_rep := v_rep || format(E'\n  OK         %s.%s  %s -> %s  (capturada %s)',
                                 r.t, r.c, v_vieja, v_nueva, v_creada::date);
      exception when others then
        v_bloq := v_bloq + 1;
        v_rep := v_rep || format(E'\n  BLOQUEADA  %s.%s  %s (sería %s) · %s',
                                 r.t, r.c, v_vieja, v_nueva, sqlerrm);
      end;
    end loop;
  end loop;

  raise notice 'FECHAS · % arregladas, % bloqueadas:%', v_arregl, v_bloq, v_rep;

  if v_mal <> '' then
    raise exception 'QUEDARON FECHAS SIN DEDUCIR: %', v_mal;
  end if;

  -- Para que la comprobación de abajo sepa cuántas tiene permitido encontrar.
  create temp table _fechas_bloqueadas (n int) on commit drop;
  insert into _fechas_bloqueadas values (v_bloq);
end $$;

-- ══════════════════════════════════════════════════════════════════════
-- Comprobación
-- ══════════════════════════════════════════════════════════════════════
-- Se vuelve a barrer el esquema ENTERO, no las siete tablas de arriba. Lo
-- único que se admite que siga mal es exactamente lo que una regla de
-- negocio rechazó y quedó declarado. Una fecha imposible fuera de esa cuenta
-- --porque el barrido no la vio, o porque algo falló en silencio-- hace
-- fallar la migración.

do $$
declare
  r       record;
  v_n     bigint;
  v_total bigint := 0;
  v_mal   text := '';
  v_bloq  int;
begin
  select n into v_bloq from _fechas_bloqueadas;

  for r in
    select c.table_name as t, c.column_name as c
      from information_schema.columns c
      join information_schema.tables x
        on x.table_schema = c.table_schema and x.table_name = c.table_name
       and x.table_type = 'BASE TABLE'
     where c.table_schema = 'public' and c.data_type = 'date'
  loop
    execute format(
      'select count(*) from public.%I where %I < date ''2015-01-01'' or %I > date ''2035-12-31''',
      r.t, r.c, r.c) into v_n;
    if v_n > 0 then
      v_total := v_total + v_n;
      v_mal := v_mal || format('%s.%s: %s; ', r.t, r.c, v_n);
    end if;
  end loop;

  if v_total <> v_bloq then
    raise exception
      'NO QUEDO BIEN: quedan % fechas imposibles y solo % estaban declaradas como bloqueadas >> %',
      v_total, v_bloq, v_mal;
  end if;

  if v_bloq = 0 then
    raise notice 'OK || ninguna fecha imposible en las 105 columnas date del esquema';
  else
    raise notice
      'OK || quedan % fechas imposibles, todas rechazadas por una regla de negocio >> %',
      v_bloq, v_mal;
  end if;
end $$;

NOTIFY pgrst, 'reload schema';
