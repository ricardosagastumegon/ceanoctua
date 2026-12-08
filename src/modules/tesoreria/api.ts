// Tesoreria: la bandeja del otro lado.
//
// Esto NO es un modulo de combustible aunque nazca con el. Es la bandeja de
// quien recibe: hoy le llegan solicitudes de vale y solicitudes de pago
// firmadas; cuando se enchufe caja chica le llegaran tambien vales de dinero
// y liquidaciones. Por eso vive aparte.
//
// POR QUE LEE `envios` Y NO LAS TABLAS DE ORIGEN
//
// Porque RLS concede por tabla, no por fila enviada. Darle lectura sobre
// `pagos` para que vea la SP que se le mando seria darle TODOS los pagos. El
// envio trae un `snapshot`: una copia congelada de lo que necesita ver. Es la
// regla que fijo la usuaria el 5 nov 2026 --cada usuario es independiente, lo
// unico que cruza es lo que alguien manda a proposito.

import { supabase } from '@/lib/supabase';
import type { DatosVale } from '@/modules/combustible/documento';
import type { Database, Json } from '@/types/database';

export type Envio = Database['public']['Tables']['envios']['Row'];
export type EnvioInsert = Database['public']['Tables']['envios']['Insert'];

export const ENVIOS_KEY = ['envios'];

export type DocTipo =
  | 'comb_solicitud'
  | 'comb_reporte'
  | 'pago'
  | 'cc_vale'
  | 'cc_liquidacion'
  | 'avn_liquidacion'
  | 'tc_consumo';

export const DOC_TIPO_LABEL: Record<DocTipo, string> = {
  comb_solicitud: 'Solicitud de vale',
  comb_reporte: 'Control de vales',
  pago: 'Solicitud de pago',
  cc_vale: 'Vale de caja chica',
  cc_liquidacion: 'Liquidación de caja chica',
  avn_liquidacion: 'Liquidación del piloto',
  tc_consumo: 'Consumo de TC de Presidencia',
};

/**
 * Lo que el remitente congela en el envio. Son los campos que la bandeja
 * pinta; ninguno se vuelve a leer de la tabla de origen.
 */
export type Snapshot = {
  serial?: string;
  fecha?: string;
  titulo?: string;
  monto?: number;
  moneda?: string;
  detalle?: string;
  /** Pares etiqueta/valor que la ficha muestra tal cual. */
  campos?: { etiqueta: string; valor: string }[];
  /**
   * El documento entero, para poder abrir el formato oficial y no solo la
   * ficha. Viaja aqui porque el destinatario no lee la tabla de origen: el
   * envio es lo unico que cruza entre dos usuarios.
   *
   * Que forma tiene depende del `doc_tipo` del envio, y quien lo lee lo sabe
   * por eso. Los envios hechos antes de la fase 47 no lo traen; la pantalla
   * lo comprueba antes de ofrecer el boton.
   */
  documento?: DatosVale | DocumentoSP | DocumentoConsumoTC;
  /**
   * De donde nacio el documento, para que su expediente tambien llegue.
   *
   * El respaldo de una solicitud de pago no esta en la solicitud: esta en el
   * control de vales o en la liquidacion de la que salio. El destinatario no
   * puede averiguar ese camino --no lee los avisos-- asi que se lo dice el
   * envio, y la politica de `documentos` hace el resto.
   */
  origen?: { tipo: string; id: string; que: string; resumen: string | null }[];
};

/** La solicitud de pago congelada: la fila, mas lo que el papel necesita. */
export type DocumentoSP = {
  pago: Database['public']['Tables']['pagos']['Row'];
  origenes?: { id: string; resumen: string | null; monto: number | null; moneda: string | null }[];
  firmoPor?: string | null;
  firmoFecha?: string | null;
  /** Lo ya solicitado en las SP anteriores, congelado al enviarla. */
  previos?: number | null;
};

/**
 * El consumo de tarjeta congelado. Es la fila entera porque el formato
 * imprimible la recibe asi, y Secretaria 1 no puede leer `tc_consumos`.
 */
export type DocumentoConsumoTC = {
  consumo: Database['public']['Tables']['tc_consumos']['Row'];
  /** El identificador de la tarjeta en el catalogo, que la fila no trae. */
  tarjeta?: string | null;
};

/** El documento de un envio de consumo de TC, si lo trae. */
export function leerDocumentoConsumoTC(e: Envio): DocumentoConsumoTC | null {
  if (e.doc_tipo !== 'tc_consumo') return null;
  const d = leerSnapshot(e).documento as DocumentoConsumoTC | undefined;
  return d && typeof d === 'object' && 'consumo' in d ? d : null;
}

/** El documento de un envio de solicitud de pago, si lo trae. */
export function leerDocumentoSP(e: Envio): DocumentoSP | null {
  if (e.doc_tipo !== 'pago') return null;
  const d = leerSnapshot(e).documento as DocumentoSP | undefined;
  return d && typeof d === 'object' && 'pago' in d ? d : null;
}

export function leerSnapshot(e: Envio): Snapshot {
  const s = e.snapshot;
  if (!s || typeof s !== 'object' || Array.isArray(s)) return {};
  return s as Snapshot;
}

export const enviosApi = {
  /**
   * La bandeja: lo que me mandaron y todavia no resuelvo.
   *
   * Lee `envios_vivos` y no `envios`: un envio es la sombra de un documento,
   * y si el documento se borro no tiene por que seguir aqui. La vista lo
   * resuelve al mirarlo, asi que una puerta nueva de borrado no puede dejar
   * basura en el tablero de nadie.
   */
  async pendientes(): Promise<Envio[]> {
    const { data, error } = await supabase
      .from('envios_vivos')
      .select('*')
      .eq('estado', 'enviado')
      .is('deleted_at', null)
      .order('enviado_at', { ascending: true });
    if (error) throw error;
    return data ?? [];
  },

  /** El historial, para no perder de vista lo ya resuelto. */
  async resueltos(limite = 50): Promise<Envio[]> {
    const { data, error } = await supabase
      .from('envios_vivos')
      .select('*')
      .neq('estado', 'enviado')
      .is('deleted_at', null)
      .order('resuelto_at', { ascending: false })
      .limit(limite);
    if (error) throw error;
    return data ?? [];
  },

  /** Los de un documento concreto, para saber si ya se mando. */
  async porDocumento(docTipo: DocTipo, docId: string): Promise<Envio[]> {
    const { data, error } = await supabase
      .from('envios_vivos')
      .select('*')
      .eq('doc_tipo', docTipo)
      .eq('doc_id', docId)
      .is('deleted_at', null)
      .order('enviado_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async enviar(input: {
    destinatarioId: string;
    docTipo: DocTipo;
    docId: string;
    snapshot: Snapshot;
    nota?: string | null;
  }): Promise<Envio> {
    const { data, error } = await supabase
      .from('envios')
      .insert({
        destinatario_id: input.destinatarioId,
        doc_tipo: input.docTipo,
        doc_id: input.docId,
        snapshot: input.snapshot as unknown as Json,
        nota: input.nota ?? null,
      })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  /**
   * Aceptar NO es un update: es una funcion `security definer`. El
   * destinatario no tiene permiso de escritura sobre `envios` --ni sobre
   * ninguna tabla de negocio-- y la funcion es lo unico que puede ejecutar.
   * Ella corre ademas la cascada que corresponda al tipo de documento.
   */
  async aceptar(envioId: string, datos: Record<string, unknown>, nota?: string): Promise<Envio> {
    const { data, error } = await supabase.rpc('envio_aceptar', {
      p_envio: envioId,
      p_datos: datos as unknown as Json,
      p_nota: nota ?? null,
    });
    if (error) throw error;
    return data as unknown as Envio;
  },

  async rechazar(envioId: string, nota: string): Promise<Envio> {
    const { data, error } = await supabase.rpc('envio_rechazar', {
      p_envio: envioId,
      p_nota: nota,
    });
    if (error) throw error;
    return data as unknown as Envio;
  },

  /**
   * Retirar un envio que se mando por error.
   *
   * Por RPC y no por el update que habia aqui: mandar un documento NO es solo
   * crear el envio --quien lo manda mueve ademas el estado del documento-- asi
   * que borrar la fila a secas deja el documento diciendo que esta en una
   * bandeja que ya no existe. Era la misma trampa de la ✕ de Pagos, dormida
   * en una funcion que nadie llamaba todavia.
   *
   * La funcion devuelve el documento a como estaba, se niega si la otra
   * persona ya lo resolvio, y se niega tambien si ese tipo de documento
   * todavia no tiene definido como devolverse --antes que romperlo callada.
   */
  async retirar(envioId: string): Promise<void> {
    const { error } = await supabase.rpc('envio_retirar', { p_envio: envioId });
    if (error) throw error;
  },

  async marcarPagado(pagoId: string): Promise<void> {
    const { error } = await supabase.rpc('pago_marcar_pagado', { p_pago: pagoId });
    if (error) throw error;
  },
};
