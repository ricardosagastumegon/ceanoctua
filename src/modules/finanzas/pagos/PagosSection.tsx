import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { PrintableModal } from '@/components/ui/PrintableModal';
import { StepTracker } from '@/components/ui/StepTracker';
import { useToast } from '@/components/ui/Toast';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { describeError } from '@/modules/admin/hooks';
import { KPI } from '@/modules/dashboard/widgets';
import { formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import {
  useAdvancePago,
  useStepBackPago,
  sumaDeLaCadena,
  useCadenaSP,
  useCreatePago,
  useDeletePago,
  usePagos,
  useUpdatePago,
  useUploadPagoComprobante,
} from './hooks';
import {
  ENTIDAD_DEL_ORIGEN,
  ExpedienteDeLaSP,
  useFirmaDePago,
  useOrigenes,
} from './ExpedienteDeLaSP';
import { BotonSPConAdjuntos } from './SPConAdjuntos';
import { PAGO_STEPS, PAGO_TIPO_COLORS, type Pago, type PagoInsert } from './api';
import { PedirFirmaModal } from '@/modules/cea/firmas/PedirFirmaModal';
import { EnviarATesoreriaModal } from '@/modules/tesoreria/EnviarATesoreria';
import { useCancelarFirma, useFirmasPendientes } from '@/modules/cea/firmas/hooks';
import { PagoForm } from './PagoForm';
import { PagoPrintable } from './PagoPrintable';
import { SolicitudPagoPrintable } from './SolicitudPagoPrintable';
import { NotificacionesPanel, PAGOS_NOTIF_KEY } from './NotificacionesPanel';
import {
  CONSUMOS_DE_PAGO_KEY,
  fijarConsumosDePago,
  useConsumosDePago,
} from './consumosCubiertos';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { CsvImporter, type ColumnMapping } from '@/components/ui/CsvImporter';
import { useAutorizadores, useEntidades, useProveedores, useStatusSp } from '@/modules/admin/hooks';

function fmt(n: number, currency: string): string {
  if (currency === 'GTQ') return formatMoney(Number(n));
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(n));
}

const estadoBg: Record<Pago['status'], string> = {
  Programado: 'bg-sand text-dark',
  Aprobado: 'bg-blue-light text-blue',
  Pagado: 'bg-teal-l text-teal-d',
  Conciliado: 'bg-teal text-white',
  Anulado: 'bg-rust-l text-rust',
  Devuelto: 'bg-rust text-white',
};

/**
 * EL PASO, LEIDO COMO COLOR.
 *
 * «No entiendo cual es la regla de como se muestran las SP. A veces cuando
 * les avanzo en el estatus se me mueven de lugar. Quiza ponele degrade de
 * color mientras va avanzando el status.»
 *
 * Son dos problemas y tienen respuestas opuestas. El orden ahora es fijo
 * --fecha y correlativo, que no cambian al avanzar-- justamente para que la
 * tarjeta NO se mueva. Pero entonces el avance deja de verse en la posicion,
 * y hay que verlo en otro lado: en el canto izquierdo, que se va llenando de
 * color conforme la solicitud recorre sus seis pasos.
 *
 * Ordenar POR estado era la otra opcion y es la que se descarto: pondria
 * juntas las del mismo paso, pero cada avance volveria a barajar la lista,
 * que es el sintoma del que ella se queja.
 *
 * De arena a verde: lo palido esta empezando, lo oscuro va llegando, lo
 * verde ya se pago.
 */
const COLOR_DEL_PASO: { bg: string; fg: string }[] = [
  { bg: '#d4cba0', fg: '#321201' }, // Generado · arena
  { bg: '#9fc9cc', fg: '#321201' }, // En solicitud de firma
  { bg: '#5aa8ad', fg: '#321201' }, // Firmado
  { bg: '#077e84', fg: '#ffffff' }, // Presentado · teal pleno
  { bg: '#055a5f', fg: '#ffffff' }, // Procesado
  { bg: '#2a6e24', fg: '#ffffff' }, // Pagado · verde
];

/** El tono del paso, sin reventar si algun dia hay un septimo. */
const tonoDelPaso = (i: number) => COLOR_DEL_PASO[i] ?? COLOR_DEL_PASO[0];

export function PagosSection({
  canEdit,
  puedeDeshacer,
  resaltar,
}: {
  canEdit: boolean;
  /** Devolver una solicitud un paso atras. Solo el administrador. */
  puedeDeshacer?: boolean;
  /** Serial de la solicitud a la que se vino, si se llegó desde el tablero. */
  resaltar?: string | null;
}) {
  // Traerla a la vista y marcarla. Sin esto, quien llega desde su tablero cae
  // en una lista de solicitudes parecidas y tiene que adivinar cuál era.
  const resaltada = useRef<HTMLLIElement | null>(null);
  useEffect(() => {
    if (!resaltar) return;
    const t = setTimeout(() => {
      resaltada.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 350);
    return () => clearTimeout(t);
  }, [resaltar]);

  const query = usePagos();
  const create = useCreatePago();
  const update = useUpdatePago();
  const advance = useAdvancePago();
  const stepBack = useStepBackPago();
  const upload = useUploadPagoComprobante();
  const remove = useDeletePago();
  const toast = useToast();
  const confirm = useConfirm();

  const [editing, setEditing] = useState<Pago | null | undefined>(undefined);
  /** Notificación que originó el form abierto — se marca procesada al guardar. */
  const [fromNotifs, setFromNotifs] = useState<string[]>([]);
  const [pidiendoFirma, setPidiendoFirma] = useState<Pago | null>(null);
  /**
   * La SP ya firmada se le baja al Tesorero. Antes era un viaje de papel; ahora
   * tambien cruza por `envios`, que es lo unico que pasa entre dos usuarios.
   */
  const [enviandoATesoreria, setEnviandoATesoreria] = useState<Pago | null>(null);
  /**
   * Lo que el Tesorero no puede consultar por su cuenta y sin embargo sale en
   * el papel: los avisos que originaron la SP y quien la firmo. Se leen aqui
   * --donde si hay permiso-- y viajan congelados dentro del envio, igual que
   * el documento de una solicitud de vale.
   */
  const origenesDelEnvio = useOrigenes(
    enviandoATesoreria ?? ({ id: '', origen_notificacion_id: null } as unknown as Pago),
  );
  const cadenaDelEnvio = useCadenaSP(enviandoATesoreria?.id ?? null);
  // El PDF que el lector de facturas abrio. Se adjunta al expediente despues
  // de guardar: en una SP nueva el documento todavia no tiene id al que
  // colgarlo, y hacerla subir dos veces el mismo archivo seria absurdo.
  const [facturaPdf, setFacturaPdf] = useState<File | null>(null);
  /**
   * Los consumos de tarjeta que la solicitud abierta va a cubrir, y cuales
   * de ellos vinieron de la bandeja.
   *
   * Los de la bandeja NO se eligen a mano: cada aviso de Consumos TC ya
   * trae su consumo en `origen_id`, asi que al armar la solicitud desde la
   * bandeja el enlace se conoce antes de abrir el formulario. Pedirselo otra
   * vez seria hacerle elegir dos veces lo mismo.
   */
  const [consumoIds, setConsumoIds] = useState<string[]>([]);
  const [consumosBandeja, setConsumosBandeja] = useState<string[]>([]);
  const firmaDelEnvio = useFirmaDePago(enviandoATesoreria?.id ?? null);
  const pendientesQ = useFirmasPendientes();
  const cancelarFirma = useCancelarFirma();

  /**
   * Retirar una firma ya pedida.
   *
   * Pedirla dos veces creaba dos documentos y quien firma veia el mismo pago
   * repetido. Ahora el boton cambia de color cuando ya se pidio, y volver a
   * tocarlo pregunta si se quiere retirar.
   */
  async function retirarFirma(firmaId: string, titulo: string) {
    const ok = await confirm({
      title: 'Retirar la solicitud de firma',
      message: (
        <>
          <strong>{titulo}</strong> ya está esperando firma. ¿Retirar esa solicitud? Desaparece
          del tablero de quien tenía que firmarla.
        </>
      ),
      danger: true,
      confirmLabel: 'Retirar',
    });
    if (!ok) return;
    try {
      await cancelarFirma.mutateAsync(firmaId);
      toast.success('Solicitud de firma retirada.');
    } catch (e) {
      toast.error(describeError(e));
    }
  }
  const [verPagadas, setVerPagadas] = useState(false);
  const [buscaPagada, setBuscaPagada] = useState('');
  const [viewing, setViewing] = useState<Pago | null>(null);
  /**
   * El expediente que respalda la solicitud: facturas, vales, ordenes de
   * despacho, contrasenas y el control de vales. El papel oficial no los
   * lista --dice «se adjuntan»-- asi que tienen que estar en algun sitio.
   *
   * No va dentro de la vista imprimible: ahi acabaria en el papel. Y no se
   * confunde con el «Comprobante», que es otra cosa --el del pago ya
   * ejecutado, un solo archivo y al final.
   */
  const [adjuntos, setAdjuntos] = useState<Pago | null>(null);
  const hojaFormato = useRef<HTMLDivElement | null>(null);
  const [formato, setFormato] = useState<Pago | null>(null);
  const [filterTipo, setFilterTipo] = useState('');
  const [filterStep, setFilterStep] = useState<string>('');
  const fileInputs = useRef<Record<string, HTMLInputElement | null>>({});
  const [importerOpen, setImporterOpen] = useState(false);
  const entidadesList = useEntidades();
  const proveedoresList = useProveedores();
  const autorizadoresList = useAutorizadores();
  const statusSpList = useStatusSp();

  const entidadByNombre = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of entidadesList.data ?? []) m.set(e.nombre.toLowerCase().trim(), e.id);
    return m;
  }, [entidadesList.data]);
  const proveedorByNombre = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of proveedoresList.data ?? []) m.set(p.nombre.toLowerCase().trim(), p.id);
    return m;
  }, [proveedoresList.data]);
  const autorizadorByNombre = useMemo(() => {
    const m = new Map<string, string>();
    for (const a of autorizadoresList.data ?? []) m.set(a.nombre.toLowerCase().trim(), a.id);
    return m;
  }, [autorizadoresList.data]);
  const statusSpByNombre = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of statusSpList.data ?? []) m.set(s.nombre.toLowerCase().trim(), s.id);
    return m;
  }, [statusSpList.data]);

  const importMappings: ColumnMapping<PagoInsert>[] = [
    { headerAlias: 'fecha|date', field: 'fecha', required: true },
    { headerAlias: 'proveedor|supplier', field: 'proveedor' },
    { headerAlias: 'proveedor_id|proveedor_nombre', field: 'proveedor_id', transform: (s) =>
      proveedorByNombre.get(s.toLowerCase().trim()) ?? null,
    },
    { headerAlias: 'entidad|company', field: 'entidad' },
    { headerAlias: 'entidad_id|entidad_nombre', field: 'entidad_id', transform: (s) =>
      entidadByNombre.get(s.toLowerCase().trim()) ?? null,
    },
    { headerAlias: 'nit', field: 'nit' },
    { headerAlias: 'concepto|description', field: 'concepto' },
    { headerAlias: 'monto|amount|total', field: 'monto', required: true, transform: (s) => Number(s.replace(/[^0-9.-]/g, '')) },
    { headerAlias: 'moneda|currency', field: 'moneda', transform: (s) => {
      const v = s.toUpperCase().trim();
      return ['GTQ', 'USD', 'EUR', 'GBP'].includes(v) ? v : 'GTQ';
    } },
    { headerAlias: 'tipo_label|tipo_pago|tipo|payment_type', field: 'tipo_label' },
    { headerAlias: 'tipo_cambio|tc|exchange_rate', field: 'tipo_cambio', transform: (s) => Number(s) || null },
    { headerAlias: 'pct_anticipo|anticipo|%anticipo', field: 'pct_anticipo', transform: (s) => Number(s) || null },
    { headerAlias: 'referencia|ref', field: 'referencia' },
    { headerAlias: 'banco|bank', field: 'banco' },
    { headerAlias: 'autorizo|autorizador|autorizado_por', field: 'autorizador_id', transform: (s) =>
      autorizadorByNombre.get(s.toLowerCase().trim()) ?? null,
    },
    { headerAlias: 'status_sp|status_nombre', field: 'status_id', transform: (s) =>
      statusSpByNombre.get(s.toLowerCase().trim()) ?? null,
    },
  ];

  // ---- Firmas vinculadas a estos pagos ----
  const qc = useQueryClient();
  const firmasByPago = useQuery({
    queryKey: ['pagos', 'firma_counts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('firmas')
        .select('id, pago_id, status_firma')
        .not('pago_id', 'is', null)
        .is('deleted_at', null);
      if (error) throw error;
      const map = new Map<string, { count: number; firmadas: number }>();
      for (const row of data ?? []) {
        const pid = row.pago_id as string;
        const prev = map.get(pid) ?? { count: 0, firmadas: 0 };
        prev.count += 1;
        if (row.status_firma === 'firmado') prev.firmadas += 1;
        map.set(pid, prev);
      }
      return map;
    },
  });


  /**
   * Una notificación existe solo para pedir una acción: cuando esa acción ya
   * se generó deja de estar pendiente y sale del panel. No se borra — queda
   * con `procesado_at` para poder rastrear qué la cerró.
   */
  const marcarNotifProcesada = useMutation({
    mutationFn: async ({ ids, pagoId }: { ids: string[]; pagoId: string }) => {
      // `pago_id` es lo que convierte la notificación en rastro: sin él no hay
      // forma de saber qué liquidaciones cubrió una solicitud.
      const { error } = await supabase
        .from('pagos_notificaciones')
        .update({ procesado: true, procesado_at: new Date().toISOString(), pago_id: pagoId })
        .in('id', ids);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: PAGOS_NOTIF_KEY }),
  });

  const all = query.data ?? [];

  const filtered = useMemo(() => {
    return all.filter((p) => {
      if (filterTipo && (p.tipo_label ?? '') !== filterTipo) return false;
      if (filterStep !== '' && p.step_idx !== Number(filterStep)) return false;
      return true;
    });
  }, [all, filterTipo, filterStep]);

  /**
   * Una solicitud que termino su flujo ya no se trabaja, se consulta. Mezclarla
   * con las que estan en curso alarga la pantalla y esconde lo que falta hacer,
   * que es justo lo que se viene a ver.
   */
  const enCurso = useMemo(
    () => filtered.filter((p) => p.step_idx < PAGO_STEPS.length - 1),
    [filtered],
  );

  const pagadas = useMemo(() => {
    const base = filtered.filter((p) => p.step_idx >= PAGO_STEPS.length - 1);
    const q = buscaPagada.trim().toLowerCase();
    if (!q) return base;
    return base.filter((p) =>
      [p.serial, p.proveedor, p.entidad, p.concepto, p.nit, p.referencia]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [filtered, buscaPagada]);

  const kpis = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0];
    for (const p of all) {
      if (p.step_idx >= 0 && p.step_idx < counts.length) counts[p.step_idx]++;
    }
    return counts;
  }, [all]);

  const tiposDistinct = useMemo(() => {
    const s = new Set<string>();
    for (const p of all) if (p.tipo_label) s.add(p.tipo_label);
    return Array.from(s).sort();
  }, [all]);

  function closeForm() {
    setFacturaPdf(null);
    setEditing(undefined);
    setFromNotifs([]);
    setConsumoIds([]);
    setConsumosBandeja([]);
  }

  /**
   * Lo que la solicitud ABIERTA ya cubre, para precargar el formulario.
   * Al crear una nueva no hay nada que leer; al editar, sale de la tabla.
   */
  const consumosGuardados = useConsumosDePago(editing?.id ? editing.id : null);

  /**
   * Cuelga la factura leida del expediente de la SP.
   *
   * Falla en voz baja a proposito: el pago YA se guardo, y un adjunto que no
   * subio no tiene por que parecer que se perdio la solicitud. Se avisa y se
   * sigue --el expediente admite subirlo a mano.
   */
  async function adjuntarFactura(pagoId: string, file: File) {
    const limpio = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `pago/${pagoId}/${Date.now()}_${limpio}`;
    try {
      const { error } = await supabase.storage.from('documentos').upload(path, file, {
        contentType: file.type || undefined,
        upsert: false,
      });
      if (error) throw error;
      const { error: e2 } = await supabase.from('documentos').insert({
        nombre: file.name,
        tipo_mime: file.type || null,
        tamano_bytes: file.size,
        storage_path: path,
        entidad_tipo: 'pago',
        entidad_id: pagoId,
      });
      if (e2) {
        await supabase.storage.from('documentos').remove([path]);
        throw e2;
      }
    } catch (err) {
      toast.error(`La solicitud se guardó, pero la factura no se adjuntó: ${describeError(err)}`);
    }
  }

  /**
   * Deja escrito qué consumos de tarjeta cubre la solicitud.
   *
   * Falla en voz baja, igual que el adjunto de la factura: la solicitud YA
   * existe, y que un enlace no se escribiera no es razón para que parezca
   * que se perdió el pago. Se avisa con el motivo y se sigue; el enlace se
   * puede volver a poner desde «Editar».
   */
  async function guardarConsumos(pagoId: string) {
    try {
      await fijarConsumosDePago(pagoId, consumoIds);
      await qc.invalidateQueries({ queryKey: [CONSUMOS_DE_PAGO_KEY] });
    } catch (err) {
      toast.error(
        `La solicitud se guardó, pero el enlace a los consumos no: ${describeError(err)}`,
      );
    }
  }

  async function handleSave(values: PagoInsert) {
    try {
      if (editing && editing.id) {
        await update.mutateAsync({ id: editing.id, patch: values });
        if (facturaPdf) await adjuntarFactura(editing.id, facturaPdf);
        await guardarConsumos(editing.id);
        toast.success('Pago actualizado.');
      } else {
        // El origen se guarda en el pago: sin esto la notificación que lo
        // disparó queda huérfana y no hay forma de auditar el vínculo. Cuando
        // son varias, la columna guarda la primera y el resto queda amarrado
        // por `pago_id` en cada notificación.
        const creado = await create.mutateAsync(
          fromNotifs.length > 0
            ? { ...values, origen_notificacion_id: fromNotifs[0] }
            : values,
        );
        if (facturaPdf) await adjuntarFactura(creado.id, facturaPdf);
        await guardarConsumos(creado.id);
        if (fromNotifs.length > 0) {
          try {
            await marcarNotifProcesada.mutateAsync({ ids: fromNotifs, pagoId: creado.id });
            toast.success(
              fromNotifs.length === 1
                ? 'Pago creado. Notificación procesada.'
                : `Pago creado. ${fromNotifs.length} notificaciones procesadas.`,
            );
          } catch (e) {
            // El pago sí se creó: no lo revertimos por esto, solo avisamos.
            toast.error(`Pago creado, pero la notificación sigue pendiente: ${describeError(e)}`);
          }
        } else {
          toast.success('Pago creado.');
        }
      }
      closeForm();
    } catch (e) {
      toast.error(describeError(e));
    }
  }
  async function handleAdvance(pago: Pago) {
    try { await advance.mutateAsync({ id: pago.id, current: pago }); }
    catch (e) { toast.error(describeError(e)); }
  }
  /**
   * Un paso atras. Se pregunta siempre: es corregir un documento financiero
   * que ya habia avanzado, y la pregunta es lo que separa «me equivoque» de
   * «le di sin querer otra vez».
   */
  async function handleStepBack(pago: Pago) {
    const desde = PAGO_STEPS[pago.step_idx] ?? 'el paso actual';
    const hacia = PAGO_STEPS[pago.step_idx - 1] ?? 'el anterior';
    const ok = await confirm({
      title: `Devolver ${pago.serial ?? 'la solicitud'} un paso`,
      message: `Vuelve de «${desde}» a «${hacia}», y se borra la fecha de «${desde}». Queda registrado en auditoría.`,
    });
    if (!ok) return;
    try {
      await stepBack.mutateAsync(pago.id);
      toast.success(`Devuelta a «${hacia}».`);
    } catch (e) {
      toast.error(describeError(e));
    }
  }
  async function handleUpload(pago: Pago, file: File | null) {
    if (!file) return;
    try { await upload.mutateAsync({ id: pago.id, file }); toast.success('Comprobante cargado.'); }
    catch (e) { toast.error(describeError(e)); }
  }
  async function handleDelete(pago: Pago) {
    const ok = await confirm({
      title: 'Borrar pago',
      message: <>¿Borrar <strong>{pago.serial ?? pago.proveedor ?? pago.id}</strong>?</>,
      danger: true,
      confirmLabel: 'Borrar',
    });
    if (!ok) return;
    try { await remove.mutateAsync(pago.id); toast.success('Borrado.'); }
    catch (e) { toast.error(describeError(e, 'delete')); }
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold text-dark">Pagos · Solicitudes</h2>
          <p className="mt-1 text-sm text-dark-2">
            Flujo de 6 pasos: Generado → Firma → Firmado → Presentado → Procesado → Pagado.
          </p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setImporterOpen(true)}
              className="rounded-md border border-teal/40 px-3 py-2 text-sm font-semibold text-teal-d hover:bg-teal-l"
            >
              ⬆ Importar
            </button>
            <button
              type="button"
              onClick={() => { setFromNotifs([]); setEditing(null); }}
              className="rounded-md bg-teal px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-d"
            >
              + Nueva solicitud
            </button>
          </div>
        )}
      </header>

      {/*
        Dos columnas solo cuando HAY bandeja de avisos.
        Al esconderla para quien solo firma, la rejilla seguia declarando
        `280px 1fr` y el contenido --que pasaba a ser el primer hijo-- caia
        en la columna estrecha: la pantalla entera de Pagos quedaba metida en
        280 px. Se vio en el usuario de Lissa y no en el de Javier solo
        porque el no tiene ninguna solicitud todavia y el hueco vacio no
        delata el ancho.
      */}
      <div
        className={`grid grid-cols-1 gap-4 ${canEdit ? 'lg:grid-cols-[280px_1fr]' : ''}`}
      >
        {/*
          La bandeja de avisos es de quien ARMA las solicitudes. Quien solo
          firma ve ahora unicamente las suyas, y un panel con un boton de
          «Nueva solicitud» que no puede usar es ruido en su pantalla.
        */}
        {canEdit && (
        <NotificacionesPanel
          onCreateFromNotifs={(notifs) => {
            if (notifs.length === 0) return;
            const primera = notifs[0];
            // Los avisos de Consumos TC ya SON los consumos: su `origen_id`
            // es la fila de `tc_consumos`. El enlace se conoce aqui, antes
            // de abrir el formulario, asi que no hay que volver a pedirlo.
            const deConsumos = notifs
              .filter((n) => n.origen_tipo === 'consumo_tc')
              .map((n) => n.origen_id);
            setConsumosBandeja(deConsumos);
            setConsumoIds(deConsumos);
            void prellenarDesdeNotificacion(primera).then((extra) => {
              // Pre-rellena los campos del nuevo pago con los datos del origen.
              setFromNotifs(notifs.map((n) => n.id));
              setEditing({
                id: '',
                monto: notifs.reduce((a, n) => a + (Number(n.monto) || 0), 0),
                moneda: (primera.moneda as 'GTQ' | 'USD' | 'EUR' | 'GBP') ?? 'GTQ',
                concepto: conceptoDeNotificaciones(notifs),
                entidad_id: primera.entidad_id ?? null,
                origen_notificacion_id: primera.id,
                fecha: new Date().toISOString().slice(0, 10),
                ...extra,
              } as unknown as Pago);
            });
          }}
        />
        )}
      <div className="space-y-3">
      {/* KPIs por paso */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        {PAGO_STEPS.map((label, i) => (
          <KPI
            key={label}
            label={label}
            value={kpis[i]}
            tone={i === PAGO_STEPS.length - 1 ? 'success' : i === 0 ? 'default' : 'warn'}
          />
        ))}
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 gap-2 rounded-md border border-sand bg-white p-3 sm:grid-cols-3">
        <select value={filterTipo} onChange={(e) => setFilterTipo(e.target.value)} className="rounded border border-sand px-2 py-1.5 text-sm">
          <option value="">Todos los tipos</option>
          {tiposDistinct.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filterStep} onChange={(e) => setFilterStep(e.target.value)} className="rounded border border-sand px-2 py-1.5 text-sm">
          <option value="">Todos los pasos</option>
          {PAGO_STEPS.map((s, i) => <option key={s} value={i}>{i + 1}. {s}</option>)}
        </select>
        <button
          type="button"
          onClick={() => { setFilterTipo(''); setFilterStep(''); }}
          className="rounded-md border border-sand px-3 py-1.5 text-xs font-semibold text-dark-2 hover:bg-sand-l"
        >
          Limpiar filtros
        </button>
      </div>

      {query.isLoading ? (
        <p className="text-sm text-dark-3">Cargando…</p>
      ) : query.isError ? (
        <p className="text-sm text-rust">Error: {describeError(query.error)}</p>
      ) : enCurso.length === 0 ? (
        <p className="rounded-md border border-dashed border-sand bg-white p-6 text-center text-sm text-dark-3">
          {pagadas.length > 0
            ? 'Sin solicitudes en curso. Las que terminaron están abajo.'
            : 'Sin pagos.'}
        </p>
      ) : (
        <ul className="space-y-3">
          {enCurso.map((p) => {
            const isLast = p.step_idx >= PAGO_STEPS.length - 1;
            const tipoColor = p.tipo_label ? PAGO_TIPO_COLORS[p.tipo_label] : undefined;
            return (
              <li
                key={p.id}
                ref={resaltar && p.serial === resaltar ? resaltada : undefined}
                className={[
                  'rounded-card border bg-white p-4 shadow-sm',
                  // El canto izquierdo lleva el color del paso. Se pinta con
                  // `borderLeftColor` y no con una clase: son seis tonos de
                  // una escala, y Tailwind no compila lo que no ve escrito.
                  'border-l-4',
                  resaltar && p.serial === resaltar
                    ? 'border-gold ring-2 ring-gold/40'
                    : 'border-sand',
                ].join(' ')}
                style={
                  resaltar && p.serial === resaltar
                    ? undefined
                    : { borderLeftColor: tonoDelPaso(p.step_idx).bg }
                }
                title={`Paso ${p.step_idx + 1} de ${PAGO_STEPS.length} · ${PAGO_STEPS[p.step_idx] ?? ''}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {p.serial && <span className="font-mono text-xs font-semibold text-teal-d">{p.serial}</span>}
                      {p.tipo_label && tipoColor && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{ color: tipoColor.fg, background: tipoColor.bg }}
                        >
                          {p.tipo_label}
                        </span>
                      )}
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${estadoBg[p.status]}`}>
                        {p.status}
                      </span>
                      {/* El paso, en letra. El color del canto es rapido de
                          barrer pero no se puede LEER: puesto a elegir entre
                          los dos, el que no se discute es este. */}
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          background: tonoDelPaso(p.step_idx).bg,
                          color: tonoDelPaso(p.step_idx).fg,
                        }}
                      >
                        {p.step_idx + 1}/{PAGO_STEPS.length} · {PAGO_STEPS[p.step_idx] ?? ''}
                      </span>
                      {(() => {
                        const fc = firmasByPago.data?.get(p.id);
                        if (!fc || fc.count === 0) return null;
                        return (
                          <span
                            className="rounded-full bg-purple/10 px-2 py-0.5 text-[10px] font-semibold text-purple"
                            title={`${fc.firmadas}/${fc.count} firmadas`}
                          >
                            ✍️ {fc.firmadas}/{fc.count}
                          </span>
                        );
                      })()}
                    </div>
                    <h3 className="mt-1 font-medium text-dark">
                      {p.proveedor ?? '(sin proveedor)'}
                      {p.nit && <span className="ml-2 text-xs text-dark-3">NIT {p.nit}</span>}
                    </h3>
                    {p.concepto && <p className="text-sm text-dark-2">{p.concepto}</p>}
                    <p className="mt-1 text-xs text-dark-3">
                      {formatDate(p.fecha)} · <span className="font-mono font-semibold">{fmt(Number(p.monto), p.moneda)}</span>
                      {p.cotizacion && <> · TC {p.cotizacion}</>}
                      {p.pct_anticipo && p.pct_anticipo > 0 && <> · Anticipo {p.pct_anticipo}%</>}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => setViewing(p)}
                      className="rounded-md border border-teal/40 px-2 py-1 text-xs font-semibold text-teal-d hover:bg-teal-l"
                      title="Ver PDF"
                    >
                      👁
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormato(p)}
                      className="rounded-md border border-teal/40 px-2 py-1 text-xs font-semibold text-teal-d hover:bg-teal-l"
                      title="Formato oficial FZ-RG-0185 · listo para imprimir y firmar"
                    >
                      📄
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdjuntos(p)}
                      className="rounded-md border border-teal/40 px-2 py-1 text-xs font-semibold text-teal-d hover:bg-teal-l"
                      title="Expediente: facturas, vales, órdenes de despacho, contraseñas y control de vales"
                    >
                      📎 Expediente
                    </button>
                    {canEdit && (
                      <>
                      {/*
                        Deshabilitado mientras va: el servidor ya ignora el
                        segundo clic, pero que el boton no se deje pulsar es
                        lo que hace que no haya que confiar en eso.
                      */}
                      {!isLast && (
                        <button
                          type="button"
                          disabled={advance.isPending}
                          onClick={() => void handleAdvance(p)}
                          className="rounded-md bg-teal px-3 py-1 text-xs font-semibold text-white hover:bg-teal-d disabled:opacity-50"
                        >
                          → Siguiente
                        </button>
                      )}
                      {puedeDeshacer && p.step_idx > 0 && (
                        <button
                          type="button"
                          disabled={stepBack.isPending}
                          onClick={() => void handleStepBack(p)}
                          className="rounded-md border border-sand px-2 py-1 text-xs font-semibold text-dark-2 hover:bg-sand-l disabled:opacity-50"
                          title={`Devolver a «${PAGO_STEPS[p.step_idx - 1]}»`}
                        >
                          ← Atrás
                        </button>
                      )}
                      {(() => {
                        const pendiente = pendientesQ.data?.porPago.get(p.id);
                        return (
                          <button
                            type="button"
                            onClick={() =>
                              pendiente
                                ? void retirarFirma(pendiente, p.serial ?? p.proveedor ?? '')
                                : setPidiendoFirma(p)
                            }
                            className={
                              pendiente
                                ? 'rounded-md border border-gold bg-gold px-2 py-1 text-xs font-extrabold text-white hover:opacity-90'
                                : 'rounded-md border border-purple/40 bg-purple/10 px-2 py-1 text-xs font-semibold text-purple hover:bg-purple/20'
                            }
                            title={
                              pendiente
                                ? 'Ya está esperando firma. Tócalo para retirar la solicitud.'
                                : 'Crear solicitud de firma vinculada a este pago'
                            }
                          >
                            {pendiente ? '✍️ En firma' : '✍️ Firma'}
                          </button>
                        );
                      })()}
                      {p.step_idx === 2 && (
                        <button
                          type="button"
                          onClick={() => setEnviandoATesoreria(p)}
                          className="rounded-md border border-gold/50 bg-gold/15 px-2 py-1 text-xs font-semibold text-dark hover:bg-gold/25"
                          title="Ya está firmada: mandarla a la bandeja del tesorero"
                        >
                          🧾 Al tesorero
                        </button>
                      )}
                      {isLast && (
                        <span className="rounded-md bg-teal px-3 py-1 text-xs font-semibold text-white">✓ Pagado</span>
                      )}
                      {p.step_idx >= PAGO_STEPS.length - 1 && !p.comprobante_storage_path && (
                        <>
                          <input
                            ref={(el) => (fileInputs.current[p.id] = el)}
                            type="file"
                            accept="image/*,application/pdf"
                            className="hidden"
                            onChange={(e) => void handleUpload(p, e.target.files?.[0] ?? null)}
                          />
                          <button
                            type="button"
                            onClick={() => fileInputs.current[p.id]?.click()}
                            className="rounded-md border border-teal/40 px-3 py-1 text-xs font-semibold text-teal-d hover:bg-teal-l"
                          >
                            📎 Comprobante
                          </button>
                        </>
                      )}
                      {p.comprobante_storage_path && (
                        <span className="rounded-md bg-teal-l px-2 py-1 text-xs font-semibold text-teal-d">📎 ✓</span>
                      )}
                      <button
                        type="button"
                        onClick={() => { setFromNotifs([]); setEditing(p); }}
                        className="rounded-md border border-sand px-2 py-1 text-xs font-semibold text-dark-2 hover:bg-sand-l"
                      >
                        ✏️
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(p)}
                        className="rounded-md border border-rust/40 px-2 py-1 text-xs font-semibold text-rust hover:bg-rust-l"
                      >
                        ×
                      </button>
                      </>
                    )}
                  </div>
                </div>
                <div className="mt-3">
                  <StepTracker steps={PAGO_STEPS} currentIdx={p.step_idx} stepDates={p.step_dates} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {filtered.some((p) => p.step_idx >= PAGO_STEPS.length - 1) && (
        <section className="mt-4 rounded-card border border-sand bg-white p-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setVerPagadas((v) => !v)}
              className="flex items-center gap-2 text-left"
              aria-expanded={verPagadas}
            >
              <span className="text-xs text-dark-3">{verPagadas ? '▾' : '▸'}</span>
              <span>
                <span className="block font-heading text-sm font-extrabold text-dark">
                  ✅ Solicitudes pagadas
                </span>
                <span className="block text-[11px] text-dark-3">
                  Terminaron su flujo. Se consultan, no se trabajan.
                </span>
              </span>
            </button>
            <span className="rounded-full bg-teal-l px-2 py-0.5 text-[11px] font-bold text-teal-d">
              {pagadas.length}
            </span>
            {verPagadas && (
              <input
                type="search"
                value={buscaPagada}
                onChange={(e) => setBuscaPagada(e.target.value)}
                placeholder="Buscar correlativo, proveedor, entidad, concepto, NIT…"
                className="ml-auto w-72 rounded border border-sand px-3 py-1.5 text-sm"
              />
            )}
          </div>

          {verPagadas && (
            <div className="mt-3 overflow-x-auto">
              {pagadas.length === 0 ? (
                <p className="py-4 text-center text-sm text-dark-3">Sin resultados.</p>
              ) : (
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-sand bg-sand-l/50 text-[10px] uppercase tracking-wider text-dark-3">
                      <th className="px-2 py-2 text-left">Correlativo</th>
                      <th className="px-2 py-2 text-left">Fecha</th>
                      <th className="px-2 py-2 text-left">Proveedor</th>
                      <th className="px-2 py-2 text-left">Concepto</th>
                      <th className="px-2 py-2 text-right">Monto</th>
                      <th className="px-2 py-2 text-center">Comprobante</th>
                      <th className="px-2 py-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagadas.map((p) => (
                      <tr key={p.id} className="border-b border-sand/60">
                        <td className="whitespace-nowrap px-2 py-1.5 font-mono text-xs font-semibold text-teal-d">
                          {p.serial ?? '—'}
                        </td>
                        <td className="whitespace-nowrap px-2 py-1.5 text-dark-2">
                          {formatDate(p.fecha)}
                        </td>
                        <td className="px-2 py-1.5">
                          <span className="font-medium text-dark">{p.proveedor}</span>
                          {p.entidad && (
                            <span className="block text-[10px] text-dark-3">{p.entidad}</span>
                          )}
                        </td>
                        <td className="px-2 py-1.5 text-dark-2">
                          <span className="line-clamp-1 block max-w-md">{p.concepto}</span>
                        </td>
                        <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono font-semibold text-dark">
                          {fmt(Number(p.monto), p.moneda)}
                        </td>
                        <td className="px-2 py-1.5 text-center">
                          {p.comprobante_storage_path ? '📎' : '—'}
                        </td>
                        <td className="whitespace-nowrap px-2 py-1.5 text-right">
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => setViewing(p)}
                              className="rounded-md border border-teal/40 px-2 py-0.5 text-xs font-semibold text-teal-d hover:bg-teal-l"
                              title="Ver PDF"
                            >
                              👁
                            </button>
                            {/* La solicitud pagada es la que se consulta despues:
                                ahi esta el formato que se firmo y, cuando se
                                habilite la carga, tambien ira la factura. */}
                            {/*
                              La unica salida de esta lista. Una solicitud que
                              llego al ultimo paso sale del flujo de trabajo, y
                              hasta ahora eso era definitivo: un paso dado de
                              mas se quedaba dado. Reabrir la devuelve a la
                              lista de arriba, donde se puede corregir.
                            */}
                            {puedeDeshacer && (
                              <button
                                type="button"
                                disabled={stepBack.isPending}
                                onClick={() => void handleStepBack(p)}
                                className="rounded-md border border-gold/50 bg-gold/15 px-2 py-0.5 text-xs font-semibold text-dark hover:bg-gold/25 disabled:opacity-50"
                                title={`Devolver a «${PAGO_STEPS[p.step_idx - 1] ?? ''}» y volver a la lista de arriba`}
                              >
                                ↩ Reabrir
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setAdjuntos(p)}
                              className="rounded-md border border-teal/40 px-2 py-0.5 text-xs font-semibold text-teal-d hover:bg-teal-l"
                              title="Expediente de esta solicitud"
                            >
                              📎
                            </button>
                            <button
                              type="button"
                              onClick={() => setFormato(p)}
                              className="rounded-md border border-teal/40 px-2 py-0.5 text-xs font-semibold text-teal-d hover:bg-teal-l"
                              title="Formato oficial FZ-RG-0185 de esta solicitud"
                            >
                              📄
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </section>
      )}

      {enviandoATesoreria && (
        <EnviarATesoreriaModal
          open
          onClose={() => setEnviandoATesoreria(null)}
          docTipo="pago"
          docId={enviandoATesoreria.id}
          titulo="Enviar la solicitud de pago al tesorero"
          snapshot={{
            serial: enviandoATesoreria.serial ?? '',
            fecha: enviandoATesoreria.fecha ?? '',
            titulo: `Solicitud de pago ${enviandoATesoreria.serial ?? ''}`.trim(),
            monto: enviandoATesoreria.monto ?? undefined,
            moneda: enviandoATesoreria.moneda ?? 'GTQ',
            detalle: enviandoATesoreria.concepto ?? '',
            campos: [
              { etiqueta: 'A favor de', valor: enviandoATesoreria.proveedor ?? '-' },
              { etiqueta: 'NIT', valor: enviandoATesoreria.nit ?? '-' },
              { etiqueta: 'Entidad que paga', valor: enviandoATesoreria.entidad ?? '-' },
              { etiqueta: 'Tipo de pago', valor: enviandoATesoreria.tipo_label ?? '-' },
              {
                etiqueta: 'Firmada',
                valor: enviandoATesoreria.step_dates?.[2] ?? 'si',
              },
            ],
            // El papel entero, congelado: el Tesorero no lee `pagos` ni
            // `firmas` ni los avisos, y tiene que poder abrir la MISMA hoja
            // que se firmo. Lo unico que no viaja es la imagen de la firma,
            // que es un enlace que caduca: viaja quien firmo y la estampa se
            // pide en el momento.
            documento: {
              pago: enviandoATesoreria,
              origenes: (origenesDelEnvio.data ?? []).map((o) => ({
                id: o.id,
                resumen: o.resumen,
                monto: o.monto ?? null,
                moneda: o.moneda ?? null,
              })),
              firmoPor: firmaDelEnvio.data?.por ?? null,
              firmoFecha: firmaDelEnvio.data?.fecha ?? null,
              // Lo ya solicitado en las SP anteriores. Viaja congelado porque
              // ni quien firma ni el Tesorero leen `pagos`, asi que no pueden
              // recorrer la cadena: sin esto su hoja diria «Anticipos previos
              // Q 0.00» y la de ella diria otra cosa.
              previos: sumaDeLaCadena(cadenaDelEnvio.data),
            },
            // De donde nacio, para que su expediente tambien le llegue: el
            // respaldo no esta en la SP, esta en el control de vales o en la
            // liquidacion de la que salio.
            origen: (origenesDelEnvio.data ?? [])
              .filter((o) => o.origen_id && ENTIDAD_DEL_ORIGEN[o.origen_tipo])
              .map((o) => ({
                tipo: ENTIDAD_DEL_ORIGEN[o.origen_tipo].tipo,
                id: o.origen_id as string,
                que: ENTIDAD_DEL_ORIGEN[o.origen_tipo].que,
                resumen: o.resumen,
              })),
          }}
          onEnviado={async () => {
            // Mandarla ES el paso: la SP pasa a «Presentado». Dejarlo a mano
            // garantiza que la linea de tiempo mienta en cuanto alguien se
            // distraiga, que es lo que paso con la firma antes de la fase 43.
            //
            // Va por `advance` y no por un update directo porque esa funcion
            // ademas escribe la fecha en `step_dates`; sin ella el paso queda
            // marcado pero sin cuando.
            await advance.mutateAsync({
              id: enviandoATesoreria.id,
              current: enviandoATesoreria,
            });
          }}
        />
      )}

      {pidiendoFirma && (
        <PedirFirmaModal
          open
          onClose={() => setPidiendoFirma(null)}
          documento={`${pidiendoFirma.serial ?? ''} · ${pidiendoFirma.proveedor}`.trim()}
          base={{
            tipo: `Pago ${pidiendoFirma.serial ?? pidiendoFirma.proveedor ?? ''}`.trim(),
            recepcion: new Date().toISOString().slice(0, 10),
            solicitado: pidiendoFirma.entidad ?? pidiendoFirma.proveedor ?? null,
            justificacion: pidiendoFirma.concepto ?? null,
            pago_id: pidiendoFirma.id,
            origen: 'digital',
          }}
          onHecho={() => {
            void qc.invalidateQueries({ queryKey: ['pagos', 'firma_counts'] });
            // La solicitud pasa de Generado a En solicitud de firma: pedirla
            // ES el paso, y dejarlo a mano garantiza que se olvide.
            if (pidiendoFirma.step_idx === 0) {
              void advance.mutateAsync({ id: pidiendoFirma.id, current: pidiendoFirma });
            }
          }}
        />
      )}

      <Modal
        open={editing !== undefined}
        onClose={closeForm}
        title={editing?.id ? `Editar pago — ${editing.serial ?? editing.proveedor ?? ''}` : 'Nueva solicitud de pago'}
        size="xl"
      >
        <PagoForm
          initial={editing ?? null}
          submitting={create.isPending || update.isPending}
          onSubmit={handleSave}
          onCancel={closeForm}
          onFacturaLeida={setFacturaPdf}
          consumosIniciales={editing?.id ? consumosGuardados.data : consumosBandeja}
          consumosDeLaBandeja={consumosBandeja}
          onConsumosChange={setConsumoIds}
        />
      </Modal>

      <Modal
        open={adjuntos !== null}
        onClose={() => setAdjuntos(null)}
        title={`Expediente · ${adjuntos?.serial ?? ''}`}
        size="md"
      >
        {adjuntos && <ExpedienteDeLaSP pago={adjuntos} canEdit={canEdit} />}
      </Modal>

      <PrintableModal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing?.serial ?? 'Pago'}
      >
        {viewing && <PagoPrintable pago={viewing} />}
      </PrintableModal>

      <PrintableModal
        open={formato !== null}
        onClose={() => setFormato(null)}
        title={`Solicitud de trámite de pago · ${formato?.serial ?? ''}`}
        acciones={
          formato ? <BotonSPConAdjuntos pago={formato} hoja={hojaFormato} /> : undefined
        }
      >
        {formato && <SolicitudPagoPrintable pago={formato} hojaRef={hojaFormato} />}
      </PrintableModal>
      </div>
      </div>

      <CsvImporter<PagoInsert>
        open={importerOpen}
        onClose={() => setImporterOpen(false)}
        title="Importar solicitudes de pago"
        mappings={importMappings}
        onImportRow={async (row) => {
          const r = row as PagoInsert;
          if (!r.moneda) r.moneda = 'GTQ';
          if (!r.tipo) r.tipo = 'transferencia';
          await create.mutateAsync(r);
        }}
        exampleCsv={'fecha,proveedor,entidad,concepto,monto,moneda,tipo_label,autorizo,status_sp\n2026-05-15,Office Depot,AGROATLANTIC,Materiales,1500,GTQ,Pago de Contado,Javier Arriaza,Generado\n2026-05-16,Telefónica,SUREÑA S.A.,Factura mensual,890,GTQ,Crédito 30 días,Lissa Arriaza,Firmado'}
      />
    </section>
  );
}

/**
 * Los datos que se pueden sacar del documento que origino la notificacion.
 *
 * Una notificacion solo carga monto, moneda y un resumen. Para que la
 * solicitud salga ya con el proveedor y su NIT hay que ir al documento de
 * origen, que es donde estan. Se leen en el momento y no se copian a la
 * notificacion para no duplicar el dato en dos lugares.
 *
 * Si el origen no se puede leer, se sigue sin el: la solicitud se llena a
 * mano, que es lo que pasaba antes. Nunca vale la pena bloquear la creacion
 * de un pago por un prellenado.
 */
/**
 * El concepto de una solicitud que cubre varios orígenes.
 *
 * Con uno solo se usa su resumen tal cual. Con varios, el resumen completo de
 * cada uno seria un parrafo: se listan los correlativos, que es lo que se
 * busca cuando se concilia.
 */
function conceptoDeNotificaciones(notifs: { resumen: string | null }[]): string | null {
  if (notifs.length === 0) return null;
  if (notifs.length === 1) return notifs[0].resumen ?? null;
  const seriales = notifs
    .map((n) => n.resumen?.match(/\b[A-Z]{2,3}-\d{4}-\d{3,4}\b/)?.[0])
    .filter(Boolean);
  if (seriales.length === notifs.length) {
    return `${notifs.length} liquidaciones · ${seriales.join(', ')}`;
  }
  return notifs.map((n) => n.resumen ?? '').filter(Boolean).join(' · ');
}

async function prellenarDesdeNotificacion(
  notif: { origen_tipo: string; origen_id: string },
): Promise<Record<string, unknown>> {
  try {
    // Combustible de AERONAVES: el registro ya trae el proveedor encima.
    if (notif.origen_tipo === 'combustible') {
      const { data, error } = await supabase
        .from('avn_combustible_registros')
        .select('proveedor_id, proveedor, proveedor_nit, entidad_id, entidad')
        .eq('id', notif.origen_id)
        .maybeSingle();
      if (error || !data) return {};
      return {
        proveedor_id: data.proveedor_id,
        proveedor: data.proveedor,
        nit: data.proveedor_nit,
        entidad_id: data.entidad_id,
        entidad: data.entidad,
        // El combustible de aeronaves se paga contra el deposito que ya
        // esta hecho con el Aeroclub: siempre es un anticipo con factura.
        // Es una regla del negocio, no una preferencia, asi que viene
        // puesta en vez de esperar a que alguien se acuerde.
        tipo_label: 'Anticipo Con Factura',
      };
    }

    // Combustible de VEHICULOS: el control de vales no tiene proveedor
    // propio. Lo tienen sus facturas, asi que hay que bajar dos escalones:
    // control -> vales -> facturas. Es el precio de que la factura sea un
    // documento aparte, y vale la pena: es lo que permite que una cubra dos
    // despachos sin teclearla dos veces.
    if (notif.origen_tipo === 'combustible_vehiculos') {
      const { data: vales } = await supabase
        .from('comb_solicitudes')
        .select('factura_id')
        .eq('reporte_id', notif.origen_id)
        .is('deleted_at', null)
        .not('factura_id', 'is', null);

      const facturaIds = [...new Set((vales ?? []).map((v) => v.factura_id).filter(Boolean))];
      if (facturaIds.length === 0) return {};

      const { data: facturas } = await supabase
        .from('comb_facturas')
        .select('proveedor_id')
        .in('id', facturaIds as string[])
        .not('proveedor_id', 'is', null);

      const proveedores = [...new Set((facturas ?? []).map((f) => f.proveedor_id))];
      // Con dos proveedores distintos no hay uno que prellenar, y escoger
      // el primero seria peor que dejarlo en blanco: se firmaria un pago a
      // nombre de quien no toca. La quincena de la gasolinera siempre es de
      // uno, pero el dia que no lo sea, mejor que se note.
      if (proveedores.length !== 1) return {};

      const { data: prov } = await supabase
        .from('proveedores')
        .select('nombre, nit')
        .eq('id', proveedores[0] as string)
        .maybeSingle();
      if (!prov) return {};

      return { proveedor_id: proveedores[0], proveedor: prov.nombre, nit: prov.nit };
    }

    return {};
  } catch {
    return {};
  }
}
