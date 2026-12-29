// Modelos de solicitudes de crédito (api/fabrica-credito). El proceso de crédito vive en Openbravo.

export type Persona = 'DEUDOR' | 'CODEUDOR';
export type Situacion = 'PENDIENTE' | 'VINCULADA' | 'CARGADA';

export interface SolicitudItem {
  id: string;
  numeroSolicitud: string;
  fechaSolicitud: string;
  cedula: string;
  cliente: string;
  celular?: string | null;
  adOrgId?: string | null;
  agencia?: string | null;
  producto?: string | null;
  condicionPago?: string | null;
  /** Forma de pago elegida en la web, ej. "CREDITO 24 MES". */
  formaPago?: string | null;
  /** Plazo en meses (null = contado / tarjeta). */
  plazoMeses?: number | null;
  situacion: Situacion;
  sscfCreditOperationId?: string | null;
  numeroOperacion?: string | null;
  mesaOpenbravo?: string | null;
  estadoOperacion?: string | null;
  fechaCargaOpenbravo?: string | null;
}

export interface CargaOpenbravo {
  id: string;
  persona: Persona;
  exitoso: boolean;
  campos: number;
  mensaje?: string | null;
  usuario: string;
  fecha: string;
}

export interface Solicitud {
  id: string;
  numeroSolicitud: string;
  fechaSolicitud: string;
  situacion: Situacion;
  cedula: string;
  nombresApellidos: string;
  fechaNacimiento?: string | null;
  edad?: number | null;
  genero?: string | null;
  estadoCivil: string;
  cargasFamiliares: number;
  nivelEstudio: string;
  direccion: string;
  referenciaUbicacion?: string | null;
  ubicacionUrl?: string | null;
  provincia: string;
  canton: string;
  celular: string;
  email: string;
  tipoVivienda: string;
  tiempoResidencia: string;
  origenIngreso: string;
  empresaTrabajo?: string | null;
  actividadEconomica?: string | null;
  cargo?: string | null;
  direccionTrabajo?: string | null;
  tiempoLaborando?: string | null;
  salarioMensual: number;
  mProductId?: string | null;
  producto?: string | null;
  /** Código en Openbravo (m_product.value); el sufijo indica el año, ej. MDAYDO-009-27. */
  productoCodigo?: string | null;
  /** Año del modelo. */
  productoAnio?: string | null;
  productoCategoria?: string | null;
  condicionPago?: string | null;
  formaPago?: string | null;
  formaPagoNombre?: string | null;
  plazoMeses?: number | null;
  adOrgId?: string | null;
  agencia?: string | null;
  sscfCreditOperationId?: string | null;
  codeudorSolicitudId?: string | null;
  codeudorNombre?: string | null;
  fechaVinculacion?: string | null;
  usuarioVincula?: string | null;
  fechaCargaOpenbravo?: string | null;
  usuarioCargaOpenbravo?: string | null;
  puedeGestionar: boolean;
  entrada: boolean;
  cargas: CargaOpenbravo[];
}

export interface OperacionCandidata {
  sscfCreditOperationId: string;
  numeroOperacion: string;
  fecha: string;
  agencia: string;
  cliente: string;
  cedula?: string | null;
  valorFinanciado?: number | null;
  plazo?: number | null;
  mesa?: string | null;
  creadaPor?: string | null;
  tieneCodeudor: boolean;
  vinculadaA?: string | null;
}

export type AccionCarga = 'CARGAR' | 'YA_TIENE_VALOR' | 'SIN_EQUIVALENCIA' | 'SIN_DATO' | 'NO_EXISTE';

export interface CampoCarga {
  persona: Persona;
  campo: string;
  propiedad: string;
  valorSolicitud?: string | null;
  valorOpenbravo?: string | null;
  accion: AccionCarga;
  detalle?: string | null;
}

export interface VistaPreviaCarga {
  sscfCreditOperationId: string;
  numeroOperacion: string;
  campos: CampoCarga[];
  porCargar: number;
  avisos: string[];
}

export interface ResultadoCarga {
  camposCargados: number;
  mensajes: string[];
  vistaPrevia: VistaPreviaCarga;
}

export interface EtapaOperacion {
  codigo: string;
  nombre: string;
  /** G verde, Y amarillo, O naranja, R rojo, W blanco (sin iniciar). */
  semaforo?: string | null;
  usuario?: string | null;
  completada?: string | null;
  esActual: boolean;
}

export interface BitacoraOperacion {
  fecha: string;
  desde?: string | null;
  hacia?: string | null;
  evento?: string | null;
  observacion?: string | null;
  usuario?: string | null;
}

export interface EstadoOperacion {
  sscfCreditOperationId: string;
  numeroOperacion: string;
  agencia: string;
  cliente: string;
  estadoDocumento?: string | null;
  mesaActual?: string | null;
  perfil?: string | null;
  score?: string | null;
  valorCompra?: number | null;
  entrada?: number | null;
  valorFinanciado?: number | null;
  cuota?: number | null;
  plazo?: number | null;
  formaPago?: string | null;
  facturada: boolean;
  etapas: EtapaOperacion[];
  bitacora: BitacoraOperacion[];
}

export interface MiUsuarioErp {
  usuario?: VendedorErp | null;
  esAdministrador: boolean;
}

// ---------- Simulador ----------
export interface SimularCuotaRequest {
  precio?: number | null;
  pvpSugerido?: number | null;
  /** Base de cálculo: precio = PVP / divisorPvp + recargoPvp (por defecto 0.9 y 60). */
  divisorPvp?: number | null;
  recargoPvp?: number | null;
  entrada: number;
  factor: number;
  plazos?: number[];
  tasaAnual?: number | null;
  descuentoContado?: number | null;
  plazoAmortizacion?: number | null;
  fechaFactura?: string | null;
}

export interface OpcionPlazo {
  plazo: number;
  totalCredito: number;
  saldoFinanciar: number;
  cuota: number;
  totalPagado: number;
}

export interface FilaAmortizacion {
  numero: number;
  fechaPago: string;
  saldoInicial: number;
  interes: number;
  capital: number;
  cuota: number;
  saldoFinal: number;
}

export interface TablaAmortizacion {
  plazo: number;
  capital: number;
  cuota: number;
  tasaAnual: number;
  totalInteres: number;
  filas: FilaAmortizacion[];
}

export interface SimularCuotaResponse {
  precio: number;
  precioContado: number;
  entrada: number;
  porcentajeEntrada: number;
  factor: number;
  tasaAnual: number;
  opciones: OpcionPlazo[];
  amortizacion?: TablaAmortizacion | null;
}

// ---------- Openbravo (lectura en vivo) ----------
export type CondicionPago = 'EFECTIVO' | 'CREDITO' | 'TCR';

export interface ProductoErp {
  mProductId: string;
  codigo: string;
  nombre: string;
  categoria?: string | null;
  precioSinIva: number;
  precio: number;
  tieneRiesgo: boolean;
  riesgo?: number | null;
  interes?: number | null;
  porcentajeEntrada?: number | null;
  plazoMinimo?: number | null;
  plazoMaximo?: number | null;
  cuotaMinima?: number | null;
}

export interface FormaPagoErp {
  cPaymenttermId: string;
  nombre: string;
  condicion: CondicionPago;
  meses?: number | null;
}

export interface CotizarRequest {
  mProductId: string;
  cPaymenttermId?: string | null;
  entrada?: number | null;
  cantidad: number;
  fechaFactura?: string | null;
}

export interface Cotizacion {
  producto: ProductoErp;
  formaPago?: FormaPagoErp | null;
  cantidad: number;
  iva: number;
  precioTotal: number;
  entradaMinima: number;
  entrada: number;
  factor: number;
  tasaAnual: number;
  totalCredito: number;
  saldoFinanciar: number;
  cuota: number;
  impuesto: number;
  total: number;
  opciones: OpcionPlazo[];
  amortizacion?: TablaAmortizacion | null;
  advertencias: string[];
}

// ---------- Agencias / vendedores (Openbravo) ----------
export interface AgenciaErp {
  adOrgId: string;
  nombre: string;
  latitud?: number | null;
  longitud?: number | null;
  vendedores: number;
  distanciaKm?: number | null;
}

export interface VendedorErp {
  adUserId: string;
  usuario: string;
  nombre: string;
  adOrgId?: string | null;
}

