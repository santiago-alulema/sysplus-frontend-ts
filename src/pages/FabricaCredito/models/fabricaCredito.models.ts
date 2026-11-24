// Modelos de la Fábrica de Crédito (api/fabrica-credito)

export type Persona = 'DEUDOR' | 'CODEUDOR';
export type Pantalla = 'GENERAL' | 'CONFIRMACION_DATOS' | 'VERIFICACION_TERRENO' | 'ANALISIS';

export interface EtapaFcr {
  id: number;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  orden: number;
  pantalla: Pantalla;
  esInicial: boolean;
  esFinal: boolean;
  resultado?: string | null;
  permiteResolver: boolean;
  validaAlAvanzar: boolean;
  grupoPermiso?: string | null;
  color: string;
  estaActivo: boolean;
  esMesaVentas: boolean;
  asignaAnalista: boolean;
}

export type GuardarEtapaFcr = Omit<EtapaFcr, 'id' | 'esInicial' | 'esFinal' | 'resultado'>;

export interface ResumenEtapa {
  etapaId: number;
  codigo: string;
  nombre: string;
  color: string;
  orden: number;
  esFinal: boolean;
  total: number;
}

export interface BandejaItem {
  solicitudId: string;
  numeroSolicitud: string;
  fechaSolicitud: string;
  cedula: string;
  cliente: string;
  celular: string;
  provincia: string;
  canton: string;
  origenIngreso: string;
  salarioMensual: number;
  expedienteId?: string | null;
  numeroExpediente?: string | null;
  etapaCodigo: string;
  etapaNombre: string;
  etapaColor: string;
  pantalla: Pantalla;
  fechaIngresoEtapa?: string | null;
  diasEnEtapa: number;
  agencia?: string | null;
  vendedor?: string | null;
  producto?: string | null;
  plazo?: number | null;
  valorCuota?: number | null;
  codeudor?: string | null;
  analista?: string | null;
}

export interface SolicitudBusqueda {
  solicitudId: string;
  numeroSolicitud: string;
  cedula: string;
  cliente: string;
  fechaSolicitud: string;
  estado: string;
}

export interface SolicitudFcr {
  id: string;
  numeroSolicitud: string;
  estado: string;
  fechaSolicitud: string;
  aceptaTerminos: boolean;
  fechaAceptaTerminos: string;
  clienteId: string;
  cedula: string;
  nombresApellidos: string;
  fechaNacimiento?: string | null;
  edad?: number | null;
  genero?: string | null;
  estadoCivil: string;
  cargasFamiliares: number;
  nivelEstudio: string;
  direccion: string;
  ubicacionUrl?: string | null;
  referenciaUbicacion?: string | null;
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
  /** Producto elegido en la solicitud web (m_product de Openbravo). */
  mProductId?: string | null;
}

export interface DatosCompra {
  agencia?: string | null;
  vendedor?: string | null;
  productoCodigo?: string | null;
  productoDescripcion?: string | null;
  cantidad: number;
  precioNormal?: number | null;
  precioDescuento?: number | null;
  entradaMinima?: number | null;
  entradaReal?: number | null;
  factor?: number | null;
  tasa?: number | null;
  plazo?: number | null;
  totalCredito?: number | null;
  saldoFinanciar?: number | null;
  valorCuota?: number | null;
  valorFinal?: number | null;
  // Openbravo
  mProductId?: string | null;
  cPaymenttermId?: string | null;
  formaPago?: string | null;
  condicionPago?: CondicionPago | null;
  precioSinIva?: number | null;
  impuesto?: number | null;
  adOrgId?: string | null;
  vendedorAdUserId?: string | null;
}

export interface AccionesExpediente {
  puedeTrabajar: boolean;
  /** Datos de compra, agencia/vendedor, codeudor y perfil: solo en la mesa de ventas. */
  puedeEditarVentas: boolean;
  /** Confirmación, referencias, verificación, buró, requerimientos y calificación: fuera de la mesa de ventas. */
  puedeEditarCredito: boolean;
  puedeAvanzar: boolean;
  siguienteEtapa?: string | null;
  puedeResolver: boolean;
  puedeDevolver: boolean;
  etapasDevolucion: EtapaFcr[];
  puedeAnular: boolean;
  puedeReasignar: boolean;
  pendientes: string[];
}

export interface HistorialFcr {
  id: number;
  accion: string;
  etapaAnterior?: string | null;
  etapaNueva: string;
  usuario: string;
  comentario?: string | null;
  fecha: string;
}

export interface CalificacionFcr {
  id: string;
  nivel: number;
  resultado: 'APROBADO' | 'RECHAZADO' | 'PENDIENTE';
  observacion?: string | null;
  usuario: string;
  nombreUsuario?: string | null;
  fecha: string;
}

export interface ExpedienteFcr {
  id: string;
  numero: string;
  etapa: EtapaFcr;
  fechaIngresoEtapa: string;
  datosCompra: DatosCompra;
  infoBuro?: string | null;
  infoFuncionJudicial?: string | null;
  observaciones?: string | null;
  analistaUsuario?: string | null;
  analistaNombre?: string | null;
  resultado?: string | null;
  fechaResolucion?: string | null;
  fechaCreacion: string;
  usuarioCrea: string;
  deudor: SolicitudFcr;
  codeudor?: SolicitudFcr | null;
  acciones: AccionesExpediente;
  historial: HistorialFcr[];
  calificaciones: CalificacionFcr[];
}

export interface PerfilEconomico {
  persona: Persona;
  sueldos: number;
  honorarios: number;
  otrosIngresosFijos: number;
  otrosIngresosVariables: number;
  ingresosConyuge: number;
  alimentacion: number;
  educacion: number;
  arriendo: number;
  serviciosBasicos: number;
  tarjetasCredito: number;
  cuotaVehiculo: number;
  otrosEgresos: number;
  detalleOtrosIngresosFijos?: string | null;
  detalleOtrosIngresosVariables?: string | null;
  detalleOtrosEgresos?: string | null;
  totalActivos: number;
  totalPasivos: number;
  observacion?: string | null;
  totalIngresos: number;
  totalEgresos: number;
  ingresoNeto: number;
  capacidadPago?: number | null;
  registrado: boolean;
}

export type ResultadoDato = 'PENDIENTE' | 'CONFIRMADO' | 'CORREGIDO' | 'NO_CONFIRMADO';

export interface ConfirmacionDato {
  id: string;
  persona: Persona;
  campo: string;
  etiqueta: string;
  orden: number;
  valorDeclarado?: string | null;
  resultado: ResultadoDato;
  valorCorregido?: string | null;
  comentario?: string | null;
  usuarioConfirma?: string | null;
  fechaConfirma?: string | null;
}

export type TipoReferencia = 'PERSONAL' | 'COMERCIAL' | 'BANCARIA' | 'LABORAL';
export type ResultadoReferencia = 'PENDIENTE' | 'CONFIRMADO' | 'NO_CONFIRMADO' | 'NO_CONTESTA' | 'NUMERO_ERRADO';

export interface GuardarReferencia {
  persona: Persona;
  tipo: TipoReferencia;
  nombre: string;
  relacion?: string | null;
  lugarTrabajo?: string | null;
  antiguedadRelacion?: string | null;
  ciudad?: string | null;
  telefono?: string | null;
  telefonoDomicilio?: string | null;
  celular?: string | null;
  articulo?: string | null;
  monto?: number | null;
  numeroCuenta?: string | null;
  tipoCuenta?: string | null;
}

export interface ConfirmarReferencia {
  resultado: ResultadoReferencia;
  datoCorregido?: string | null;
  comentario?: string | null;
  montoCredito?: number | null;
  saldoPendiente?: number | null;
  comportamientoPago?: string | null;
  plazoCredito?: string | null;
  fechaApertura?: string | null;
  saldoPromedio?: string | null;
  numeroProtestos?: number | null;
}

export interface ReferenciaFcr extends GuardarReferencia, ConfirmarReferencia {
  id: string;
  intentosContacto: number;
  usuarioConfirma?: string | null;
  fechaConfirma?: string | null;
}

export interface ConfirmacionFcr {
  expedienteId: string;
  numeroExpediente: string;
  puedeEditar: boolean;
  deudor: SolicitudFcr;
  codeudor?: SolicitudFcr | null;
  datos: ConfirmacionDato[];
  referencias: ReferenciaFcr[];
}

export interface VerificacionFcr {
  persona: Persona;
  verificadorUsuario?: string | null;
  verificadorNombre?: string | null;
  fechaAsignacion?: string | null;
  fechaVerificacion?: string | null;
  ubicabilidad?: string | null;
  ubicabilidadComentario?: string | null;
  zona?: string | null;
  zonaComentario?: string | null;
  tipoVivienda?: string | null;
  tipoViviendaComentario?: string | null;
  tipoConstruccion?: string | null;
  tipoConstruccionComentario?: string | null;
  accesibilidad?: string | null;
  accesibilidadComentario?: string | null;
  seguridadZona?: string | null;
  seguridadZonaComentario?: string | null;
  referenciaUbicacion?: string | null;
  ubicacionUrl?: string | null;
  contactoViviendaNombre?: string | null;
  contactoViviendaRelacion?: string | null;
  viveEnCasa?: string | null;
  viveEnCasaComentario?: string | null;
  tenenciaVivienda?: string | null;
  tenenciaViviendaComentario?: string | null;
  contactoBarrioNombre?: string | null;
  contactoBarrioReferencia?: string | null;
  contactoBarrioComentario?: string | null;
  conoceCliente?: string | null;
  tiempoConoce?: string | null;
  responsabilidadPagos?: string | null;
  problemasConocidos?: string | null;
  resultado: 'PENDIENTE' | 'FAVORABLE' | 'DESFAVORABLE';
  observaciones?: string | null;
  registrado: boolean;
  direccionDeclarada?: string | null;
  cantonDeclarado?: string | null;
  provinciaDeclarada?: string | null;
  referenciaDeclarada?: string | null;
  ubicacionDeclarada?: string | null;
  celularDeclarado?: string | null;
  tipoViviendaDeclarada?: string | null;
}

export interface RequerimientoFcr {
  id: string;
  departamento: 'RIESGOS' | 'CREDITO';
  descripcion: string;
  estado: 'PENDIENTE' | 'ATENDIDO' | 'ANULADO';
  respuesta?: string | null;
  usuarioCrea: string;
  fechaCreacion: string;
  usuarioAtiende?: string | null;
  fechaAtiende?: string | null;
}

export interface DocumentoFcr {
  requisitoId: number;
  codigo: string;
  nombre: string;
  persona: Persona;
  obligatorio: boolean;
  entregado: boolean;
  observacion?: string | null;
  usuarioModifica?: string | null;
  fechaModificacion?: string | null;
  archivos: ArchivoDocumento[];
}

export interface ArchivoDocumento {
  id: string;
  nombreOriginal: string;
  contentType: string;
  tamanioBytes: number;
  usuario: string;
  fecha: string;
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

export interface AnalistaErp {
  adUserId: string;
  usuario: string;
  nombre?: string | null;
  vigenteDesde: string;
  entrada: string;
  salida: string;
  inicioAlmuerzo?: string | null;
  finAlmuerzo?: string | null;
  dias: boolean[];
  disponible: boolean;
  estado: string;
  expedientesAbiertos: number;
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

// ---------- Buró (Equifax) ----------
export interface ConsultaBuro {
  id: string;
  solicitudId: string;
  persona: Persona;
  cedula: string;
  proveedor: string;
  idConsulta: string;
  fechaConsulta: string;
  reutilizada: boolean;
  ingresos?: number | null;
  gastoHogar?: number | null;
  monto?: number | null;
  plazo?: number | null;
  entrada?: number | null;
  decision?: string | null;
  segmentacionCliente?: string | null;
  modeloUtilizado?: string | null;
  capacidadPago?: number | null;
  gastoFinanciero?: number | null;
  cuotaSugerida?: number | null;
  gastoHogarConsiderado?: number | null;
  incomePredictor?: number | null;
  montoAprobado?: number | null;
  nivelIngresos?: string | null;
  mensajeSugerencias?: string | null;
  mensajeIngresos?: string | null;
  score?: number | null;
  tasaMalos?: number | null;
  scoreInclusion?: number | null;
  scoreSobreendeudamiento?: number | null;
  segmentoSobreendeudamiento?: string | null;
  probabilidadSobreendeudamiento?: number | null;
  deudaTotal?: number | null;
  deudaVencida?: number | null;
  demandaJudicial?: number | null;
  carteraCastigada?: number | null;
  operacionesVigentes?: number | null;
  operacionesVencidas?: number | null;
  maximoDiasVencido?: number | null;
  endeudamientoPromedio?: number | null;
  antiguedadCrediticia?: string | null;
  cuotaFabrica?: number | null;
  usuario: string;
  fecha: string;
}
