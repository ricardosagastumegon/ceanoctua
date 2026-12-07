import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type { OrigenDeAviso } from '@/types/database';

/**
 * DÓNDE ESTÁ UN DOCUMENTO RESPECTO DE PAGOS.
 *
 * Esto vivía solo en caja chica --`useLiquidacionesEnPagos`-- y era el único
 * de los cinco orígenes cuyo botón se bloqueaba. Los otros cuatro mandaban
 * otra vez sin chistar, y en producción se vio: un consumo con CUATRO avisos
 * del mismo documento, y una liquidación con dos, uno de ellos ya convertido
 * en SP-2026-0011.
 *
 * TRES SITUACIONES, Y LA TERCERA ES LA QUE IMPORTA:
 *
 *   · `sp`           el aviso ya se volvió solicitud de pago. Bloquea.
 *   · `pendienteId`  espera en la bandeja. Bloquea.
 *   · revertido      alguien lo retiró en la bandeja: queda `procesado` pero
 *                    SIN pago. NO bloquea --si bloqueara, revertir dejaría el
 *                    documento inservible para siempre, y «a menos que se
 *                    revierta la notificación» es justo la salida que se
 *                    pidió--.
 *
 * El enlace al pago se lee por `pagos_notificaciones.pago_id`, que es el que
 * sobrevive cuando una SP agrupa varios documentos.
 * `pagos.origen_notificacion_id` apunta solo a UNO de ellos.
 *
 * ESTO NO ES LA GUARDA, ES SU AVISO. La guarda de verdad es el índice único
 * y el disparador de la fase 64, que viven en la base y aguantan el doble
 * click y las dos pestañas. Esto es para que el botón se vea apagado ANTES,
 * en vez de que salga un error después.
 */
export type SituacionEnPagos = {
  /** La solicitud de pago en la que ya viaja, si llegó a una. */
  sp: { serial: string | null; status: string | null } | null;
  /** Un aviso todavía sin procesar en la bandeja: lo único que se retira. */
  pendienteId: string | null;
};

/** Qué decirle a quien pasa el cursor por un botón apagado. */
export function porQueNoSeManda(sit: SituacionEnPagos): string {
  if (sit.sp) {
    return `Ya viajó en ${sit.sp.serial ?? 'una solicitud de pago'}${
      sit.sp.status ? ` · ${sit.sp.status}` : ''
    }.`;
  }
  return 'Ya está en la bandeja de Pagos esperando convertirse en solicitud. Para mandarlo de nuevo, usa «Revertir» allá.';
}

/** Lo que va en el botón cuando no se puede mandar. */
export function etiquetaEnPagos(sit: SituacionEnPagos | null, normal: string): string {
  if (!sit) return normal;
  if (sit.sp) return `💸 ${sit.sp.serial ?? 'EN SP'}`;
  return '💸 EN BANDEJA';
}

/**
 * El mapa `origen_id → situación` de un tipo de origen.
 *
 * Solo devuelve los que BLOQUEAN: un documento que no está en el mapa se
 * puede mandar. Así quien lo usa escribe `disabled={!!sit}` y no tiene que
 * acordarse de la regla del revertido.
 */
export function useEnPagos(origenTipo: OrigenDeAviso) {
  return useQuery({
    queryKey: ['pagos_notificaciones', 'en-pagos', origenTipo],
    queryFn: async (): Promise<Map<string, SituacionEnPagos>> => {
      const { data: avisos, error } = await supabase
        .from('pagos_notificaciones')
        .select('id, origen_id, procesado, pago_id')
        .eq('origen_tipo', origenTipo);
      if (error) throw error;

      const ids = [
        ...new Set((avisos ?? []).map((a) => a.pago_id).filter((x): x is string => !!x)),
      ];
      const sps = new Map<string, { serial: string | null; status: string | null }>();
      if (ids.length > 0) {
        // Las SP se piden aparte: un embed falla entero si la política niega
        // una de las dos tablas, y se prefiere perder el correlativo antes
        // que la respuesta completa.
        const { data: pagos } = await supabase
          .from('pagos')
          .select('id, serial, status')
          .in('id', ids)
          .is('deleted_at', null);
        for (const p of pagos ?? []) sps.set(p.id, { serial: p.serial, status: p.status });
      }

      const m = new Map<string, SituacionEnPagos>();
      for (const a of avisos ?? []) {
        const actual = m.get(a.origen_id) ?? { sp: null, pendienteId: null };
        const sp = a.pago_id ? sps.get(a.pago_id) : undefined;
        if (sp) actual.sp = sp;
        else if (!a.procesado) actual.pendienteId = a.id;
        if (actual.sp || actual.pendienteId) m.set(a.origen_id, actual);
      }
      return m;
    },
  });
}
