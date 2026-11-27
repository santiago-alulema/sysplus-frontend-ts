/** Espejo de SysPlus.DTO.TalentoHumanoDtos.LiquidacionEmpleadoDtos */

export type ModoFondosReserva = 'MENSUALIZADO' | 'IESS' | 'MANUAL';

export interface FondoReservaMes {
  etiqueta: string;
  fecha: string;
  dias: number;
  base: number;
  valor: number;
  pagadoEnRol: boolean;
}

export enum RegionDecimoCuarto {
  Sierra = 0,
  Costa = 1
}

export interface EmpleadoLiquidacion {
  cBpartnerId: string;
  cedula: string;
  nombre: string;
  fechaIngreso?: string;
  sueldoActual: number;
  estado?: string;
}

export interface PlanillaMes {
  anio: number;
  mes: number;
  sueldo: number;
  dias: number;
  cesantia: number;
  periodo?: string;
}

/** OPENBRAVO = sspr_vacations · ARCHIVO = hoja 2 del Excel subido · CALCULADO = por aniversario. */
export type OrigenVacacion = 'OPENBRAVO' | 'ARCHIVO' | 'CALCULADO';

export interface VacacionPeriodoIn {
  desde: string;
  /** Solo en periodos de Openbravo (sspr_vacations). */
  hasta?: string;
  diasTomados: number;
  incluir: boolean;
  diasAdicionales?: number | null;
  diasGanadosOpenbravo?: number | null;
  diasTotalOpenbravo?: number | null;
  valorDiaOpenbravo?: number | null;
  valorOpenbravo?: number | null;
  liquidadoEnOpenbravo?: boolean;
  origen?: OrigenVacacion;
}

export interface LiquidacionEntrada {
  cedula: string;
  nombre: string;
  cBpartnerId?: string;
  fechaIngreso: string;
  fechaSalida: string;
  region: RegionDecimoCuarto;
  sueldoMensual: number;
  ultimaRemuneracionCompleta: number;
  comisionesUltimoMes: number;
  /** El mes de salida ya se pagó en el rol mensual: no se vuelve a pagar ni a descontar IESS. */
  ultimoMesPagadoEnRol: boolean;
  otrosIngresos: number;
  /** MENSUALIZADO: se paga 8,33% desde el año · IESS: depositado, no afecta · MANUAL: usa fondosReserva. */
  fondosReservaModo: ModoFondosReserva;
  fondosReservaMesesPagados: string[];
  porcentajeFondosReserva: number;
  fondosReserva: number;
  movilizacion: number;
  prestamosQuirografarios: number;
  otrosDescuentos: number;
  porcentajeAporteIess: number;
  decimoTerceroMensualizado: boolean;
  /** 13° del periodo anterior (dic–nov) aún no pagado. */
  decimoTerceroAnteriorPendiente: boolean;
  /** 14° del periodo anterior aún no pagado. */
  decimoCuartoAnteriorPendiente: boolean;
  decimoCuartoMensualizado: boolean;
  salarioBasico: number;
  aniosDesahucio?: number | null;
  conceptos: ConceptoLiquidacionValor[];
  planilla: PlanillaMes[];
  vacaciones: VacacionPeriodoIn[];
  observacion?: string;
  fuentePlanilla: string;
}

export interface LineaMes {
  etiqueta: string;
  fecha?: string;
  dias: number;
  valor: number;
}

export interface VacacionPeriodo {
  desde: string;
  hasta: string;
  titulo: string;
  incluir: boolean;
  meses: LineaMes[];
  totalDias: number;
  totalSueldo: number;
  totalPorcentaje: number;
  diasCorresponde: number;
  diasAdicionales: number;
  diasTomados: number;
  diasAPagar: number;
  valorDia: number;
  valor: number;
  origen: OrigenVacacion;
  diasGanadosOpenbravo?: number;
  valorDiaOpenbravo?: number;
  valorOpenbravo?: number;
  liquidadoEnOpenbravo: boolean;
  diasTotalOpenbravo?: number;
  /** Los días a pagar salen de «No días total» de Openbravo. */
  diasAPagarDeOpenbravo: boolean;
}

export interface LiquidacionResultado {
  entrada: LiquidacionEntrada;
  aniosServicio: number;
  diasUltimoMes: number;
  sueldoUltimoMes: number;
  totalUltimoMes: number;
  ultimoMesAPagar: number;
  decimoTerceroDesde: string;
  decimoTerceroMeses: LineaMes[];
  decimoTerceroBase: number;
  decimoTercero: number;
  decimoCuartoDesde: string;
  decimoTerceroAnteriorDesde?: string;
  decimoTerceroAnteriorHasta?: string;
  decimoTerceroAnteriorMeses: LineaMes[];
  decimoTerceroAnterior: number;
  decimoCuartoAnteriorDesde?: string;
  decimoCuartoAnteriorHasta?: string;
  decimoCuartoAnteriorDias: number;
  decimoCuartoAnterior: number;
  salarioBasico: number;
  salarioBasicoDiario: number;
  decimoCuartoMeses: LineaMes[];
  decimoCuartoDias: number;
  decimoCuarto: number;
  vacaciones: VacacionPeriodo[];
  totalVacaciones: number;
  aniosDesahucio: number;
  desahucio: number;
  mesesDespido: number;
  despidoIntempestivo: number;
  totalIndemnizaciones: number;
  totalIngresosAportables: number;
  decimoTerceroAportables: number;
  baseAporteIess: number;
  totalConceptosIngreso: number;
  totalConceptosEgreso: number;
  fondosReserva: number;
  fondosReservaDesde?: string;
  fondosReservaMeses: FondoReservaMes[];
  totalIngresos: number;
  aporteIess: number;
  totalEgresos: number;
  liquidoRecibir: number;
  montoDespido: number;
  montoRenuncia: number;
  advertencias: string[];
}

export type TipoSalida = 'DESPIDO' | 'RENUNCIA' | 'MUTUO_ACUERDO' | 'OTRO';

export interface LiquidacionGuardada {
  id: number;
  cedula: string;
  nombre: string;
  fechaIngreso: string;
  fechaSalida: string;
  tipoSalida: TipoSalida;
  montoDespido: number;
  montoRenuncia: number;
  montoAPagar: number;
  usuario: string;
  fecha: string;
}

/** INGRESO suma a la liquidación, EGRESO resta. */
export type TipoConcepto = 'INGRESO' | 'EGRESO';

/** Catálogo parametrizable de bonos, ingresos y descuentos. */
export interface ConceptoLiquidacion {
  id: number;
  nombre: string;
  tipo: TipoConcepto;
  descripcion?: string;
  valorSugerido: number;
  /** Solo ingresos: paga aporte IESS y suma ÷12 al 13°. */
  aportable: boolean;
  activo: boolean;
  orden: number;
}

/** Concepto agregado al detalle de una liquidación. */
export interface ConceptoLiquidacionValor {
  conceptoId?: number;
  nombre: string;
  tipo: TipoConcepto;
  valor: number;
  detalle?: string;
  aportable?: boolean;
}
