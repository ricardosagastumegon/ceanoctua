import { useMemo, useState } from 'react';
import { CatalogPage } from '@/modules/admin/components/CatalogPage';
import type { DataTableColumn } from '@/components/ui/DataTable';
import { addBusinessDays, bizDaysLeft, dueStateFor, formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { useToast } from '@/components/ui/Toast';
import { describeError } from '@/modules/admin/hooks';
import { useConsumos, useCreateConsumo, useDeleteConsumo, useUpdateConsumo } from './hooks';
import type { Consumo } from './api';
import { ConsumoForm } from './ConsumoForm';
import { pushPagoNotificacion } from '@/modules/finanzas/pagos/NotificacionesPanel';
import { TcGallery } from './TcGallery';
import { CsvImporter, type ColumnMapping } from '@/components/ui/CsvImporter';
import { PrintableModal } from '@/components/ui/PrintableModal';
import { useAutorizadores, useEntidades, useProveedores, useTarjetas } from '@/modules/admin/hooks';
import type { ConsumoInsert } from './api';
import { usePagos } from '@/modules/finanzas/pagos/hooks';
import { useCoberturaDeConsumos } from '@/modules/finanzas/pagos/consumosCubiertos';
import { etiquetaEnPagos, porQueNoSeManda, useEnPagos } from '@/modules/finanzas/pagos/enPagos';
import { PAGO_STEPS } from '@/modules/finanzas/pagos/api';
import { ConsumoPrintable } from './ConsumoPrintable';
import { claveConsumo, hacerResolver } from './resolver';
import { MandarASecretariaModal } from './MandarASecretaria';
import {
  porQueNoSeMandaASecretaria,
  useConsumosEnSecretaria,
  type SituacionSecretaria,
} from './secretaria';
import { ENVIOS_KEY, enviosApi } from '@/modules/tesoreria/api';
import { useQueryClient } from '@tanstack/react-query';

function fmt(n: number, currency: string): string {
  if (currency === 'GTQ') return formatMoney(Number(n));
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(n));
}

const REINTEGRO_DEADLINE_BIZDAYS = 7;

/**
 * El consumo se salda por dos caminos.
 *
 * El viejo es un reintegro --`reintegro_id`--. El que se usa hoy es mandarlo
 * a Pagos: se crea una solicitud con `consumo_id` y cuando esa solicitud
 * termina su flujo, el dinero volvió. El badge solo miraba el camino viejo,
 * así que dos consumos ya pagados en septiembre seguían en rojo.
 *
 * No hace falta una columna nueva: la solicitud ya sabe si está pagada, y
 * duplicar ese dato en el consumo abriría la puerta a que se contradigan.
 */
function venceBadge(
  consumo: Consumo,
  pagadoPorSolicitud?: string,
  enSecretaria?: SituacionSecretaria,
): { label: string; tone: string; title?: string } | null {
  // El tercer camino, y el único de los tres sin comprobante: las tarjetas de
  // presidencia las paga Secretaría 1 con el total de su estado de cuenta, así
  // que mandárselas ES el cierre. Sin esto el consumo cuenta días hábiles para
  // un reintegro que no va a llegar nunca, y se queda VENCIDO para siempre.
  if (enSecretaria) {
    const cuando = formatDate(enSecretaria.enviadoAt);
    return enSecretaria.estado === 'aceptado'
      ? {
          label: '✓ cerrado',
          tone: 'bg-teal-l text-teal-d',
          title: `Secretaría 1 lo recibió · ${enSecretaria.serial ?? 'envío'} · enviado el ${cuando}`,
        }
      : {
          label: '→ Secretaría 1',
          tone: 'bg-teal-l text-teal-d',
          title: `Enviado el ${cuando} · ${enSecretaria.serial ?? 'envío'} · esperando que lo reciba`,
        };
  }
  if (pagadoPorSolicitud) {
    return {
      label: '✓ reintegrado',
      tone: 'bg-teal-l text-teal-d',
      title: `Pagado con la solicitud ${pagadoPorSolicitud}`,
    };
  }
  return venceBadgeBase(consumo);
}

function venceBadgeBase(consumo: Consumo): { label: string; tone: string } | null {
  if (consumo.reintegro_id) return { label: '✓ reintegrado', tone: 'bg-teal-l text-teal-d' };
  const due = addBusinessDays(consumo.fecha, REINTEGRO_DEADLINE_BIZDAYS);
  const left = bizDaysLeft(due);
  const state = dueStateFor(due, false, 2);
  if (state === 'over') return { label: 'VENCIDO', tone: 'bg-rust text-white' };
  if (state === 'warn') return { label: `⚡ ${left}d`, tone: 'bg-gold-light text-gold' };
  return { label: `${left}d`, tone: 'bg-teal-l text-teal-d' };
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function csvCell(s: string | number | null | undefined): string {
  if (s == null) return '';
  const str = String(s).replace(/"/g, '""');
  return `"${str}"`;
}

type SectionProps = {
  canEdit: boolean;
  /** Qué tarjetas atiende esta pestaña. */
  tipo: 'corporativa' | 'presidencia';
};

export function ConsumosSection({ canEdit, tipo }: SectionProps) {
  const toast = useToast();
  const query = useConsumos();
  const create = useCreateConsumo();
  const tarjetasList = useTarjetas();
  const pagosQ = usePagos();

  /**
   * Qué consumos ya se saldaron por una solicitud que llegó al final de su
   * flujo. El valor es el correlativo, para poder decir cuál fue.
   *
   * Sale de `pagos_consumos` y ya no de `pagos.consumo_id`: una solicitud
   * puede cubrir VARIOS consumos, y con la columna vieja el segundo y los
   * siguientes nunca se marcaban. Tampoco se marcaban los que llegaron por
   * la bandeja de Pagos --ahí el vínculo existía en el aviso y nadie lo
   * leía--. Un consumo pagado que la lista muestra como pendiente es de los
   * errores que no se ven hasta que alguien lo paga dos veces.
   */
  /**
   * Que consumos ya se mandaron a Pagos. El boton 💸 se apaga con esto:
   * en produccion hubo un consumo con CUATRO avisos del mismo documento
   * porque nada impedia volver a darle click.
   */
  const enPagosQ = useEnPagos('consumo_tc');
  /**
   * Y qué consumos ya salieron para Secretaría 1. Solo en presidencia: una
   * tarjeta corporativa no pasa por ahí, y la base lo niega aunque el botón
   * se colara.
   */
  const enSecretariaQ = useConsumosEnSecretaria();
  const coberturaQ = useCoberturaDeConsumos();
  const saldadoPor = useMemo(() => {
    const pagadas = new Map<string, string>();
    for (const pg of pagosQ.data ?? []) {
      if (pg.step_idx < PAGO_STEPS.length - 1) continue;
      pagadas.set(pg.id, pg.serial ?? 'una solicitud pagada');
    }
    const m = new Map<string, string>();
    for (const row of coberturaQ.data ?? []) {
      const serial = pagadas.get(row.pago_id);
      if (serial) m.set(row.consumo_id, serial);
    }
    return m;
  }, [pagosQ.data, coberturaQ.data]);
  const proveedoresList = useProveedores();
  const autorizadoresList = useAutorizadores();
  const [importerOpen, setImporterOpen] = useState(false);
  const [viewing, setViewing] = useState<import('./api').Consumo | null>(null);
  const [mandando, setMandando] = useState<Consumo | null>(null);
  const qc = useQueryClient();

  // Lookups por nombre/tc_id case-insensitive.
  const tarjetaByTcId = useMemo(() => {
    const m = new Map<string, { id: string; tc_id: string; empresa: string | null }>();
    for (const t of tarjetasList.data ?? []) {
      m.set(t.tc_id.toLowerCase().trim(), { id: t.id, tc_id: t.tc_id, empresa: t.empresa });
    }
    return m;
  }, [tarjetasList.data]);
  /**
   * LA ENTIDAD QUE PAGA UN CONSUMO DE TARJETA.
   *
   * No hay columna que la guarde. Lo único que existe es el NOMBRE de la
   * empresa, escrito en el consumo o en la tarjeta corporativa con que se
   * pagó, así que se resuelve contra el catálogo en el momento de enviar a
   * Pagos. No se inventa un dato: se traduce a `id` el único vínculo que ya
   * estaba ahí, para que la bandeja pueda juntar varios consumos de la misma
   * entidad en una sola solicitud.
   *
   * Las tarjetas de presidencia no declaran empresa --no la tienen-- y salen
   * nulas a propósito. En la bandeja eso ya no estorba: el aviso sin entidad
   * se puede seleccionar igual y la entidad se elige en el formulario.
   */
  const entidadesList = useEntidades();
  const entidadPorNombre = useMemo(() => {
    const m = new Map<string, string>();
    for (const e of entidadesList.data ?? []) m.set(e.nombre.toLowerCase().trim(), e.id);
    return m;
  }, [entidadesList.data]);

  /**
   * El identificador de la tarjeta en el catálogo. La fila guarda `card_id`,
   * que es texto libre y en los datos reales no siempre dice lo mismo. Secretaría 1
   * no lee el catálogo, así que esto viaja dentro del envío.
   */
  const tcIdDelConsumo = (row: Consumo): string | null => {
    const id = resolver(row);
    const t = id ? (tarjetasList.data ?? []).find((x) => x.id === id) : undefined;
    return t?.tc_id ?? row.card_id ?? null;
  };

  const entidadDelConsumo = (row: Consumo): string | null => {
    const deLaTarjeta = row.tarjeta_id
      ? (tarjetasList.data ?? []).find((t) => t.id === row.tarjeta_id)?.empresa ?? null
      : null;
    // El del consumo manda sobre el de la tarjeta: es el mas especifico.
    for (const nombre of [row.empresa, deLaTarjeta]) {
      const id = nombre ? entidadPorNombre.get(nombre.toLowerCase().trim()) : undefined;
      if (id) return id;
    }
    return null;
  };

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

  const importMappings: ColumnMapping<ConsumoInsert>[] = [
    { headerAlias: 'fecha|date', field: 'fecha', required: true },
    { headerAlias: 'card_id|tarjeta|tc_id|terminacion|terminación', field: 'card_id', required: true },
    { headerAlias: 'tarjeta_id|tarjeta_uuid', field: 'tarjeta_id', transform: (s) => {
      // Si llega un tc_id (como "TC Corp Agro Term. 7274"), lookup al uuid.
      const direct = tarjetaByTcId.get(s.toLowerCase().trim());
      return direct?.id ?? null;
    } },
    { headerAlias: 'empresa|company', field: 'empresa' },
    { headerAlias: 'empresa_codigo|prefijo|code', field: 'empresa_codigo', transform: (s) => s.toUpperCase() },
    { headerAlias: 'proveedor|supplier', field: 'proveedor', required: true },
    { headerAlias: 'proveedor_id|proveedor_uuid', field: 'proveedor_id', transform: (s) =>
      proveedorByNombre.get(s.toLowerCase().trim()) ?? null,
    },
    { headerAlias: 'concepto|concept|description', field: 'concepto', required: true },
    { headerAlias: 'monto|amount|total', field: 'monto', required: true, transform: (s) => Number(s.replace(/[^0-9.-]/g, '')) },
    { headerAlias: 'moneda|currency', field: 'moneda', transform: (s) => {
      const v = s.toUpperCase().trim();
      return ['GTQ', 'USD', 'EUR', 'GBP'].includes(v) ? v : 'GTQ';
    } },
    { headerAlias: 'autorizo|autorizador|autorizado_por', field: 'autorizador_id', transform: (s) =>
      autorizadorByNombre.get(s.toLowerCase().trim()) ?? null,
    },
    { headerAlias: 'solicitado_por|solicitado', field: 'solicitado_por' },
    { headerAlias: 'no_autorizacion|no_aut|num_aut', field: 'no_autorizacion' },
    { headerAlias: 'pagado_por', field: 'pagado_por' },
  ];
  const update = useUpdateConsumo();
  const remove = useDeleteConsumo();

  const [filterCard, setFilterCard] = useState('');
  const [filterText, setFilterText] = useState('');

  const resolver = useMemo(() => hacerResolver(tarjetasList.data ?? []), [tarjetasList.data]);

  // De qué tipo es la tarjeta de cada consumo. Un consumo cuya tarjeta no está
  // en el catálogo no pertenece a ninguna de las dos pestañas: se queda en la
  // de corporativas --la de siempre-- para que no desaparezca de la vista.
  const tipoDeConsumo = useMemo(() => {
    const porId = new Map<string, string>();
    for (const t of tarjetasList.data ?? []) porId.set(t.id, t.tipo);
    return (c: Consumo): string => {
      const id = resolver(c);
      return (id ? porId.get(id) : undefined) ?? 'corporativa';
    };
  }, [tarjetasList.data, resolver]);

  const all = useMemo(
    () => (query.data ?? []).filter((c) => tipoDeConsumo(c) === tipo),
    [query.data, tipoDeConsumo, tipo],
  );

  // Las opciones del filtro: una por tarjeta que de verdad tenga consumos.
  // La etiqueta sale del catálogo, no del texto guardado, para que dos filas
  // que escriben distinto la misma tarjeta no abran dos opciones.
  const cards = useMemo(() => {
    const etiquetas = new Map<string, string>();
    for (const t of tarjetasList.data ?? []) etiquetas.set(t.id, t.tc_id ?? '—');
    const m = new Map<string, string>();
    for (const r of all) {
      const clave = claveConsumo(r, resolver);
      m.set(clave, etiquetas.get(clave) ?? r.card_id ?? '—');
    }
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [all, resolver, tarjetasList.data]);

  const filtered = useMemo(() => {
    const tx = filterText.trim().toLowerCase();
    return all.filter((r) => {
      if (filterCard && claveConsumo(r, resolver) !== filterCard) return false;
      if (tx) {
        const blob = [r.proveedor, r.concepto, r.voucher_num, r.empresa].filter(Boolean).join(' ').toLowerCase();
        if (!blob.includes(tx)) return false;
      }
      return true;
    });
  }, [all, filterCard, filterText, resolver]);

  const totalsByMoneda = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of filtered) m.set(r.moneda, (m.get(r.moneda) ?? 0) + Number(r.monto));
    return Array.from(m.entries());
  }, [filtered]);

  function exportCsv() {
    if (filtered.length === 0) return;
    const header = ['Fecha', 'Empresa', 'Tarjeta', 'Proveedor', 'Concepto', 'Moneda', 'Monto', 'Voucher', 'Vence', 'Reintegro'].map(csvCell).join(',');
    const lines = filtered.map((r) => {
      const due = r.reintegro_id ? '' : addBusinessDays(r.fecha, REINTEGRO_DEADLINE_BIZDAYS);
      const left = r.reintegro_id ? '' : `${bizDaysLeft(due)}d`;
      return [
        formatDate(r.fecha),
        r.empresa,
        r.card_id,
        r.proveedor,
        r.concepto,
        r.moneda,
        Number(r.monto).toFixed(2),
        r.voucher_num,
        left,
        r.reintegro_id ? '✓' : '',
      ].map(csvCell).join(',');
    });
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    downloadCsv(`consumos_tc_${date}.csv`, [header, ...lines].join('\n'));
  }

  const columns: DataTableColumn<Consumo>[] = [
    {
      key: 'voucher_num',
      header: 'Voucher',
      sortable: true,
      accessor: (r) => r.voucher_num,
      render: (r) => (
        <span>
          <span className="font-mono text-xs text-dark">{r.voucher_num ?? '—'}</span>
          {r.origen_tabla && (
            <span
              className="ml-1.5 inline-flex rounded-full bg-teal-l px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-teal-d"
              title="Nace de un servicio de Arriaza T&T. Se mantiene desde el viaje."
            >
              T&amp;T
            </span>
          )}
        </span>
      ),
    },
    { key: 'fecha', header: 'Fecha', sortable: true, accessor: (r) => r.fecha, render: (r) => formatDate(r.fecha) },
    { key: 'card_id', header: 'Tarjeta', sortable: true, accessor: (r) => r.card_id, render: (r) => <span className="font-mono text-xs text-dark-2">{r.card_id}</span> },
    { key: 'proveedor', header: 'Proveedor', sortable: true, accessor: (r) => r.proveedor, render: (r) => <span className="font-medium text-dark">{r.proveedor}</span> },
    { key: 'concepto', header: 'Concepto', accessor: (r) => r.concepto, render: (r) => <span className="line-clamp-1 block max-w-md">{r.concepto}</span> },
    { key: 'monto', header: 'Monto', sortable: true, accessor: (r) => Number(r.monto), render: (r) => <span className="font-mono font-semibold text-dark">{fmt(Number(r.monto), r.moneda)}</span> },
    {
      key: 'vence',
      header: tipo === 'presidencia' ? 'Estado' : 'Vence (7d háb.)',
      render: (r) => {
        const b = venceBadge(r, saldadoPor.get(r.id), enSecretariaQ.data?.get(r.id));
        if (!b) return <span className="text-dark-3">—</span>;
        return (
          <span
            title={b.title}
            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${b.tone}`}
          >
            {b.label}
          </span>
        );
      },
    },
  ];

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-semibold text-dark">
            Consumos de TC {tipo === 'corporativa' ? 'Corporativas' : 'de Presidencia'}
          </h2>
          <p className="mt-1 text-sm text-dark-2">
            {tipo === 'presidencia'
              ? 'Cada consumo genera un voucher serial. Son tarjetas personales: se mandan a Secretaría 1, que las paga con el total del estado de cuenta, y con eso el consumo queda cerrado.'
              : 'Cada consumo genera un voucher serial. El badge VENCE muestra los días hábiles hasta el límite de 7 días para reintegro.'}
          </p>
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <button
              type="button"
              onClick={() => setImporterOpen(true)}
              className="rounded-md border border-teal/40 px-3 py-1.5 text-xs font-semibold text-teal-d hover:bg-teal-l"
            >
              ⬆ Importar
            </button>
          )}
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="rounded-md border border-teal/40 px-3 py-1.5 text-xs font-semibold text-teal-d hover:bg-teal-l disabled:opacity-50"
          >
            ⬇ Exportar CSV
          </button>
        </div>
      </header>

      <TcGallery tipo={tipo} filterCard={filterCard} onSelectCard={setFilterCard} />

      <div className="grid grid-cols-1 gap-2 rounded-md border border-sand bg-white p-3 sm:grid-cols-3">
        <select
          value={filterCard}
          onChange={(e) => setFilterCard(e.target.value)}
          className="rounded border border-sand px-2 py-1.5 text-sm"
        >
          <option value="">Todas las tarjetas</option>
          {cards.map(([clave, rotulo]) => (
            <option key={clave} value={clave}>{rotulo}</option>
          ))}
        </select>
        <input
          type="search"
          placeholder="Buscar proveedor, concepto, voucher…"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          className="rounded border border-sand px-3 py-1.5 text-sm sm:col-span-2"
        />
      </div>

      <CatalogPage<Consumo, import('./api').ConsumoInsert>
        title=""
        description=""
        newLabel="+ Nuevo consumo"
        modalSize="xl"
        columns={columns}
        rows={filtered}
        loading={query.isLoading}
        isError={query.isError}
        error={query.error}
        onRetry={() => void query.refetch()}
        onCreate={(values) => create.mutateAsync(values)}
        onUpdate={(id, patch) => update.mutateAsync({ id, patch })}
        onDelete={(id) => remove.mutateAsync(id)}
        submitting={create.isPending || update.isPending}
        Form={ConsumoForm}
        rowLabel={(r) => r.voucher_num ?? r.proveedor}
        canEdit={canEdit}
        extraActions={(row) => (
          <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setViewing(row)}
            className="rounded-md border border-teal/40 px-2 py-1 text-xs font-semibold text-teal-d hover:bg-teal-l"
            title="Ver PDF"
          >
            👁
          </button>
          {/*
            Secretaría 1, solo en presidencia. Esas tarjetas son personales y
            las paga ella con el total de su estado de cuenta, así que
            mandárselas ES el cierre: no hay comprobante que esperar. Los dos
            caminos son excluyentes --o va a Pagos o va aquí-- y eso lo
            sostiene la base, no estos botones.
          */}
          {tipo === 'presidencia' && (() => {
            const sec = enSecretariaQ.data?.get(row.id);
            const sit = enPagosQ.data?.get(row.id) ?? null;
            return (
              <>
                <button
                  type="button"
                  disabled={!!sec || !!sit}
                  onClick={() => setMandando(row)}
                  className="rounded-md border border-teal/40 bg-teal-l px-2 py-1 text-xs font-semibold text-teal-d hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                  title={
                    sec
                      ? porQueNoSeMandaASecretaria(sec)
                      : sit
                        ? `No se puede: ${porQueNoSeManda(sit)}`
                        : 'Enviar a Secretaría 1 y cerrar el consumo'
                  }
                >
                  {sec
                    ? sec.estado === 'aceptado'
                      ? '✓ RECIBIDO'
                      : '→ SECRETARÍA'
                    : '📤'}
                </button>
                {sec?.sePuedeRetirar && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await enviosApi.retirar(sec.envioId);
                        await qc.invalidateQueries({ queryKey: ENVIOS_KEY });
                        toast.success('Retirado. El consumo vuelve a estar abierto.');
                      } catch (e) {
                        toast.error(describeError(e));
                      }
                    }}
                    className="rounded-md border border-rust/40 px-2 py-1 text-xs font-semibold text-rust hover:bg-rust/10"
                    title={`Retirar ${sec.serial ?? 'el envío'} y reabrir el consumo`}
                  >
                    ↩
                  </button>
                )}
              </>
            );
          })()}
          {(() => {
            const sit = enPagosQ.data?.get(row.id) ?? null;
            const sec = enSecretariaQ.data?.get(row.id);
            return (
              <button
                type="button"
                disabled={!!sit || !!sec}
                onClick={async () => {
                  try {
                    await pushPagoNotificacion({
                      origen_tipo: 'consumo_tc',
                      origen_id: row.id,
                      monto: Number(row.monto),
                      moneda: row.moneda,
                      resumen: `Consumo ${row.voucher_num ?? ''} · ${row.proveedor} · ${row.concepto.slice(0, 40)}`,
                      entidad_id: entidadDelConsumo(row),
                    });
                    toast.success('Enviado a Pagos · ver Notificaciones');
                  } catch (e) {
                    toast.error(describeError(e));
                  }
                }}
                className="rounded-md border border-purple/40 bg-purple/10 px-2 py-1 text-xs font-semibold text-purple hover:bg-purple/20 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-purple/10"
                title={
                  sec
                    ? `No se puede: ${porQueNoSeMandaASecretaria(sec)}`
                    : sit
                      ? porQueNoSeManda(sit)
                      : 'Enviar a Pagos como notificación'
                }
              >
                {etiquetaEnPagos(sit, '💸')}
              </button>
            );
          })()}
          </div>
        )}
      />

      <MandarASecretariaModal
        consumo={mandando}
        tarjeta={mandando ? tcIdDelConsumo(mandando) : null}
        onClose={() => setMandando(null)}
      />

      <PrintableModal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title={viewing?.voucher_num ?? 'Consumo TC'}
      >
        {viewing && <ConsumoPrintable consumo={viewing} />}
      </PrintableModal>

      {totalsByMoneda.length > 0 && (
        <div className="flex flex-wrap items-center justify-end gap-3 rounded-md border border-sand bg-sand-l/30 px-4 py-2 text-sm">
          <span className="text-dark-2">Total — <strong>{filtered.length}</strong> consumo{filtered.length === 1 ? '' : 's'}</span>
          {totalsByMoneda.map(([m, sum]) => (
            <span key={m} className="font-mono font-semibold text-dark">{fmt(sum, m)}</span>
          ))}
        </div>
      )}

      <CsvImporter<ConsumoInsert>
        open={importerOpen}
        onClose={() => setImporterOpen(false)}
        title="Importar consumos TC desde CSV/Excel"
        mappings={importMappings}
        onImportRow={async (row) => {
          const r = row as ConsumoInsert;
          if (!r.moneda) r.moneda = 'GTQ';
          // Si vino tc_id como card_id pero no tarjeta_id, lookup ahora
          if (r.card_id && !r.tarjeta_id) {
            const t = tarjetaByTcId.get(r.card_id.toLowerCase().trim());
            if (t) r.tarjeta_id = t.id;
          }
          await create.mutateAsync(r);
        }}
        exampleCsv={'fecha,card_id,empresa,proveedor,concepto,monto,moneda,autorizo,solicitado_por\n2026-05-15,TC Corp Agro Term. 7274,AGROATLANTIC,Office Depot,Materiales,1250.50,GTQ,Javier Arriaza,Lucía Monrroy\n2026-05-16,TC Corp Bananera Term. 5523,BANANERA IZABAL,UBER Eats,Comida ejecutiva,275,GTQ,Lissa Arriaza,Angeles Quezada'}
      />
    </section>
  );
}
