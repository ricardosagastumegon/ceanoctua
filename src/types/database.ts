// Database types — Fases 4-6.
//
// Regenerar desde Supabase cuando el esquema cambie:
//   npx supabase gen types typescript --project-id <ref> --schema public > src/types/database.ts

/**
 * De dónde puede venir un aviso de pago. Son cinco caminos distintos hacia
 * la misma bandeja; este tipo decía solo tres, y por eso `combustible_
 * vehiculos` y `avn_liquidacion` viajaban sin que TypeScript los conociera.
 */
export type OrigenDeAviso =
  | 'liquidacion'
  | 'consumo_tc'
  | 'combustible'
  | 'combustible_vehiculos'
  | 'avn_liquidacion';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type AuditCols = {
  created_at: string;
  updated_at: string;
  created_by: string | null;
  updated_by: string | null;
};
type AuditInsert = {
  created_at?: string;
  updated_at?: string;
  created_by?: string | null;
  updated_by?: string | null;
};
type AuditUpdate = { updated_at?: string; updated_by?: string | null };

export type Database = {
  public: {
    Tables: {
      // ====================================================
      // Catalogos (Fases 4-5)
      // ====================================================
      entidades: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          nombre: string;
          nit: string | null;
          direccion: string | null;
          contacto: string | null;
          telefono: string | null;
          email: string | null;
          notas: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          nombre: string;
          nit?: string | null;
          direccion?: string | null;
          contacto?: string | null;
          telefono?: string | null;
          email?: string | null;
          notas?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string;
          nit?: string | null;
          direccion?: string | null;
          contacto?: string | null;
          telefono?: string | null;
          email?: string | null;
          notas?: string | null;
        };
        Relationships: [];
      };
      // Tabla `personas` (fase 15) — fuente única para autorizadores +
      // miembros JD. Reemplaza la tabla autorizadores (dropped).
      personas: {
        Row: {
          id: string;
          nombre: string;
          iniciales: string | null;
          nit: string | null;
          dir: string | null;
          es_jd: boolean;
          es_autorizador: boolean;
          es_firmante: boolean;
          notas: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          nombre: string;
          iniciales?: string | null;
          nit?: string | null;
          dir?: string | null;
          es_jd?: boolean;
          es_autorizador?: boolean;
          es_firmante?: boolean;
          notas?: string | null;
        };
        Update: {
          nombre?: string;
          iniciales?: string | null;
          nit?: string | null;
          dir?: string | null;
          es_jd?: boolean;
          es_autorizador?: boolean;
          es_firmante?: boolean;
          notas?: string | null;
        };
        Relationships: [];
      };
      empleados: {
        Row: AuditCols & { id: string; legacy_id: number | null; nombre: string; puesto: string | null; depto: string | null; empresa: string | null; email: string | null; telefono: string | null; notas: string | null; activo: boolean };
        Insert: AuditInsert & { id?: string; legacy_id?: number | null; nombre: string; puesto?: string | null; depto?: string | null; empresa?: string | null; email?: string | null; telefono?: string | null; notas?: string | null; activo?: boolean };
        Update: AuditUpdate & { nombre?: string; puesto?: string | null; depto?: string | null; empresa?: string | null; email?: string | null; telefono?: string | null; notas?: string | null; activo?: boolean };
        Relationships: [];
      };
      viajero_afiliaciones: {
        Row: AuditCols & { id: string; persona_id: string | null; invitado_id: string | null; programa: string; numero: string; categoria: string | null; email_cuenta: string | null; notas: string | null; deleted_at: string | null };
        Insert: AuditInsert & { id?: string; persona_id?: string | null; invitado_id?: string | null; programa: string; numero: string; categoria?: string | null; email_cuenta?: string | null; notas?: string | null; deleted_at?: string | null };
        Update: AuditUpdate & { persona_id?: string | null; invitado_id?: string | null; programa?: string; numero?: string; categoria?: string | null; email_cuenta?: string | null; notas?: string | null; deleted_at?: string | null };
        Relationships: [];
      };
      viajero_licencias: {
        Row: AuditCols & { id: string; persona_id: string | null; invitado_id: string | null; nombre: string; pais_emisor: string; tipo: string | null; numero_licencia: string; numero_documento: string | null; vencimiento: string | null; imagen_path: string | null; notas: string | null; deleted_at: string | null };
        Insert: AuditInsert & { id?: string; persona_id?: string | null; invitado_id?: string | null; nombre: string; pais_emisor: string; tipo?: string | null; numero_licencia: string; numero_documento?: string | null; vencimiento?: string | null; imagen_path?: string | null; notas?: string | null; deleted_at?: string | null };
        Update: AuditUpdate & { persona_id?: string | null; invitado_id?: string | null; nombre?: string; pais_emisor?: string; tipo?: string | null; numero_licencia?: string; numero_documento?: string | null; vencimiento?: string | null; imagen_path?: string | null; notas?: string | null; deleted_at?: string | null };
        Relationships: [];
      };
      viajero_pasaportes: {
        Row: AuditCols & { id: string; persona_id: string | null; invitado_id: string | null; nombre: string; pais_emisor: string; libreta_num: string | null; numero: string; emision: string | null; vencimiento: string | null; imagen_path: string | null; notas: string | null; deleted_at: string | null };
        Insert: AuditInsert & { id?: string; persona_id?: string | null; invitado_id?: string | null; nombre: string; pais_emisor: string; libreta_num?: string | null; numero: string; emision?: string | null; vencimiento?: string | null; imagen_path?: string | null; notas?: string | null; deleted_at?: string | null };
        Update: AuditUpdate & { persona_id?: string | null; invitado_id?: string | null; nombre?: string; pais_emisor?: string; libreta_num?: string | null; numero?: string; emision?: string | null; vencimiento?: string | null; imagen_path?: string | null; notas?: string | null; deleted_at?: string | null };
        Relationships: [];
      };
      viajero_visas: {
        Row: AuditCols & { id: string; persona_id: string | null; invitado_id: string | null; pais_emisor: string; numero_visa: string | null; numero_control: string | null; emision: string | null; vencimiento: string | null; imagen_path: string | null; notas: string | null; deleted_at: string | null };
        Insert: AuditInsert & { id?: string; persona_id?: string | null; invitado_id?: string | null; pais_emisor: string; numero_visa?: string | null; numero_control?: string | null; emision?: string | null; vencimiento?: string | null; imagen_path?: string | null; notas?: string | null; deleted_at?: string | null };
        Update: AuditUpdate & { persona_id?: string | null; invitado_id?: string | null; pais_emisor?: string; numero_visa?: string | null; numero_control?: string | null; emision?: string | null; vencimiento?: string | null; imagen_path?: string | null; notas?: string | null; deleted_at?: string | null };
        Relationships: [];
      };
      invitados: {
        Row: AuditCols & { id: string; nombre: string; relacion: string | null; empresa: string | null; telefono: string | null; email: string | null; notas: string | null; activo: boolean };
        Insert: AuditInsert & { id?: string; nombre: string; relacion?: string | null; empresa?: string | null; telefono?: string | null; email?: string | null; notas?: string | null; activo?: boolean };
        Update: AuditUpdate & { nombre?: string; relacion?: string | null; empresa?: string | null; telefono?: string | null; email?: string | null; notas?: string | null; activo?: boolean };
        Relationships: [];
      };
      tipos_pago: {
        Row: { id: string; legacy_id: number | null; tipo: string; descripcion: string | null; activo: boolean; created_at: string; updated_at: string };
        Insert: { id?: string; legacy_id?: number | null; tipo: string; descripcion?: string | null; activo?: boolean };
        Update: { tipo?: string; descripcion?: string | null; activo?: boolean };
        Relationships: [];
      };
      proveedores: {
        Row: AuditCols & { id: string; legacy_id: number | null; origen: string | null; nombre: string; razon: string | null; nit: string | null; giro: string | null; tel: string | null; email: string | null; contacto: string | null; celcontacto: string | null; direccion: string | null; notas: string | null; activo: boolean };
        Insert: AuditInsert & { id?: string; legacy_id?: number | null; origen?: string | null; nombre: string; razon?: string | null; nit?: string | null; giro?: string | null; tel?: string | null; email?: string | null; contacto?: string | null; celcontacto?: string | null; direccion?: string | null; notas?: string | null; activo?: boolean };
        Update: AuditUpdate & { nombre?: string; razon?: string | null; nit?: string | null; giro?: string | null; tel?: string | null; email?: string | null; contacto?: string | null; celcontacto?: string | null; direccion?: string | null; notas?: string | null; activo?: boolean };
        Relationships: [];
      };
      tarjetas_credito: {
        Row: AuditCols & { id: string; legacy_id: number | null; tipo: Database['public']['Enums']['tc_tipo']; tc_id: string; empresa: string | null; titular: string | null; red: string | null; banco: string | null; nit: string | null; limite: string | null; direccion: string | null; notas: string | null; activo: boolean; color: string | null };
        Insert: AuditInsert & { id?: string; legacy_id?: number | null; tipo: Database['public']['Enums']['tc_tipo']; tc_id: string; empresa?: string | null; titular?: string | null; red?: string | null; banco?: string | null; nit?: string | null; limite?: string | null; direccion?: string | null; notas?: string | null; activo?: boolean; color?: string | null };
        Update: AuditUpdate & { tipo?: Database['public']['Enums']['tc_tipo']; tc_id?: string; empresa?: string | null; titular?: string | null; red?: string | null; banco?: string | null; nit?: string | null; limite?: string | null; direccion?: string | null; notas?: string | null; activo?: boolean; color?: string | null };
        Relationships: [];
      };

      // ====================================================
      // Identity
      // ====================================================
      miembros_board: {
        Row: AuditCols & { id: string; codigo: string; nombre: string; rol: string | null; color: string | null; orden: number | null; persona_id: string | null };
        Insert: { id?: string; codigo: string; nombre: string; rol?: string | null; color?: string | null; orden?: number | null; persona_id?: string | null };
        Update: { codigo?: string; nombre?: string; rol?: string | null; color?: string | null; orden?: number | null; persona_id?: string | null };
        Relationships: [
          { foreignKeyName: 'miembros_board_persona_id_fkey'; columns: ['persona_id']; referencedRelation: 'personas'; referencedColumns: ['id'] },
        ];
      };
      usuarios: {
        Row: { id: string; nombre: string | null; email: string | null; rol: Database['public']['Enums']['app_rol']; miembro_id: string | null; persona_id: string | null; activo: boolean; firma_path: string | null; created_at: string; updated_at: string };
        Insert: { id: string; nombre?: string | null; email?: string | null; rol?: Database['public']['Enums']['app_rol']; miembro_id?: string | null; persona_id?: string | null; activo?: boolean; firma_path?: string | null };
        Update: { nombre?: string | null; email?: string | null; rol?: Database['public']['Enums']['app_rol']; miembro_id?: string | null; persona_id?: string | null; activo?: boolean; firma_path?: string | null };
        Relationships: [
          { foreignKeyName: 'usuarios_miembro_id_fkey'; columns: ['miembro_id']; referencedRelation: 'miembros_board'; referencedColumns: ['id'] },
        ];
      };

      usuario_modulos: {
        Row: {
          id: string; usuario_id: string; modulo: string; permiso: string;
          created_at: string; updated_at: string;
          created_by: string | null; updated_by: string | null;
        };
        Insert: {
          id?: string; usuario_id: string; modulo: string; permiso: string;
        };
        Update: { modulo?: string; permiso?: string };
        Relationships: [
          { foreignKeyName: 'usuario_modulos_usuario_id_fkey'; columns: ['usuario_id']; referencedRelation: 'usuarios'; referencedColumns: ['id'] },
        ];
      };

      // ====================================================
      // Board members (Fase 6)
      // ====================================================
      tareas: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          miembro_id: string | null;
          lista: string | null;
          texto: string;
          fecha: string | null;
          prioridad: Database['public']['Enums']['task_priority'] | null;
          estado: Database['public']['Enums']['task_status'];
          notas: string | null;
          done: boolean;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          miembro_id?: string | null;
          lista?: string | null;
          texto: string;
          fecha?: string | null;
          prioridad?: Database['public']['Enums']['task_priority'] | null;
          estado?: Database['public']['Enums']['task_status'];
          notas?: string | null;
          done?: boolean;
        };
        Update: AuditUpdate & {
          miembro_id?: string | null;
          lista?: string | null;
          texto?: string;
          fecha?: string | null;
          prioridad?: Database['public']['Enums']['task_priority'] | null;
          estado?: Database['public']['Enums']['task_status'];
          notas?: string | null;
          done?: boolean;
        };
        Relationships: [
          { foreignKeyName: 'tareas_miembro_id_fkey'; columns: ['miembro_id']; referencedRelation: 'miembros_board'; referencedColumns: ['id'] },
        ];
      };
      viajes: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          miembro_id: string | null;
          destino: string;
          fecha_ini: string | null;
          fecha_fin: string | null;
          tipo: Database['public']['Enums']['trip_type'] | null;
          estado: Database['public']['Enums']['trip_status'];
          notas: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          miembro_id?: string | null;
          destino: string;
          fecha_ini?: string | null;
          fecha_fin?: string | null;
          tipo?: Database['public']['Enums']['trip_type'] | null;
          estado?: Database['public']['Enums']['trip_status'];
          notas?: string | null;
        };
        Update: AuditUpdate & {
          miembro_id?: string | null;
          destino?: string;
          fecha_ini?: string | null;
          fecha_fin?: string | null;
          tipo?: Database['public']['Enums']['trip_type'] | null;
          estado?: Database['public']['Enums']['trip_status'];
          notas?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'viajes_miembro_id_fkey'; columns: ['miembro_id']; referencedRelation: 'miembros_board'; referencedColumns: ['id'] },
        ];
      };
      viaje_checklist: {
        Row: {
          id: string;
          legacy_id: number | null;
          viaje_id: string;
          item: string;
          done: boolean;
          orden: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          legacy_id?: number | null;
          viaje_id: string;
          item: string;
          done?: boolean;
          orden?: number | null;
        };
        Update: { item?: string; done?: boolean; orden?: number | null };
        Relationships: [
          { foreignKeyName: 'viaje_checklist_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'viajes'; referencedColumns: ['id'] },
        ];
      };
      perfiles: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          miembro_id: string | null;
          bday: string | null;
          phone: string | null;
          telco: string | null;
          email: string | null;
          address: string | null;
          nit: string | null;
          dpi: string | null;
          pilot_name: string | null;
          pilot_phone: string | null;
          notas: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          miembro_id?: string | null;
          bday?: string | null;
          phone?: string | null;
          telco?: string | null;
          email?: string | null;
          address?: string | null;
          nit?: string | null;
          dpi?: string | null;
          pilot_name?: string | null;
          pilot_phone?: string | null;
          notas?: string | null;
        };
        Update: AuditUpdate & {
          miembro_id?: string | null;
          bday?: string | null;
          phone?: string | null;
          telco?: string | null;
          email?: string | null;
          address?: string | null;
          nit?: string | null;
          dpi?: string | null;
          pilot_name?: string | null;
          pilot_phone?: string | null;
          notas?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'perfiles_miembro_id_fkey'; columns: ['miembro_id']; referencedRelation: 'miembros_board'; referencedColumns: ['id'] },
        ];
      };
      perfil_vehiculos: {
        Row: { id: string; legacy_id: number | null; perfil_id: string; modelo: string | null; placa: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; legacy_id?: number | null; perfil_id: string; modelo?: string | null; placa?: string | null };
        Update: { modelo?: string | null; placa?: string | null };
        Relationships: [{ foreignKeyName: 'perfil_vehiculos_perfil_id_fkey'; columns: ['perfil_id']; referencedRelation: 'perfiles'; referencedColumns: ['id'] }];
      };
      perfil_familia: {
        Row: { id: string; legacy_id: number | null; perfil_id: string; nombre: string; relacion: string | null; fecha_nac: string | null; created_at: string; updated_at: string };
        Insert: { id?: string; legacy_id?: number | null; perfil_id: string; nombre: string; relacion?: string | null; fecha_nac?: string | null };
        Update: { nombre?: string; relacion?: string | null; fecha_nac?: string | null };
        Relationships: [{ foreignKeyName: 'perfil_familia_perfil_id_fkey'; columns: ['perfil_id']; referencedRelation: 'perfiles'; referencedColumns: ['id'] }];
      };
      perfil_fechas: {
        Row: { id: string; legacy_id: number | null; perfil_id: string; titulo: string; fecha: string; created_at: string; updated_at: string };
        Insert: { id?: string; legacy_id?: number | null; perfil_id: string; titulo: string; fecha: string };
        Update: { titulo?: string; fecha?: string };
        Relationships: [{ foreignKeyName: 'perfil_fechas_perfil_id_fkey'; columns: ['perfil_id']; referencedRelation: 'perfiles'; referencedColumns: ['id'] }];
      };
      eventos: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          origen: string | null;
          miembro_id: string | null;
          titulo: string;
          tipo: Database['public']['Enums']['evento_tipo'] | null;
          fecha: string | null;
          lugar: string | null;
          descripcion: string | null;
          notas: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          origen?: string | null;
          miembro_id?: string | null;
          titulo: string;
          tipo?: Database['public']['Enums']['evento_tipo'] | null;
          fecha?: string | null;
          lugar?: string | null;
          descripcion?: string | null;
          notas?: string | null;
        };
        Update: AuditUpdate & {
          origen?: string | null;
          miembro_id?: string | null;
          titulo?: string;
          tipo?: Database['public']['Enums']['evento_tipo'] | null;
          fecha?: string | null;
          lugar?: string | null;
          descripcion?: string | null;
          notas?: string | null;
        };
        Relationships: [{ foreignKeyName: 'eventos_miembro_id_fkey'; columns: ['miembro_id']; referencedRelation: 'miembros_board'; referencedColumns: ['id'] }];
      };
      notas: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          origen: string | null;
          miembro_id: string | null;
          titulo: string | null;
          contenido: string;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          origen?: string | null;
          miembro_id?: string | null;
          titulo?: string | null;
          contenido: string;
        };
        Update: AuditUpdate & {
          origen?: string | null;
          miembro_id?: string | null;
          titulo?: string | null;
          contenido?: string;
        };
        Relationships: [{ foreignKeyName: 'notas_miembro_id_fkey'; columns: ['miembro_id']; referencedRelation: 'miembros_board'; referencedColumns: ['id'] }];
      };

      // ====================================================
      // CEA module (Fase 7)
      // ====================================================
      cea_notas_entrega: {
        Row: {
          id: string;
          serial: string | null;
          fecha: string;
          para: string;
          departamento: string | null;
          descripcion: string | null;
          notas: string | null;
          entregado_por: string | null;
          entregado_departamento: string | null;
          fecha_entrega: string | null;
          solicitado_por: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          serial?: string | null;
          fecha?: string;
          para: string;
          departamento?: string | null;
          descripcion?: string | null;
          notas?: string | null;
          entregado_por?: string | null;
          entregado_departamento?: string | null;
          fecha_entrega?: string | null;
          solicitado_por?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          fecha?: string;
          para?: string;
          departamento?: string | null;
          descripcion?: string | null;
          notas?: string | null;
          entregado_por?: string | null;
          entregado_departamento?: string | null;
          fecha_entrega?: string | null;
          solicitado_por?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      cea_todos: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          asunto: string;
          responsable: string | null;
          empleado_id: string | null;
          persona_id: string | null;
          fecha: string | null;
          prioridad: Database['public']['Enums']['task_priority'] | null;
          estado: Database['public']['Enums']['task_status'];
          done: boolean;
          notas: string | null;
          prioridad_label: string | null;
          estado_label: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          asunto: string;
          responsable?: string | null;
          empleado_id?: string | null;
          persona_id?: string | null;
          fecha?: string | null;
          prioridad?: Database['public']['Enums']['task_priority'] | null;
          estado?: Database['public']['Enums']['task_status'];
          done?: boolean;
          notas?: string | null;
          prioridad_label?: string | null;
          estado_label?: string | null;
        };
        Update: AuditUpdate & {
          asunto?: string;
          responsable?: string | null;
          empleado_id?: string | null;
          persona_id?: string | null;
          fecha?: string | null;
          prioridad?: Database['public']['Enums']['task_priority'] | null;
          estado?: Database['public']['Enums']['task_status'];
          done?: boolean;
          notas?: string | null;
          prioridad_label?: string | null;
          estado_label?: string | null;
        };
        Relationships: [];
      };

      lavanderia: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          asunto: string | null;
          solicitado: string | null;
          descripcion: string | null;
          notas: string | null;
          step_idx: number;
          step_dates: string[];
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          asunto?: string | null;
          solicitado?: string | null;
          descripcion?: string | null;
          notas?: string | null;
          step_idx?: number;
          step_dates?: string[];
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          asunto?: string | null;
          solicitado?: string | null;
          descripcion?: string | null;
          notas?: string | null;
          step_idx?: number;
          step_dates?: string[];
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      directorio: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          nombre: string;
          tipo: string | null;
          razon: string | null;
          nit: string | null;
          giro: string | null;
          tel: string | null;
          whatsapp: string | null;
          email: string | null;
          web: string | null;
          direccion: string | null;
          notas: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          nombre: string;
          tipo?: string | null;
          razon?: string | null;
          nit?: string | null;
          giro?: string | null;
          tel?: string | null;
          whatsapp?: string | null;
          email?: string | null;
          web?: string | null;
          direccion?: string | null;
          notas?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string;
          tipo?: string | null;
          razon?: string | null;
          nit?: string | null;
          giro?: string | null;
          tel?: string | null;
          whatsapp?: string | null;
          email?: string | null;
          web?: string | null;
          direccion?: string | null;
          notas?: string | null;
        };
        Relationships: [];
      };

      firmas: {
        Row: {
          id: string;
          legacy_id: number | null;
          serial: string | null;
          recepcion: string | null;
          tipo: string;
          urgencia: Database['public']['Enums']['firma_urgencia'] | null;
          justificacion: string | null;
          entregado: string | null;
          solicitado: string | null;
          status_firma: Database['public']['Enums']['firma_status'];
          fecha_firma: string | null;
          fecha_entrega: string | null;
          quien_recibe: string | null;
          pago_id: string | null;
          origen: string;
          liquidacion_id: string | null;
          firmada_por: string | null;
          asignada_a: string | null;
          deleted_at: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          legacy_id?: number | null;
          serial?: string | null;
          recepcion?: string | null;
          tipo: string;
          urgencia?: Database['public']['Enums']['firma_urgencia'] | null;
          justificacion?: string | null;
          entregado?: string | null;
          solicitado?: string | null;
          status_firma?: Database['public']['Enums']['firma_status'];
          fecha_firma?: string | null;
          fecha_entrega?: string | null;
          quien_recibe?: string | null;
          pago_id?: string | null;
          origen?: string;
          liquidacion_id?: string | null;
          firmada_por?: string | null;
          asignada_a?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          recepcion?: string | null;
          tipo?: string;
          urgencia?: Database['public']['Enums']['firma_urgencia'] | null;
          justificacion?: string | null;
          entregado?: string | null;
          solicitado?: string | null;
          status_firma?: Database['public']['Enums']['firma_status'];
          fecha_firma?: string | null;
          fecha_entrega?: string | null;
          quien_recibe?: string | null;
          pago_id?: string | null;
          origen?: string;
          liquidacion_id?: string | null;
          firmada_por?: string | null;
          asignada_a?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'firmas_pago_id_fkey'; columns: ['pago_id']; referencedRelation: 'pagos'; referencedColumns: ['id'] },
        ];
      };

      // ====================================================
      // Aeronaves · Fase 1 (modulo Aeronaves)
      // Ojo: `modelo` es el ANO del modelo (2018) y `color` es el color de
      // pintura de la aeronave. El color de pantalla es `acento`.
      // ====================================================
      avn_aeronaves: {
        Row: {
          id: string;
          matricula: string;
          nombre: string | null;
          serie: string | null;
          modelo: string | null;
          tipo_aeronave: string | null;
          tipo_pista: string | null;
          uso: string | null;
          pax: number | null;
          tripulantes: number | null;
          autonomia: string | null;
          color: string | null;
          base_operaciones: string | null;
          foto_path: string | null;
          acento: string;
          estado: string;
          orden: number;
          notas: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          matricula: string;
          nombre?: string | null;
          serie?: string | null;
          modelo?: string | null;
          tipo_aeronave?: string | null;
          tipo_pista?: string | null;
          uso?: string | null;
          pax?: number | null;
          tripulantes?: number | null;
          autonomia?: string | null;
          color?: string | null;
          base_operaciones?: string | null;
          foto_path?: string | null;
          acento?: string;
          estado?: string;
          orden?: number;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          matricula?: string;
          nombre?: string | null;
          serie?: string | null;
          modelo?: string | null;
          tipo_aeronave?: string | null;
          tipo_pista?: string | null;
          uso?: string | null;
          pax?: number | null;
          tripulantes?: number | null;
          autonomia?: string | null;
          color?: string | null;
          base_operaciones?: string | null;
          foto_path?: string | null;
          acento?: string;
          estado?: string;
          orden?: number;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      // ====================================================
      // Aeronaves · Control de combustible
      // `total` de la linea lo calcula la base (galones x precio) y el del
      // registro lo mantiene un trigger sumando sus lineas: ninguno de los
      // dos se escribe desde el cliente.
      // ====================================================
      avn_fuel_cuentas: {
        Row: {
          id: string;
          aeronave_id: string;
          proveedor: string | null;
          proveedor_nit: string | null;
          moneda: string;
          deposito_objetivo: number | null;
          alerta_minimo: number;
          historico_hasta: string | null;
          notas: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          aeronave_id: string;
          proveedor?: string | null;
          proveedor_nit?: string | null;
          moneda?: string;
          deposito_objetivo?: number | null;
          alerta_minimo?: number;
          historico_hasta?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          proveedor?: string | null;
          proveedor_nit?: string | null;
          moneda?: string;
          deposito_objetivo?: number | null;
          alerta_minimo?: number;
          historico_hasta?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'avn_fuel_cuentas_aeronave_id_fkey'; columns: ['aeronave_id']; referencedRelation: 'avn_aeronaves'; referencedColumns: ['id'] },
        ];
      };

      avn_fuel_movimientos: {
        Row: {
          id: string;
          cuenta_id: string;
          tipo: string;
          fecha: string | null;
          documento: string | null;
          comentario: string | null;
          monto: number;
          orden: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          cuenta_id: string;
          tipo: string;
          fecha?: string | null;
          documento?: string | null;
          comentario?: string | null;
          monto: number;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          tipo?: string;
          fecha?: string | null;
          documento?: string | null;
          comentario?: string | null;
          monto?: number;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      avn_fuel_abonos: {
        Row: {
          id: string;
          cuenta_id: string;
          fecha: string;
          monto: number;
          moneda: string;
          documento: string | null;
          comprobante_path: string | null;
          comprobante_nombre: string | null;
          notas: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          cuenta_id: string;
          fecha: string;
          monto?: number;
          moneda?: string;
          documento?: string | null;
          comprobante_path?: string | null;
          comprobante_nombre?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          fecha?: string;
          monto?: number;
          moneda?: string;
          documento?: string | null;
          comprobante_path?: string | null;
          comprobante_nombre?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      avn_fuel_abono_registros: {
        Row: {
          id: string;
          abono_id: string;
          registro_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          abono_id: string;
          registro_id: string;
        };
        Update: {
          abono_id?: string;
          registro_id?: string;
        };
        Relationships: [];
      };

      avn_combustible_registros: {
        Row: {
          id: string;
          aeronave_id: string;
          serial: string | null;
          fecha: string;
          vale: string | null;
          factura: string | null;
          fer_ap: string | null;
          matricula_abastecida: string | null;
          entidad_id: string | null;
          entidad: string | null;
          entidad_nit: string | null;
          proveedor_id: string | null;
          proveedor: string | null;
          proveedor_nit: string | null;
          moneda: string;
          total: number;
          archivo_path: string | null;
          archivo_nombre: string | null;
          notas: string | null;
          cancelado_en: string | null;
          cancelacion_nota: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          aeronave_id: string;
          fecha: string;
          vale?: string | null;
          factura?: string | null;
          fer_ap?: string | null;
          matricula_abastecida?: string | null;
          entidad_id?: string | null;
          entidad?: string | null;
          entidad_nit?: string | null;
          proveedor_id?: string | null;
          proveedor?: string | null;
          proveedor_nit?: string | null;
          moneda?: string;
          archivo_path?: string | null;
          archivo_nombre?: string | null;
          notas?: string | null;
          cancelado_en?: string | null;
          cancelacion_nota?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          fecha?: string;
          vale?: string | null;
          factura?: string | null;
          fer_ap?: string | null;
          matricula_abastecida?: string | null;
          entidad_id?: string | null;
          entidad?: string | null;
          entidad_nit?: string | null;
          proveedor_id?: string | null;
          proveedor?: string | null;
          proveedor_nit?: string | null;
          moneda?: string;
          archivo_path?: string | null;
          archivo_nombre?: string | null;
          notas?: string | null;
          cancelado_en?: string | null;
          cancelacion_nota?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      avn_combustible_lineas: {
        Row: {
          id: string;
          registro_id: string;
          producto: string;
          galones: number;
          unidad: string;
          precio_unitario: number;
          total: number;
          orden: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          registro_id: string;
          producto: string;
          galones?: number;
          unidad?: string;
          precio_unitario?: number;
          orden?: number;
        };
        Update: {
          producto?: string;
          galones?: number;
          unidad?: string;
          precio_unitario?: number;
          orden?: number;
        };
        Relationships: [];
      };

      avn_liquidaciones: {
        Row: {
          id: string;
          serial: string | null;
          aeronave_id: string;
          piloto_id: string;
          ruta: string | null;
          fecha_inicio: string;
          fecha_fin: string;
          motivo: string | null;
          pasajeros: string | null;
          tc_gtq_usd: number | null;
          tc_usd_gtq: number | null;
          estado: string;
          origen: string;
          creada_por: string | null;
          total_gtq: number;
          total_usd: number;
          empresa_gtq: number;
          piloto_gtq: number;
          piloto_usd: number;
          notas: string | null;
          cerrada_en: string | null;
          cerrada_por: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          serial?: string | null;
          aeronave_id: string;
          piloto_id: string;
          ruta?: string | null;
          fecha_inicio: string;
          fecha_fin: string;
          motivo?: string | null;
          pasajeros?: string | null;
          tc_gtq_usd?: number | null;
          tc_usd_gtq?: number | null;
          estado?: string;
          origen?: string;
          creada_por?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          aeronave_id?: string;
          piloto_id?: string;
          ruta?: string | null;
          fecha_inicio?: string;
          fecha_fin?: string;
          motivo?: string | null;
          pasajeros?: string | null;
          tc_gtq_usd?: number | null;
          tc_usd_gtq?: number | null;
          estado?: string;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      avn_liquidacion_gastos: {
        Row: {
          id: string;
          liquidacion_id: string;
          orden: number;
          fecha: string;
          categoria: string;
          proveedor: string;
          detalle: string | null;
          documento: string | null;
          sin_documento: boolean;
          pagado_por: string;
          medio: string;
          moneda: string;
          monto: number;
          tipo_cambio: number;
          monto_gtq: number;
          monto_usd: number;
          registro_combustible_id: string | null;
          galones: number | null;
          precio_unitario: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          liquidacion_id: string;
          orden?: number;
          fecha: string;
          categoria: string;
          proveedor: string;
          detalle?: string | null;
          documento?: string | null;
          sin_documento?: boolean;
          pagado_por: string;
          medio: string;
          moneda?: string;
          monto: number;
          tipo_cambio: number;
          registro_combustible_id?: string | null;
          galones?: number | null;
          precio_unitario?: number | null;
        };
        Update: {
          orden?: number;
          fecha?: string;
          categoria?: string;
          proveedor?: string;
          detalle?: string | null;
          documento?: string | null;
          sin_documento?: boolean;
          pagado_por?: string;
          medio?: string;
          moneda?: string;
          monto?: number;
          tipo_cambio?: number;
          registro_combustible_id?: string | null;
          galones?: number | null;
          precio_unitario?: number | null;
        };
        Relationships: [];
      };
      avn_pilotos: {
        Row: {
          id: string;
          nombre: string;
          licencia: string | null;
          tipo: string | null;
          medico_vence: string | null;
          telefono: string | null;
          activo: boolean;
          notas: string | null;
          usuario_id: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          nombre: string;
          licencia?: string | null;
          tipo?: string | null;
          medico_vence?: string | null;
          telefono?: string | null;
          activo?: boolean;
          notas?: string | null;
          usuario_id?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          nombre?: string;
          licencia?: string | null;
          tipo?: string | null;
          medico_vence?: string | null;
          telefono?: string | null;
          activo?: boolean;
          notas?: string | null;
          usuario_id?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      avn_vuelos: {
        Row: {
          id: string;
          aeronave_id: string;
          serial: string | null;
          fecha: string;
          numero: string | null;
          mando: string;
          piloto_id: string | null;
          instructor_id: string | null;
          proposito: string | null;
          notas: string | null;
          combustible_cantidad: number | null;
          combustible_unidad: string;
          horas: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          aeronave_id: string;
          serial?: string | null;
          fecha: string;
          numero?: string | null;
          mando?: string;
          piloto_id?: string | null;
          instructor_id?: string | null;
          proposito?: string | null;
          notas?: string | null;
          combustible_cantidad?: number | null;
          combustible_unidad?: string;
          deleted_at?: string | null;
        };
        Update: {
          fecha?: string;
          numero?: string | null;
          mando?: string;
          piloto_id?: string | null;
          instructor_id?: string | null;
          proposito?: string | null;
          notas?: string | null;
          combustible_cantidad?: number | null;
          combustible_unidad?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'avn_vuelos_aeronave_id_fkey'; columns: ['aeronave_id']; referencedRelation: 'avn_aeronaves'; referencedColumns: ['id'] },
        ];
      };

      avn_vuelo_tramos: {
        Row: {
          id: string;
          vuelo_id: string;
          origen: string | null;
          destino: string | null;
          hora_salida: string | null;
          hora_llegada: string | null;
          horometro_salida: number | null;
          horometro_llegada: number | null;
          horas: number;
          espera: number;
          notas: string | null;
          orden: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          vuelo_id: string;
          origen?: string | null;
          destino?: string | null;
          hora_salida?: string | null;
          hora_llegada?: string | null;
          horometro_salida?: number | null;
          horometro_llegada?: number | null;
          espera?: number;
          notas?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          origen?: string | null;
          destino?: string | null;
          hora_salida?: string | null;
          hora_llegada?: string | null;
          horometro_salida?: number | null;
          horometro_llegada?: number | null;
          espera?: number;
          notas?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      avn_vuelo_pax: {
        Row: {
          id: string;
          vuelo_id: string;
          nombre: string | null;
          orden: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          vuelo_id: string;
          nombre?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          nombre?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      avn_tipos_certificado: {
        Row: {
          id: string;
          nombre: string;
          orden: number;
          activo: boolean;
          notas: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: { id?: string; nombre: string; orden?: number; activo?: boolean; notas?: string | null };
        Update: { nombre?: string; orden?: number; activo?: boolean; notas?: string | null };
        Relationships: [];
      };

      avn_documentos: {
        Row: {
          id: string;
          aeronave_id: string;
          tipo_id: string;
          anio: number;
          numero: string | null;
          emision: string | null;
          vence: string | null;
          autoridad: string | null;
          archivo_path: string | null;
          archivo_nombre: string | null;
          notas: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          aeronave_id: string;
          tipo_id: string;
          anio: number;
          numero?: string | null;
          emision?: string | null;
          vence?: string | null;
          autoridad?: string | null;
          archivo_path?: string | null;
          archivo_nombre?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          tipo_id?: string;
          anio?: number;
          numero?: string | null;
          emision?: string | null;
          vence?: string | null;
          autoridad?: string | null;
          archivo_path?: string | null;
          archivo_nombre?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'avn_documentos_aeronave_id_fkey'; columns: ['aeronave_id']; referencedRelation: 'avn_aeronaves'; referencedColumns: ['id'] },
          { foreignKeyName: 'avn_documentos_tipo_id_fkey'; columns: ['tipo_id']; referencedRelation: 'avn_tipos_certificado'; referencedColumns: ['id'] },
        ];
      };

      // ====================================================
      // Status Solicitud de Pago (Fase 16 · F-0)
      // ====================================================
      status_solicitud_pago: {
        Row: {
          id: string;
          nombre: string;
          orden: number;
          activo: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: { id?: string; nombre: string; orden: number; activo?: boolean };
        Update: { nombre?: string; orden?: number; activo?: boolean };
        Relationships: [];
      };

      // ====================================================
      // Vehículos · flota de la empresa (Fase 18)
      // Distinta de arriaza_autos (autos personales de LA).
      // Soft delete → incluye deleted_at nullable.
      // ====================================================
      vehiculos: {
        Row: {
          id: string;
          marca: string;
          color: string | null;
          placa: string;
          tipo: string | null;
          uso: string | null;
          alias: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          marca: string;
          color?: string | null;
          placa: string;
          tipo?: string | null;
          uso?: string | null;
          alias?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          marca?: string;
          color?: string | null;
          placa?: string;
          tipo?: string | null;
          uso?: string | null;
          alias?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      // ====================================================
      // Miel SJ (Fase 8)
      // ====================================================
      miel_constancias: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          correlativo: string | null;
          fecha: string;
          nombre: string;
          direccion: string | null;
          cant475: number;
          precio475: number;
          cant1000: number;
          precio1000: number;
          envio: boolean;
          envio_dir: string | null;
          envio_costo: number;
          total: number;
          moneda: Database['public']['Enums']['currency'];
          notas: string | null;
          entregado: string | null;
          recibido: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          correlativo?: string | null;
          fecha: string;
          nombre: string;
          direccion?: string | null;
          cant475?: number;
          precio475?: number;
          cant1000?: number;
          precio1000?: number;
          envio?: boolean;
          envio_dir?: string | null;
          envio_costo?: number;
          total?: number;
          moneda?: Database['public']['Enums']['currency'];
          notas?: string | null;
          entregado?: string | null;
          recibido?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          fecha?: string;
          nombre?: string;
          direccion?: string | null;
          cant475?: number;
          precio475?: number;
          cant1000?: number;
          precio1000?: number;
          envio?: boolean;
          envio_dir?: string | null;
          envio_costo?: number;
          total?: number;
          moneda?: Database['public']['Enums']['currency'];
          notas?: string | null;
          entregado?: string | null;
          recibido?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      // ====================================================
      // Arriaza T&T (Fase 8)
      // ====================================================
      att_viajes: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          miembro_id: string | null;
          titulo: string;
          destino: string | null;
          pais: string | null;
          ciudad: string | null;
          fecha_ini: string | null;
          fecha_fin: string | null;
          estado: Database['public']['Enums']['trip_status'];
          proposito: string | null;
          other_reason: string | null;
          paidby: string | null;
          acompanantes: string | null;
          notas: string | null;
          lat: number | null;
          lng: number | null;
          deleted_at: string | null;
          // Fase 19-1 · workflow manual + correlativo TT-YYYY-####
          trip_no: string | null;
          manual_status: 'Solicitado' | 'En planeación' | 'En curso' | 'Finalizado';
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          miembro_id?: string | null;
          titulo: string;
          destino?: string | null;
          pais?: string | null;
          ciudad?: string | null;
          fecha_ini?: string | null;
          fecha_fin?: string | null;
          estado?: Database['public']['Enums']['trip_status'];
          proposito?: string | null;
          other_reason?: string | null;
          paidby?: string | null;
          acompanantes?: string | null;
          notas?: string | null;
          lat?: number | null;
          lng?: number | null;
          deleted_at?: string | null;
          trip_no?: string | null;
          manual_status?: 'Solicitado' | 'En planeación' | 'En curso' | 'Finalizado';
        };
        Update: AuditUpdate & {
          miembro_id?: string | null;
          titulo?: string;
          destino?: string | null;
          pais?: string | null;
          ciudad?: string | null;
          fecha_ini?: string | null;
          fecha_fin?: string | null;
          estado?: Database['public']['Enums']['trip_status'];
          proposito?: string | null;
          other_reason?: string | null;
          paidby?: string | null;
          acompanantes?: string | null;
          notas?: string | null;
          lat?: number | null;
          lng?: number | null;
          deleted_at?: string | null;
          trip_no?: string | null;
          manual_status?: 'Solicitado' | 'En planeación' | 'En curso' | 'Finalizado';
        };
        Relationships: [];
      };
      // Fase 21 · destinos múltiples del viaje.
      // pais/ciudad/destino de att_viajes quedaron deprecadas en favor de estas.
      att_viaje_participantes: {
        Row: AuditCols & {
          id: string;
          viaje_id: string;
          persona_id: string | null;
          invitado_id: string | null;
          orden: number;
        };
        Insert: AuditInsert & {
          id?: string;
          viaje_id: string;
          persona_id?: string | null;
          invitado_id?: string | null;
          orden?: number;
        };
        Update: AuditUpdate & {
          viaje_id?: string;
          persona_id?: string | null;
          invitado_id?: string | null;
          orden?: number;
        };
        Relationships: [];
      };
      att_viaje_paises: {
        Row: AuditCols & {
          id: string;
          viaje_id: string;
          codigo: string;
          nombre: string;
          orden: number;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          viaje_id: string;
          codigo: string;
          nombre: string;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          codigo?: string;
          nombre?: string;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      att_viaje_ciudades: {
        Row: AuditCols & {
          id: string;
          viaje_id: string;
          nombre: string;
          pais_codigo: string | null;
          orden: number;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          viaje_id: string;
          nombre: string;
          pais_codigo?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          nombre?: string;
          pais_codigo?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      att_viaje_paradas: {
        Row: AuditCols & {
          id: string;
          viaje_id: string;
          nombre: string;
          pais_codigo: string | null;
          fecha_ini: string | null;
          fecha_fin: string | null;
          orden: number;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          viaje_id: string;
          nombre: string;
          pais_codigo?: string | null;
          fecha_ini?: string | null;
          fecha_fin?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          nombre?: string;
          pais_codigo?: string | null;
          fecha_ini?: string | null;
          fecha_fin?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      // ====================================================
      // T&T · Cargos adicionales de un servicio
      // Un extra deja de ser un numero dentro del servicio: es un cobro con
      // su propia tarjeta y su propia fecha. `viaje_id` va denormalizado
      // para que la liquidacion lea todos los del viaje de un golpe.
      // ====================================================
      // ====================================================
      // T&T · Crucero
      // La tarifa del camarote es POR PASAJERO y por el crucero completo:
      // `total` = tarifa x pax, columna generada. Las noches son
      // informativas y NO entran. Distinto del hotel, donde la tarifa si es
      // por noche.
      // ====================================================
      att_cruceros: {
        Row: {
          id: string;
          viaje_id: string;
          titulo: string | null;
          ship: string | null;
          package_type: string | null;
          fecha_reserva: string | null;
          salida_fecha: string | null;
          salida_hora: string | null;
          retorno_fecha: string | null;
          retorno_hora: string | null;
          noches: number | null;
          itinerario: string | null;
          cancelacion: string | null;
          moneda: string;
          monto: number;
          estado_pago: string | null;
          pagado_con: string | null;
          pagado_con_id: string | null;
          fecha_cargo: string | null;
          cancelado_en: string | null;
          reintegro: number;
          reintegro_nota: string | null;
          confirmacion: string | null;
          confirmacion_path: string | null;
          notas: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          viaje_id: string;
          titulo?: string | null;
          ship?: string | null;
          package_type?: string | null;
          fecha_reserva?: string | null;
          salida_fecha?: string | null;
          salida_hora?: string | null;
          retorno_fecha?: string | null;
          retorno_hora?: string | null;
          noches?: number | null;
          itinerario?: string | null;
          cancelacion?: string | null;
          moneda?: string;
          estado_pago?: string | null;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          fecha_cargo?: string | null;
          cancelado_en?: string | null;
          reintegro?: number;
          reintegro_nota?: string | null;
          confirmacion?: string | null;
          confirmacion_path?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          titulo?: string | null;
          ship?: string | null;
          package_type?: string | null;
          fecha_reserva?: string | null;
          salida_fecha?: string | null;
          salida_hora?: string | null;
          retorno_fecha?: string | null;
          retorno_hora?: string | null;
          noches?: number | null;
          itinerario?: string | null;
          cancelacion?: string | null;
          moneda?: string;
          estado_pago?: string | null;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          fecha_cargo?: string | null;
          cancelado_en?: string | null;
          reintegro?: number;
          reintegro_nota?: string | null;
          confirmacion?: string | null;
          confirmacion_path?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      att_crucero_camarotes: {
        Row: {
          id: string;
          crucero_id: string;
          reserva_nombre: string | null;
          reserva_numero: string | null;
          cubierta: string | null;
          camarote: string | null;
          pax: number;
          tipo_hab: string | null;
          alimentacion: string | null;
          tarifa: number;
          noches: number | null;
          total: number;
          orden: number;
          notas: string | null;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          crucero_id: string;
          reserva_nombre?: string | null;
          reserva_numero?: string | null;
          cubierta?: string | null;
          camarote?: string | null;
          pax?: number;
          tipo_hab?: string | null;
          alimentacion?: string | null;
          tarifa?: number;
          noches?: number | null;
          orden?: number;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          reserva_nombre?: string | null;
          reserva_numero?: string | null;
          cubierta?: string | null;
          camarote?: string | null;
          pax?: number;
          tipo_hab?: string | null;
          alimentacion?: string | null;
          tarifa?: number;
          noches?: number | null;
          orden?: number;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      att_crucero_pax: {
        Row: {
          id: string;
          camarote_id: string;
          nombre: string | null;
          orden: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          camarote_id: string;
          nombre?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          nombre?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      att_crucero_pagos: {
        Row: {
          id: string;
          camarote_id: string;
          clase: string;
          descripcion: string | null;
          monto: number;
          pagado_con: string | null;
          pagado_con_id: string | null;
          fecha_pago: string | null;
          comentario: string | null;
          orden: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          camarote_id: string;
          clase?: string;
          descripcion?: string | null;
          monto?: number;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          fecha_pago?: string | null;
          comentario?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          clase?: string;
          descripcion?: string | null;
          monto?: number;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          fecha_pago?: string | null;
          comentario?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      att_cargos: {
        Row: {
          id: string;
          viaje_id: string;
          servicio_tipo: string;
          servicio_id: string;
          pax_id: string | null;
          descripcion: string;
          monto: number;
          reintegro: number;
          moneda: string;
          pagado_con: string | null;
          pagado_con_id: string | null;
          fecha_cargo: string | null;
          notas: string | null;
          orden: number;
          created_at: string;
          updated_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          viaje_id: string;
          servicio_tipo: string;
          servicio_id: string;
          pax_id?: string | null;
          descripcion: string;
          monto?: number;
          reintegro?: number;
          moneda?: string;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          fecha_cargo?: string | null;
          notas?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          pax_id?: string | null;
          descripcion?: string;
          monto?: number;
          reintegro?: number;
          moneda?: string;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          fecha_cargo?: string | null;
          notas?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      att_consumos_varios: {
        Row: AuditCols & {
          id: string;
          viaje_id: string;
          concepto: string;
          monto: number;
          moneda: Database['public']['Enums']['currency'];
          pagado_con: string | null;
          pagado_con_id: string | null;
          fecha: string | null;
          fecha_cargo: string | null;
          estado_pago: string;
          cancelado_en: string | null;
          reintegro: number;
          reintegro_nota: string | null;
          notas: string | null;
          reporte_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          viaje_id: string;
          concepto: string;
          monto?: number;
          moneda?: Database['public']['Enums']['currency'];
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          fecha?: string | null;
          fecha_cargo?: string | null;
          estado_pago?: string;
          cancelado_en?: string | null;
          reintegro?: number;
          reintegro_nota?: string | null;
          notas?: string | null;
          reporte_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          concepto?: string;
          monto?: number;
          moneda?: Database['public']['Enums']['currency'];
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          fecha?: string | null;
          fecha_cargo?: string | null;
          estado_pago?: string;
          cancelado_en?: string | null;
          reintegro?: number;
          reintegro_nota?: string | null;
          notas?: string | null;
          reporte_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      att_tickets: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          viaje_id: string;
          aerolinea: string | null;
          codigo_reserva: string | null;
          numero_ticket: string | null;
          numero_vuelo: string | null;
          tipo_vuelo: string | null;
          origen: string | null;
          destino: string | null;
          fecha_salida: string | null;
          fecha_llegada: string | null;
          asiento: string | null;
          clase: string | null;
          monto: number | null;
          moneda: Database['public']['Enums']['currency'] | null;
          notas: string | null;
          comentarios: string | null;
          // Fase 22 · modelo del documento de Ticket Aéreo
          titulo: string | null;
          reservado_por: string | null;
          categoria: string | null;
          tipo_ticket: string | null;
          vuelo_directo: boolean | null;
          num_escalas: number | null;
          checkin_ini: string | null;
          checkin_fin: string | null;
          estado_pago: string | null;
          estatus_pago: string | null;
          formas_pago: string[] | null;
          penalidad_desc: string | null;
          penalidad_monto: number | null;
          pagado_con: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          pdf_boleto_path: string | null;
          pdf_boarding_path: string | null;
          pdf_sat_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          viaje_id: string;
          aerolinea?: string | null;
          codigo_reserva?: string | null;
          numero_ticket?: string | null;
          numero_vuelo?: string | null;
          tipo_vuelo?: string | null;
          origen?: string | null;
          destino?: string | null;
          fecha_salida?: string | null;
          fecha_llegada?: string | null;
          asiento?: string | null;
          clase?: string | null;
          monto?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          notas?: string | null;
          comentarios?: string | null;
          titulo?: string | null;
          reservado_por?: string | null;
          categoria?: string | null;
          tipo_ticket?: string | null;
          vuelo_directo?: boolean | null;
          num_escalas?: number | null;
          checkin_ini?: string | null;
          checkin_fin?: string | null;
          estado_pago?: string | null;
          estatus_pago?: string | null;
          formas_pago?: string[] | null;
          penalidad_desc?: string | null;
          penalidad_monto?: number | null;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          pdf_boleto_path?: string | null;
          pdf_boarding_path?: string | null;
          pdf_sat_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          aerolinea?: string | null;
          codigo_reserva?: string | null;
          numero_ticket?: string | null;
          numero_vuelo?: string | null;
          tipo_vuelo?: string | null;
          origen?: string | null;
          destino?: string | null;
          fecha_salida?: string | null;
          fecha_llegada?: string | null;
          asiento?: string | null;
          clase?: string | null;
          monto?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          notas?: string | null;
          comentarios?: string | null;
          titulo?: string | null;
          reservado_por?: string | null;
          categoria?: string | null;
          tipo_ticket?: string | null;
          vuelo_directo?: boolean | null;
          num_escalas?: number | null;
          checkin_ini?: string | null;
          checkin_fin?: string | null;
          estado_pago?: string | null;
          estatus_pago?: string | null;
          formas_pago?: string[] | null;
          penalidad_desc?: string | null;
          penalidad_monto?: number | null;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          pdf_boleto_path?: string | null;
          pdf_boarding_path?: string | null;
          pdf_sat_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_tickets_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };
      att_hoteles: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          viaje_id: string;
          nombre: string;
          location: string | null;
          direccion: string | null;
          ciudad: string | null;
          pais: string | null;
          checkin: string | null;
          checkin_hora: string | null;
          checkout: string | null;
          checkout_hora: string | null;
          nights: number | null;
          confirmacion: string | null;
          room: string | null;
          rate: number | null;
          monto: number | null;
          moneda: Database['public']['Enums']['currency'] | null;
          ota: string | null;
          pay: string | null;
          services: string | null;
          services_total: number | null;
          cancel_policy: string | null;
          notas: string | null;
          telefono: string | null;
          reservado_por: string | null;
          pagado_con: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          early_checkin: string | null;
          estatus_pago: string | null;
          estado_pago: string | null;
          comentarios: string | null;
          confirmacion_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          viaje_id: string;
          nombre: string;
          location?: string | null;
          direccion?: string | null;
          ciudad?: string | null;
          pais?: string | null;
          checkin?: string | null;
          checkin_hora?: string | null;
          checkout?: string | null;
          checkout_hora?: string | null;
          nights?: number | null;
          confirmacion?: string | null;
          room?: string | null;
          rate?: number | null;
          monto?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          ota?: string | null;
          pay?: string | null;
          services?: string | null;
          cancel_policy?: string | null;
          services_total?: number | null;
          notas?: string | null;
          telefono?: string | null;
          reservado_por?: string | null;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          early_checkin?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string | null;
          comentarios?: string | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string;
          location?: string | null;
          direccion?: string | null;
          ciudad?: string | null;
          pais?: string | null;
          checkin?: string | null;
          checkin_hora?: string | null;
          checkout?: string | null;
          checkout_hora?: string | null;
          nights?: number | null;
          confirmacion?: string | null;
          room?: string | null;
          rate?: number | null;
          monto?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          ota?: string | null;
          pay?: string | null;
          services?: string | null;
          cancel_policy?: string | null;
          services_total?: number | null;
          notas?: string | null;
          telefono?: string | null;
          reservado_por?: string | null;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          early_checkin?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string | null;
          comentarios?: string | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_hoteles_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };
      att_restaurantes: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          viaje_id: string;
          nombre: string;
          specialty: string | null;
          phone: string | null;
          email: string | null;
          location: string | null;
          ciudad: string | null;
          direccion: string | null;
          fecha: string | null;
          hora: string | null;
          covers: number | null;
          conf: string | null;
          monto: number | null;
          moneda: Database['public']['Enums']['currency'] | null;
          reserva: string | null;
          detalles: string | null;
          cancel_policy: string | null;
          stars: number | null;
          notas: string | null;
          michelin: boolean | null;
          tiempo_espera: string | null;
          tipo_servicio: string | null;
          reservado_por: string | null;
          cancelacion_gratuita: boolean | null;
          cancelacion_fecha: string | null;
          tarifa_pax: number | null;
          estatus_pago: string | null;
          estado_pago: string | null;
          pagado_con: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          confirmacion_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          viaje_id: string;
          nombre: string;
          specialty?: string | null;
          phone?: string | null;
          email?: string | null;
          location?: string | null;
          ciudad?: string | null;
          direccion?: string | null;
          fecha?: string | null;
          hora?: string | null;
          covers?: number | null;
          conf?: string | null;
          monto?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          reserva?: string | null;
          detalles?: string | null;
          cancel_policy?: string | null;
          stars?: number | null;
          notas?: string | null;
          michelin?: boolean | null;
          tiempo_espera?: string | null;
          tipo_servicio?: string | null;
          reservado_por?: string | null;
          cancelacion_gratuita?: boolean | null;
          cancelacion_fecha?: string | null;
          tarifa_pax?: number | null;
          estatus_pago?: string | null;
          estado_pago?: string | null;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string;
          specialty?: string | null;
          phone?: string | null;
          email?: string | null;
          location?: string | null;
          ciudad?: string | null;
          direccion?: string | null;
          fecha?: string | null;
          hora?: string | null;
          covers?: number | null;
          conf?: string | null;
          monto?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          reserva?: string | null;
          detalles?: string | null;
          cancel_policy?: string | null;
          stars?: number | null;
          notas?: string | null;
          michelin?: boolean | null;
          tiempo_espera?: string | null;
          tipo_servicio?: string | null;
          reservado_por?: string | null;
          cancelacion_gratuita?: boolean | null;
          cancelacion_fecha?: string | null;
          tarifa_pax?: number | null;
          estatus_pago?: string | null;
          estado_pago?: string | null;
          pagado_con?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_restaurantes_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      // ====================================================
      // Arriaza T&T child tables (Fase 13)
      // ====================================================
      att_ticket_pax: {
        Row: AuditCols & {
          id: string; legacy_id: number | null; ticket_id: string;
          tipo: string | null; nombre: string | null; nacionalidad: string | null;
          pasaporte_num: string | null; pasaporte_exp: string | null;
          libreta_num: string | null; visa_pais: string | null;
          visa_num: string | null; visa_exp: string | null;
          ffn: string | null; programa: string | null;
          tipos: string[] | null;
          nacionalidades: string[] | null;
          numero_ticket: string | null;
          asiento: string | null;
          eq_personal: string | null;
          eq_carryon: string | null;
          eq_documentado: string | null;
          tarifa: number | null;
          tarifa_nota: string | null;
          extras: number | null;
          extras_nota: string | null;
          orden: number | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; legacy_id?: number | null; ticket_id: string;
          tipo?: string | null; nombre?: string | null; nacionalidad?: string | null;
          pasaporte_num?: string | null; pasaporte_exp?: string | null;
          libreta_num?: string | null; visa_pais?: string | null;
          visa_num?: string | null; visa_exp?: string | null;
          ffn?: string | null; programa?: string | null; orden?: number | null;
          tipos?: string[] | null;
          nacionalidades?: string[] | null;
          numero_ticket?: string | null;
          asiento?: string | null;
          eq_personal?: string | null;
          eq_carryon?: string | null;
          eq_documentado?: string | null;
          tarifa?: number | null;
          tarifa_nota?: string | null;
          extras?: number | null;
          extras_nota?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          tipo?: string | null; nombre?: string | null; nacionalidad?: string | null;
          pasaporte_num?: string | null; pasaporte_exp?: string | null;
          libreta_num?: string | null; visa_pais?: string | null;
          visa_num?: string | null; visa_exp?: string | null;
          ffn?: string | null; programa?: string | null; orden?: number | null;
          tipos?: string[] | null;
          nacionalidades?: string[] | null;
          numero_ticket?: string | null;
          asiento?: string | null;
          eq_personal?: string | null;
          eq_carryon?: string | null;
          eq_documentado?: string | null;
          tarifa?: number | null;
          tarifa_nota?: string | null;
          extras?: number | null;
          extras_nota?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_ticket_pax_ticket_id_fkey'; columns: ['ticket_id']; referencedRelation: 'att_tickets'; referencedColumns: ['id'] },
        ];
      };

      att_ticket_segments: {
        Row: AuditCols & {
          id: string; legacy_id: number | null; ticket_id: string;
          direccion: string | null;
          origen_iata: string | null; origen_ciudad: string | null;
          destino_iata: string | null; destino_ciudad: string | null;
          fecha: string | null; checkin: string | null; etd: string | null; eta: string | null;
          numero_vuelo: string | null; orden: number | null;
          ruta: string | null;
          tiempo_vuelo: string | null;
          fecha_llegada: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; legacy_id?: number | null; ticket_id: string;
          direccion?: string | null;
          origen_iata?: string | null; origen_ciudad?: string | null;
          destino_iata?: string | null; destino_ciudad?: string | null;
          fecha?: string | null; checkin?: string | null; etd?: string | null; eta?: string | null;
          numero_vuelo?: string | null; orden?: number | null;
          ruta?: string | null;
          tiempo_vuelo?: string | null;
          fecha_llegada?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          direccion?: string | null;
          origen_iata?: string | null; origen_ciudad?: string | null;
          destino_iata?: string | null; destino_ciudad?: string | null;
          fecha?: string | null; checkin?: string | null; etd?: string | null; eta?: string | null;
          numero_vuelo?: string | null; orden?: number | null;
          ruta?: string | null;
          tiempo_vuelo?: string | null;
          fecha_llegada?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_ticket_segments_ticket_id_fkey'; columns: ['ticket_id']; referencedRelation: 'att_tickets'; referencedColumns: ['id'] },
        ];
      };

      // Fase 22 · un ticket (o un segmento) puede llevar varios PNR.
      att_ticket_pnrs: {
        Row: AuditCols & {
          id: string;
          ticket_id: string;
          segmento_id: string | null;
          codigo: string;
          orden: number;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          ticket_id: string;
          segmento_id?: string | null;
          codigo: string;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          segmento_id?: string | null;
          codigo?: string;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      // Fase 22 · escalas de un segmento de vuelo.
      att_segmento_escalas: {
        Row: AuditCols & {
          id: string;
          segmento_id: string;
          iata: string | null;
          ciudad: string | null;
          tiempo: string | null;
          orden: number;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          segmento_id: string;
          iata?: string | null;
          ciudad?: string | null;
          tiempo?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: {
          iata?: string | null;
          ciudad?: string | null;
          tiempo?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      att_ticket_pay_records: {
        Row: AuditCols & {
          id: string; legacy_id: number | null; ticket_id: string;
          metodo: string | null; tc_id: string | null; titular: string | null;
          autorizado_por: string | null; monto: number | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; legacy_id?: number | null; ticket_id: string;
          metodo?: string | null; tc_id?: string | null; titular?: string | null;
          autorizado_por?: string | null; monto?: number | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          metodo?: string | null; tc_id?: string | null; titular?: string | null;
          autorizado_por?: string | null; monto?: number | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_ticket_pay_records_ticket_id_fkey'; columns: ['ticket_id']; referencedRelation: 'att_tickets'; referencedColumns: ['id'] },
        ];
      };

      att_hotel_services: {
        Row: AuditCols & {
          id: string; legacy_id: number | null; hotel_id: string;
          nombre: string; monto: number; notas: string | null;
          orden: number | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; legacy_id?: number | null; hotel_id: string;
          nombre: string; monto?: number; notas?: string | null; orden?: number | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string; monto?: number; notas?: string | null; orden?: number | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_hotel_services_hotel_id_fkey'; columns: ['hotel_id']; referencedRelation: 'att_hoteles'; referencedColumns: ['id'] },
        ];
      };

      att_hotel_pay_records: {
        Row: AuditCols & {
          id: string; legacy_id: number | null; hotel_id: string;
          tc_id: string | null; titular: string | null;
          autorizado_por: string | null; monto: number | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; legacy_id?: number | null; hotel_id: string;
          tc_id?: string | null; titular?: string | null;
          autorizado_por?: string | null; monto?: number | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          tc_id?: string | null; titular?: string | null;
          autorizado_por?: string | null; monto?: number | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_hotel_pay_records_hotel_id_fkey'; columns: ['hotel_id']; referencedRelation: 'att_hoteles'; referencedColumns: ['id'] },
        ];
      };

      // NOTA: att_restaurant_diners no usa AuditCols porque su DDL de fase 13
      // solo declara created_at (sin updated_at). La migración fase 19-0 SÍ le
      // agrega created_by/updated_by/deleted_at, pero no updated_at para no
      // ser invasiva. Bloque explícito refleja el estado real de la tabla.
      att_restaurant_diners: {
        Row: {
          id: string; legacy_id: number | null; restaurante_id: string;
          nombre: string; notas: string | null; orden: number | null;
          created_at: string; created_by: string | null; updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string; legacy_id?: number | null; restaurante_id: string;
          nombre: string; notas?: string | null; orden?: number | null;
          created_by?: string | null; updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          nombre?: string; notas?: string | null; orden?: number | null;
          updated_by?: string | null; deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_restaurant_diners_restaurante_id_fkey'; columns: ['restaurante_id']; referencedRelation: 'att_restaurantes'; referencedColumns: ['id'] },
        ];
      };

      att_restaurant_services: {
        Row: AuditCols & {
          id: string; legacy_id: number | null; restaurante_id: string;
          nombre: string; monto: number; orden: number | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; legacy_id?: number | null; restaurante_id: string;
          nombre: string; monto?: number; orden?: number | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string; monto?: number; orden?: number | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_restaurant_services_restaurante_id_fkey'; columns: ['restaurante_id']; referencedRelation: 'att_restaurantes'; referencedColumns: ['id'] },
        ];
      };

      att_restaurant_pay_records: {
        Row: AuditCols & {
          id: string; legacy_id: number | null; restaurante_id: string;
          tc_id: string | null; titular: string | null;
          autorizado_por: string | null; monto: number | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; legacy_id?: number | null; restaurante_id: string;
          tc_id?: string | null; titular?: string | null;
          autorizado_por?: string | null; monto?: number | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          tc_id?: string | null; titular?: string | null;
          autorizado_por?: string | null; monto?: number | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_restaurant_pay_records_restaurante_id_fkey'; columns: ['restaurante_id']; referencedRelation: 'att_restaurantes'; referencedColumns: ['id'] },
        ];
      };

      // ====================================================
      // Fase 19-1 · T&T completo · 17 tablas nuevas
      // ====================================================
      att_hotel_habitaciones: {
        Row: AuditCols & {
          id: string; hotel_id: string;
          reserva_nombre: string | null; pax: number | null;
          tipo_hab: string | null; desayuno: string | null;
          tarifa: number | null; noches: number | null; orden: number | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; hotel_id: string;
          reserva_nombre?: string | null; pax?: number | null;
          tipo_hab?: string | null; desayuno?: string | null;
          tarifa?: number | null; noches?: number | null; orden?: number | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          reserva_nombre?: string | null; pax?: number | null;
          tipo_hab?: string | null; desayuno?: string | null;
          tarifa?: number | null; noches?: number | null; orden?: number | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_hotel_habitaciones_hotel_id_fkey'; columns: ['hotel_id']; referencedRelation: 'att_hoteles'; referencedColumns: ['id'] },
        ];
      };

      att_rentas: {
        Row: AuditCols & {
          id: string; viaje_id: string; nombre: string;
          ciudad: string | null; direccion: string | null; telefono: string | null;
          tipo_veh: string | null; desc_veh: string | null;
          reservado: string | null; reserva_nombre: string | null; confirmacion: string | null;
          recepcion_fecha: string | null; recepcion_hora: string | null; recepcion_dir: string | null;
          entrega_fecha: string | null; entrega_hora: string | null; entrega_dir: string | null;
          dias: number | null; tarifa: number | null; deposito: number | null;
          extras: Json;
          cancelacion: string | null;
          estatus_pago: string | null;
          estado_pago: string;
          pagado_con: string | null; confirm_file_name: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          moneda: Database['public']['Enums']['currency'] | null;
          monto: number | null;
          marca: string | null;
          modelo: string | null;
          tamano: string | null;
          capacidad: string | null;
          puertas: number | null;
          transmision: string | null;
          combustible: string | null;
          confirmacion_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; nombre: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_veh?: string | null; desc_veh?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          recepcion_fecha?: string | null; recepcion_hora?: string | null; recepcion_dir?: string | null;
          entrega_fecha?: string | null; entrega_hora?: string | null; entrega_dir?: string | null;
          dias?: number | null; tarifa?: number | null; deposito?: number | null;
          extras?: Json; cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          monto?: number | null;
          marca?: string | null;
          modelo?: string | null;
          tamano?: string | null;
          capacidad?: string | null;
          puertas?: number | null;
          transmision?: string | null;
          combustible?: string | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_veh?: string | null; desc_veh?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          recepcion_fecha?: string | null; recepcion_hora?: string | null; recepcion_dir?: string | null;
          entrega_fecha?: string | null; entrega_hora?: string | null; entrega_dir?: string | null;
          dias?: number | null; tarifa?: number | null; deposito?: number | null;
          extras?: Json; cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          monto?: number | null;
          marca?: string | null;
          modelo?: string | null;
          tamano?: string | null;
          capacidad?: string | null;
          puertas?: number | null;
          transmision?: string | null;
          combustible?: string | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_rentas_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_tours: {
        Row: AuditCols & {
          id: string; viaje_id: string; prestador: string;
          ciudad: string | null; direccion: string | null; telefono: string | null;
          tipo_servicio: string | null; descripcion: string | null;
          reservado: string | null; reserva_nombre: string | null; confirmacion: string | null;
          fecha: string | null; hora: string | null;
          inclusiones: string | null;
          personas: number | null; dias: number | null; duracion: string | null;
          tarifa: number | null; cancelacion: string | null;
          estatus_pago: string | null;
          estado_pago: string;
          pagado_con: string | null; confirm_file_name: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          nombre: string | null;
          hora_fin: string | null;
          incluye_alimentacion: boolean | null;
          alimentacion_detalle: string | null;
          moneda: Database['public']['Enums']['currency'];
          monto: number | null;
          confirmacion_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; prestador: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_servicio?: string | null; descripcion?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          fecha?: string | null; hora?: string | null;
          inclusiones?: string | null;
          personas?: number | null; dias?: number | null; duracion?: string | null;
          tarifa?: number | null; cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          nombre?: string | null;
          hora_fin?: string | null;
          incluye_alimentacion?: boolean | null;
          alimentacion_detalle?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          prestador?: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_servicio?: string | null; descripcion?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          fecha?: string | null; hora?: string | null;
          inclusiones?: string | null;
          personas?: number | null; dias?: number | null; duracion?: string | null;
          tarifa?: number | null; cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          nombre?: string | null;
          hora_fin?: string | null;
          incluye_alimentacion?: boolean | null;
          alimentacion_detalle?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_tours_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_aeronaves: {
        Row: AuditCols & {
          id: string; viaje_id: string; prestador: string;
          ciudad: string | null; direccion: string | null; telefono: string | null;
          tipo_aeronave: string | null; capacidad: string | null;
          tipo_servicio: string | null; descripcion: string | null;
          reservado: string | null; reserva_nombre: string | null; confirmacion: string | null;
          origen: string | null; destino: string | null;
          fecha: string | null; hora: string | null;
          inclusiones: string | null;
          tarifa: number | null; extras: string | null; monto_extras: number | null;
          cancelacion: string | null;
          estatus_pago: string | null;
          estado_pago: string;
          pagado_con: string | null; confirm_file_name: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          moneda: Database['public']['Enums']['currency'];
          monto: number | null;
          confirmacion_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; prestador: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_aeronave?: string | null; capacidad?: string | null;
          tipo_servicio?: string | null; descripcion?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          origen?: string | null; destino?: string | null;
          fecha?: string | null; hora?: string | null;
          inclusiones?: string | null;
          tarifa?: number | null; extras?: string | null; monto_extras?: number | null;
          cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          prestador?: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_aeronave?: string | null; capacidad?: string | null;
          tipo_servicio?: string | null; descripcion?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          origen?: string | null; destino?: string | null;
          fecha?: string | null; hora?: string | null;
          inclusiones?: string | null;
          tarifa?: number | null; extras?: string | null; monto_extras?: number | null;
          cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_aeronaves_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_acuaticos: {
        Row: AuditCols & {
          id: string; viaje_id: string; prestador: string;
          ciudad: string | null; direccion: string | null; telefono: string | null;
          tipo_embarcacion: string | null; capacidad: string | null;
          tipo_servicio: 'Privada' | 'Colectiva' | 'Otro' | null;
          tipo_servicio_otro: string | null;
          descripcion: string | null;
          reservado: string | null; reserva_nombre: string | null; confirmacion: string | null;
          tipo: 'OW' | 'RT';
          fecha: string | null; origen: string | null; destino: string | null;
          etd: string | null; eta: string | null;
          ret_fecha: string | null; ret_origen: string | null; ret_destino: string | null;
          ret_etd: string | null; ret_eta: string | null;
          inclusiones: string | null;
          tarifa: number | null; extras: string | null; monto_extras: number | null;
          cancelacion: string | null;
          estatus_pago: string | null;
          estado_pago: string;
          pagado_con: string | null; confirm_file_name: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          moneda: Database['public']['Enums']['currency'];
          monto: number | null;
          confirmacion_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; prestador: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_embarcacion?: string | null; capacidad?: string | null;
          tipo_servicio?: 'Privada' | 'Colectiva' | 'Otro' | null;
          tipo_servicio_otro?: string | null;
          descripcion?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          tipo?: 'OW' | 'RT';
          fecha?: string | null; origen?: string | null; destino?: string | null;
          etd?: string | null; eta?: string | null;
          ret_fecha?: string | null; ret_origen?: string | null; ret_destino?: string | null;
          ret_etd?: string | null; ret_eta?: string | null;
          inclusiones?: string | null;
          tarifa?: number | null; extras?: string | null; monto_extras?: number | null;
          cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          prestador?: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_embarcacion?: string | null; capacidad?: string | null;
          tipo_servicio?: 'Privada' | 'Colectiva' | 'Otro' | null;
          tipo_servicio_otro?: string | null;
          descripcion?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          tipo?: 'OW' | 'RT';
          fecha?: string | null; origen?: string | null; destino?: string | null;
          etd?: string | null; eta?: string | null;
          ret_fecha?: string | null; ret_origen?: string | null; ret_destino?: string | null;
          ret_etd?: string | null; ret_eta?: string | null;
          inclusiones?: string | null;
          tarifa?: number | null; extras?: string | null; monto_extras?: number | null;
          cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_acuaticos_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_ferries: {
        Row: AuditCols & {
          id: string; viaje_id: string; prestador: string;
          ciudad: string | null; direccion: string | null; telefono: string | null;
          tipo_embarcacion: string | null;
          servicio_para: 'Personas' | 'Vehículos' | 'Persona & Vehículo' | null;
          tipo_servicio: 'Privada' | 'Colectiva' | 'Otro' | null;
          tipo_servicio_otro: string | null;
          descripcion: string | null;
          reservado: string | null; reserva_nombre: string | null; confirmacion: string | null;
          tipo: 'OW' | 'RT';
          fecha: string | null; origen: string | null; destino: string | null;
          etd: string | null; eta: string | null;
          ret_fecha: string | null; ret_origen: string | null; ret_destino: string | null;
          ret_etd: string | null; ret_eta: string | null;
          inclusiones: string | null;
          tarifa: number | null; extras: string | null; monto_extras: number | null;
          cancelacion: string | null;
          estatus_pago: string | null;
          estado_pago: string;
          pagado_con: string | null; confirm_file_name: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          moneda: Database['public']['Enums']['currency'];
          monto: number | null;
          confirmacion_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; prestador: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_embarcacion?: string | null;
          servicio_para?: 'Personas' | 'Vehículos' | 'Persona & Vehículo' | null;
          tipo_servicio?: 'Privada' | 'Colectiva' | 'Otro' | null;
          tipo_servicio_otro?: string | null;
          descripcion?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          tipo?: 'OW' | 'RT';
          fecha?: string | null; origen?: string | null; destino?: string | null;
          etd?: string | null; eta?: string | null;
          ret_fecha?: string | null; ret_origen?: string | null; ret_destino?: string | null;
          ret_etd?: string | null; ret_eta?: string | null;
          inclusiones?: string | null;
          tarifa?: number | null; extras?: string | null; monto_extras?: number | null;
          cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          prestador?: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_embarcacion?: string | null;
          servicio_para?: 'Personas' | 'Vehículos' | 'Persona & Vehículo' | null;
          tipo_servicio?: 'Privada' | 'Colectiva' | 'Otro' | null;
          tipo_servicio_otro?: string | null;
          descripcion?: string | null;
          reservado?: string | null; reserva_nombre?: string | null; confirmacion?: string | null;
          tipo?: 'OW' | 'RT';
          fecha?: string | null; origen?: string | null; destino?: string | null;
          etd?: string | null; eta?: string | null;
          ret_fecha?: string | null; ret_origen?: string | null; ret_destino?: string | null;
          ret_etd?: string | null; ret_eta?: string | null;
          inclusiones?: string | null;
          tarifa?: number | null; extras?: string | null; monto_extras?: number | null;
          cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_ferries_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_terrestres: {
        Row: AuditCols & {
          id: string; viaje_id: string; prestador: string;
          ciudad: string | null; direccion: string | null; telefono: string | null;
          tipo_veh: string | null;
          tipo_servicio: 'Privada' | 'Colectiva' | 'Otro' | null;
          tipo_servicio_otro: string | null;
          reservado: string | null; reserva_nombre: string | null;
          personas: number | null; confirmacion: string | null;
          tipo: 'OW' | 'RT';
          fecha: string | null; origen: string | null; destino: string | null;
          etd: string | null; eta: string | null;
          ret_fecha: string | null; ret_origen: string | null; ret_destino: string | null;
          ret_etd: string | null; ret_eta: string | null;
          inclusiones: string | null;
          tarifa: number | null; extras: string | null; monto_extras: number | null;
          cancelacion: string | null;
          estatus_pago: string | null;
          estado_pago: string;
          pagado_con: string | null; confirm_file_name: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          ruta: string | null;
          moneda: Database['public']['Enums']['currency'];
          monto: number | null;
          confirmacion_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; prestador: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_veh?: string | null;
          tipo_servicio?: 'Privada' | 'Colectiva' | 'Otro' | null;
          tipo_servicio_otro?: string | null;
          reservado?: string | null; reserva_nombre?: string | null;
          personas?: number | null; confirmacion?: string | null;
          tipo?: 'OW' | 'RT';
          fecha?: string | null; origen?: string | null; destino?: string | null;
          etd?: string | null; eta?: string | null;
          ret_fecha?: string | null; ret_origen?: string | null; ret_destino?: string | null;
          ret_etd?: string | null; ret_eta?: string | null;
          inclusiones?: string | null;
          tarifa?: number | null; extras?: string | null; monto_extras?: number | null;
          cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          ruta?: string | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          prestador?: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          tipo_veh?: string | null;
          tipo_servicio?: 'Privada' | 'Colectiva' | 'Otro' | null;
          tipo_servicio_otro?: string | null;
          reservado?: string | null; reserva_nombre?: string | null;
          personas?: number | null; confirmacion?: string | null;
          tipo?: 'OW' | 'RT';
          fecha?: string | null; origen?: string | null; destino?: string | null;
          etd?: string | null; eta?: string | null;
          ret_fecha?: string | null; ret_origen?: string | null; ret_destino?: string | null;
          ret_etd?: string | null; ret_eta?: string | null;
          inclusiones?: string | null;
          tarifa?: number | null; extras?: string | null; monto_extras?: number | null;
          cancelacion?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          ruta?: string | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_terrestres_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_tiendas: {
        Row: AuditCols & {
          id: string; viaje_id: string; nombre: string;
          ciudad: string | null; direccion: string | null; telefono: string | null;
          apertura: string | null; cierre: string | null;
          detalle: string | null; confirm_file_name: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; nombre: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          apertura?: string | null; cierre?: string | null;
          detalle?: string | null; confirm_file_name?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string;
          ciudad?: string | null; direccion?: string | null; telefono?: string | null;
          apertura?: string | null; cierre?: string | null;
          detalle?: string | null; confirm_file_name?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_tiendas_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_actividades: {
        Row: AuditCols & {
          id: string; viaje_id: string; evento: string;
          ciudad: string | null; direccion: string | null; descripcion: string | null;
          duracion: string | null;
          fecha: string | null; inicio: string | null; fin: string | null;
          reservado: string | null; cancelacion: string | null; comentarios: string | null;
          estatus_pago: string | null;
          estado_pago: string;
          pagado_con: string | null; confirm_file_name: string | null;
          pagado_con_id: string | null;
          cancelado_en: string | null;
          reintegro: number | null;
          reintegro_nota: string | null;
          fecha_cargo: string | null;
          participantes: string | null;
          confirmacion: string | null;
          reserva_nombre: string | null;
          lugares: string | null;
          personas: number | null;
          tiene_tickets: boolean;
          inclusiones: string | null;
          tarifa: number | null;
          extras: string | null;
          monto_extras: number | null;
          moneda: Database['public']['Enums']['currency'];
          monto: number | null;
          confirmacion_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; evento: string;
          ciudad?: string | null; direccion?: string | null; descripcion?: string | null;
          duracion?: string | null;
          fecha?: string | null; inicio?: string | null; fin?: string | null;
          reservado?: string | null; cancelacion?: string | null; comentarios?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          participantes?: string | null;
          confirmacion?: string | null;
          reserva_nombre?: string | null;
          lugares?: string | null;
          personas?: number | null;
          tiene_tickets?: boolean | null;
          inclusiones?: string | null;
          tarifa?: number | null;
          extras?: string | null;
          monto_extras?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          evento?: string;
          ciudad?: string | null; direccion?: string | null; descripcion?: string | null;
          duracion?: string | null;
          fecha?: string | null; inicio?: string | null; fin?: string | null;
          reservado?: string | null; cancelacion?: string | null; comentarios?: string | null;
          estatus_pago?: string | null;
          estado_pago?: string;
          pagado_con?: string | null; confirm_file_name?: string | null;
          pagado_con_id?: string | null;
          cancelado_en?: string | null;
          reintegro?: number | null;
          reintegro_nota?: string | null;
          fecha_cargo?: string | null;
          participantes?: string | null;
          confirmacion?: string | null;
          reserva_nombre?: string | null;
          lugares?: string | null;
          personas?: number | null;
          tiene_tickets?: boolean | null;
          inclusiones?: string | null;
          tarifa?: number | null;
          extras?: string | null;
          monto_extras?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          monto?: number | null;
          confirmacion_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_actividades_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_actividad_entradas: {
        Row: AuditCols & {
          id: string; actividad_id: string;
          nombre: string | null; ticket: string | null; lugar: string | null;
          tarifa: number | null;
          orden: number;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; actividad_id: string;
          nombre?: string | null; ticket?: string | null; lugar?: string | null;
          tarifa?: number | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string | null; ticket?: string | null; lugar?: string | null;
          tarifa?: number | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_actividad_entradas_actividad_id_fkey'; columns: ['actividad_id']; referencedRelation: 'att_actividades'; referencedColumns: ['id'] },
        ];
      };
      att_reuniones: {
        Row: AuditCols & {
          id: string; viaje_id: string; cita: string | null;
          asunto: string | null; fecha: string; hora: string;
          participantes: string | null; ciudad: string | null; direccion: string | null;
          titulo: string | null;
          tipo: 'Presencial' | 'Virtual' | 'Presencial & Virtual' | null;
          hora_fin: string | null;
          lugar: string | null;
          descripcion: string | null;
          confirm_file_name: string | null; deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; cita?: string | null;
          asunto?: string | null; fecha: string; hora: string;
          participantes?: string | null; ciudad?: string | null; direccion?: string | null;
          titulo?: string | null;
          tipo?: 'Presencial' | 'Virtual' | 'Presencial & Virtual' | null;
          hora_fin?: string | null;
          lugar?: string | null;
          descripcion?: string | null;
          confirm_file_name?: string | null; deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          cita?: string | null;
          asunto?: string | null; fecha?: string; hora?: string;
          participantes?: string | null; ciudad?: string | null; direccion?: string | null;
          titulo?: string | null;
          tipo?: 'Presencial' | 'Virtual' | 'Presencial & Virtual' | null;
          hora_fin?: string | null;
          lugar?: string | null;
          descripcion?: string | null;
          confirm_file_name?: string | null; deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_reuniones_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_reunion_participantes: {
        Row: AuditCols & {
          id: string; reunion_id: string;
          nombre: string | null; referencia: string | null; telefono: string | null;
          orden: number;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; reunion_id: string;
          nombre?: string | null; referencia?: string | null; telefono?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string | null; referencia?: string | null; telefono?: string | null;
          orden?: number;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_reunion_participantes_reunion_id_fkey'; columns: ['reunion_id']; referencedRelation: 'att_reuniones'; referencedColumns: ['id'] },
        ];
      };
      att_rutas: {
        Row: AuditCols & {
          id: string; viaje_id: string; nombre: string;
          fecha: string | null; descripcion: string | null; link: string;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; nombre: string;
          fecha?: string | null; descripcion?: string | null; link: string;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          nombre?: string;
          fecha?: string | null; descripcion?: string | null; link?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_rutas_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_pois: {
        Row: AuditCols & {
          id: string; viaje_id: string; titulo: string;
          ciudad: string | null; puntos: Json; deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string; titulo: string;
          ciudad?: string | null; puntos?: Json; deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          titulo?: string; ciudad?: string | null; puntos?: Json; deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_pois_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_day_plans: {
        Row: AuditCols & {
          id: string; viaje_id: string;
          dia: string | null; fecha: string; lugar: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string;
          dia?: string | null; fecha: string; lugar?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          dia?: string | null; fecha?: string; lugar?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_day_plans_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      att_day_plan_rows: {
        Row: AuditCols & {
          id: string; day_plan_id: string;
          horario: string | null; itinerario: string | null; orden: number | null;
          reunion_id: string | null; es_auto_reunion: boolean;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; day_plan_id: string;
          horario?: string | null; itinerario?: string | null; orden?: number | null;
          reunion_id?: string | null; es_auto_reunion?: boolean;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          horario?: string | null; itinerario?: string | null; orden?: number | null;
          reunion_id?: string | null; es_auto_reunion?: boolean;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_day_plan_rows_day_plan_id_fkey'; columns: ['day_plan_id']; referencedRelation: 'att_day_plans'; referencedColumns: ['id'] },
          { foreignKeyName: 'att_day_plan_rows_reunion_id_fkey'; columns: ['reunion_id']; referencedRelation: 'att_reuniones'; referencedColumns: ['id'] },
        ];
      };

      att_day_notes: {
        Row: AuditCols & {
          id: string; viaje_id: string;
          fecha: string; texto: string;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string; viaje_id: string;
          fecha: string; texto: string;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          fecha?: string; texto?: string;
          deleted_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'att_day_notes_viaje_id_fkey'; columns: ['viaje_id']; referencedRelation: 'att_viajes'; referencedColumns: ['id'] },
        ];
      };

      // ====================================================
      // Financial module (Fase 9)
      // ====================================================
      caja_chica_vales: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          serial: string | null;
          fecha: string | null;
          moneda: Database['public']['Enums']['currency'];
          monto: number;
          vale_a: string;
          empleado_id: string | null;
          entidad: string | null;
          entidad_id: string | null;
          concepto: string | null;
          lugar: string | null;
          estado: Database['public']['Enums']['vale_status'];
          estado_previo: Database['public']['Enums']['vale_status'] | null;
          notas: string | null;
          tipo: Database['public']['Enums']['vale_tipo'];
          vale_a_empleado_id: string | null;
          vale_a_entidad_id: string | null;
          liquidar_a_empleado_id: string | null;
          liquidar_a_entidad_id: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          serial?: string | null;
          fecha?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto: number;
          vale_a: string;
          empleado_id?: string | null;
          entidad?: string | null;
          entidad_id?: string | null;
          concepto?: string | null;
          lugar?: string | null;
          estado?: Database['public']['Enums']['vale_status'];
          notas?: string | null;
          tipo?: Database['public']['Enums']['vale_tipo'];
          vale_a_empleado_id?: string | null;
          vale_a_entidad_id?: string | null;
          liquidar_a_empleado_id?: string | null;
          liquidar_a_entidad_id?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          fecha?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto?: number;
          vale_a?: string;
          empleado_id?: string | null;
          entidad?: string | null;
          entidad_id?: string | null;
          concepto?: string | null;
          lugar?: string | null;
          estado?: Database['public']['Enums']['vale_status'];
          notas?: string | null;
          tipo?: Database['public']['Enums']['vale_tipo'];
          vale_a_empleado_id?: string | null;
          vale_a_entidad_id?: string | null;
          liquidar_a_empleado_id?: string | null;
          liquidar_a_entidad_id?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      liquidacion_vales: {
        Row: { liquidacion_id: string; vale_id: string; created_at: string };
        Insert: { liquidacion_id: string; vale_id: string };
        Update: never;
        Relationships: [
          { foreignKeyName: 'liquidacion_vales_liquidacion_id_fkey'; columns: ['liquidacion_id']; referencedRelation: 'caja_chica_liquidaciones'; referencedColumns: ['id'] },
          { foreignKeyName: 'liquidacion_vales_vale_id_fkey'; columns: ['vale_id']; referencedRelation: 'caja_chica_vales'; referencedColumns: ['id'] },
        ];
      };

      consumo_renglones: {
        Row: {
          id: string;
          consumo_id: string;
          orden: number;
          descripcion: string;
          cantidad: number;
          precio_unit: number;
          subtotal: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          consumo_id: string;
          orden: number;
          descripcion: string;
          cantidad?: number;
          precio_unit?: number;
        };
        Update: {
          orden?: number;
          descripcion?: string;
          cantidad?: number;
          precio_unit?: number;
        };
        Relationships: [
          { foreignKeyName: 'consumo_renglones_consumo_id_fkey'; columns: ['consumo_id']; referencedRelation: 'tc_consumos'; referencedColumns: ['id'] },
        ];
      };

      pagos_notificaciones: {
        Row: {
          id: string;
          /** Los cinco origenes que pueden pedir una solicitud de pago. */
          origen_tipo: OrigenDeAviso;
          origen_id: string;
          monto: number | null;
          moneda: string | null;
          resumen: string | null;
          procesado: boolean;
          pago_id: string | null;
          entidad_id: string | null;
          created_at: string;
          procesado_at: string | null;
        };
        Insert: {
          id?: string;
          /** Los cinco origenes que pueden pedir una solicitud de pago. */
          origen_tipo: OrigenDeAviso;
          origen_id: string;
          monto?: number | null;
          moneda?: string | null;
          resumen?: string | null;
          procesado?: boolean;
          pago_id?: string | null;
          entidad_id?: string | null;
          procesado_at?: string | null;
        };
        Update: {
          procesado?: boolean;
          pago_id?: string | null;
          entidad_id?: string | null;
          procesado_at?: string | null;
        };
        Relationships: [
          { foreignKeyName: 'pagos_notificaciones_pago_id_fkey'; columns: ['pago_id']; referencedRelation: 'pagos'; referencedColumns: ['id'] },
        ];
      };

      /**
       * Qué consumos de tarjeta cubre cada solicitud de pago.
       * Reemplaza a `pagos.consumo_id`, que solo admitía uno.
       */
      pagos_consumos: {
        Row: {
          pago_id: string;
          consumo_id: string;
          created_at: string;
          created_by: string | null;
        };
        Insert: {
          pago_id: string;
          consumo_id: string;
          created_at?: string;
          created_by?: string | null;
        };
        Update: {
          pago_id?: string;
          consumo_id?: string;
        };
        Relationships: [
          { foreignKeyName: 'pagos_consumos_pago_id_fkey'; columns: ['pago_id']; referencedRelation: 'pagos'; referencedColumns: ['id'] },
          { foreignKeyName: 'pagos_consumos_consumo_id_fkey'; columns: ['consumo_id']; referencedRelation: 'tc_consumos'; referencedColumns: ['id'] },
        ];
      };

      caja_chica_liquidaciones: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          serial: string | null;
          fecha: string;
          periodo: string | null;
          moneda: Database['public']['Enums']['currency'];
          monto_total: number;
          responsable: string | null;
          empleado_id: string | null;
          notas: string | null;
          estado: string;
          entidad: string | null;
          payment_method: string | null;
          forma_pago: string | null;
          motivo: string | null;
          producto: string | null;
          producto_servicio: string | null;
          solicitado: string | null;
          reintegrar_a: string | null;
          reintegrar_a_persona_id: string | null;
          paga_entidad_id: string | null;
          paga_persona_id: string | null;
          vale_serial: string | null;
          vale_monto: number;
          total_compras: number | null;
          total_vales: number | null;
          diff: number;
          comentarios: string | null;
          comprobante_storage_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          serial?: string | null;
          fecha: string;
          periodo?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto_total?: number;
          responsable?: string | null;
          empleado_id?: string | null;
          notas?: string | null;
          estado?: string;
          entidad?: string | null;
          payment_method?: string | null;
          forma_pago?: string | null;
          motivo?: string | null;
          producto?: string | null;
          producto_servicio?: string | null;
          solicitado?: string | null;
          reintegrar_a?: string | null;
          reintegrar_a_persona_id?: string | null;
          paga_entidad_id?: string | null;
          paga_persona_id?: string | null;
          vale_serial?: string | null;
          vale_monto?: number;
          total_compras?: number | null;
          total_vales?: number | null;
          comentarios?: string | null;
          comprobante_storage_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          fecha?: string;
          periodo?: string | null;
          moneda?: Database['public']['Enums']['currency'];
          monto_total?: number;
          responsable?: string | null;
          empleado_id?: string | null;
          notas?: string | null;
          estado?: string;
          entidad?: string | null;
          payment_method?: string | null;
          forma_pago?: string | null;
          motivo?: string | null;
          producto?: string | null;
          producto_servicio?: string | null;
          solicitado?: string | null;
          reintegrar_a?: string | null;
          reintegrar_a_persona_id?: string | null;
          paga_entidad_id?: string | null;
          paga_persona_id?: string | null;
          vale_serial?: string | null;
          vale_monto?: number;
          total_compras?: number | null;
          total_vales?: number | null;
          comentarios?: string | null;
          comprobante_storage_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      caja_chica_liq_rows: {
        Row: {
          id: string;
          legacy_id: number | null;
          liquidacion_id: string;
          fecha: string | null;
          factura: string | null;
          proveedor: string | null;
          concepto: string | null;
          cantidad: number;
          unitario: number;
          total: number;
          orden: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          legacy_id?: number | null;
          liquidacion_id: string;
          fecha?: string | null;
          factura?: string | null;
          proveedor?: string | null;
          concepto?: string | null;
          cantidad?: number;
          unitario?: number;
          orden?: number | null;
        };
        Update: {
          fecha?: string | null;
          factura?: string | null;
          proveedor?: string | null;
          concepto?: string | null;
          cantidad?: number;
          unitario?: number;
          orden?: number | null;
        };
        Relationships: [
          { foreignKeyName: 'caja_chica_liq_rows_liquidacion_id_fkey'; columns: ['liquidacion_id']; referencedRelation: 'caja_chica_liquidaciones'; referencedColumns: ['id'] },
        ];
      };

      tc_consumos: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          origen: string | null;
          voucher_num: string | null;
          fecha: string;
          empresa: string | null;
          empresa_codigo: string | null;
          card_id: string;
          tarjeta_id: string | null;
          proveedor: string;
          proveedor_id: string | null;
          concepto: string;
          monto: number;
          moneda: Database['public']['Enums']['currency'];
          autorizador_id: string | null;
          solicitado_por: string | null;
          solicitado_por_id: string | null;
          no_autorizacion: string | null;
          pagado_por: string | null;
          reintegro_id: string | null;
          origen_tabla: string | null;
          origen_id: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          origen?: string | null;
          voucher_num?: string | null;
          fecha: string;
          empresa?: string | null;
          empresa_codigo?: string | null;
          card_id: string;
          tarjeta_id?: string | null;
          proveedor: string;
          proveedor_id?: string | null;
          concepto: string;
          monto: number;
          moneda: Database['public']['Enums']['currency'];
          autorizador_id?: string | null;
          solicitado_por?: string | null;
          solicitado_por_id?: string | null;
          no_autorizacion?: string | null;
          pagado_por?: string | null;
          reintegro_id?: string | null;
          origen_tabla?: string | null;
          origen_id?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          origen?: string | null;
          fecha?: string;
          empresa?: string | null;
          empresa_codigo?: string | null;
          card_id?: string;
          tarjeta_id?: string | null;
          proveedor?: string;
          proveedor_id?: string | null;
          concepto?: string;
          monto?: number;
          moneda?: Database['public']['Enums']['currency'];
          autorizador_id?: string | null;
          solicitado_por?: string | null;
          solicitado_por_id?: string | null;
          no_autorizacion?: string | null;
          pagado_por?: string | null;
          reintegro_id?: string | null;
          origen_tabla?: string | null;
          origen_id?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      reintegros: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          fecha: string;
          empresa: string;
          tc_empresa: string | null;
          card_id: string;
          consumo_id: string | null;
          monto: number;
          moneda: Database['public']['Enums']['currency'];
          autorizador_id: string | null;
          notas: string | null;
          estado: Database['public']['Enums']['reintegro_status'];
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          fecha: string;
          empresa: string;
          tc_empresa?: string | null;
          card_id: string;
          consumo_id?: string | null;
          monto: number;
          moneda: Database['public']['Enums']['currency'];
          autorizador_id?: string | null;
          notas?: string | null;
          estado?: Database['public']['Enums']['reintegro_status'];
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          fecha?: string;
          empresa?: string;
          tc_empresa?: string | null;
          card_id?: string;
          consumo_id?: string | null;
          monto?: number;
          moneda?: Database['public']['Enums']['currency'];
          autorizador_id?: string | null;
          notas?: string | null;
          estado?: Database['public']['Enums']['reintegro_status'];
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      pagos: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          serial: string | null;
          fecha: string;
          proveedor: string | null;
          proveedor_id: string | null;
          entidad: string | null;
          entidad_id: string | null;
          nit: string | null;
          concepto: string | null;
          monto: number;
          moneda: Database['public']['Enums']['currency'];
          cotizacion: number | null;
          pct_anticipo: number | null;
          pct_pendiente: number | null;
          tipo: Database['public']['Enums']['pago_tipo'];
          tipo_label: string | null;
          referencia: string | null;
          banco: string | null;
          autorizador_id: string | null;
          notas: string | null;
          status: Database['public']['Enums']['pago_estado'];
          status_id: string | null;
          consumo_id: string | null;
          tipo_cambio: number | null;
          origen_notificacion_id: string | null;
          sp_anterior_id: string | null;
          step_idx: number;
          step_dates: string[];
          comprobante_storage_path: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          serial?: string | null;
          fecha: string;
          proveedor?: string | null;
          proveedor_id?: string | null;
          entidad?: string | null;
          entidad_id?: string | null;
          nit?: string | null;
          concepto?: string | null;
          monto: number;
          moneda?: Database['public']['Enums']['currency'];
          cotizacion?: number | null;
          pct_anticipo?: number | null;
          pct_pendiente?: number | null;
          tipo?: Database['public']['Enums']['pago_tipo'];
          tipo_label?: string | null;
          referencia?: string | null;
          banco?: string | null;
          autorizador_id?: string | null;
          notas?: string | null;
          status?: Database['public']['Enums']['pago_estado'];
          status_id?: string | null;
          consumo_id?: string | null;
          tipo_cambio?: number | null;
          origen_notificacion_id?: string | null;
          sp_anterior_id?: string | null;
          step_idx?: number;
          step_dates?: string[];
          comprobante_storage_path?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          fecha?: string;
          proveedor?: string | null;
          proveedor_id?: string | null;
          entidad?: string | null;
          entidad_id?: string | null;
          nit?: string | null;
          concepto?: string | null;
          monto?: number;
          moneda?: Database['public']['Enums']['currency'];
          cotizacion?: number | null;
          pct_anticipo?: number | null;
          pct_pendiente?: number | null;
          tipo?: Database['public']['Enums']['pago_tipo'];
          tipo_label?: string | null;
          referencia?: string | null;
          banco?: string | null;
          autorizador_id?: string | null;
          notas?: string | null;
          status?: Database['public']['Enums']['pago_estado'];
          status_id?: string | null;
          consumo_id?: string | null;
          tipo_cambio?: number | null;
          origen_notificacion_id?: string | null;
          sp_anterior_id?: string | null;
          step_idx?: number;
          step_dates?: string[];
          comprobante_storage_path?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      vouchers: {
        Row: AuditCols & {
          id: string;
          legacy_id: number | null;
          serial: string | null;
          fecha: string;
          consumo_id: string | null;
          concepto: string | null;
          monto: number | null;
          moneda: Database['public']['Enums']['currency'] | null;
          estado: string | null;
          pagado_por: string | null;
          notas: string | null;
          deleted_at: string | null;
        };
        Insert: AuditInsert & {
          id?: string;
          legacy_id?: number | null;
          serial?: string | null;
          fecha: string;
          consumo_id?: string | null;
          concepto?: string | null;
          monto?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          estado?: string | null;
          pagado_por?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Update: AuditUpdate & {
          fecha?: string;
          consumo_id?: string | null;
          concepto?: string | null;
          monto?: number | null;
          moneda?: Database['public']['Enums']['currency'] | null;
          estado?: string | null;
          pagado_por?: string | null;
          notas?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };

      firma_miembros: {
        Row: {
          firma_id: string;
          miembro_id: string;
          created_at: string;
        };
        Insert: {
          firma_id: string;
          miembro_id: string;
        };
        Update: never;
        Relationships: [
          { foreignKeyName: 'firma_miembros_firma_id_fkey'; columns: ['firma_id']; referencedRelation: 'firmas'; referencedColumns: ['id'] },
          { foreignKeyName: 'firma_miembros_miembro_id_fkey'; columns: ['miembro_id']; referencedRelation: 'miembros_board'; referencedColumns: ['id'] },
        ];
      };

      // ====================================================
      // Documentos (storage metadata)
      // ====================================================
      documentos: {
        Row: {
          id: string;
          legacy_id: number | null;
          nombre: string;
          tipo_mime: string | null;
          tamano_bytes: number | null;
          storage_path: string;
          entidad_tipo: string | null;
          entidad_id: string | null;
          created_at: string;
          created_by: string | null;
        };
        Insert: {
          id?: string;
          legacy_id?: number | null;
          nombre: string;
          tipo_mime?: string | null;
          tamano_bytes?: number | null;
          storage_path: string;
          entidad_tipo?: string | null;
          entidad_id?: string | null;
          created_by?: string | null;
        };
        Update: {
          nombre?: string;
          tipo_mime?: string | null;
          tamano_bytes?: number | null;
          storage_path?: string;
          entidad_tipo?: string | null;
          entidad_id?: string | null;
        };
        Relationships: [];
      };
      comb_facturas: {
        Row: {
          id: string;
          proveedor_id: string | null;
          serie: string | null;
          numero: string | null;
          fecha: string | null;
          monto: number | null;
          monto_manual: boolean;
          contrasena_num: string | null;
          contrasena_fecha: string | null;
          contrasena_vencimiento: string | null;
          notas: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          proveedor_id?: string | null;
          serie?: string | null;
          numero?: string | null;
          fecha?: string | null;
          monto?: number | null;
          monto_manual?: boolean;
          contrasena_num?: string | null;
          contrasena_fecha?: string | null;
          contrasena_vencimiento?: string | null;
          notas?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          id?: string;
          proveedor_id?: string | null;
          serie?: string | null;
          numero?: string | null;
          fecha?: string | null;
          monto?: number | null;
          monto_manual?: boolean;
          contrasena_num?: string | null;
          contrasena_fecha?: string | null;
          contrasena_vencimiento?: string | null;
          notas?: string | null;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      comb_reportes: {
        Row: {
          id: string;
          serial: string | null;
          periodo_ini: string;
          periodo_fin: string;
          realizado_por_id: string | null;
          estado: string;
          total: number | null;
          notificacion_id: string | null;
          pago_id: string | null;
          notas: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          serial?: string | null;
          periodo_ini: string;
          periodo_fin: string;
          realizado_por_id?: string | null;
          estado?: string;
          total?: number | null;
          notificacion_id?: string | null;
          pago_id?: string | null;
          notas?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          periodo_ini?: string;
          periodo_fin?: string;
          realizado_por_id?: string | null;
          estado?: string;
          total?: number | null;
          notificacion_id?: string | null;
          pago_id?: string | null;
          notas?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      comb_responsables: {
        Row: {
          id: string;
          empleado_id: string | null;
          persona_id: string | null;
          etiqueta: string | null;
          puesto_label: string | null;
          vehiculo_id: string | null;
          tipo_bloque: string;
          orden: number;
          activo: boolean;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          empleado_id?: string | null;
          persona_id?: string | null;
          etiqueta?: string | null;
          puesto_label?: string | null;
          vehiculo_id?: string | null;
          tipo_bloque?: string;
          orden?: number;
          activo?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          empleado_id?: string | null;
          persona_id?: string | null;
          etiqueta?: string | null;
          puesto_label?: string | null;
          vehiculo_id?: string | null;
          tipo_bloque?: string;
          orden?: number;
          activo?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      comb_solicitudes: {
        Row: {
          id: string;
          serial: string | null;
          fecha: string;
          responsable_id: string | null;
          vehiculo_id: string | null;
          vale_a: string | null;
          vale_a_empleado_id: string | null;
          vale_a_persona_id: string | null;
          solicitado_por_id: string | null;
          solicitado_por_persona_id: string | null;
          departamento: string | null;
          justificacion: string | null;
          autorizado_por_id: string | null;
          monto_autorizado: number | null;
          kilometraje_actual: number | null;
          km_ultima_llenada: number | null;
          vale_num: string | null;
          vale_fecha: string | null;
          vale_emitido_por: string | null;
          recibo_num: string | null;
          recibo_fecha: string | null;
          producto: string | null;
          galones: number | null;
          precio_galon: number | null;
          bomba: string | null;
          manguera: string | null;
          monto: number | null;
          vehiculo_desc: string | null;
          propietario: string | null;
          placa_libre: string | null;
          observaciones: string | null;
          estado: string;
          reporte_id: string | null;
          factura_id: string | null;
          excluir_del_control: boolean;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          serial?: string | null;
          fecha?: string;
          responsable_id?: string | null;
          vehiculo_id?: string | null;
          vale_a?: string | null;
          vale_a_empleado_id?: string | null;
          vale_a_persona_id?: string | null;
          solicitado_por_id?: string | null;
          solicitado_por_persona_id?: string | null;
          departamento?: string | null;
          justificacion?: string | null;
          autorizado_por_id?: string | null;
          monto_autorizado?: number | null;
          kilometraje_actual?: number | null;
          km_ultima_llenada?: number | null;
          vale_num?: string | null;
          vale_fecha?: string | null;
          vale_emitido_por?: string | null;
          recibo_num?: string | null;
          recibo_fecha?: string | null;
          producto?: string | null;
          galones?: number | null;
          precio_galon?: number | null;
          bomba?: string | null;
          manguera?: string | null;
          monto?: number | null;
          vehiculo_desc?: string | null;
          propietario?: string | null;
          placa_libre?: string | null;
          observaciones?: string | null;
          estado?: string;
          reporte_id?: string | null;
          factura_id?: string | null;
          excluir_del_control?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          fecha?: string;
          responsable_id?: string | null;
          vehiculo_id?: string | null;
          vale_a?: string | null;
          vale_a_empleado_id?: string | null;
          vale_a_persona_id?: string | null;
          solicitado_por_id?: string | null;
          solicitado_por_persona_id?: string | null;
          departamento?: string | null;
          justificacion?: string | null;
          autorizado_por_id?: string | null;
          monto_autorizado?: number | null;
          kilometraje_actual?: number | null;
          km_ultima_llenada?: number | null;
          vale_num?: string | null;
          vale_fecha?: string | null;
          vale_emitido_por?: string | null;
          recibo_num?: string | null;
          recibo_fecha?: string | null;
          producto?: string | null;
          galones?: number | null;
          precio_galon?: number | null;
          bomba?: string | null;
          manguera?: string | null;
          monto?: number | null;
          vehiculo_desc?: string | null;
          propietario?: string | null;
          placa_libre?: string | null;
          observaciones?: string | null;
          estado?: string;
          reporte_id?: string | null;
          factura_id?: string | null;
          excluir_del_control?: boolean;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
      envios: {
        Row: {
          id: string;
          serial: string | null;
          destinatario_id: string;
          doc_tipo: string;
          doc_id: string;
          estado: string;
          snapshot: Json;
          datos: Json;
          nota: string | null;
          enviado_at: string;
          enviado_por: string | null;
          resuelto_at: string | null;
          resuelto_por: string | null;
          created_at: string;
          updated_at: string;
          created_by: string | null;
          updated_by: string | null;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          serial?: string | null;
          destinatario_id: string;
          doc_tipo: string;
          doc_id: string;
          estado?: string;
          snapshot?: Json;
          datos?: Json;
          nota?: string | null;
          enviado_por?: string | null;
          resuelto_at?: string | null;
          resuelto_por?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Update: {
          destinatario_id?: string;
          doc_tipo?: string;
          doc_id?: string;
          estado?: string;
          snapshot?: Json;
          datos?: Json;
          nota?: string | null;
          enviado_por?: string | null;
          resuelto_at?: string | null;
          resuelto_por?: string | null;
          created_by?: string | null;
          updated_by?: string | null;
          deleted_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      /**
       * Los envios cuyo documento de origen sigue existiendo. Un envio es la
       * sombra de un documento: si el documento se borra, su sombra se va con
       * el. Misma forma que `envios`, filtrada.
       */
      envios_vivos: {
        Row: Database['public']['Tables']['envios']['Row'];
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Functions: {
      /**
       * Firmar una solicitud. Solo pone estado, fecha y quien --y el quien
       * sale de la sesion, no del cliente.
       */
      firma_firmar: {
        Args: { p_firma: string };
        Returns: Database['public']['Tables']['firmas']['Row'];
      };
      /** Si el usuario esta marcado como firmante en Personal JD. */
      es_firmante: {
        Args: { p_usuario?: string | null };
        Returns: boolean;
      };
      /** Personal JD marcado como firmante. La usa el modal de pedir firma. */
      firmantes: {
        Args: Record<string, never>;
        Returns: { id: string; nombre: string | null }[];
      };
      /**
       * Cierra un control de vales: calcula el total en el servidor y lo
       * congela. Si falta algun despacho, el error nombra los correlativos.
       */
      comb_cerrar_reporte: {
        Args: { p_reporte: string };
        Returns: Database['public']['Tables']['comb_reportes']['Row'];
      };
      /**
       * Cierra la liquidacion del piloto. Exige al menos un gasto y, de cada
       * uno, su documento o la marca de que no lo hay.
       */
      avn_liquidacion_cerrar: {
        Args: { p_liq: string };
        Returns: undefined;
      };
      /**
       * Crea el aviso en Pagos por el reembolso al piloto y devuelve su id.
       * Exige «Revisada» si la hizo un piloto, «Cerrada» si la hizo la operacion.
       */
      avn_liquidacion_enviar_a_pagos: {
        Args: { p_liq: string };
        Returns: string;
      };
      /** Las solicitudes de pago anteriores en la cadena, de la mas reciente a la mas vieja. */
      pago_cadena: {
        Args: { p_pago: string };
        Returns: {
          id: string;
          serial: string | null;
          fecha: string;
          monto: number;
          moneda: string;
          status: string;
          cotizacion: number | null;
          nivel: number;
        }[];
      };
      /** Retira un envio pendiente y devuelve el documento a como estaba antes de mandarse. */
      envio_retirar: {
        Args: { p_envio: string };
        Returns: undefined;
      };
      /** Borra una SP, retira su envio al tesorero y devuelve sus avisos a la bandeja. */
      pago_borrar: {
        Args: { p_pago: string };
        Returns: undefined;
      };
      /** Inverso de cerrar: devuelve el control de vales a «abierto». */
      comb_reabrir_reporte: {
        Args: { p_reporte: string };
        Returns: Database['public']['Tables']['comb_reportes']['Row'];
      };
      /** Deshace un envio a Pagos pendiente y devuelve el documento de origen. */
      pago_notificacion_revertir: {
        Args: { p_aviso: string };
        Returns: undefined;
      };
      /** A quien le puede mandar un piloto su liquidacion. */
      avn_liq_revisores: {
        Args: Record<string, never>;
        Returns: { id: string; nombre: string | null; rol: string }[];
      };
      /** Devuelve la liquidacion a borrador. Solo admin. */
      avn_liquidacion_reabrir: {
        Args: { p_liq: string };
        Returns: undefined;
      };
      /**
       * Los registros vivos que ya traen ese numero de vale. Avisa, no
       * impide: los talonarios del proveedor se reinician por serie.
       */
      avn_vale_repetido: {
        Args: { p_vale: string; p_excluir?: string | null };
        Returns: {
          id: string;
          serial: string | null;
          fecha: string | null;
          total: number | null;
          matricula: string | null;
        }[];
      };
      /**
       * Avanza una solicitud de pago un paso, SOLO si sigue en el paso del
       * que salio el boton. Un segundo clic no cuenta.
       */
      pago_avanzar_paso: {
        Args: { p_pago: string; p_desde: number; p_total: number };
        Returns: Database['public']['Tables']['pagos']['Row'];
      };
      /**
       * Devuelve una solicitud de pago un paso atras. Solo admin; queda en
       * audit_log.
       */
      pago_retroceder_paso: {
        Args: { p_pago: string };
        Returns: Database['public']['Tables']['pagos']['Row'];
      };
      /**
       * Borrado suave de una solicitud de vale. Solo admin. Retira el envio
       * pendiente y se niega si ya entro en un control cerrado.
       */
      comb_borrar_solicitud: {
        Args: { p_solicitud: string };
        Returns: void;
      };
      /** Emite el aviso a PAGOS de un control cerrado. */
      comb_enviar_a_pagos: {
        Args: { p_reporte: string };
        Returns: Database['public']['Tables']['pagos_notificaciones']['Row'];
      };
      /**
       * El destinatario acepta un envio. `security definer`: el no escribe
       * tablas, solo ejecuta este acto, y la funcion corre la cascada que
       * corresponda al tipo de documento.
       */
      envio_aceptar: {
        Args: { p_envio: string; p_datos?: Json; p_nota?: string | null };
        Returns: Database['public']['Tables']['envios']['Row'];
      };
      /** Devuelve un envio sin aceptarlo. No dispara ninguna cascada. */
      envio_rechazar: {
        Args: { p_envio: string; p_nota?: string | null };
        Returns: Database['public']['Tables']['envios']['Row'];
      };
      /** El Tesorero marca pagada una SP que recibio. Cierra la cascada. */
      pago_marcar_pagado: {
        Args: { p_pago: string };
        Returns: undefined;
      };
    };
    Enums: {
      app_rol:
        | 'admin'
        | 'asistente'
        | 'board_member'
        | 'solo_lectura'
        // No concede lectura sobre ninguna tabla de negocio: lo que ve entra
        // por `envios`. Victor (tesorería) y Zonia (Secretaría 1) son los dos.
        | 'tesoreria'
        | 'secretaria';
      currency: 'USD' | 'GTQ' | 'EUR' | 'GBP';
      tc_tipo: 'corporativa' | 'presidencia';
      task_priority: 'baja' | 'media' | 'alta';
      task_status: 'pendiente' | 'en_progreso' | 'completada' | 'cancelada';
      firma_status: 'en_espera' | 'firmado' | 'stand_by' | 'denegada';
      firma_urgencia: 'urgente' | 'importante' | 'programado';
      vale_tipo: 'desembolso' | 'entidad';
      vale_status:
        | 'Creado'
        | 'Aprobado'
        | 'Liquidado'
        | 'Anulado'
        | 'EnLiquidacion'
        | 'Pagado'
        | 'Reintegrado'
        | 'Cancelado'
        | 'Solicitado'
        | 'Acreditado'
        | 'Asignado a Liquidación'
        | 'Pendiente de Liquidar'
        | 'Pendiente de Reintegro';
      reintegro_status: 'generada' | 'firmada' | 'presentada' | 'procesada' | 'reintegrada';
      pago_estado: 'Programado' | 'Aprobado' | 'Pagado' | 'Conciliado' | 'Anulado' | 'Devuelto';
      pago_tipo: 'transferencia' | 'cheque' | 'efectivo' | 'tarjeta' | 'otro';
      trip_type: 'personal' | 'trabajo' | 'familia' | 'salud' | 'otro';
      trip_status: 'planificado' | 'en_curso' | 'completado' | 'cancelado';
      evento_tipo: 'reunion' | 'cumpleanos' | 'aniversario' | 'viaje' | 'religioso' | 'otro';
    };
    CompositeTypes: Record<string, never>;
  };
};
