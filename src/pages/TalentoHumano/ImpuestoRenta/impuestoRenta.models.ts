/** Espejo de SysPlus.DTO.TalentoHumanoDtos.ImpuestoRentaDtos */

export interface TramoImpuestoRenta {
  fraccionBasica: number;
  /** null = "en adelante" */
  excesoHasta: number | null;
  impuestoFraccion: number;
  porcentaje: number;
}

export interface ParametrosImpuestoRenta {
  anio: number;
  canastaFamiliarBasica: number;
  porcentajeRebaja: number;
  porcentajeAporteIess: number;
  resolucion?: string;
  tabla: TramoImpuestoRenta[];
  /** clave = número de cargas (5 = cinco o más) */
  canastasPorCargas: Record<string, number>;
  usuario?: string;
  actualizado?: string;
}

export interface AnioImpuestoRenta {
  anio: number;
  tramos: number;
  canastaFamiliarBasica: number;
  resolucion?: string;
}

export interface EmpleadoIRIn {
  cedula: string;
  nombre: string;
  cargo?: string;
  agencia?: string;
  fechaIngreso?: string;
  ingresosAcumulados: number;
  aporteIessAcumulado: number;
  retenidoAcumulado: number;
  mesesConRol: number;
  sueldoProyectado: number;
  variablesPromedio: number;
  cargas: number;
  gastosPersonales: number;
  tieneFormulario: boolean;
  ingresosOtrosEmpleadores: number;
}

export interface EntradaIR {
  anio: number;
  mes: number;
  proyectarVariables: boolean;
  /** Cierre anual: 12 roles reales, sin proyección. */
  cierreAnual?: boolean;
  empleados: EmpleadoIRIn[];
  observacion?: string;
}

export interface EmpleadoIR {
  datos: EmpleadoIRIn;
  mesesRestantes: number;
  ingresosProyectados: number;
  totalIngresos: number;
  aporteIessProyectado: number;
  totalAporteIess: number;
  baseImponible: number;
  tramoFraccionBasica: number;
  tramoPorcentaje: number;
  impuestoCausado: number;
  numeroCanastas: number;
  limiteGastos: number;
  gastosConsiderados: number;
  rebaja: number;
  impuestoAPagar: number;
  saldo: number;
  retencionMensual: number;
  debeDescontar: boolean;
  retenidoEnExceso: number;
  observaciones: string[];
}

export interface ResultadoIR {
  entrada: EntradaIR;
  parametros: ParametrosImpuestoRenta;
  empleados: EmpleadoIR[];
  totalEmpleados: number;
  aDescontar: number;
  sinFormulario: number;
  totalRetencionMensual: number;
  totalImpuestoAnual: number;
  cedulasNoEncontradas: string[];
  advertencias: string[];
}

export interface CalculoIRGuardado {
  id: number;
  anio: number;
  mes: number;
  empleados: number;
  aDescontar: number;
  retencionMensual: number;
  impuestoAnual: number;
  observacion?: string;
  usuario: string;
  fecha: string;
}
