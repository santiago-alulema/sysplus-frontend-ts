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

export type Opcion = { valor: string; texto: string };

const op = (...valores: string[]): Opcion[] => valores.map((v) => ({ valor: v, texto: etiqueta(v) }));

export const OPCIONES = {
  resultadoDato: [
    { valor: 'PENDIENTE', texto: 'Pendiente' },
    { valor: 'CONFIRMADO', texto: 'Confirmado' },
    { valor: 'CORREGIDO', texto: 'Corregido' },
    { valor: 'NO_CONFIRMADO', texto: 'No confirmado' }
  ],
  resultadoReferencia: [
    { valor: 'PENDIENTE', texto: 'Pendiente' },
    { valor: 'CONFIRMADO', texto: 'Confirmado' },
    { valor: 'NO_CONFIRMADO', texto: 'No confirma datos' },
    { valor: 'NO_CONTESTA', texto: 'No contesta' },
    { valor: 'NUMERO_ERRADO', texto: 'Número errado' }
  ],
  tipoReferencia: [
    { valor: 'PERSONAL', texto: 'Personal' },
    { valor: 'COMERCIAL', texto: 'Comercial' },
    { valor: 'BANCARIA', texto: 'Bancaria / crediticia' },
    { valor: 'LABORAL', texto: 'Laboral' }
  ],
  comportamientoPago: op('EXCELENTE', 'BUENO', 'REGULAR', 'MALO'),
  tipoCuenta: op('AHORROS', 'CORRIENTE', 'TARJETA_CREDITO'),
  ubicabilidad: op('UBICADO', 'NO_UBICADO', 'DIRECCION_INCORRECTA'),
  zona: op('URBANA', 'URBANO_MARGINAL', 'RURAL'),
  tipoVivienda: op('CASA', 'DEPARTAMENTO', 'CUARTO', 'MEDIA_AGUA', 'OTRO'),
  tipoConstruccion: [
    { valor: 'HORMIGON', texto: 'Hormigón' },
    { valor: 'MIXTA', texto: 'Mixta' },
    { valor: 'MADERA', texto: 'Madera' },
    { valor: 'CANA', texto: 'Caña' },
    { valor: 'OTRO', texto: 'Otro' }
  ],
  accesibilidad: op('BUENA', 'REGULAR', 'MALA'),
  seguridad: op('ALTA', 'MEDIA', 'BAJA'),
  siNo: [
    { valor: 'SI', texto: 'Sí' },
    { valor: 'NO', texto: 'No' }
  ],
  tenencia: op('PROPIA', 'ARRENDADA', 'FAMILIAR', 'PRESTADA'),
  resultadoVerificacion: op('PENDIENTE', 'FAVORABLE', 'DESFAVORABLE'),
  pantalla: [
    { valor: 'GENERAL', texto: 'General (datos de compra, documentos)' },
    { valor: 'CONFIRMACION_DATOS', texto: 'Confirmación de datos' },
    { valor: 'VERIFICACION_TERRENO', texto: 'Verificación de terreno' },
    { valor: 'ANALISIS', texto: 'Análisis y calificación' }
  ],
  colores: ['default', 'primary', 'secondary', 'info', 'success', 'warning', 'error']
} satisfies Record<string, Opcion[] | string[]>;

export const COLOR_RESULTADO: Record<string, 'default' | 'success' | 'error' | 'warning' | 'info'> = {
  PENDIENTE: 'warning',
  CONFIRMADO: 'success',
  CORREGIDO: 'info',
  NO_CONFIRMADO: 'error',
  NO_CONTESTA: 'warning',
  NUMERO_ERRADO: 'error',
  FAVORABLE: 'success',
  DESFAVORABLE: 'error',
  APROBADO: 'success',
  RECHAZADO: 'error',
  ATENDIDO: 'success',
  ANULADO: 'default'
};

/** Pestaña del expediente que corresponde a la pantalla de la mesa. */
export const TAB_POR_PANTALLA: Record<string, string> = {
  GENERAL: 'compra',
  CONFIRMACION_DATOS: 'confirmacion',
  VERIFICACION_TERRENO: 'verificacion',
  ANALISIS: 'analisis'
};

/** Ruta de trabajo según la pantalla de la mesa en la que está el expediente. */
export const rutaExpediente = (expedienteId: string, pantalla: string) =>
  pantalla === 'CONFIRMACION_DATOS'
    ? `/fabrica-credito/confirmacion/${expedienteId}`
    : `/fabrica-credito/expediente/${expedienteId}?tab=${TAB_POR_PANTALLA[pantalla] ?? 'solicitud'}`;
