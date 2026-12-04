export type EstadoOrdenCompra =
  | 'PENDIENTE'
  | 'APROBADA'
  | 'RECHAZADA'
  | 'ANULADA'
  | 'SOLICITADA_PROVEEDOR'
  | 'FACTURADA';

export type FiltroContabilidad = 'FACTURADAS' | 'POR_FACTURAR' | 'TODAS';

/** MENSUAL o ANUAL; null/undefined = la categoría no controla presupuesto. */
export type PeriodicidadPresupuesto = 'MENSUAL' | 'ANUAL';

export interface TipoCompra {
  id: number;
  codigo: string;
  nombre: string;
  usaContrato: boolean;
  periodicidadPresupuesto?: PeriodicidadPresupuesto | null;
}

export interface ProveedorErp {
  id: string;
  ruc: string;
  nombre: string;
}

export interface PermisosCompras {
  usuario: string;
  esAdministrador: boolean;
  esContabilidad: boolean;
  gestionaContratos: boolean;
  grupos: string[];
}

export interface OrdenCompraListado {
  id: string;
  numero: string;
  proveedorRuc: string;
  proveedorNombre: string;
  tipoCompra: string;
  monto: number;
  estado: EstadoOrdenCompra;
  solicitanteUsuario: string;
  solicitanteNombre?: string;
  aprobadorUsuario: string;
  aprobadorNombre?: string;
  fechaCreacion: string;
  fechaResolucion?: string;
  contratoNumero?: string;
  numeroFactura?: string;
  /** yyyy-MM-dd */
  fechaFactura?: string;
}

export interface OrdenCompraAdjunto {
  id: string;
  tipo: 'ORDEN' | 'FACTURA';
  nombreOriginal: string;
  tamanioBytes: number;
  fechaCarga: string;
}

export interface OrdenCompraHistorial {
  accion: string;
  estadoAnterior?: string;
  estadoNuevo: string;
  usuario: string;
  comentario?: string;
  fecha: string;
}

export interface OrdenCompraDetalle extends OrdenCompraListado {
  proveedorId: string;
  descripcion?: string;
  comentarioResolucion?: string;
  contratoId?: string;
  contratoFechaFin?: string;
  fechaSolicitudProveedor?: string;
  fechaRegistroFactura?: string;
  usuarioRegistroFactura?: string;
  puedeResolver: boolean;
  puedeAnular: boolean;
  puedeMarcarSolicitada: boolean;
  puedeRegistrarFactura: boolean;
  /** Solo en órdenes pendientes de categorías con presupuesto (situación del período actual). */
  presupuesto?: EstadoPresupuesto;
  /** En órdenes aprobadas: período al que se cargó (ej. "noviembre 2026"). */
  periodoPresupuesto?: string;
  adjuntos: OrdenCompraAdjunto[];
  historial: OrdenCompraHistorial[];
}

export interface NuevaOrdenCompra {
  proveedorId: string;
  tipoCompraId: number;
  /** Monto con punto decimal, ej. "1250.50" */
  monto: string;
  descripcion?: string;
  contratoId?: string;
  archivo: File;
}

export interface NuevaFactura {
  numeroFactura: string;
  /** yyyy-MM-dd */
  fechaFactura: string;
  comentario?: string;
  archivo: File;
}

// ---------- Contratos ----------
export interface Contrato {
  id: string;
  proveedorId: string;
  proveedorRuc: string;
  proveedorNombre: string;
  tipoCompraId?: number;
  tipoCompra: string;
  numero: string;
  descripcion?: string;
  fechaInicio: string;
  fechaFin?: string;
  estaActivo: boolean;
  vigente: boolean;
  nombreOriginal: string;
  tamanioBytes: number;
  usuarioCarga: string;
  fechaCarga: string;
}

export interface NuevoContrato {
  proveedorId: string;
  tipoCompraId?: number;
  numero: string;
  descripcion?: string;
  fechaInicio: string;
  fechaFin?: string;
  archivo: File;
}

// ---------- Configuración ----------
export interface CategoriaConfig {
  id: number;
  codigo: string;
  nombre: string;
  estaActivo: boolean;
  usaContrato: boolean;
  periodicidadPresupuesto?: PeriodicidadPresupuesto | null;
  gruposIds: number[];
}

export type GuardarCategoria = Omit<CategoriaConfig, 'id'>;

export interface GrupoCompras {
  id: number;
  nombre: string;
  descripcion?: string;
  esAdministrador: boolean;
  esContabilidad: boolean;
  gestionaContratos: boolean;
  estaActivo: boolean;
  usuarios: string[];
}

export type GuardarGrupo = Omit<GrupoCompras, 'id'>;

export interface UsuarioCompras {
  usuario: string;
  nombre?: string;
  correo?: string;
  estaActivo: boolean;
  gruposIds: number[];
}

// ---------- Presupuestos ----------
/** Situación del presupuesto de una categoría en el período actual. */
export interface EstadoPresupuesto {
  tipoCompraId: number;
  categoria: string;
  periodicidad: PeriodicidadPresupuesto;
  anio: number;
  mes?: number;
  /** Ej. "diciembre 2026" o "año 2026" */
  periodo: string;
  tienePresupuesto: boolean;
  presupuesto: number;
  /** Órdenes aprobadas en el período (por fecha de aprobación). */
  ejecutado: number;
  /** Órdenes pendientes de aprobación. */
  reservado: number;
  /** Presupuesto − ejecutado − reservado */
  disponible: number;
  /** Presupuesto − ejecutado (saldo que se puede aprobar). */
  saldoParaAprobar: number;
  montoOrden?: number;
  alcanza: boolean;
  mensaje?: string;
}

export interface PresupuestoPeriodo {
  mes?: number;
  periodo: string;
  /** undefined = no registrado */
  presupuesto?: number;
  ejecutado: number;
  reservado: number;
  disponible?: number;
  esPeriodoActual: boolean;
  usuarioModificacion?: string;
  fechaModificacion?: string;
}

export interface PresupuestoCategoria {
  tipoCompraId: number;
  categoria: string;
  estaActiva: boolean;
  periodicidad: PeriodicidadPresupuesto;
  anio: number;
  totalPresupuesto: number;
  totalEjecutado: number;
  periodos: PresupuestoPeriodo[];
}

export interface GuardarPresupuestos {
  tipoCompraId: number;
  anio: number;
  /** monto con punto decimal; vacío = quitar el presupuesto del período */
  montos: { mes?: number | null; monto?: string | null }[];
}
