import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { TextInput } from '@/components/ui/TextInput';
import { TextArea } from '@/components/ui/TextArea';
import { Select } from '@/components/ui/Select';
import type { CatalogFormProps } from '@/modules/admin/components/CatalogPage';
import { PAGO_TIPO_LABELS, type Pago, type PagoInsert } from './api';
import type { Database } from '@/types/database';
import { useAutorizadores, useEntidades, useProveedores, useStatusSp } from '@/modules/admin/hooks';
import { useConsumos } from '../consumos/hooks';
import { LectorFacturaSP, PanelFactura, mismoNit, type CampoLeido } from './LectorFacturaSP';
import { nitLimpio, type FacturaSP } from './leerFacturaSP';
import { sumaDeLaCadena, useCadenaSP, usePagos } from './hooks';

type Currency = Database['public']['Enums']['currency'];
type PagoEstado = Database['public']['Enums']['pago_estado'];
type PagoTipo = Database['public']['Enums']['pago_tipo'];

// estadoOptions removido en F-5 — el status ahora se elige del catálogo
// status_solicitud_pago. El enum PagoEstado se mantiene en DB como
// proyección legacy con mapeo automático en el form.

type FormState = {
  fecha: string;
  entidad: string;
  entidad_id: string;
  proveedor: string;
  proveedor_id: string;
  nit: string;
  concepto: string;
  monto: string;
  moneda: Currency;
  cotizacion: string;
  pct_anticipo: string;
  pct_pendiente: string;
  sp_anterior_id: string;
  tipo: PagoTipo;
  tipo_label: string;
  referencia: string;
  banco: string;
  autorizador_id: string;
  status: PagoEstado;
  status_id: string;
  notas: string;
};

const today = () => new Date().toISOString().slice(0, 10);
const empty: FormState = {
  fecha: today(),
  entidad: '',
  entidad_id: '',
  proveedor: '',
  proveedor_id: '',
  nit: '',
  concepto: '',
  monto: '',
  moneda: 'GTQ',
  cotizacion: '',
  pct_anticipo: '0',
  pct_pendiente: '100',
  sp_anterior_id: '',
  tipo: 'transferencia',
  tipo_label: 'Pago de Contado',
  referencia: '',
  banco: '',
  autorizador_id: '',
  status: 'Programado',
  status_id: '',
  notas: '',
};

function fromRow(r: Pago | null | undefined): FormState {
  if (!r) return empty;
  return {
    fecha: r.fecha ?? today(),
    entidad: r.entidad ?? '',
    entidad_id: r.entidad_id ?? '',
    proveedor: r.proveedor ?? '',
    proveedor_id: r.proveedor_id ?? '',
    nit: r.nit ?? '',
    concepto: r.concepto ?? '',
    monto: String(r.monto),
    moneda: r.moneda,
    sp_anterior_id: r.sp_anterior_id ?? '',
    cotizacion: r.cotizacion != null ? String(r.cotizacion) : '',
    pct_anticipo: r.pct_anticipo != null ? String(r.pct_anticipo) : '0',
    pct_pendiente: r.pct_pendiente != null ? String(r.pct_pendiente) : '100',
    tipo: r.tipo,
    tipo_label: r.tipo_label ?? 'Pago de Contado',
    referencia: r.referencia ?? '',
    banco: r.banco ?? '',
    autorizador_id: r.autorizador_id ?? '',
    status: r.status,
    status_id: r.status_id ?? '',
    notas: r.notas ?? '',
  };
}

function toInput(s: FormState): PagoInsert {
  const n = (v: string) => {
    const x = Number(v);
    return v.trim() === '' || !Number.isFinite(x) ? null : x;
  };
  const monto = Number(s.monto);
  return {
    fecha: s.fecha,
    entidad: s.entidad.trim() || null,
    entidad_id: s.entidad_id || null,
    proveedor: s.proveedor.trim() || null,
    proveedor_id: s.proveedor_id || null,
    nit: s.nit.trim() || null,
    concepto: s.concepto.trim() || null,
    monto: Number.isFinite(monto) ? monto : 0,
    moneda: s.moneda,
    sp_anterior_id: s.sp_anterior_id || null,
    cotizacion: n(s.cotizacion),
    pct_anticipo: n(s.pct_anticipo),
    pct_pendiente: n(s.pct_pendiente),
    tipo: s.tipo,
    tipo_label: s.tipo_label.trim() || null,
    referencia: s.referencia.trim() || null,
    banco: s.banco.trim() || null,
    autorizador_id: s.autorizador_id || null,
    status: s.status,
    status_id: s.status_id || null,
    notas: s.notas.trim() || null,
  };
}

export function PagoForm({
  initial,
  submitting,
  onSubmit,
  onCancel,
  onFacturaLeida,
  consumosIniciales,
  consumosDeLaBandeja,
  onConsumosChange,
}: CatalogFormProps<Pago, PagoInsert> & {
  /** El PDF leido, para que quien guarda lo adjunte al expediente. */
  onFacturaLeida?: (archivo: File | null) => void;
  /** Los consumos que esta solicitud ya cubre, al abrir. */
  consumosIniciales?: string[];
  /**
   * Cuales de esos vienen de la bandeja de Pagos.
   *
   * No se pueden desmarcar aqui: el aviso ya apunta a esta solicitud, y
   * soltar el consumo dejaria el aviso diciendo una cosa y la cobertura
   * otra. Para deshacerlo esta «Revertir» en la bandeja, que es donde ese
   * vinculo se hizo.
   */
  consumosDeLaBandeja?: string[];
  /** La lista completa de consumos cubiertos, para que el padre la guarde. */
  onConsumosChange?: (ids: string[]) => void;
}) {
  const [v, setV] = useState<FormState>(fromRow(initial));
  const [error, setError] = useState<string | null>(null);
  const [leida, setLeida] = useState<FacturaSP | null>(null);
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [consumoIds, setConsumoIds] = useState<string[]>(consumosIniciales ?? []);
  const [buscaConsumo, setBuscaConsumo] = useState('');
  const entidades = useEntidades();
  const proveedores = useProveedores();
  const autorizadores = useAutorizadores();
  const consumos = useConsumos();
  const statusSpList = useStatusSp();
  const todosLosPagos = usePagos();

  /**
   * A que otra solicitud puede continuar esta.
   *
   * Se filtra por proveedor: encadenar dos pagos a personas distintas no es
   * un proyecto en partes, es un error de dedo. La base ademas se niega a
   * cerrar un ciclo, asi que lo peor que puede pasar aqui es elegir mal y
   * volver a elegir.
   */
  const anteriores = useMemo(() => {
    const prov = v.proveedor_id;
    return (todosLosPagos.data ?? [])
      .filter((x) => x.id !== initial?.id)
      .filter((x) => (prov ? x.proveedor_id === prov : false))
      .sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
  }, [todosLosPagos.data, v.proveedor_id, initial?.id]);

  const cadena = useCadenaSP(initial?.id ?? null);
  // Lo ya solicitado: de la cadena guardada si no se toco el enlace, y del
  // pago elegido mientras se esta eligiendo --para que el numero se vea antes
  // de guardar y no despues.
  const previos = useMemo(() => {
    if (v.sp_anterior_id && v.sp_anterior_id !== (initial?.sp_anterior_id ?? '')) {
      const ant = anteriores.find((x) => x.id === v.sp_anterior_id);
      return Number(ant?.monto ?? 0);
    }
    return sumaDeLaCadena(cadena.data);
  }, [v.sp_anterior_id, initial?.sp_anterior_id, anteriores, cadena.data]);

  useEffect(() => {
    setV(fromRow(initial));
    setError(null);
  }, [initial]);

  function upd<K extends keyof FormState>(k: K, val: FormState[K]) {
    setV((p) => {
      const next = { ...p, [k]: val };
      if (k === 'entidad_id' && val) {
        const e = (entidades.data ?? []).find((x) => x.id === val);
        if (e) next.entidad = e.nombre;
      }
      if (k === 'proveedor_id' && val) {
        const pr = (proveedores.data ?? []).find((x) => x.id === val);
        if (pr) {
          next.proveedor = pr.nombre;
          if (pr.nit) next.nit = pr.nit;
        }
      }
      // El porcentaje NO se teclea: es `monto / cotizacion`, que es lo que el
      // papel imprime desde hace fases. Tecleado estaba mal en 2 de 14 --una
      // SP decia 100% guardado mientras la hoja imprimia 50%-- porque era una
      // segunda copia de un numero que el sistema ya sabia.
      if (k === 'monto' || k === 'cotizacion') {
        const cot = Number(k === 'cotizacion' ? val : next.cotizacion);
        const mon = Number(k === 'monto' ? val : next.monto);
        if (Number.isFinite(cot) && cot > 0 && Number.isFinite(mon)) {
          const a = Math.round((mon / cot) * 10000) / 100;
          next.pct_anticipo = String(a);
          next.pct_pendiente = String(Math.max(0, Math.round((100 - a) * 100) / 100));
        }
      }
      // Encadenar propone la cotizacion de la anterior, no la impone: un monto
      // cotizado puede variar a mitad de proyecto, y entonces cada hoja lleva
      // la suya --el formato oficial declara el total en cada papel.
      if (k === 'sp_anterior_id' && val) {
        const ant = anteriores.find((x) => x.id === val);
        if (ant?.cotizacion != null && !next.cotizacion) {
          next.cotizacion = String(ant.cotizacion);
        }
      }
      return next;
    });
  }

  // ── Qué consumos de tarjeta cubre esta solicitud ─────────────────────
  //
  // El enlace NO se pide dos veces. Si la solicitud nació de la bandeja, sus
  // avisos de Consumos TC ya traen el consumo adentro y el padre los manda
  // aquí ya marcados: se ven, se cuentan, y no se pueden desmarcar. Esta
  // lista es para AGREGAR lo que no pasó por la bandeja.
  const deLaBandeja = useMemo(
    () => new Set(consumosDeLaBandeja ?? []),
    [consumosDeLaBandeja],
  );

  // Lo que el padre trae puede llegar despues --sale de una consulta-- asi
  // que se adopta cuando cambia, sin pisar lo que ella haya marcado ya: los
  // de la bandeja se suman a su seleccion, no la reemplazan.
  const inicialesClave = (consumosIniciales ?? []).join(',');
  useEffect(() => {
    const llegan = consumosIniciales ?? [];
    if (llegan.length === 0) return;
    setConsumoIds((prev) => [...new Set([...prev, ...llegan])]);
    // `inicialesClave` es el disparador: compara el CONTENIDO y no la
    // identidad del arreglo, que el padre recrea en cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inicialesClave]);

  // Y se le avisa al padre, que es quien guarda.
  const idsClave = consumoIds.join(',');
  useEffect(() => {
    onConsumosChange?.(consumoIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsClave]);

  function alternarConsumo(id: string) {
    if (deLaBandeja.has(id)) return;
    setConsumoIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  /** La lista que se ve: lo marcado primero, y lo demás filtrado. */
  const consumosVisibles = useMemo(() => {
    const q = buscaConsumo.trim().toLowerCase();
    const todos = consumos.data ?? [];
    const coincide = (c: (typeof todos)[number]) =>
      !q ||
      [c.voucher_num, c.proveedor, c.concepto]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    return todos
      .filter((c) => consumoIds.includes(c.id) || coincide(c))
      .sort((a, b) => {
        const ma = consumoIds.includes(a.id) ? 0 : 1;
        const mb = consumoIds.includes(b.id) ? 0 : 1;
        if (ma !== mb) return ma - mb;
        return (b.fecha ?? '').localeCompare(a.fecha ?? '');
      })
      .slice(0, 60);
  }, [consumos.data, consumoIds, buscaConsumo]);

  const sumaConsumos = useMemo(
    () =>
      (consumos.data ?? [])
        .filter((c) => consumoIds.includes(c.id))
        .reduce((a, c) => a + Number(c.monto || 0), 0),
    [consumos.data, consumoIds],
  );

  const cot = Number(v.cotizacion) || 0;
  const monto = Number(v.monto) || 0;
  /**
   * Que los consumos sumen otra cosa que el monto no es ilegal --puede haber
   * una propina, un ajuste-- pero tiene que verse. Antes el formulario
   * resolvia esto PISANDO el monto con el del consumo elegido, y asi la
   * solicitud de dos consumos se guardaba por el importe de uno.
   */
  const descuadre = consumoIds.length > 0 && Math.abs(sumaConsumos - monto) > 0.005;
  /**
   * El MISMO total que va a imprimir la hoja. Si no se declara cotizacion, el
   * total de este asunto es lo que se ha pagado de el: los anticipos previos
   * mas este tramite. Antes la pantalla decia «—» donde el papel ahora dice
   * «100%», y una pantalla que no cuenta lo mismo que el papel es peor que
   * una pantalla vacia.
   */
  const totalEfectivo = cot > 0 ? cot : previos + monto;
  // Se redondea igual que el imprimible --`Math.round(n * 100)`-- para que no
  // haya un 52.1% aqui y un 52% alla sobre el mismo numero.
  const pctDe = (x: number) =>
    totalEfectivo > 0 ? `${Math.round((x / totalEfectivo) * 100)}%` : '—';
  // Pasarse de la cotizacion no se bloquea: puede ser que el monto este mal, o
  // que la cotizacion haya cambiado. Solo quien captura sabe cual de las dos.
  const sobrepasa = cot > 0 && previos + monto > cot + 0.005;
  // Y si la anterior cotizaba otra cosa, se dice. No es un error --un monto
  // cotizado puede variar-- pero verlo sin querer es peor que verlo a tiempo.
  const cotAnterior = v.sp_anterior_id
    ? (anteriores.find((x) => x.id === v.sp_anterior_id)?.cotizacion ?? null)
    : null;
  const cambioCotizacion =
    cotAnterior != null && cot > 0 && Math.abs(Number(cotAnterior) - cot) > 0.005
      ? Number(cotAnterior)
      : null;

  /**
   * Lo que la factura propone, campo por campo.
   *
   * Un campo viene marcado si el formulario esta vacio o si ya dice lo mismo.
   * Si dice otra cosa, viene DESMARCADO y se ven los dos valores: pisar en
   * silencio lo que alguien escribio es como se pierde un dato sin que nadie
   * se entere de que lo hubo.
   */
  const camposLeidos: CampoLeido[] = useMemo(() => {
    if (!leida) return [];
    const provCat = (proveedores.data ?? []).find((x) => mismoNit(x.nit, leida.nitEmisor));
    const entCat = (entidades.data ?? []).filter((x) => mismoNit(x.nit, leida.nitReceptor));
    const filas: { clave: string; etiqueta: string; valor: string; actual: string }[] = [];
    const mete = (clave: string, etiqueta: string, valor: string | null, actual: string) => {
      if (valor == null || valor === '') return;
      filas.push({ clave, etiqueta, valor: String(valor), actual });
    };

    if (provCat) mete('proveedor_id', 'Proveedor', provCat.id, v.proveedor_id);
    mete('proveedor', 'Proveedor (texto)', provCat?.nombre ?? leida.nombreEmisor, v.proveedor);
    mete('nit', 'NIT', leida.nitEmisor, nitLimpio(v.nit));
    // Una sola entidad con ese NIT se puede elegir sin dudar; dos no.
    if (entCat.length === 1) {
      mete('entidad_id', 'Entidad que paga', entCat[0].id, v.entidad_id);
      mete('entidad', 'Entidad (texto)', entCat[0].nombre, v.entidad);
    }
    mete('monto', 'Monto', leida.total != null ? String(leida.total) : null, v.monto);
    mete('fecha', 'Fecha', leida.fecha, v.fecha);
    mete('concepto', 'Concepto', leida.descripcion, v.concepto);
    mete(
      'referencia',
      'Referencia',
      leida.serie && leida.numero ? `${leida.serie}-${leida.numero}` : leida.numero,
      v.referencia,
    );

    return filas.map((f) => ({ ...f, enConflicto: !!f.actual && f.actual !== f.valor }));
  }, [leida, proveedores.data, entidades.data, v]);

  function aplicarLeidos() {
    setV((p) => {
      const next = { ...p };
      for (const c of camposLeidos) {
        if (!marcados.has(c.clave)) continue;
        (next as unknown as Record<string, string>)[c.clave] = c.valor;
      }
      // El porcentaje se recalcula solo, como con cualquier cambio de monto.
      const cotN = Number(next.cotizacion);
      const monN = Number(next.monto);
      if (Number.isFinite(cotN) && cotN > 0 && Number.isFinite(monN)) {
        const a = Math.round((monN / cotN) * 10000) / 100;
        next.pct_anticipo = String(a);
        next.pct_pendiente = String(Math.max(0, Math.round((100 - a) * 100) / 100));
      }
      return next;
    });
    setLeida(null);
    setMarcados(new Set());
  }

  const provDeLaFactura = leida
    ? (proveedores.data ?? []).find((x) => mismoNit(x.nit, leida.nitEmisor))
    : undefined;
  const entsDeLaFactura = leida
    ? (entidades.data ?? []).filter((x) => mismoNit(x.nit, leida.nitReceptor))
    : [];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!v.monto || Number(v.monto) <= 0) {
      setError('Monto inválido.');
      return;
    }
    setError(null);
    await onSubmit(toInput(v));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Opcional, y arriba del todo porque ahorra teclear lo que sigue. */}
      <div className="flex items-center justify-between gap-3 rounded-md border border-sand bg-sand-l/40 px-3 py-2">
        <p className="text-xs text-dark-2">
          ¿Tienes la factura en PDF? Puedo leerla y proponerte los datos.{' '}
          <span className="text-dark-3">No es obligatorio.</span>
        </p>
        <LectorFacturaSP
          disabled={submitting}
          onLeida={(f, archivo) => {
            setLeida(f);
            onFacturaLeida?.(archivo);
          }}
        />
      </div>

      {leida && (
        <PanelFactura
          campos={camposLeidos}
          marcados={marcados}
          onMarcar={(clave) =>
            setMarcados((p) => {
              const n = new Set(p);
              if (n.has(clave)) n.delete(clave);
              else n.add(clave);
              return n;
            })
          }
          onAplicar={aplicarLeidos}
          onDescartar={() => {
            setLeida(null);
            setMarcados(new Set());
            onFacturaLeida?.(null);
          }}
          proveedor={{
            estado: !leida.nitEmisor ? 'sin-nit' : provDeLaFactura ? 'encontrado' : 'nuevo',
            nombre: provDeLaFactura?.nombre ?? leida.nombreEmisor,
            nit: leida.nitEmisor,
          }}
          entidad={{
            estado: !leida.nitReceptor
              ? 'sin-nit'
              : entsDeLaFactura.length > 1
                ? 'ambigua'
                : entsDeLaFactura.length === 1
                  ? 'encontrada'
                  : 'no-esta',
            nombre: entsDeLaFactura[0]?.nombre ?? leida.nombreReceptor,
          }}
        />
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TextInput name="fecha" label="Fecha *" type="date" value={v.fecha} onChange={(e) => upd('fecha', e.target.value)} required />
        <Select
          name="status_id"
          label="Status (catálogo SP)"
          value={v.status_id}
          onChange={(e) => {
            const id = e.target.value;
            const opt = (statusSpList.data ?? []).find((x) => x.id === id);
            setV((p) => {
              const next = { ...p, status_id: id };
              // Sync enum legacy con un mapeo razonable.
              if (opt) {
                const name = opt.nombre.toLowerCase();
                if (name.includes('pagado')) next.status = 'Pagado';
                else if (name.includes('firmado')) next.status = 'Aprobado';
                else if (name.includes('procesad')) next.status = 'Aprobado';
                else if (name.includes('present')) next.status = 'Aprobado';
                else if (name.includes('generado')) next.status = 'Programado';
                else if (name.includes('firma')) next.status = 'Programado';
              }
              return next;
            });
          }}
        >
          <option value="">— elegir —</option>
          {(statusSpList.data ?? []).filter((s) => s.activo).map((s) => (
            <option key={s.id} value={s.id}>{s.orden}. {s.nombre}</option>
          ))}
        </Select>
        <Select name="tipo" label="Medio" value={v.tipo} onChange={(e) => upd('tipo', e.target.value as PagoTipo)}>
          <option value="transferencia">Transferencia</option>
          <option value="cheque">Cheque</option>
          <option value="efectivo">Efectivo</option>
          <option value="tarjeta">Tarjeta</option>
          <option value="otro">Otro</option>
        </Select>
      </div>

      <Select name="tipo_label" label="Tipo de pago" value={v.tipo_label} onChange={(e) => upd('tipo_label', e.target.value)}>
        {PAGO_TIPO_LABELS.map((t) => <option key={t} value={t}>{t}</option>)}
      </Select>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select name="entidad_id" label="Entidad" value={v.entidad_id} onChange={(e) => upd('entidad_id', e.target.value)}>
          <option value="">—</option>
          {(entidades.data ?? []).map((x) => (<option key={x.id} value={x.id}>{x.nombre}</option>))}
        </Select>
        <TextInput name="entidad" label="Entidad (texto)" value={v.entidad} onChange={(e) => upd('entidad', e.target.value)} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Select name="proveedor_id" label="Proveedor" value={v.proveedor_id} onChange={(e) => upd('proveedor_id', e.target.value)}>
          <option value="">—</option>
          {(proveedores.data ?? []).map((x) => (<option key={x.id} value={x.id}>{x.nombre}</option>))}
        </Select>
        <TextInput name="proveedor" label="Proveedor (texto)" value={v.proveedor} onChange={(e) => upd('proveedor', e.target.value)} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextInput name="nit" label="NIT" value={v.nit} onChange={(e) => upd('nit', e.target.value)} />
        <TextArea name="concepto" label="Concepto" value={v.concepto} onChange={(e) => upd('concepto', e.target.value)} rows={2} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextInput name="monto" label="Monto *" type="number" min="0" step="0.01" value={v.monto} onChange={(e) => upd('monto', e.target.value)} required />
        <Select name="moneda" label="Moneda" value={v.moneda} onChange={(e) => upd('moneda', e.target.value as Currency)}>
          <option value="GTQ">GTQ</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
          <option value="GBP">GBP</option>
        </Select>
      </div>

      {/* ESTE BLOQUE YA NO SE ESCONDE.

          El cuadro es del anticipo Y DE LA LIQUIDACION --asi lo dice el propio
          formato: «Llenar para tramites de anticipo y liquidacion»--. Primero
          solo salia si el tipo decia «Anticipo»; luego tambien si habia cadena
          o cotizacion. Seguia siendo una adivinanza sobre la intencion, y
          fallo: una SP de TC-Reintegro nacida de un aviso de Consumos TC
          imprimia el recuadro vacio Y NO TENIA DONDE LLENARLO. El campo
          existia; para ese tipo de solicitud, no se mostraba.

          Ahora sale siempre. Dejarlo vacio es una respuesta valida --«no hay
          un proyecto aparte»-- y el papel imprime lo que eso significa: este
          tramite cubre el 100%. Esconder un campo para ahorrar una linea
          cuesta mas que la linea. */}
      <fieldset className="rounded-md border border-gold/40 bg-gold-light/30 p-3">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-gold">
            Monto del proyecto y anticipos · {v.tipo_label}
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <TextInput
              name="cotizacion"
              label="Cotización total"
              type="number"
              min="0"
              step="0.01"
              value={v.cotizacion}
              onChange={(e) => upd('cotizacion', e.target.value)}
              hint="Vacío = este trámite lo cubre entero"
            />
            <Select
              name="sp_anterior_id"
              label="Continúa a"
              value={v.sp_anterior_id}
              onChange={(e) => upd('sp_anterior_id', e.target.value)}
              hint={
                v.proveedor_id
                  ? 'La solicitud anterior de este proyecto'
                  : 'Elige primero el proveedor'
              }
            >
              <option value="">— ninguna, es la primera —</option>
              {anteriores.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.serial ?? '(sin serial)'} · {a.fecha} · {a.moneda}{' '}
                  {Number(a.monto).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </option>
              ))}
            </Select>
            <TextInput
              name="pct_anticipo"
              label="% de este trámite"
              type="text"
              value={
                totalEfectivo > 0 ? `${pctDe(monto)} (${v.moneda} ${monto.toFixed(2)})` : '—'
              }
              onChange={() => undefined}
              readOnly
              hint={cot > 0 ? 'monto entre cotización (auto)' : 'sobre el total de abajo (auto)'}
            />
          </div>

          {/* El mismo cuadro que va al papel, antes de guardarlo. Se ve aqui
              para que el descuadre se note al capturarlo y no al imprimirlo.
              Sale SIEMPRE, no solo con cotizacion declarada: sin ella el total
              es previos + este tramite, que es justo lo que imprime la hoja. */}
          {totalEfectivo > 0 && (
            <table className="mt-3 w-full border-separate border-spacing-0 text-xs">
              <tbody>
                <tr className="text-dark-3">
                  <td className="pb-1">Descripción</td>
                  <td className="pb-1 text-right">Monto</td>
                  <td className="w-16 pb-1 text-right">%</td>
                </tr>
                <tr>
                  <td className="border-t border-sand py-1">Anticipos previos</td>
                  <td className="border-t border-sand py-1 text-right tabular-nums">
                    {v.moneda} {previos.toFixed(2)}
                  </td>
                  <td className="border-t border-sand py-1 text-right">{pctDe(previos)}</td>
                </tr>
                <tr>
                  <td className="border-t border-sand py-1">Solicitado en este trámite</td>
                  <td className="border-t border-sand py-1 text-right tabular-nums">
                    {v.moneda} {monto.toFixed(2)}
                  </td>
                  <td className="border-t border-sand py-1 text-right">{pctDe(monto)}</td>
                </tr>
                <tr className="font-bold">
                  <td className="border-t border-dark-3 py-1">Total de pagos</td>
                  <td className="border-t border-dark-3 py-1 text-right tabular-nums">
                    {v.moneda} {(previos + monto).toFixed(2)}
                  </td>
                  <td className="border-t border-dark-3 py-1 text-right">
                    {pctDe(previos + monto)}
                  </td>
                </tr>
              </tbody>
            </table>
          )}

          {sobrepasa && (
            <p className="mt-2 rounded-md border border-rust/40 bg-rust-l px-3 py-2 text-xs text-rust">
              Con esta solicitud el proyecto suma <b>{v.moneda} {(previos + monto).toFixed(2)}</b>,
              más que la cotización de <b>{v.moneda} {cot.toFixed(2)}</b>. Si la cotización
              cambió, actualízala aquí; si no, revisa el monto.
            </p>
          )}

          {cambioCotizacion != null && (
            <p className="mt-2 rounded-md border border-gold/40 bg-gold-light px-3 py-2 text-xs text-dark-2">
              La solicitud anterior cotizaba <b>{v.moneda} {cambioCotizacion.toFixed(2)}</b>.
              Los porcentajes de esta hoja salen contra <b>{v.moneda} {cot.toFixed(2)}</b>, que es
              lo que ella declara.
            </p>
          )}
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TextInput name="referencia" label="Referencia" value={v.referencia} onChange={(e) => upd('referencia', e.target.value)} hint="N° cheque / transf" />
        <TextInput name="banco" label="Banco" value={v.banco} onChange={(e) => upd('banco', e.target.value)} />
        <Select name="autorizador_id" label="Autorizó (Personal JD)" value={v.autorizador_id} onChange={(e) => upd('autorizador_id', e.target.value)}>
          <option value="">— elegir —</option>
          {(autorizadores.data ?? []).map((a) => (
            <option key={a.id} value={a.id}>{a.iniciales ? `${a.iniciales} · ` : ''}{a.nombre}</option>
          ))}
        </Select>
      </div>

      <fieldset className="rounded-md border border-sand p-4">
        <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-dark-2">
          Consumos de TC que cubre
        </legend>

        {deLaBandeja.size > 0 && (
          <p className="mb-2 rounded-md border border-teal/40 bg-teal-l/40 px-3 py-2 text-xs text-teal-d">
            {deLaBandeja.size === 1
              ? 'Un consumo llegó desde la bandeja de Pagos y ya está enlazado.'
              : `${deLaBandeja.size} consumos llegaron desde la bandeja de Pagos y ya están enlazados.`}{' '}
            No hace falta volver a elegirlos. Para soltarlos, usa «Revertir» en la bandeja.
          </p>
        )}

        <TextInput
          name="busca_consumo"
          label="Buscar"
          value={buscaConsumo}
          onChange={(e) => setBuscaConsumo(e.target.value)}
          placeholder="Voucher, proveedor o concepto…"
        />

        <div className="mt-2 max-h-56 overflow-y-auto rounded-md border border-sand">
          {consumosVisibles.length === 0 ? (
            <p className="p-3 text-xs text-dark-3">Ningún consumo coincide.</p>
          ) : (
            consumosVisibles.map((c) => {
              const fijo = deLaBandeja.has(c.id);
              return (
                <label
                  key={c.id}
                  className={`flex items-start gap-2 border-b border-sand px-3 py-1.5 text-xs last:border-b-0 ${
                    fijo ? 'bg-teal-l/30' : 'hover:bg-sand-l/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={consumoIds.includes(c.id)}
                    disabled={fijo}
                    onChange={() => alternarConsumo(c.id)}
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-teal disabled:opacity-60"
                    title={fijo ? 'Viene de la bandeja de Pagos' : 'Cubrir este consumo'}
                  />
                  <span className="flex-1">
                    <b>{c.voucher_num ?? '—'}</b> · {c.proveedor}
                    <span className="text-dark-3"> · {c.concepto.slice(0, 44)}</span>
                  </span>
                  <span className="shrink-0 font-mono font-semibold">
                    {c.moneda} {Number(c.monto).toFixed(2)}
                  </span>
                </label>
              );
            })
          )}
        </div>

        {consumoIds.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-dark-2">
              {consumoIds.length} consumo{consumoIds.length === 1 ? '' : 's'} ·{' '}
              <b className="font-mono">{v.moneda} {sumaConsumos.toFixed(2)}</b>
            </span>
            {descuadre && (
              <span className="rounded-md border border-gold/50 bg-gold-light px-2 py-1 text-dark-2">
                El monto de la solicitud dice <b>{v.moneda} {monto.toFixed(2)}</b>.{' '}
                <button
                  type="button"
                  onClick={() => upd('monto', sumaConsumos.toFixed(2))}
                  className="font-semibold text-teal-d underline"
                >
                  Usar {v.moneda} {sumaConsumos.toFixed(2)}
                </button>
              </span>
            )}
          </div>
        )}
      </fieldset>

      <TextArea name="notas" label="Notas" value={v.notas} onChange={(e) => upd('notas', e.target.value)} />

      {error && <p className="rounded-md border border-rust/30 bg-rust-l px-3 py-2 text-sm text-rust">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="rounded-md border border-sand px-4 py-2 text-sm font-semibold text-dark-2 hover:bg-sand-l">Cancelar</button>
        <button type="submit" disabled={submitting} className="rounded-md bg-teal px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-d disabled:opacity-60">
          {submitting ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}
