import axios from 'axios';
import { request } from '@/utils/AxiosUtils';
import { BASE_URL } from '@/utils/EnvUrl';
import { Decrypt_User } from '@/services/Storage_Service';
import type {
  CategoriaConfig,
  Contrato,
  EstadoPresupuesto,
  EstadoOrdenCompra,
  FiltroContabilidad,
  GrupoCompras,
  GuardarCategoria,
  GuardarPresupuestos,
  GuardarGrupo,
  NuevaFactura,
  NuevaOrdenCompra,
  NuevoContrato,
  OrdenCompraDetalle,
  OrdenCompraListado,
  PermisosCompras,
  PresupuestoCategoria,
  ProveedorErp,
  TipoCompra,
  UsuarioCompras
} from '../models/compras.models';

const CATALOGOS = 'compras/catalogos';
const ORDENES = 'compras/ordenes';
const CONTRATOS = 'compras/contratos';
const CONFIG = 'compras/configuracion';

/** Token de la sesión para las llamadas que no pasan por AxiosUtils.request. */
const autorizacion = () => {
  const token = Decrypt_User()?.Token ?? localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const postMultipart = async <T>(url: string, campos: Record<string, string | Blob | undefined>) => {
  const formData = new FormData();
  Object.entries(campos).forEach(([clave, valor]) => {
    if (valor === undefined || valor === '') return;
    if (valor instanceof File) formData.append(clave, valor, valor.name);
    else formData.append(clave, valor);
  });
  const { data } = await axios.post<T>(`${BASE_URL}${url}`, formData, { headers: autorizacion() });
  return data;
};

const obtenerPdf = async (url: string): Promise<Blob> => {
  const { data } = await axios.get<Blob>(`${BASE_URL}${url}`, {
    responseType: 'blob',
    headers: autorizacion()
  });
  return new Blob([data], { type: 'application/pdf' });
};

// ---------- Catálogos / permisos ----------
export const obtenerMisPermisos = () => request<PermisosCompras>('get', `${CATALOGOS}/mis-permisos`);

export const obtenerTiposCompra = () => request<TipoCompra[]>('get', `${CATALOGOS}/tipos-compra`);

/** Busca proveedores en OpenBravo (mínimo 3 caracteres). Sin alerta global: se usa al escribir. */
export const buscarProveedores = async (filtro: string): Promise<ProveedorErp[]> => {
  const { data } = await axios.get<ProveedorErp[]>(`${BASE_URL}${CATALOGOS}/proveedores`, {
    params: { filtro },
    headers: autorizacion()
  });
  return data;
};

/**
 * Presupuesto del período actual de una categoría (null si la categoría no controla presupuesto).
 * Sin alerta global: se consulta mientras el usuario llena el formulario.
 */
export const obtenerEstadoPresupuesto = async (tipoCompraId: number, monto?: string): Promise<EstadoPresupuesto | null> => {
  const { data, status } = await axios.get<EstadoPresupuesto | ''>(`${BASE_URL}${CATALOGOS}/presupuesto`, {
    params: { tipoCompraId, monto: monto || undefined },
    headers: autorizacion()
  });
  return status === 204 || !data ? null : data;
};

// ---------- Órdenes ----------
export const crearOrdenCompra = (orden: NuevaOrdenCompra) =>
  postMultipart<OrdenCompraDetalle>(ORDENES, {
    proveedorId: orden.proveedorId,
    tipoCompraId: String(orden.tipoCompraId),
    monto: orden.monto,
    descripcion: orden.descripcion,
    contratoId: orden.contratoId,
    archivo: orden.archivo
  });

export const obtenerMisSolicitudes = () => request<OrdenCompraListado[]>('get', `${ORDENES}/mis-solicitudes`);

export const obtenerBandejaAprobador = (estado: EstadoOrdenCompra) =>
  request<OrdenCompraListado[]>('get', `${ORDENES}/bandeja`, undefined, { estado });

export const obtenerOrdenesContabilidad = (filtro: FiltroContabilidad) =>
  request<OrdenCompraListado[]>('get', `${ORDENES}/contabilidad`, undefined, { filtro });

export const obtenerDetalleOrden = (id: string) => request<OrdenCompraDetalle>('get', `${ORDENES}/${id}`);

export const aprobarOrden = (id: string, comentario?: string) =>
  request<OrdenCompraDetalle>('post', `${ORDENES}/${id}/aprobar`, { comentario });

export const rechazarOrden = (id: string, comentario: string) =>
  request<OrdenCompraDetalle>('post', `${ORDENES}/${id}/rechazar`, { comentario });

export const anularOrden = (id: string, comentario?: string) =>
  request<OrdenCompraDetalle>('post', `${ORDENES}/${id}/anular`, { comentario });

export const marcarSolicitadaProveedor = (id: string, comentario?: string) =>
  request<OrdenCompraDetalle>('post', `${ORDENES}/${id}/solicitar-proveedor`, { comentario });

export const registrarFactura = (id: string, factura: NuevaFactura) =>
  postMultipart<OrdenCompraDetalle>(`${ORDENES}/${id}/factura`, {
    numeroFactura: factura.numeroFactura,
    fechaFactura: factura.fechaFactura,
    comentario: factura.comentario,
    archivo: factura.archivo
  });

export const obtenerPdfAdjunto = (ordenId: string, adjuntoId: string) =>
  obtenerPdf(`${ORDENES}/${ordenId}/adjuntos/${adjuntoId}`);

// ---------- Contratos ----------
export const listarContratos = (incluirInactivos: boolean) =>
  request<Contrato[]>('get', CONTRATOS, undefined, { incluirInactivos });

export const contratosDisponibles = (proveedorId: string, tipoCompraId: number) =>
  request<Contrato[]>('get', `${CONTRATOS}/disponibles`, undefined, { proveedorId, tipoCompraId });

export const categoriasParaContratos = () => request<TipoCompra[]>('get', `${CONTRATOS}/categorias`);

export const crearContrato = (c: NuevoContrato) =>
  postMultipart<Contrato>(CONTRATOS, {
    proveedorId: c.proveedorId,
    tipoCompraId: c.tipoCompraId ? String(c.tipoCompraId) : undefined,
    numero: c.numero,
    descripcion: c.descripcion,
    fechaInicio: c.fechaInicio,
    fechaFin: c.fechaFin,
    archivo: c.archivo
  });

export const cambiarEstadoContrato = (id: string, activo: boolean) =>
  request<Contrato>('post', `${CONTRATOS}/${id}/${activo ? 'activar' : 'desactivar'}`);

export const obtenerPdfContrato = (id: string) => obtenerPdf(`${CONTRATOS}/${id}/archivo`);

// ---------- Configuración ----------
export const listarCategoriasConfig = () => request<CategoriaConfig[]>('get', `${CONFIG}/categorias`);
export const guardarCategoria = (id: number | null, dto: GuardarCategoria) =>
  id === null
    ? request<CategoriaConfig>('post', `${CONFIG}/categorias`, dto)
    : request<CategoriaConfig>('put', `${CONFIG}/categorias/${id}`, dto);

export const listarPresupuestos = (anio: number) =>
  request<PresupuestoCategoria[]>('get', `${CONFIG}/presupuestos`, undefined, { anio });
export const guardarPresupuestos = (dto: GuardarPresupuestos) =>
  request<PresupuestoCategoria>('put', `${CONFIG}/presupuestos`, dto);

export const listarGrupos = () => request<GrupoCompras[]>('get', `${CONFIG}/grupos`);
export const guardarGrupo = (id: number | null, dto: GuardarGrupo) =>
  id === null
    ? request<GrupoCompras>('post', `${CONFIG}/grupos`, dto)
    : request<GrupoCompras>('put', `${CONFIG}/grupos/${id}`, dto);

export const listarUsuariosCompras = () => request<UsuarioCompras[]>('get', `${CONFIG}/usuarios`);
export const guardarUsuarioCompras = (dto: UsuarioCompras) => request<UsuarioCompras>('put', `${CONFIG}/usuarios`, dto);

/** Extrae el mensaje de error que devuelve el ExceptionFilter del backend. */
export const mensajeError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (typeof data === 'string' && data.trim()) return data;
    if (data && typeof data === 'object') {
      const obj = data as { message?: string; title?: string; errors?: Record<string, string[]> };
      if (obj.errors) return Object.values(obj.errors).flat().join('<br/>');
      if (obj.message) return obj.message;
      if (obj.title) return obj.title;
    }
    return error.message;
  }
  return error instanceof Error ? error.message : 'Ocurrió un error inesperado.';
};
