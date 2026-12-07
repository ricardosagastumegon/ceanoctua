import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

/**
 * QUÉ CONSUMOS DE TARJETA CUBRE UNA SOLICITUD DE PAGO.
 *
 * Antes era `pagos.consumo_id`: uno y nada más. Una SP que pagaba dos
 * consumos solo podía señalar a uno, y el otro no se marcaba nunca como
 * saldado en la lista de Consumos TC.
 *
 * EL ENLACE NO SE PIDE DOS VECES. Cuando la solicitud nace de la bandeja de
 * Pagos, cada aviso de Consumos TC ya trae su consumo en `origen_id`: el
 * vínculo existe desde que ella eligió los avisos, y se escribe solo al
 * guardar. El campo de selección manual es para lo otro --un consumo que
 * nunca pasó por la bandeja-- y muestra los de la bandeja ya marcados, para
 * que se vea que están y no se vuelvan a elegir.
 */

export const CONSUMOS_DE_PAGO_KEY = 'pagos_consumos';

/** Los consumos enlazados a una solicitud, para precargar el formulario. */
export function useConsumosDePago(pagoId: string | null) {
  return useQuery<string[], Error>({
    queryKey: [CONSUMOS_DE_PAGO_KEY, 'de-pago', pagoId],
    enabled: !!pagoId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pagos_consumos')
        .select('consumo_id')
        .eq('pago_id', pagoId!);
      if (error) throw error;
      return (data ?? []).map((r) => r.consumo_id);
    },
  });
}

/** El mapa consumo → solicitud, para saber qué está saldado y por cuál. */
export function useCoberturaDeConsumos() {
  return useQuery<{ consumo_id: string; pago_id: string }[], Error>({
    queryKey: [CONSUMOS_DE_PAGO_KEY, 'cobertura'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('pagos_consumos')
        .select('consumo_id, pago_id');
      if (error) throw error;
      return data ?? [];
    },
  });
}

/**
 * Deja la solicitud cubriendo EXACTAMENTE estos consumos.
 *
 * Se calcula la diferencia en vez de borrar y reinsertar: así un enlace que
 * no cambió conserva su `created_at` y su `created_by`, que es quien lo ató
 * y cuándo. Borrar todo cada vez reescribiría esa historia en cada guardado.
 */
export async function fijarConsumosDePago(pagoId: string, ids: string[]): Promise<void> {
  const quiero = new Set(ids);

  const { data, error } = await supabase
    .from('pagos_consumos')
    .select('consumo_id')
    .eq('pago_id', pagoId);
  if (error) throw error;
  const hay = new Set((data ?? []).map((r) => r.consumo_id));

  const sobran = [...hay].filter((id) => !quiero.has(id));
  const faltan = [...quiero].filter((id) => !hay.has(id));

  if (sobran.length > 0) {
    const { error: e } = await supabase
      .from('pagos_consumos')
      .delete()
      .eq('pago_id', pagoId)
      .in('consumo_id', sobran);
    if (e) throw e;
  }
  if (faltan.length > 0) {
    const { error: e } = await supabase
      .from('pagos_consumos')
      .insert(faltan.map((consumo_id) => ({ pago_id: pagoId, consumo_id })));
    if (e) throw e;
  }
}
