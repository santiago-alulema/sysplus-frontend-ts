/** Espejo de SysPlus.DTO.TalentoHumanoDtos.CruceNominaDtos */

export const BASE_IESS = 'BASE_IESS';

export type CausaCruce = 'SOLO_ROL' | 'SOLO_CONTABLE' | 'NO_EN_IESS' | 'SOLO_IESS' | 'OTRO_MES' | 'DIFERENCIA' | 'ASIENTO_MANUAL';

export const TEXTO_CAUSA: Record<CausaCruce, string> = {
  SOLO_ROL: 'Solo en el rol',
  SOLO_CONTABLE: 'Solo en contabilidad',
  NO_EN_IESS: 'No consta en el IESS',
  SOLO_IESS: 'Solo en el IESS',
  OTRO_MES: 'Registrado en otro mes',
  DIFERENCIA: 'Diferencia de valor',
  ASIENTO_MANUAL: 'Asiento manual (revisar)'
};

export interface ConceptoCruce {
  id: number;
  codigo: string;
  nombre: string;
  orden: number;
  conceptosRol: string[];
  cuentas: string[];
  baseIess: boolean;
  activo: boolean;
}

export interface OpcionCatalogo {
  codigo: string;
  nombre: string;
}

export interface CatalogosCruce {
  conceptosRol: OpcionCatalogo[];
  cuentas: OpcionCatalogo[];
}

export interface PeriodoIess {
  anio: number;
  mes: number;
  empleados: number;
  sueldo: number;
  usuario?: string;
  cargado?: string;
}

export interface CargaIessResultado {
  periodos: PeriodoIess[];
  filas: number;
  advertencias: string[];
}

export interface ResumenCruce {
  concepto: string;
  mes: number;
  rol: number;
  contable: number;
  contableNomina: number;
  contableLiquidacion: number;
  contableManual: number;
  contableOtro: number;
  manualEsperado: number;
  iess?: number | null;
  difRolContable: number;
  difRolIess?: number | null;
  difContableIess?: number | null;
  empleadosConDiferencia: number;
}

export interface DetalleCruce {
  cedula: string;
  mes: number;
  concepto: string;
  rol: number;
  contable: number;
  manual: number;
  manualEsperado: number;
  iess?: number | null;
  diferencia: number;
  causas: CausaCruce[];
  cuadra: boolean;
}

/** Texto que, si aparece en la descripción de un asiento manual, lo marca como ajuste esperado. */
export interface ReglaManual {
  id: number;
  texto: string;
  activo: boolean;
}

export interface AsientoManual {
  documento: string;
  fecha: string;
  mes: number;
  cedula?: string | null;
  nombre?: string | null;
  cuenta: string;
  cuentaNombre?: string | null;
  concepto: string;
  descripcion?: string | null;
  valor: number;
  esperado: boolean;
  regla?: string | null;
}

export interface EmpleadoCruce {
  cedula: string;
  nombre: string;
  area?: string;
  mesesConDiferencia: number;
  totalDiferencia: number;
}

export interface ResultadoCruce {
  anio: number;
  mesDesde: number;
  mesHasta: number;
  tolerancia: number;
  conceptos: ConceptoCruce[];
  mesesConIess: number[];
  resumen: ResumenCruce[];
  detalle: DetalleCruce[];
  empleados: EmpleadoCruce[];
  asientosManuales: AsientoManual[];
  reglasManual: ReglaManual[];
  advertencias: string[];
}
