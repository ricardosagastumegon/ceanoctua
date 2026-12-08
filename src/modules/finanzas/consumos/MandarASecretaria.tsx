import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { TextArea } from '@/components/ui/TextArea';
import { useToast } from '@/components/ui/Toast';
import { formatDate } from '@/lib/dates';
import { formatMoney } from '@/lib/money';
import { describeError } from '@/modules/admin/hooks';
import { ENVIOS_KEY } from '@/modules/tesoreria/api';
import type { Consumo } from './api';
import { mandarASecretaria, useSecretarias } from './secretaria';

/**
 * El cuadro de «mandar un consumo a Secretaría 1».
 *
 * POR QUÉ HAY UN PASO EN MEDIO Y NO ES UN SOLO CLICK. Mandarlo CIERRA el
 * consumo, y el click de más fue el problema de la fase pasada —«si por error
 * o porque se me olvidó vuelvo a dar click, me lo vuelve a enviar»—. Aquí se
 * ve qué se manda y a quién antes de que salga, y se puede retirar después.
 *
 * Lo que cruza es una copia congelada: ella no lee `tc_consumos` ni el
 * catálogo de tarjetas.
 */

const fmt = (n: number, moneda: string) =>
  moneda === 'GTQ'
    ? formatMoney(n)
    : new Intl.NumberFormat('en-US', { style: 'currency', currency: moneda }).format(n);

export function MandarASecretariaModal({
  consumo,
  tarjeta,
  onClose,
}: {
  /** El consumo a mandar, o `null` con el cuadro cerrado. */
  consumo: Consumo | null;
  /** El identificador de la tarjeta en el catálogo. */
  tarjeta: string | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const qc = useQueryClient();
  const secretariasQ = useSecretarias();
  const secretarias = secretariasQ.data ?? [];
  const [elegida, setElegida] = useState('');
  const [nota, setNota] = useState('');

  const destinatario = elegida || secretarias[0]?.id || '';

  const mandar = useMutation({
    mutationFn: async () => {
      if (!consumo) return;
      await mandarASecretaria({ consumo, tarjeta, destinatarioId: destinatario, nota: nota.trim() || null });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ENVIOS_KEY });
      toast.success('Enviado a Secretaría 1. El consumo queda cerrado.');
      setNota('');
      onClose();
    },
    onError: (e: Error) => toast.error(describeError(e)),
  });

  return (
    <Modal
      open={consumo !== null}
      onClose={onClose}
      title="Enviar a Secretaría 1"
      size="sm"
    >
      {consumo && (
        <div className="space-y-4">
          <div className="rounded-md border border-sand bg-sand-l/40 p-3 text-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono font-semibold text-dark">
                {consumo.voucher_num ?? '—'}
              </span>
              <span className="font-mono font-semibold text-dark">
                {fmt(Number(consumo.monto), consumo.moneda)}
              </span>
            </div>
            <p className="mt-1 text-dark-2">
              {formatDate(consumo.fecha)} · {tarjeta ?? consumo.card_id}
            </p>
            <p className="mt-1 font-medium text-dark">{consumo.proveedor}</p>
            <p className="text-dark-2">{consumo.concepto}</p>
          </div>

          <p className="rounded-md border border-teal/40 bg-teal-l/40 px-3 py-2 text-xs text-dark-2">
            Al enviarlo, <strong>el consumo queda cerrado</strong>: deja de contar
            los días para reintegro y ya no se puede mandar a Pagos. Ella recibe una
            copia de estos datos en su bandeja; no se le da acceso a esta pantalla.
            Si te equivocas, se puede retirar mientras no lo haya recibido.
          </p>

          {secretariasQ.isLoading ? (
            <p className="text-sm text-dark-3">Buscando a quién mandarlo…</p>
          ) : secretarias.length === 0 ? (
            <p className="rounded-md border border-gold/40 bg-gold-light px-3 py-2 text-sm text-dark-2">
              Todavía no existe el usuario de <strong>Secretaría 1</strong>. Se crea en{' '}
              <strong>Admin → Usuarios y accesos</strong>, con rol{' '}
              <code>secretaria</code> y el módulo <code>secretaria</code>.
            </p>
          ) : secretarias.length > 1 ? (
            <Select
              label="Destinatario"
              value={destinatario}
              onChange={(e) => setElegida(e.target.value)}
            >
              {secretarias.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre ?? s.email}
                </option>
              ))}
            </Select>
          ) : (
            <p className="text-sm text-dark-2">
              Va para <strong>{secretarias[0].nombre ?? secretarias[0].email}</strong>.
            </p>
          )}

          <TextArea
            label="Nota"
            rows={2}
            placeholder="Opcional"
            value={nota}
            onChange={(e) => setNota(e.target.value)}
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-sand px-4 py-2 text-sm text-dark-2 hover:bg-sand-l"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={!destinatario || mandar.isPending}
              onClick={() => mandar.mutate()}
              className="rounded-md bg-teal px-4 py-2 text-sm font-medium text-white hover:bg-teal-d disabled:opacity-60"
            >
              {mandar.isPending ? 'Enviando…' : 'Enviar y cerrar'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
