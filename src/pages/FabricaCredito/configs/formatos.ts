const formatoMoneda = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' });
const formatoFechaHora = new Intl.DateTimeFormat('es-EC', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});
const formatoFecha = new Intl.DateTimeFormat('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' });

export const moneda = (valor?: number | null) =>
  valor === undefined || valor === null ? '—' : formatoMoneda.format(valor);

export const fechaHora = (valor?: string | null) => (valor ? formatoFechaHora.format(new Date(valor)) : '—');

export const fecha = (valor?: string | null) => (valor ? formatoFecha.format(new Date(valor)) : '—');

/** yyyy-MM-dd → dd/MM/yyyy sin desfase de zona horaria. */
export const fechaCorta = (valor?: string | null) => {
  if (!valor) return '—';
  const [a, m, d] = valor.substring(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : valor;
};

export const porcentaje = (valor?: number | null, decimales = 2) =>
  valor === undefined || valor === null ? '—' : `${(valor * 100).toFixed(decimales)} %`;

/** Convierte CODIGO_EN_MAYUSCULAS en "Codigo en mayusculas" para mostrar valores de catálogo. */
export const etiqueta = (valor?: string | null) => {
  if (!valor) return '—';
  const texto = valor.replace(/_/g, ' ').toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};

/** Número desde un TextField ('' → null). */
export const numeroONulo = (valor: string): number | null => {
  if (valor === undefined || valor === null || valor.trim() === '') return null;
  const n = Number(valor.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/** Semáforo de Openbravo: G verde, Y amarillo, O naranja, R rojo, W blanco (sin iniciar). */
export const SEMAFORO: Record<string, { texto: string; color: string }> = {
  G: { texto: 'Verde', color: '#2e7d32' },
  Y: { texto: 'Amarillo', color: '#f9a825' },
  O: { texto: 'Naranja', color: '#ef6c00' },
  R: { texto: 'Rojo', color: '#c62828' },
  W: { texto: 'Sin iniciar', color: '#bdbdbd' }
};
