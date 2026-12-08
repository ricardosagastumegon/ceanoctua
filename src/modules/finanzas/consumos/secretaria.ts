import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { ENVIOS_KEY, enviosApi, type Envio } from '@/modules/tesoreria/api';
import type { Consumo } from './api';

/**
 * EL CONSUMO DE PRESIDENCIA SE CIERRA AL MANDARLO A SECRETARÍA 1.
 *
 * Las tarjetas de presidencia son personales. Al terminar un consumo se le
 * reporta a la asistente 1 de Presidencia, que paga el total de sus tarjetas
 * y lleva eso de forma confidencial. Por eso NUNCA vuelve un comprobante de
 * pago, y por eso el consumo no puede quedar esperando uno: se queda
 * «VENCIDO» para siempre, que es como estaban los diez que había al escribir
 * esto.
 *
 * EL BOTÓN NO DICE «PAGADO», DICE «ENVIAR A SECRETARÍA 1». Es lo que de
 * verdad pasa: el acto que ella ejecuta es mandar, no pagar. Un estado
 * «Pagado» sería el sistema afirmando un hecho que nadie le contó.
 *
 * NO HAY COLUMNA DE «CERRADO». El consumo está cerrado porque existe un envío
 * vivo a Secretaría 1, igual que está saldado porque existe una SP pagada.
 * Duplicar ese dato en el consumo abriría la puerta a que se contradigan — es
 * la misma regla que ya gobierna el badge de vencimiento. Y sale gratis:
 * retirar el envío reabre el consumo, y si ella lo DEVUELVE vuelve a
 * aparecer pendiente, que es exactamente lo que significa «esto no es mío».
 *
 * ESTO NO ES LA GUARDA, ES SU AVISO. La guarda vive en la base --el índice
 * único y `envio_tc_consumo_sin_cruzar`-- porque es lo único que aguanta dos
 * clicks a la vez y dos pestañas abiertas. Aquí solo se apaga el botón para
 * que se VEA antes, en vez de que salte un error después.
 */

/** Dónde está un consumo respecto de Secretaría 1. */
export type SituacionSecretaria = {
  envioId: string;
  serial: string | null;
  /** `enviado` = esperando que lo reciba; `aceptado` = ya lo recibió. */
  estado: string;
  enviadoAt: string;
  /** Solo lo que todavía está pendiente se puede retirar. */
  sePuedeRetirar: boolean;
};

/** Qué decirle a quien pasa el cursor por un botón apagado. */
export function porQueNoSeMandaASecretaria(sit: SituacionSecretaria): string {
  const cual = sit.serial ?? 'un envío';
  return sit.estado === 'aceptado'
    ? `Secretaría 1 ya lo recibió (${cual}). El consumo quedó cerrado.`
    : `Ya está en la bandeja de Secretaría 1 (${cual}), esperando que lo reciba. Para deshacerlo, retíralo.`;
}

/**
 * El mapa `consumo_id → situación`, solo con los que están CERRADOS.
 *
 * Un consumo que no está en el mapa se puede mandar, así que quien lo usa
 * escribe `disabled={!!sit}` sin tener que acordarse de que lo devuelto no
 * cuenta.
 *
 * Lee `envios_vivos` y no `envios`: un envío es la sombra de un documento, y
 * el de un consumo borrado no tiene por qué seguir cerrando nada.
 */
export function useConsumosEnSecretaria() {
  return useQuery({
    queryKey: [...ENVIOS_KEY, 'tc-consumo', 'por-consumo'],
    queryFn: async (): Promise<Map<string, SituacionSecretaria>> => {
      const { data, error } = await supabase
        .from('envios_vivos')
        .select('id, doc_id, serial, estado, enviado_at')
        .eq('doc_tipo', 'tc_consumo')
        .in('estado', ['enviado', 'aceptado'])
        .is('deleted_at', null);
      if (error) throw error;

      const m = new Map<string, SituacionSecretaria>();
      for (const e of data ?? []) {
        m.set(e.doc_id, {
          envioId: e.id,
          serial: e.serial,
          estado: e.estado,
          enviadoAt: e.enviado_at,
          sePuedeRetirar: e.estado === 'enviado',
        });
      }
      return m;
    },
  });
}

/**
 * Quién puede recibir. Hoy es una sola persona, y mientras su usuario no
 * exista la lista viene vacía — el botón lo dice en vez de fallar al mandar.
 */
export function useSecretarias() {
  return useQuery({
    queryKey: ['usuarios', 'secretaria'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('usuarios')
        .select('id, nombre, email, rol')
        .eq('activo', true);
      if (error) throw error;
      return (data ?? []).filter((u) => u.rol === 'secretaria');
    },
  });
}

/**
 * Mandarlo. El `snapshot` es una COPIA CONGELADA: ella no lee `tc_consumos`
 * ni el catálogo de tarjetas, así que todo lo que necesita ver viaja aquí,
 * incluida la fila entera para poder abrir el voucher.
 */
export async function mandarASecretaria(input: {
  consumo: Consumo;
  /** El identificador de la tarjeta en el catálogo, que la fila no trae. */
  tarjeta: string | null;
  destinatarioId: string;
  nota?: string | null;
}): Promise<Envio> {
  const { consumo: c, tarjeta } = input;
  const campos = [
    { etiqueta: 'Tarjeta', valor: tarjeta ?? c.card_id },
    { etiqueta: 'Proveedor', valor: c.proveedor },
    ...(c.no_autorizacion
      ? [{ etiqueta: 'No. autorización', valor: c.no_autorizacion }]
      : []),
    ...(c.solicitado_por
      ? [{ etiqueta: 'Solicitado por', valor: c.solicitado_por }]
      : []),
  ];

  return enviosApi.enviar({
    destinatarioId: input.destinatarioId,
    docTipo: 'tc_consumo',
    docId: c.id,
    nota: input.nota ?? null,
    snapshot: {
      serial: c.voucher_num ?? undefined,
      fecha: c.fecha,
      titulo: c.proveedor,
      monto: Number(c.monto),
      moneda: c.moneda,
      detalle: c.concepto,
      campos,
      documento: { consumo: c, tarjeta },
    },
  });
}
