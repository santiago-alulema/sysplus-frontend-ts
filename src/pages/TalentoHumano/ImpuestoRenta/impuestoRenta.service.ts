import axios from 'axios';
import { request } from '@/utils/AxiosUtils';
import { BASE_URL } from '@/utils/EnvUrl';
import { Decrypt_User } from '@/services/Storage_Service';
import { showAlert } from '@/utils/modalAlerts';
import type {
  AnioImpuestoRenta,
  CalculoIRGuardado,
  EntradaIR,
  ParametrosImpuestoRenta,
  ResultadoIR,
  TramoImpuestoRenta
} from './impuestoRenta.models';

const BASE = 'talento-humano/impuesto-renta';

/** POST multipart (request() fuerza application/json). */
const postArchivo = async <T>(url: string, form: FormData): Promise<T> => {
  try {
    const { data } = await axios.post<T>(`${BASE_URL}${url}`, form, {
      headers: { Authorization: `Bearer ${Decrypt_User().Token}` }
    });
    return data;
  } catch (error: any) {
    showAlert({ title: 'Error', message: `${error?.response?.data || error.message}`, type: 'error', callBackFunction: false });
    throw error;
  }
};

// ---- Parámetros / tabla
export const listarAnios = () => request<AnioImpuestoRenta[]>('get', `${BASE}/parametros`);
export const obtenerParametros = (anio: number) => request<ParametrosImpuestoRenta>('get', `${BASE}/parametros/${anio}`);
export const guardarParametros = (p: ParametrosImpuestoRenta) =>
  request<ParametrosImpuestoRenta>('put', `${BASE}/parametros/${p.anio}`, p);
export const importarTabla = (archivo: File) => {
  const form = new FormData();
  form.append('archivo', archivo);
  return postArchivo<TramoImpuestoRenta[]>(`${BASE}/parametros/importar-tabla`, form);
};

// ---- Cálculo
export const descargarPlantilla = () => request<Blob>('get', `${BASE}/plantilla`, undefined, undefined, true);
export const prepararIR = (anio: number, mes: number, proyectarVariables: boolean, archivo?: File | null, cierreAnual = false) => {
  const form = new FormData();
  form.append('anio', String(anio));
  form.append('mes', String(mes));
  form.append('proyectarVariables', String(proyectarVariables));
  form.append('cierreAnual', String(cierreAnual));
  if (archivo) form.append('archivoGastos', archivo);
  return postArchivo<ResultadoIR>(`${BASE}/preparar`, form);
};
export const calcularIR = (e: EntradaIR) => request<ResultadoIR>('post', `${BASE}/calcular`, e);
export const guardarIR = (e: EntradaIR) => request<CalculoIRGuardado>('post', BASE, e);
export const historialIR = (anio?: number) => request<CalculoIRGuardado[]>('get', BASE, undefined, anio ? { anio } : undefined);
export const obtenerIR = (id: number) => request<ResultadoIR>('get', `${BASE}/${id}`);
export const excelIR = (e: EntradaIR) => request<Blob>('post', `${BASE}/excel`, e, undefined, true);
export const excelIRGuardado = (id: number) => request<Blob>('get', `${BASE}/${id}/excel`, undefined, undefined, true);
