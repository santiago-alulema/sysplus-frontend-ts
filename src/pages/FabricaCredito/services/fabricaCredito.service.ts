import { request } from '@/utils/AxiosUtils';
import type {
  AgenciaErp,
  Cotizacion,
  CotizarRequest,
  EstadoOperacion,
  FormaPagoErp,
  MiUsuarioErp,
  OperacionCandidata,
  ProductoErp,
  ResultadoCarga,
  SimularCuotaRequest,
  SimularCuotaResponse,
  Solicitud,
  SolicitudItem,
  VistaPreviaCarga
} from '../models/fabricaCredito.models';

// Las llamadas usan AxiosUtils.request: el interceptor ya muestra el mensaje de error del backend.
const BASE = 'fabrica-credito';
const SOL = `${BASE}/solicitudes`;

// ---------- Solicitudes de la agencia ----------
export const obtenerSolicitudes = (filtros: { situacion?: string; texto?: string; desde?: string; hasta?: string; adOrgId?: string }) =>
  request<SolicitudItem[]>('get', SOL, undefined, {
    situacion: filtros.situacion || undefined,
    texto: filtros.texto || undefined,
    desde: filtros.desde || undefined,
    hasta: filtros.hasta || undefined,
    adOrgId: filtros.adOrgId || undefined
  });
export const obtenerSolicitud = (id: string) => request<Solicitud>('get', `${SOL}/${id}`);
export const buscarCodeudores = (id: string, texto: string) => request<SolicitudItem[]>('get', `${SOL}/${id}/codeudores`, undefined, { texto });

// ---------- Openbravo ----------
export const obtenerOperaciones = (id: string, numero?: string) =>
  request<OperacionCandidata[]>('get', `${SOL}/${id}/operaciones`, undefined, { numero: numero || undefined });
export const vincularOperacion = (id: string, sscfCreditOperationId: string, codeudorSolicitudId?: string | null) =>
  request<Solicitud>('put', `${SOL}/${id}/operacion`, { sscfCreditOperationId, codeudorSolicitudId: codeudorSolicitudId || null });
export const desvincularOperacion = (id: string) => request<Solicitud>('delete', `${SOL}/${id}/operacion`);
export const vistaPreviaCarga = (id: string) => request<VistaPreviaCarga>('get', `${SOL}/${id}/carga-openbravo`);
export const cargarOpenbravo = (id: string) => request<ResultadoCarga>('post', `${SOL}/${id}/carga-openbravo`);
export const obtenerEstadoOperacion = (id: string) => request<EstadoOperacion>('get', `${SOL}/${id}/estado-operacion`);

// ---------- Agencias ----------
export const obtenerAgencias = () => request<AgenciaErp[]>('get', `${BASE}/agencias`);
export const obtenerMiUsuarioErp = () => request<MiUsuarioErp>('get', `${BASE}/mi-usuario-erp`);

// ---------- Simulador ----------
export const simularCuota = (parametros: SimularCuotaRequest) =>
  request<SimularCuotaResponse>('post', `${BASE}/simulador/cuota`, parametros);
const SIM = `${BASE}/simulador`;
export const buscarProductosErp = (filtro: string) => request<ProductoErp[]>('get', `${SIM}/productos`, undefined, { filtro });
export const obtenerProductoErp = (mProductId: string) => request<ProductoErp>('get', `${SIM}/productos/${mProductId}`);
export const obtenerFormasPago = () => request<FormaPagoErp[]>('get', `${SIM}/formas-pago`);
export const cotizar = (parametros: CotizarRequest) => request<Cotizacion>('post', `${SIM}/cotizar`, parametros);
