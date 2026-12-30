import { request } from '@/utils/AxiosUtils';

// Buró a demanda (api/buro-demanda). El backend devuelve el JSON del buró tal cual; aquí se arma el resumen y el reporte.

export type RolBuro = 'CODEUDOR' | 'CONYUGE_DEUDOR' | 'CONYUGE_CODEUDOR';

export const ROL_TEXTO: Record<RolBuro, string> = {
  CODEUDOR: 'Codeudor',
  CONYUGE_DEUDOR: 'Cónyuge del deudor',
  CONYUGE_CODEUDOR: 'Cónyuge del codeudor'
};

export interface PersonaOperacion {
  sscfCreditOperationId: string;
  numeroOperacion: string;
  fechaOperacion?: string | null;
  agencia: string;
  deudor: string;
  cedulaDeudor?: string | null;
  rol: RolBuro;
  nombre?: string | null;
  monto?: number | null;
  plazo?: number | null;
  entrada?: number | null;
  ingresos?: number | null;
  mesa?: string | null;
}

export interface BusquedaBuro {
  cedula: string;
  operaciones: PersonaOperacion[];
  ultimaConsulta?: { idConsulta: string; proveedor?: string | null; fecha: string } | null;
  diasVigencia: number;
  diasOperacion: number;
}

export interface ResultadoBuro {
  idConsulta: string;
  proveedor?: string | null;
  fechaConsulta: string;
  reutilizada: boolean;
  json: string;
  operacion: PersonaOperacion;
  cedula: string;
}

export interface HistorialBuro {
  id: string;
  cedula: string;
  rol: RolBuro;
  nombre?: string | null;
  numeroOperacion?: string | null;
  deudor?: string | null;
  idConsulta: string;
  proveedor?: string | null;
  reutilizada: boolean;
  usuario: string;
  fecha: string;
}

const BASE = 'buro-demanda';

export const buscarPersona = (cedula: string) => request<BusquedaBuro>('get', `${BASE}/personas/${encodeURIComponent(cedula.trim())}`);
export const consultarBuro = (datos: { cedula: string; sscfCreditOperationId: string; rol: RolBuro; forzarNueva: boolean; ingresos?: number | null }) =>
  request<ResultadoBuro>('post', `${BASE}/consultar`, datos);
export const obtenerConsulta = (id: string) => request<ResultadoBuro>('get', `${BASE}/consultas/${id}`);
export const obtenerHistorial = (cedula?: string) =>
  request<HistorialBuro[]>('get', `${BASE}/historial`, undefined, { cedula: cedula || undefined, maximo: 100 });
