export interface ColaboradorMarcacion {
  cedula: string;
  nombre: string;
  empresa?: string;
  /** Código de la agencia */
  agencia?: string;
  /** Nombre en stock.tg_agencia (vacío si no se encontró) */
  agenciaNombre?: string;
  /** Nombre de la agencia o, si no existe, su código */
  agenciaTexto?: string;
  correo?: string;
  activo: boolean;
  /** Tiene fila en stock.rh_personal_ubicacion */
  tieneConfiguracionMarcacion: boolean;
  idDispositivo?: string;
  tieneDispositivo: boolean;
  usaGeocerca?: string;
  marcacionActiva?: string;
  ultimoReset?: string;
}

export interface ResultadoReset {
  cedula: string;
  nombre: string;
  idDispositivoAnterior?: string;
  fecha: string;
  usuario: string;
}

export interface HistorialReset {
  id: number;
  idDispositivoAnterior?: string;
  motivo: string;
  usuario: string;
  usuarioNombre?: string;
  fecha: string;
}
