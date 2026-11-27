import axios from 'axios';
import { request } from '@/utils/AxiosUtils';
import { BASE_URL } from '@/utils/EnvUrl';
import { Decrypt_User } from '@/services/Storage_Service';
import { showAlert } from '@/utils/modalAlerts';
import type {
  ConceptoLiquidacion,
  EmpleadoLiquidacion,
  LiquidacionEntrada,
  LiquidacionGuardada,
  LiquidacionResultado,
  TipoSalida
} from './liquidaciones.models';

const BASE = 'talento-humano/liquidaciones';

export const buscarEmpleados = (filtro: string) =>
  request<EmpleadoLiquidacion[]>('get', `${BASE}/empleados`, undefined, { filtro });

/**
 * Precarga datos de Openbravo + consolidado de planillas del IESS (opcional) y devuelve el primer cálculo.
 * Va en multipart, por eso no usa `request` (que fuerza application/json).
 */
export const prepararLiquidacion = async (cedula: string, fechaSalida: string, archivoIess?: File | null, vacacionesArchivo = false) => {
  const form = new FormData();
  form.append('cedula', cedula);
  form.append('fechaSalida', fechaSalida);
  if (archivoIess) form.append('archivoIess', archivoIess);
  if (archivoIess && vacacionesArchivo) form.append('vacacionesArchivo', 'true');
  try {
    const { data } = await axios.post<LiquidacionResultado>(`${BASE_URL}${BASE}/preparar`, form, {
      headers: { Authorization: `Bearer ${Decrypt_User().Token}` }
    });
    return data;
  } catch (error: any) {
    showAlert({ title: 'Error', message: `${error?.response?.data || error.message}`, type: 'error', callBackFunction: false });
    throw error;
  }
};

export const calcularLiquidacion = (entrada: LiquidacionEntrada) =>
  request<LiquidacionResultado>('post', `${BASE}/calcular`, entrada);

export const guardarLiquidacion = (entrada: LiquidacionEntrada, tipoSalida: TipoSalida) =>
  request<LiquidacionGuardada>('post', BASE, { entrada, tipoSalida });

export const historialLiquidaciones = (filtro?: string) =>
  request<LiquidacionGuardada[]>('get', BASE, undefined, { filtro });

export const obtenerLiquidacion = (id: number) => request<LiquidacionResultado>('get', `${BASE}/${id}`);

/** Descarga el Excel del cálculo en pantalla. */
export const descargarExcel = (entrada: LiquidacionEntrada) =>
  request<Blob>('post', `${BASE}/excel`, entrada, undefined, true);

/** Descarga el Excel de una liquidación guardada. */
export const descargarExcelGuardada = (id: number) =>
  request<Blob>('get', `${BASE}/${id}/excel`, undefined, undefined, true);

// ---- Catálogo de conceptos adicionales
export const listarConceptos = (incluirInactivos = false) =>
  request<ConceptoLiquidacion[]>('get', `${BASE}/conceptos`, undefined, { incluirInactivos });

export const guardarConcepto = (c: Partial<ConceptoLiquidacion>) =>
  c.id ? request<ConceptoLiquidacion>('put', `${BASE}/conceptos/${c.id}`, c) : request<ConceptoLiquidacion>('post', `${BASE}/conceptos`, c);

export const eliminarConcepto = (id: number) => request<void>('delete', `${BASE}/conceptos/${id}`);
