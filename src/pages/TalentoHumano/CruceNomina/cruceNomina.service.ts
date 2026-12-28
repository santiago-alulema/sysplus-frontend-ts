import axios from 'axios';
import { request } from '@/utils/AxiosUtils';
import { BASE_URL } from '@/utils/EnvUrl';
import { Decrypt_User } from '@/services/Storage_Service';
import { showAlert } from '@/utils/modalAlerts';
import type { CargaIessResultado, CatalogosCruce, ConceptoCruce, PeriodoIess, ReglaManual, ResultadoCruce } from './cruceNomina.models';

const BASE = 'talento-humano/cruce-nomina';

export const listarConceptos = () => request<ConceptoCruce[]>('get', `${BASE}/conceptos`);
export const guardarConceptos = (c: ConceptoCruce[]) => request<ConceptoCruce[]>('put', `${BASE}/conceptos`, c);
export const catalogos = () => request<CatalogosCruce>('get', `${BASE}/catalogos`);
export const listarReglasManual = () => request<ReglaManual[]>('get', `${BASE}/reglas-manual`);
export const guardarReglasManual = (r: ReglaManual[]) => request<ReglaManual[]>('put', `${BASE}/reglas-manual`, r);

export const periodosIess = (anio: number) => request<PeriodoIess[]>('get', `${BASE}/iess/${anio}`);
export const eliminarPeriodoIess = (anio: number, mes: number) => request<void>('delete', `${BASE}/iess/${anio}/${mes}`);

/** Sube el consolidado de planillas del IESS (multipart; request() fuerza application/json). */
export const cargarIess = async (archivo: File) => {
  const form = new FormData();
  form.append('archivo', archivo);
  try {
    const { data } = await axios.post<CargaIessResultado>(`${BASE_URL}${BASE}/iess`, form, {
      headers: { Authorization: `Bearer ${Decrypt_User().Token}` }
    });
    return data;
  } catch (error: any) {
    showAlert({ title: 'Error', message: `${error?.response?.data || error.message}`, type: 'error', callBackFunction: false });
    throw error;
  }
};

export const cruzar = (anio: number, mesDesde: number, mesHasta: number, tolerancia: number) =>
  request<ResultadoCruce>('get', BASE, undefined, { anio, mesDesde, mesHasta, tolerancia });

export const excelCruce = (anio: number, mesDesde: number, mesHasta: number, tolerancia: number) =>
  request<Blob>('get', `${BASE}/excel`, undefined, { anio, mesDesde, mesHasta, tolerancia }, true);
