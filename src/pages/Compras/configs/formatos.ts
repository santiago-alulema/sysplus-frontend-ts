const formatoMoneda = new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' });
const formatoFecha = new Intl.DateTimeFormat('es-EC', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

export const formatearMoneda = (valor?: number | null) =>
  valor === undefined || valor === null ? '' : formatoMoneda.format(valor);

export const formatearFecha = (valor?: string | null) =>
  valor ? formatoFecha.format(new Date(valor)) : '';

export const formatearTamanio = (bytes: number) =>
  bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const ETIQUETA_ESTADO: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  APROBADA: 'Aprobada',
  RECHAZADA: 'Rechazada',
  ANULADA: 'Anulada',
  SOLICITADA_PROVEEDOR: 'Solicitada a proveedor',
  FACTURADA: 'Facturada'
};

/** Formatea fechas yyyy-MM-dd sin desfase de zona horaria. */
export const formatearFechaCorta = (valor?: string | null) => {
  if (!valor) return '';
  const [a, m, d] = valor.substring(0, 10).split('-');
  return a && m && d ? `${d}/${m}/${a}` : valor;
};

/** Hoy en formato yyyy-MM-dd (hora local del navegador). */
export const hoyIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
