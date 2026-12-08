import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/Modal';
import { PrintableModal } from '@/components/ui/PrintableModal';
import { TextArea } from '@/components/ui/TextArea';
import { useToast } from '@/components/ui/Toast';
import { useAuth } from '@/lib/auth';
import { formatDate } from '@/lib/dates';
import {
  BotonPrincipal,
  Bloque,
  Cabecera,
  Renglon,
  dia,
  enDias,
  money,
} from '@/modules/dashboard/tablero';
import { ConsumoPrintable } from '@/modules/finanzas/consumos/ConsumoPrintable';
import {
  ENVIOS_KEY,
  enviosApi,
  leerDocumentoConsumoTC,
  leerSnapshot,
  type Envio,
} from '@/modules/tesoreria/api';

/**
 * LA BANDEJA DE SECRETARÍA 1.
 *
 * Las tarjetas de crédito de Presidencia son personales. Al terminar un
 * consumo se le reporta a la asistente 1 de Presidencia, que es quien paga
 * esas tarjetas —el total del estado de cuenta, de forma confidencial—. Aquí
 * es donde le llegan.
 *
 * NO CONSULTA `tc_consumos` NI EL CATÁLOGO DE TARJETAS, y no es una
 * limitación: es el diseño. La regla la fijó la dueña el 5 nov 2026 —«cada
 * usuario es independiente… podremos enviarnos y recibir documentos o avisos,
 * pero cada quien en su rol y perfil»—. Darle lectura sobre `tc_consumos`
 * para que viera el consumo que le mandaron sería darle TODOS los consumos,
 * porque RLS concede por tabla y no por fila. Lo que lee es `envios`, y lo
 * que pinta es la copia congelada que viaja dentro.
 *
 * MISMO MOLDE QUE TESORERÍA, a propósito: las dos son para alguien que entra
 * desde el teléfono, hace UNA cosa y se va. Comparten las piezas de
 * `dashboard/tablero`, así que no pueden separarse con el tiempo.
 *
 * RECIBIR NO ES PAGAR. Lo que ella confirma es que el consumo le llegó. El
 * pago lo hace fuera, con el estado de cuenta entero, y de eso el sistema no
 * sabe nada ni tiene por qué: quien lo manda nunca recibe comprobante.
 */

function usePendientes() {
  return useQuery<Envio[], Error>({
    queryKey: [...ENVIOS_KEY, 'secretaria', 'pendientes'],
    queryFn: async () => (await enviosApi.pendientes()).filter((e) => e.doc_tipo === 'tc_consumo'),
  });
}

function useResueltos() {
  return useQuery<Envio[], Error>({
    queryKey: [...ENVIOS_KEY, 'secretaria', 'resueltos'],
    queryFn: async () => (await enviosApi.resueltos()).filter((e) => e.doc_tipo === 'tc_consumo'),
  });
}

/** El tono del distintivo según cuánto lleva esperando. */
function tonoEspera(diasEsperando: number | null): { etiqueta: string; tono: string } {
  if (diasEsperando != null && diasEsperando <= -5) {
    return { etiqueta: 'atrasado', tono: 'bg-rust text-white' };
  }
  if (diasEsperando != null && diasEsperando <= -2) {
    return { etiqueta: 'espera', tono: 'bg-gold text-white' };
  }
  return { etiqueta: 'nuevo', tono: 'bg-sand text-dark-2' };
}

/** La tarjeta de un envío, que viaja entre los campos congelados. */
function tarjetaDe(e: Envio): string {
  const s = leerSnapshot(e);
  return s.campos?.find((c) => c.etiqueta === 'Tarjeta')?.valor ?? '(sin tarjeta)';
}

export default function SecretariaPage() {
  const { profile } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const pendientesQ = usePendientes();
  const resueltosQ = useResueltos();
  const [abierto, setAbierto] = useState<Envio | null>(null);
  const [papel, setPapel] = useState<Envio | null>(null);
  const [nota, setNota] = useState('');

  const pendientes = pendientesQ.data ?? [];

  /**
   * Lo pendiente agrupado POR TARJETA, que es como ella paga: no consumo por
   * consumo, sino el total de cada estado de cuenta. Sin esto tendría que
   * sumar a mano lo que la pantalla ya sabe.
   */
  const porTarjeta = useMemo(() => {
    const m = new Map<string, { tarjeta: string; n: number; totales: Map<string, number> }>();
    for (const e of pendientes) {
      const s = leerSnapshot(e);
      const t = tarjetaDe(e);
      const fila = m.get(t) ?? { tarjeta: t, n: 0, totales: new Map<string, number>() };
      fila.n += 1;
      const moneda = s.moneda ?? 'GTQ';
      fila.totales.set(moneda, (fila.totales.get(moneda) ?? 0) + (s.monto ?? 0));
      m.set(t, fila);
    }
    return [...m.values()].sort((a, b) => a.tarjeta.localeCompare(b.tarjeta));
  }, [pendientes]);

  const resolver = useMutation({
    mutationFn: async (v: { envio: Envio; aceptar: boolean; nota: string }) =>
      v.aceptar
        ? enviosApi.aceptar(v.envio.id, {}, v.nota || undefined)
        : enviosApi.rechazar(v.envio.id, v.nota),
    onSuccess: (_d, v) => {
      void qc.invalidateQueries({ queryKey: ENVIOS_KEY });
      toast.success(v.aceptar ? 'Recibido.' : 'Devuelto.');
      setAbierto(null);
      setNota('');
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const botonVer =
    'rounded-md border border-sand px-3 py-1 text-xs font-semibold text-dark-2 hover:bg-sand-l';

  const renglon = (e: Envio, accion?: React.ReactNode) => {
    const s = leerSnapshot(e);
    const espera = enDias(e.enviado_at);
    const { etiqueta, tono } = tonoEspera(espera);
    return (
      <Renglon
        key={e.id}
        etiqueta={etiqueta}
        tono={tono}
        titulo={s.serial ? `${s.serial} · ${s.titulo ?? ''}` : (s.titulo ?? 'Consumo de TC')}
        detalle={[tarjetaDe(e), s.fecha ? formatDate(s.fecha) : null, s.detalle]
          .filter(Boolean)
          .join(' · ')}
        cifra={s.monto != null ? money(s.monto, s.moneda ?? 'GTQ') : null}
        pie={
          espera != null && espera <= -2
            ? `${Math.abs(espera)} días esperando`
            : dia(e.enviado_at)
        }
        alerta={espera != null && espera <= -5}
        accion={accion}
      />
    );
  };

  /** El documento congelado, cuando el envío lo trae. */
  const docDe = (e: Envio | null) => (e ? leerDocumentoConsumoTC(e) : null);

  return (
    <section className="space-y-5">
      <Cabecera
        nombre={profile?.nombre}
        resumen={
          pendientes.length === 0
            ? 'No tienes consumos esperándote. Aquí te aparecerán los de las tarjetas de Presidencia.'
            : `Tienes ${pendientes.length} ${
                pendientes.length === 1 ? 'consumo' : 'consumos'
              } de tarjeta esperándote.`
        }
      />

      {pendientesQ.error && (
        <p className="rounded-md border border-rust/40 bg-rust/10 px-3 py-2 text-sm text-rust">
          {pendientesQ.error.message}
        </p>
      )}

      {porTarjeta.length > 0 && (
        <section className="rounded-card border border-sand bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-2 font-heading text-base font-extrabold text-dark">
            💳 Por tarjeta
          </h2>
          <p className="mb-3 text-[11px] text-dark-3">
            Lo que está esperando, sumado como lo vas a pagar.
          </p>
          <ul className="divide-y divide-sand-l">
            {porTarjeta.map((t) => (
              <li
                key={t.tarjeta}
                className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm"
              >
                <span className="min-w-0 flex-1 truncate font-mono text-dark-2">{t.tarjeta}</span>
                <span className="shrink-0 text-[11px] text-dark-3">
                  {t.n} {t.n === 1 ? 'consumo' : 'consumos'}
                </span>
                <span className="shrink-0 font-mono font-extrabold text-dark">
                  {[...t.totales.entries()].map(([m, v]) => money(v, m)).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Bloque
        titulo="Consumos de tarjeta"
        bajada="De las tarjetas de Presidencia, para que los pagues"
        icono="💳"
        cuenta={pendientes.length}
        color="#077e84"
        cargando={pendientesQ.isLoading}
        vacio="Nadie te ha mandado consumos."
      >
        {/* «Ver» antes que «Recibir»: primero se mira el voucher y después se
            actúa. Recibir es un acuse, no un pago. */}
        {pendientes.map((e) =>
          renglon(
            e,
            <span className="flex gap-2">
              {docDe(e) && (
                <button type="button" className={botonVer} onClick={() => setPapel(e)}>
                  Ver
                </button>
              )}
              <BotonPrincipal onClick={() => setAbierto(e)}>Recibir</BotonPrincipal>
            </span>,
          ),
        )}
      </Bloque>

      {(resueltosQ.data ?? []).length > 0 && (
        <section className="rounded-card border border-sand bg-white p-4 shadow-sm sm:p-5">
          <h2 className="mb-2 font-heading text-base font-extrabold text-dark">
            📋 Lo último que recibiste
          </h2>
          <ul className="divide-y divide-sand-l">
            {(resueltosQ.data ?? []).slice(0, 10).map((e) => {
              const s = leerSnapshot(e);
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate text-dark-2">
                    {s.serial ?? s.titulo ?? 'Consumo de TC'}
                    <span className="ml-2 font-mono text-[11px] text-dark-3">{tarjetaDe(e)}</span>
                  </span>
                  {s.monto != null && (
                    <span className="shrink-0 font-mono text-[11px] font-semibold text-dark">
                      {money(s.monto, s.moneda ?? 'GTQ')}
                    </span>
                  )}
                  <span
                    className={`shrink-0 text-[11px] font-semibold ${
                      e.estado === 'rechazado' ? 'text-rust' : 'text-dark-3'
                    }`}
                  >
                    {e.estado === 'rechazado' ? 'Devuelto' : 'Recibido'}
                    {e.resuelto_at ? ` · ${formatDate(e.resuelto_at)}` : ''}
                  </span>
                  {docDe(e) && (
                    <button type="button" className={botonVer} onClick={() => setPapel(e)}>
                      Ver
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* El voucher, el mismo formato que ella imprime del otro lado. */}
      <PrintableModal
        open={papel != null}
        onClose={() => setPapel(null)}
        title={papel ? (leerSnapshot(papel).serial ?? 'Consumo de TC') : ''}
      >
        {docDe(papel) && (
          <ConsumoPrintable consumo={docDe(papel)!.consumo} rotulo="TC Presidencia" />
        )}
      </PrintableModal>

      <Modal
        open={abierto != null}
        onClose={() => {
          setAbierto(null);
          setNota('');
        }}
        title="Recibir el consumo"
        size="sm"
      >
        {abierto && (
          <div className="space-y-4">
            <div className="rounded-md border border-sand bg-sand-l/40 p-3 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono font-semibold text-dark">
                  {leerSnapshot(abierto).serial ?? '—'}
                </span>
                <span className="font-mono font-semibold text-dark">
                  {leerSnapshot(abierto).monto != null
                    ? money(
                        leerSnapshot(abierto).monto!,
                        leerSnapshot(abierto).moneda ?? 'GTQ',
                      )
                    : '—'}
                </span>
              </div>
              <p className="mt-1 font-mono text-[11px] text-dark-3">{tarjetaDe(abierto)}</p>
              <p className="mt-1 font-medium text-dark">{leerSnapshot(abierto).titulo}</p>
              <p className="text-dark-2">{leerSnapshot(abierto).detalle}</p>
              {abierto.nota && (
                <p className="mt-2 border-t border-sand pt-2 text-[11px] text-dark-3">
                  Nota de quien lo mandó: {abierto.nota}
                </p>
              )}
            </div>

            <p className="text-xs text-dark-3">
              Al recibirlo queda constancia de que te llegó. El pago lo haces vos con
              el estado de cuenta de la tarjeta; eso no se registra aquí.
            </p>

            <TextArea
              label="Nota"
              rows={2}
              placeholder="Opcional al recibir · obligatoria al devolver"
              value={nota}
              onChange={(e) => setNota(e.target.value)}
            />

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={resolver.isPending || nota.trim() === ''}
                onClick={() => resolver.mutate({ envio: abierto, aceptar: false, nota })}
                className="rounded-md border border-rust/40 px-4 py-2 text-sm font-medium text-rust hover:bg-rust/10 disabled:opacity-50"
                title={
                  nota.trim() === ''
                    ? 'Para devolverlo hay que decir por qué'
                    : 'Devolver este consumo a quien lo mandó'
                }
              >
                Devolver
              </button>
              <BotonPrincipal
                disabled={resolver.isPending}
                onClick={() => resolver.mutate({ envio: abierto, aceptar: true, nota })}
              >
                {resolver.isPending ? 'Guardando…' : 'Confirmar recibido'}
              </BotonPrincipal>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
