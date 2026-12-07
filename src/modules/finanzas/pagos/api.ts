import { supabase } from '@/lib/supabase';
import { stripServerGenerated } from '@/lib/createCrudHooks';
import type { Database } from '@/types/database';

export type Pago = Database['public']['Tables']['pagos']['Row'];
export type PagoInsert = Database['public']['Tables']['pagos']['Insert'];
export type PagoUpdate = Database['public']['Tables']['pagos']['Update'];

export const PAGO_STEPS = [
  'Generado',
  'En Solicitud de Firma',
  'Firmado',
  'Presentado',
  'Procesado',
  'Pagado',
] as const;

export const PAGO_TIPO_LABELS = [
  'Anticipo Sin Factura',
  'Anticipo Con Factura',
  'Pago de Contado',
  'TC-Reintegro',
  'Transferencia Internacional',
  'Impuestos',
  'Crédito 8 días',
  'Crédito 15 días',
  'Crédito 30 días',
  'Otros',
] as const;

export const PAGO_TIPO_COLORS: Record<string, { fg: string; bg: string }> = {
  'Anticipo Sin Factura': { fg: '#9333ea', bg: '#f3e8ff' },
  'Anticipo Con Factura': { fg: '#7c3aed', bg: '#ede9fe' },
  'Pago de Contado': { fg: '#0284c7', bg: '#e0f2fe' },
  'TC-Reintegro': { fg: '#0891b2', bg: '#cffafe' },
  'Transferencia Internacional': { fg: '#0d9488', bg: '#ccfbf1' },
  Impuestos: { fg: '#dc2626', bg: '#fee2e2' },
  'Crédito 8 días': { fg: '#d97706', bg: '#fef3c7' },
  'Crédito 15 días': { fg: '#ea580c', bg: '#ffedd5' },
  'Crédito 30 días': { fg: '#b45309', bg: '#fef9c3' },
  Otros: { fg: '#6b7280', bg: '#f3f4f6' },
};

export const pagosApi = {
  async list(): Promise<Pago[]> {
    const { data, error } = await supabase
      .from('pagos')
      .select('*')
      .is('deleted_at', null)
      // ORDEN TOTAL, Y A PROPOSITO.
      //
      // Antes era solo `fecha desc`, SIN DESEMPATE. Casi todas las SP de un
      // dia comparten fecha, asi que Postgres las devolvia en el orden en que
      // le quedaban en disco --y una fila que se ACTUALIZA se reubica--. Por
      // eso la lista se barajaba sola justo al avanzar un paso: no era un
      // orden raro, era la ausencia de orden.
      //
      // El correlativo desempata y nunca cambia. Avanzar de paso no mueve la
      // tarjeta de su lugar, que es lo que se pidio: el estado se lee por
      // color, no por posicion.
      .order('fecha', { ascending: false })
      .order('serial', { ascending: false, nullsFirst: false });
    if (error) throw error;
    return data ?? [];
  },
  async create(input: PagoInsert): Promise<Pago> {
    const payload = stripServerGenerated(input, ['serial']);
    const { data, error } = await supabase.from('pagos').insert(payload).select('*').single();
    if (error) throw error;
    return data;
  },
  async update(id: string, patch: PagoUpdate): Promise<Pago> {
    const { data, error } = await supabase.from('pagos').update(patch).eq('id', id).select('*').single();
    if (error) throw error;
    return data;
  },
  /**
   * Borrar una SP arrastra mas que la fila.
   *
   * El update suelto que habia aqui dejaba vivos el ENVIO al tesorero --Victor
   * siguio viendo «SP-2026-0018, esperando que la recibas» de un documento que
   * ya no existia, sin poder abrirlo ni quitarselo-- y los AVISOS que la
   * originaron, apuntando a una solicitud muerta.
   *
   * La funcion retira el envio y devuelve los avisos a la bandeja, pendientes:
   * el gasto se mando a Pagos y sigue necesitando pagarse, asi que vuelve a la
   * fila para entrar en otra SP. Deshacer tambien el envio es el otro boton.
   */
  async remove(id: string): Promise<void> {
    const { error } = await supabase.rpc('pago_borrar', { p_pago: id });
    if (error) throw error;
  },
  /**
   * Avanzar es un acto del servidor, no un update calculado aqui.
   *
   * Antes el boton sacaba el paso siguiente de la copia que tenia en
   * pantalla y escribia el resultado. Con la pantalla trabada --le paso-- dos
   * clics salen con la misma copia, y segun cuando llegue cada respuesta el
   * pago avanza dos veces. La funcion recibe DE QUE PASO cree venir el boton
   * y no hace nada si la fila ya se movio.
   */
  async advanceStep(id: string, current: Pago): Promise<Pago> {
    if (current.step_idx >= PAGO_STEPS.length - 1) return current;
    const { data, error } = await supabase.rpc('pago_avanzar_paso', {
      p_pago: id,
      p_desde: current.step_idx,
      p_total: PAGO_STEPS.length,
    });
    if (error) throw error;
    return data as unknown as Pago;
  },

  /** Un paso atras. Solo admin; la funcion lo vuelve a comprobar. */
  async stepBack(id: string): Promise<Pago> {
    const { data, error } = await supabase.rpc('pago_retroceder_paso', { p_pago: id });
    if (error) throw error;
    return data as unknown as Pago;
  },
  async uploadComprobante(id: string, file: File): Promise<string> {
    const ext = file.name.split('.').pop() ?? 'bin';
    const path = `finanzas/pagos/${id}.${Date.now()}.${ext}`;
    const up = await supabase.storage.from('documentos').upload(path, file, { upsert: true });
    if (up.error) throw up.error;
    await this.update(id, { comprobante_storage_path: path });
    return path;
  },
};
