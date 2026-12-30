// Modelo normalizado del reporte de buró. Acepta las dos respuestas que guarda sysplus.buro_infojson:
// Equifax (reporteCrediticio / interconnectResponse) y Aval (result.*). El reporte y el resumen
// trabajan solo con este modelo, así el formato del proveedor no se filtra a la pantalla.

/* eslint-disable @typescript-eslint/no-explicit-any */

export interface FilaPolitica { politica: string; valor: string; resultado: string }
export interface FilaDetalle { detalle: string; valor: string }
export interface Sugerencia { detalle: string; monto: number | null; plazo: number | null; cuota: number | null }
export interface PuntoMes { mes: string; fecha: string; valor: number; valor2?: number }
export interface DeudaSistema {
  sistema: string; porVencer: number; noDevenga: number; vencido: number; demanda: number; castigada: number; total: number;
}
export interface DeudaFinanciera {
  corte: string; institucion: string; deudor: string; tipoCredito: string; porVencer: number; vencido: number; cartera: number; saldo: number;
}
export interface DeudaComercial {
  corte: string; institucion: string; deudor: string; porVencer: number; vencido: number; cartera: number; saldo: number; dias: number | null;
}
export interface SujetoAlDia { institucion: string; corte: string; mensaje: string }
export interface SaldoPorVencer { institucion: string; r0a1: number; r1a3: number; r3a6: number; r6a12: number; r12: number }
export interface Composicion { institucion: string; porVencer: number; noDevenga: number; vencido: number; demanda: number; castigada: number }
export interface DeudaHistorica {
  mes: string; fecha: string; porVencer: number; noDevenga: number; vencido: number; demanda: number; castigada: number; saldo: number;
}
export interface CreditoOtorgado {
  institucion: string; tipoCredito: string; deudor: string; estado: string; valor: number | null; concesion: string; vencimiento: string;
}
export interface ResumenVencidos {
  mayorPlazo: string; fechaPlazo: string; mayorValor: number | null; fechaValor: string; endeudamientoPromedio: number | null;
}
export interface OperacionCancelada { institucion: string; numero: string; valorOriginal: number | null; fecha: string; forma: string }
export interface ConsultaEntidad { entidad: string; meses: string[] }

export interface ReporteBuro {
  proveedor: 'Equifax' | 'Aval';
  transaccion: string;
  cliente: { nombre: string; tipoDocumento: string; numeroDocumento: string };
  solicitud: { monto: number | null; plazo: number | null; entrada: number | null };
  decision: string;
  score: { valor: number | null; maximo: number; bandas: { rojo: [number, number]; amarillo: [number, number]; verde: [number, number] } };
  segmentacion: { modelo: string; evaluacion: string };
  capacidadPago: number | null;
  cuotaMensual: number | null;
  politicas: FilaPolitica[];
  ingresosComprometidos: number | null;
  cuotaEstimadaBuro: number | null;
  historialDesde: string;
  resultado: FilaDetalle[];
  sugerencias: Sugerencia[];
  acreedoresComerciales: PuntoMes[];
  endeudamientoComercial: PuntoMes[]; // valor = endeudamiento, valor2 = vencidos
  deudaVencida: {
    operacionesMora: number; saldoMora: number; saldoImpagos: number; totalImpagos: number;
    saldoDemanda: number; totalDemanda: number; saldoCastigada: number; totalCastigada: number; acreedoresFinancieros: number;
  };
  habilitadoCuentasCorrientes: boolean;
  deudaPorSistema: DeudaSistema[];
  detalleFinanciero: DeudaFinanciera[];
  detalleComercial: DeudaComercial[];
  sujetoAlDia: SujetoAlDia[];
  distribucion: { institucion: string; valor: number }[];
  saldosPorVencer: SaldoPorVencer[];
  composicion: Composicion[];
  evolucionDeuda: PuntoMes[]; // valor = total, valor2 = vencidos
  deudaHistorica: DeudaHistorica[]; // más reciente primero
  creditosOtorgados: CreditoOtorgado[];
  resumen24: ResumenVencidos;
  resumen6: ResumenVencidos;
  operacionesCanceladas: OperacionCancelada[];
  consultas: { meses: string[]; porMes: number[]; entidades: ConsultaEntidad[]; total: number };
  mensajes: string[];
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

const arr = (v: any): any[] => (Array.isArray(v) ? v : []);
const primero = (v: any): any => arr(v)[0] ?? {};
const txt = (v: any): string => (v === null || v === undefined ? '' : String(v).trim());

/** Número desde 1234.5, "1234.5", "$ 1,234.50", "15.60 %" → null si no hay número. */
export const num = (v: any): number | null => {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const limpio = String(v).replace(/[$%\s]/g, '').replace(/,/g, '');
  if (limpio === '' || limpio === '-') return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
};
const n0 = (v: any): number => num(v) ?? 0;

/** Fecha ISO yyyy-mm-dd desde "2026-09-30", "2026-09-30 00:00:00.000" o "30/09/2026". */
export const isoFecha = (v: any): string => {
  const s = txt(v);
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(s);
  if (m) return `${m[3]}-${m[2]}-${m[1]}`;
  return '';
};
/** dd/mm/yyyy para mostrar. */
export const fechaCorta = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m || m[1] === '1900') return '';
  return `${m[3]}/${m[2]}/${m[1]}`;
};
export const mesCorto = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})/.exec(iso);
  return m ? `${MESES[Number(m[2]) - 1]} ${m[1]}` : iso;
};
const claveMes = (iso: string) => iso.slice(0, 7);

const titulo = (s: string) => {
  const t = s.replace(/[:\s]+$/, '').trim().toLowerCase();
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Agrupa por mes (yyyy-mm) sumando con la función dada; devuelve en orden cronológico. */
function porMes<T>(filas: T[], fecha: (f: T) => string, suma: (f: T) => [number, number]): PuntoMes[] {
  const mapa = new Map<string, { fecha: string; a: number; b: number }>();
  for (const f of filas) {
    const iso = fecha(f);
    if (!iso) continue;
    const k = claveMes(iso);
    const [a, b] = suma(f);
    const e = mapa.get(k) ?? { fecha: iso, a: 0, b: 0 };
    e.a += a;
    e.b += b;
    mapa.set(k, e);
  }
  return [...mapa.entries()]
    .sort(([x], [y]) => x.localeCompare(y))
    .map(([, e]) => ({ mes: mesCorto(e.fecha), fecha: e.fecha, valor: redondear(e.a), valor2: redondear(e.b) }));
}
const redondear = (n: number) => Math.round(n * 100) / 100;

const ultimos = <T,>(lista: T[], n: number) => lista.slice(Math.max(0, lista.length - n));

/** Resumen de vencidos desde [{indicador, valor, fecha}]. */
function resumenVencidos(filas: any[], k: { ind: string; val: string; fec: string }): ResumenVencidos {
  const buscar = (p: string) => filas.find((f) => txt(f[k.ind]).toLowerCase().startsWith(p)) ?? {};
  const plazo = buscar('mayor plazo');
  const valor = buscar('mayor valor');
  const prom = buscar('endeudamiento');
  const legible = (s: string) =>
    ({ carteracastigada: 'Cartera castigada', demandajudicial: 'Demanda judicial', nodevengaint: 'No devenga intereses' } as Record<string, string>)[
      s.toLowerCase()
    ] ?? s;
  return {
    mayorPlazo: legible(txt(plazo[k.val])),
    fechaPlazo: fechaCorta(isoFecha(plazo[k.fec])),
    mayorValor: num(valor[k.val]),
    fechaValor: fechaCorta(isoFecha(valor[k.fec])),
    endeudamientoPromedio: num(prom[k.val])
  };
}

/** Consultas de los últimos 12 meses desde la tabla [cabecera de meses, filas con "X"]. */
function consultas(filas: any[], nombre: string, prefijo: string): ReporteBuro['consultas'] {
  const cab = filas[0] ?? {};
  const clave = (i: number) => `${prefijo}${i}`;
  const mesesDesc = Array.from({ length: 12 }, (_, i) => txt(cab[clave(i + 1)]));
  const entidades: ConsultaEntidad[] = [];
  const conteo = new Array(12).fill(0);
  for (const f of filas.slice(1)) {
    const meses: string[] = [];
    for (let i = 0; i < 12; i++) {
      if (txt(f[clave(i + 1)]).toUpperCase() === 'X') {
        conteo[i] += 1;
        meses.push(mesesDesc[i]);
      }
    }
    if (meses.length) entidades.push({ entidad: txt(f[nombre]), meses: meses.reverse() });
  }
  return {
    meses: [...mesesDesc].reverse(),
    porMes: [...conteo].reverse(),
    entidades,
    total: conteo.reduce((s, x) => s + x, 0)
  };
}

const bandasPorDefecto = (): ReporteBuro['score']['bandas'] => ({ rojo: [1, 414], amarillo: [415, 868], verde: [869, 999] });

// ---------------------------------------------------------------------------
// Equifax
// ---------------------------------------------------------------------------
function desdeEquifax(j: any): ReporteBuro {
  const rc = j.reporteCrediticio ?? {};
  const ic = j.interconnectResponse ?? {};
  const id = primero(rc.identificacion_consultada);
  const datos = new Map<string, any>(arr(ic.datos_solicitud).map((d: any) => [txt(d.variable).toLowerCase(), d.resultado]));
  const res = new Map<string, any>(arr(ic.resultado).map((d: any) => [txt(d.variable).replace(/[:\s]+$/, '').toUpperCase(), d.resultado]));
  const seg = primero(ic.resultado_segmentacion);
  const hs = primero(rc.historico_score);
  const imp = primero(rc.indicador_impacto_economico);
  const ingresosComprometidos =
    num(imp.ingreso) && num(imp.cuota_financiera) !== null ? Math.round((n0(imp.cuota_financiera) / n0(imp.ingreso)) * 100) : null;
  const resumen = new Map<string, any>(arr(rc.resumen_informe).map((r: any) => [txt(r.tipo).toLowerCase(), r]));
  const ri = (t: string) => resumen.get(t) ?? {};
  const prot = primero(rc.protestos_morosidades);
  const financieroActual = [...arr(rc.detalle_deuda_actual_sb), ...arr(rc.detalle_deuda_actual_seps)];

  const sicomHist = arr(rc.detalle_deuda_historica_sicom);
  const evol = arr(rc.evolucion_deuda_sb_seps_sicom);
  const evolSicom = porMes(
    evol.filter((e: any) => txt(e.opcion).toUpperCase() === 'SICOM'),
    (e: any) => isoFecha(e.fecha_corte),
    (e: any) => [n0(e.total), n0(e.vencidos)]
  );
  // Acreedores comerciales: instituciones SICOM distintas con saldo en cada corte.
  const acreedores = evolSicom.map((p) => {
    const set = new Set(
      sicomHist
        .filter((h: any) => claveMes(isoFecha(h.fecha_corte)) === claveMes(p.fecha) && n0(h.saldo_deuda) > 0)
        .map((h: any) => txt(h.institucion))
    );
    return { mes: p.mes, fecha: p.fecha, valor: set.size };
  });

  const sistemas: DeudaSistema[] = arr(rc.valor_deuda_3_sistemas).map((s: any) => ({
    sistema: txt(s.institucion),
    porVencer: n0(s.por_vencer),
    noDevenga: n0(s.no_devenga_int),
    vencido: n0(s.vencido),
    demanda: n0(s.demanda_judicial),
    castigada: n0(s.cartera_castigada),
    total: n0(s.total)
  }));

  const hist = porMesHistorica(arr(rc.deuda_historica), {
    fecha: 'fecha_corte', porVencer: 'por_vencer', noDevenga: 'no_devenga_int', demanda: 'demanda_judicial', castigada: 'cartera_castigada',
    saldo: 'saldo_deuda', vencidos: ['vencido_0_a_1', 'vencido_1_a_2', 'vencido_2_a_3', 'vencido_3_a_6', 'vencido_6_a_9', 'vencido_9_a_12', 'vencido_12_a_24', 'vencido_24', 'vencido_36']
  });

  const etiquetasResultado: [string, string][] = [
    ['CAPACIDAD DE PAGO', 'Capacidad de pago'],
    ['GASTO FINANCIERO', 'Gasto financiero'],
    ['CUOTA MENSUAL', 'Cuota mensual'],
    ['GASTO HOGAR CONSIDERADO', 'Gasto hogar considerado'],
    ['INCOME PREDICTOR', 'Ingreso estimado (income predictor)'],
    ['MONTO APROBADO', 'Monto aprobado'],
    ['NIVEL INGRESOS', 'Nivel de ingresos'],
    ['TASA', 'Tasa'],
    ['MENSAJE INGRESOS', 'Mensaje ingresos'],
    ['MENSAJE SUGERENCIAS', 'Mensaje sugerencias']
  ];
  const resultado: FilaDetalle[] = etiquetasResultado
    .filter(([k]) => res.has(k))
    .map(([k, e]) => ({ detalle: e, valor: txt(res.get(k)) }));
  if (ingresosComprometidos !== null) resultado.push({ detalle: 'Ingresos comprometidos', valor: `${ingresosComprometidos} %` });

  return {
    proveedor: 'Equifax',
    transaccion: txt(j.transactionId),
    cliente: { nombre: txt(id.nombre), tipoDocumento: tipoDoc(id.tipo_documento), numeroDocumento: txt(id.numero_documento) },
    solicitud: { monto: num(datos.get('monto')), plazo: num(datos.get('plazo')), entrada: num(datos.get('entrada')) },
    decision: txt(seg.segmentacion_cliente),
    score: {
      valor: num(primero(rc.score).score) ?? num(hs.score),
      maximo: num(hs.g_max) ?? 999,
      bandas: hs.r_max
        ? { rojo: [n0(hs.r_min), n0(hs.r_max)], amarillo: [n0(hs.y_min), n0(hs.y_max)], verde: [n0(hs.g_min), n0(hs.g_max)] }
        : bandasPorDefecto()
    },
    segmentacion: { modelo: txt(seg.modelo_utilizado), evaluacion: txt(seg.resultado_evaluacion) },
    capacidadPago: num(res.get('CAPACIDAD DE PAGO')),
    cuotaMensual: num(res.get('CUOTA MENSUAL')),
    politicas: arr(ic.resultado_politicas).map((p: any) => ({ politica: txt(p.politica), valor: txt(p.valor), resultado: txt(p.decision) })),
    ingresosComprometidos,
    cuotaEstimadaBuro: num(primero(rc.cuota_estimada_mensual).pago),
    historialDesde: fechaCorta(isoFecha(primero(rc.mantiene_historial_crediticio).primera_fecha)),
    resultado,
    sugerencias: arr(ic.sugerencias).map((s: any) => ({ detalle: txt(s.detalle), monto: num(s.monto), plazo: num(s.plazo), cuota: num(s.cuota) })),
    acreedoresComerciales: ultimos(acreedores, 24),
    endeudamientoComercial: ultimos(evolSicom, 24),
    deudaVencida: {
      operacionesMora: n0(prot.total_numero_operaciones),
      saldoMora: n0(prot.monto_total_morosidades),
      saldoImpagos: n0(ri('opeimpagos').monto_total_ope_impagos),
      totalImpagos: n0(ri('opeimpagos').num_total_ope_impagos),
      saldoDemanda: n0(ri('demandajudicial').monto_total_ope_impagos),
      totalDemanda: n0(ri('demandajudicial').num_total_ope_impagos),
      saldoCastigada: n0(ri('carteracastigada').monto_total_ope_impagos),
      totalCastigada: n0(ri('carteracastigada').num_total_ope_impagos),
      acreedoresFinancieros: new Set(financieroActual.map((d: any) => txt(d.institucion))).size
    },
    habilitadoCuentasCorrientes: arr(rc.personas_inhabilitadas).length === 0,
    deudaPorSistema: sistemas.some((s) => s.total > 0) ? sistemas.filter((s) => s.total > 0) : sistemas,
    detalleFinanciero: financieroActual.map((d: any) => ({
      corte: fechaCorta(isoFecha(d.fecha_corte)),
      institucion: txt(d.institucion),
      deudor: titulo(txt(d.tipo_riesgo)),
      tipoCredito: txt(d.tipo_credito),
      porVencer: n0(d.total_vencer),
      vencido: n0(d.total_vencido),
      cartera: n0(d.cart_cast),
      saldo: n0(d.saldo_deuda)
    })),
    detalleComercial: arr(rc.detalle_deuda_actual_sicom).map((d: any) => ({
      corte: fechaCorta(isoFecha(d.fecha_corte)),
      institucion: txt(d.institucion),
      deudor: titulo(txt(d.tipo_riesgo)),
      porVencer: n0(d.total_vencer),
      vencido: n0(d.total_vencido),
      cartera: n0(d.cart_cast),
      saldo: n0(d.saldo_deuda),
      dias: num(d.dias_morosidad)
    })),
    sujetoAlDia: arr(rc.sujeto_al_dia).map((s: any) => ({
      institucion: txt(s.institucion),
      corte: fechaCorta(isoFecha(s.fecha_corte)),
      mensaje: txt(s.mensaje)
    })),
    distribucion: arr(rc.distribucion_endeudamiento)
      .map((d: any) => ({ institucion: txt(d.institucion), valor: n0(d.saldo_deuda) }))
      .filter((d) => d.valor > 0),
    saldosPorVencer: arr(rc.saldos_por_vencer).map((s: any) => ({
      institucion: txt(s.institucion),
      r0a1: n0(s.por_vencer_0_a_1),
      r1a3: n0(s.por_vencer_1_a_3),
      r3a6: n0(s.por_vencer_3_a_6),
      r6a12: n0(s.por_vencer_6_a_12),
      r12: n0(s.por_vencer_12)
    })),
    composicion: arr(rc.estructura_vencimiento).map((e: any) => ({
      institucion: txt(e.institucion),
      porVencer: n0(e.por_vencer),
      noDevenga: n0(e.no_devenga_int),
      vencido: n0(e.vencido),
      demanda: n0(e.demanda_judicial),
      castigada: n0(e.cartera_castigada)
    })),
    evolucionDeuda: ultimos(
      porMes(evol, (e: any) => isoFecha(e.fecha_corte), (e: any) => [n0(e.total), n0(e.vencidos)]),
      24
    ),
    deudaHistorica: hist,
    creditosOtorgados: arr(rc.creditos_otorgados).map((c: any) => ({
      institucion: txt(c.institucion),
      tipoCredito: txt(c.tipo_credito),
      deudor: n0(c.titular) > 0 ? 'Titular' : n0(c.codeudor) > 0 ? 'Codeudor' : n0(c.garante) > 0 ? 'Garante' : '',
      estado: titulo(txt(c.estado_operacion)),
      valor: num(c.valor_operacion),
      concesion: fechaCorta(isoFecha(c.fecha_concesion)),
      vencimiento: fechaCorta(isoFecha(c.fecha_vencimiento))
    })),
    resumen24: resumenVencidos(arr(rc.identificador_perfil_riesgo_directo), { ind: 'indicador', val: 'valor', fec: 'fecha' }),
    resumen6: resumenVencidos(arr(rc.identificador_perfil_riesgo_directo_6_meses), { ind: 'indicador', val: 'valor', fec: 'fecha' }),
    operacionesCanceladas: arr(rc.operaciones_canceladas).map((o: any) => ({
      institucion: txt(o.institucion),
      numero: txt(o.numero_operacion),
      valorOriginal: num(o.valor_original ?? o.valor_operacion),
      fecha: fechaCorta(isoFecha(o.fecha_cancelacion ?? o.fecha_corte)),
      forma: txt(o.forma_cancelacion ?? o.forma)
    })),
    consultas: consultas(arr(rc.entidades_consultados), 'nombre_cliente', 'mes'),
    mensajes: [txt(res.get('MENSAJE SUGERENCIAS'))].filter(Boolean)
  };
}

/** Deuda histórica por mes (suma de los sistemas) — más reciente primero. */
function porMesHistorica(
  filas: any[],
  k: { fecha: string; porVencer: string; noDevenga: string; demanda: string; castigada: string; saldo: string; vencidos: string[] }
): DeudaHistorica[] {
  const mapa = new Map<string, DeudaHistorica>();
  for (const f of filas) {
    const iso = isoFecha(f[k.fecha]);
    if (!iso) continue;
    const c = claveMes(iso);
    const e = mapa.get(c) ?? { mes: mesCorto(iso), fecha: iso, porVencer: 0, noDevenga: 0, vencido: 0, demanda: 0, castigada: 0, saldo: 0 };
    e.porVencer += n0(f[k.porVencer]);
    e.noDevenga += n0(f[k.noDevenga]);
    e.vencido += k.vencidos.reduce((s, v) => s + n0(f[v]), 0);
    e.demanda += n0(f[k.demanda]);
    e.castigada += n0(f[k.castigada]);
    e.saldo += n0(f[k.saldo]);
    mapa.set(c, e);
  }
  return [...mapa.values()]
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, 24)
    .map((e) => ({
      ...e,
      porVencer: redondear(e.porVencer),
      noDevenga: redondear(e.noDevenga),
      vencido: redondear(e.vencido),
      demanda: redondear(e.demanda),
      castigada: redondear(e.castigada),
      saldo: redondear(e.saldo)
    }));
}

const tipoDoc = (t: any) => ({ C: 'Cédula', R: 'RUC', P: 'Pasaporte' } as Record<string, string>)[txt(t).toUpperCase()] ?? txt(t);

// ---------------------------------------------------------------------------
// Aval
// ---------------------------------------------------------------------------
function desdeAval(j: any): ReporteBuro {
  const r = j.result ?? {};
  const id = primero(r.IdentificacionConsultada);
  const seg = primero(r.ResultadoSegmentacion);
  const cuota = primero(r.CuotaEstimadaMensual);
  const comprometido = /(\d+(?:[.,]\d+)?)\s*%/.exec(txt(primero(r.MensajeValorComprometido).Mensaje));
  const ingresosComprometidos = comprometido ? Math.round(Number(comprometido[1].replace(',', '.'))) : null;
  const sicom = arr(r.Deuda_reportada_por_INFOCOM_excluyendo_IESS);
  const sicomHist = arr(r.EvolucionHistoricaDistEndeudamientoSICOM);
  const sb = arr(r.WSODeudaReportadaPorSBS);
  const politicas = arr(r.ResultadoPoliticas);
  const habil = politicas.find((p: any) => txt(p.Politica).toLowerCase() === 'habilitado');

  const endeudamiento = porMes(
    sicomHist,
    (h: any) => isoFecha(h.FechaCorte),
    (h: any) => [
      n0(h.VAL_X_VENCER) + n0(h.VAL_VENCIDO) + n0(h.VAL_NDI) + n0(h.VAL_DEM_JUDICIAL) + n0(h.VAL_CART_CASTIGADA),
      n0(h.VAL_VENCIDO)
    ]
  );
  const acreedores = porMes(sicomHist, (h: any) => isoFecha(h.FechaCorte), () => [1, 0]).map((p) => ({ mes: p.mes, fecha: p.fecha, valor: p.valor }));

  const resultado: FilaDetalle[] = [
    { detalle: 'Capacidad de pago', valor: moneda(num(seg.CapacidadPago)) },
    { detalle: 'Gasto financiero', valor: moneda(num(seg.GastoFinanciero)) },
    { detalle: 'Cuota mensual', valor: moneda(num(seg.CuotaMensual)) },
    { detalle: 'Gasto hogar considerado', valor: moneda(num(seg.GastoHogar)) },
    { detalle: 'Monto aprobado', valor: moneda(num(seg.MontoAprobado)) },
    { detalle: 'Monto sugerido', valor: moneda(num(seg.MontoSugerido)) },
    { detalle: 'Nivel de ingresos', valor: txt(seg.RangodeIngreso) },
    { detalle: 'Tasa', valor: num(seg.Tasa) !== null ? `${(n0(seg.Tasa) * 100).toFixed(2)} %` : '' },
    { detalle: 'Mensaje ingresos', valor: txt(seg.IngresoValidado).toUpperCase() === 'SI' ? 'Ingreso validado' : 'Ingreso no validado' }
  ];
  if (ingresosComprometidos !== null) resultado.push({ detalle: 'Ingresos comprometidos', valor: `${ingresosComprometidos} %` });

  return {
    proveedor: 'Aval',
    transaccion: txt(j.transactionNumber),
    cliente: { nombre: txt(id.NombreSujeto), tipoDocumento: tipoDoc(id.TipoDocumentoDobleInfo), numeroDocumento: txt(id.NumeroDocumentoDobleInfo) },
    solicitud: { monto: num(seg.ValorFinanciar), plazo: num(seg.Plazo), entrada: num(seg.ValorEntrada) },
    decision: txt(seg.SegmentacionCliente),
    score: { valor: num(seg.ScoreDeudor), maximo: 999, bandas: bandasPorDefecto() },
    segmentacion: { modelo: txt(seg.ModeloUtilizado), evaluacion: txt(seg.ResultadoEvaluacion) },
    capacidadPago: num(seg.CapacidadPago),
    cuotaMensual: num(seg.CuotaMensual),
    politicas: politicas.map((p: any) => ({ politica: txt(p.Politica), valor: formatoValor(p.Valor), resultado: txt(p.Resultado) })),
    ingresosComprometidos,
    cuotaEstimadaBuro: num(cuota.Pago),
    historialDesde: fechaCorta(isoFecha(primero(r.MantieneHistorialCrediticioDesde).PrimeraFecha)),
    resultado,
    sugerencias: arr(r.OfertaSugerida).map((s: any) => ({
      detalle: txt(s.Detalle ?? s.Descripcion),
      monto: num(s.Monto),
      plazo: num(s.Plazo),
      cuota: num(s.Cuota)
    })),
    acreedoresComerciales: ultimos(acreedores, 24),
    endeudamientoComercial: ultimos(endeudamiento, 24),
    deudaVencida: {
      operacionesMora: sb.filter((d: any) => n0(d.TotalVencido) > 0).length,
      saldoMora: sb.reduce((s: number, d: any) => s + n0(d.TotalVencido), 0),
      saldoImpagos: n0(cuota.TotalVencido),
      totalImpagos: sicom.filter((d: any) => n0(d.Vencido) > 0).length,
      saldoDemanda: n0(cuota.TotalDemanda),
      totalDemanda: sicom.filter((d: any) => n0(d.DemandaJudicial) > 0).length,
      saldoCastigada: n0(cuota.TotalCartera),
      totalCastigada: sicom.filter((d: any) => n0(d.CarteraCastigada) > 0).length,
      acreedoresFinancieros: new Set(sb.map((d: any) => txt(d.Institucion))).size
    },
    habilitadoCuentasCorrientes: habil ? n0(habil.Valor) === 0 : true,
    deudaPorSistema: arr(r.ValorDeudaTotalEnLos3SegmentosSinIess).map((s: any) => ({
      sistema: txt(s.Titulo),
      porVencer: n0(s.PorVencer),
      noDevenga: n0(s.NoDevengaInt),
      vencido: n0(s.Vencido),
      demanda: n0(s.DemandaJudicial),
      castigada: n0(s.CarteraCastigada),
      total: n0(s.Total)
    })),
    detalleFinanciero: sb.map((d: any) => ({
      corte: fechaCorta(isoFecha(d.FechaCorte)),
      institucion: txt(d.Institucion),
      deudor: txt(d.TipoDeudor),
      tipoCredito: txt(d.TipoCredito),
      porVencer: n0(d.TotalVencer),
      vencido: n0(d.TotalVencido),
      cartera: n0(d.CarteraCastigada),
      saldo: n0(d.SaldoDeuda)
    })),
    detalleComercial: sicom.map((d: any) => ({
      corte: fechaCorta(isoFecha(d.FechaCorte)),
      institucion: txt(d.Institucion),
      deudor: txt(d.TipoDeudor),
      porVencer: n0(d.PorVencer),
      vencido: n0(d.Vencido),
      cartera: n0(d.CarteraCastigada),
      saldo: n0(d.Total),
      dias: num(d.DiasVencido)
    })),
    sujetoAlDia: arr(r.SujetoAlDiaInfocom).map((s: any) => ({
      institucion: txt(s.Institucion),
      corte: fechaCorta(isoFecha(s.FechaCorte)),
      mensaje: txt(s.Mensaje)
    })),
    distribucion: arr(r.RecursivoDetalleDistribucionEndeudamiento)
      .map((d: any) => ({ institucion: txt(d.Institucion), valor: n0(d.SaldoDeuda) }))
      .filter((d) => d.valor > 0),
    saldosPorVencer: arr(r.AnalisisSaldosPorVencerSistemaFinanciero).map((s: any) => ({
      institucion: txt(s.Institucion),
      r0a1: n0(s.PorVencer0a1),
      r1a3: n0(s.PorVencer1a3),
      r3a6: n0(s.PorVencer3a6),
      r6a12: n0(s.PorVencer6a12),
      r12: n0(s.PorVencer12)
    })),
    composicion: arr(r.RecursivoComposicionEstructuraVencimiento).map((e: any) => ({
      institucion: txt(e.Institucion),
      porVencer: n0(e.PorVencer),
      noDevenga: n0(e.NoDevengaInt),
      vencido: n0(e.Vencido),
      demanda: n0(e.DemandaJudicial),
      castigada: n0(e.CarteraCastigada)
    })),
    evolucionDeuda: ultimos(
      porMes(arr(r.WSOGraficarEvolucionDeuda), (e: any) => isoFecha(e.FechaCorte), (e: any) => [n0(e.Total), n0(e.Vencidos)]),
      24
    ),
    deudaHistorica: porMesHistorica(arr(r.RecursivoDeudaHistorica), {
      fecha: 'FechaCorte', porVencer: 'PorVencer', noDevenga: 'NoDevengaInt', demanda: 'DemandaJudicial', castigada: 'CarteraCastigada',
      saldo: 'SaldoDeuda', vencidos: ['Vencido0a1', 'Vencido1a2', 'Vencido2a3', 'Vencido3a6', 'Vencido6a9', 'Vencido9a12', 'Vencido12a24', 'Vencido24', 'Vencido36']
    }),
    creditosOtorgados: arr(r.CreditosOtorgados12UltimosMeses).map((c: any) => ({
      institucion: txt(c.Institucion),
      tipoCredito: txt(c.TipoCredito),
      deudor: txt(c.TipoDeudor ?? 'Titular'),
      estado: txt(c.EstadoOperacion ?? c.Estado),
      valor: num(c.ValorOperacion ?? c.Valor),
      concesion: fechaCorta(isoFecha(c.FechaConcesion)),
      vencimiento: fechaCorta(isoFecha(c.FechaVencimiento))
    })),
    resumen24: resumenVencidos(arr(r.IdentificadorPerfilRiesgoDirectoDesde2005), { ind: 'Indicador', val: 'Valor', fec: 'Fecha' }),
    resumen6: resumenVencidos(arr(r.IndicadorRiesgoDirecto6Meses), { ind: 'Indicador', val: 'Valor', fec: 'Fecha' }),
    operacionesCanceladas: arr(r.Ultimas10OperacionesCanceladas).map((o: any) => ({
      institucion: txt(o.Institucion),
      numero: txt(o.NumeroOperacion),
      valorOriginal: num(o.ValorOriginal),
      fecha: fechaCorta(isoFecha(o.FechaCancelacion)),
      forma: txt(o.FormaCancelacion)
    })),
    consultas: consultas(arr(r.EntidadesQueHanConsultado), 'NombreCliente', 'Mes'),
    mensajes: [txt(primero(r.MensajeCliente).Mensaje), txt(primero(r.MensajeNiveldeAprobacionFinal).Mensaje)].filter(Boolean)
  };
}

const moneda = (n: number | null) =>
  n === null ? '' : `$ ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatoValor = (v: any) => {
  const n = num(v);
  return n === null ? txt(v) : n.toLocaleString('en-US', { maximumFractionDigits: 2 });
};

// ---------------------------------------------------------------------------
/** Convierte el JSON guardado en sysplus.buro_infojson (texto u objeto) al modelo del reporte. */
export function parsearBuro(json: string | object): ReporteBuro {
  const j: any = typeof json === 'string' ? JSON.parse(json) : json;
  if (j?.reporteCrediticio || j?.interconnectResponse) return desdeEquifax(j);
  if (j?.result) return desdeAval(j);
  if (j?.mensajeError || j?.CodigoError) throw new Error(`El buró respondió con error: ${j.mensajeError ?? j.CodigoError}`);
  throw new Error('Formato de respuesta del buró no reconocido.');
}
