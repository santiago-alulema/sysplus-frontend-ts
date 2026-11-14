import { request } from '@/utils/AxiosUtils';
import type { ColaboradorMarcacion, HistorialReset, ResultadoReset } from './dispositivoMarcacion.models';

const BASE = 'talento-humano/dispositivo-marcacion';

/** Busca por nombre (palabras en cualquier orden, sin importar tildes) o por cédula. Mínimo 3 caracteres. */
export const buscarColaboradores = (filtro: string) =>
  request<ColaboradorMarcacion[]>('get', `${BASE}/colaboradores`, undefined, { filtro });

/** Pone id_dispositivo en NULL para que se grabe el nuevo celular en la próxima marcación. */
export const resetearDispositivo = (cedula: string, motivo: string) =>
  request<ResultadoReset>('post', `${BASE}/colaboradores/${encodeURIComponent(cedula)}/resetear`, { motivo });

export const obtenerHistorialResets = (cedula: string) =>
  request<HistorialReset[]>('get', `${BASE}/colaboradores/${encodeURIComponent(cedula)}/historial`);
