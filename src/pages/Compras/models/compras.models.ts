export type EstadoOrdenCompra =
  | 'PENDIENTE'
  | 'APROBADA'
  | 'RECHAZADA'
  | 'ANULADA'
  | 'SOLICITADA_PROVEEDOR'
  | 'FACTURADA';

export type FiltroContabilidad = 'FACTURADAS' | 'POR_FACTURAR' | 'TODAS';

export interface TipoCompra {
  id: number;
  codigo: string;
  nombre: string;
  usaContrato: boolean;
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
