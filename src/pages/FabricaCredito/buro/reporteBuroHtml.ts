// Reporte de buró en HTML listo para imprimir a PDF (A4), con el mismo diseño del reporte de referencia.
import type { ReporteBuro } from './buroModelo';
import { ALA, COLOR, barras, barrasApiladas, leyenda, lineas, pastel, velocimetro } from './graficosBuro';

const esc = (s: string | number | null | undefined) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const dinero = (n: number | null | undefined) =>
  n === null || n === undefined ? '—' : `$ ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const SIN_INFO = (columnas: number) => `<tr><td colspan="${columnas}" class="vacio">Sin información disponible</td></tr>`;

const colorResultado = (r: string) => {
  const t = r.toUpperCase();
  if (/RECHAZ|NEGAD|NO APROB/.test(t)) return 'r-rojo';
  if (/EVALUAR|REVIS|ANALIZ|CONDICION/.test(t)) return 'r-amarillo';
  if (/^A+$|APROB|AAA|AA\b|\bA\b|CUMPLE|OK/.test(t)) return 'r-verde';
  return 'r-amarillo';
};

const seccion = (titulo: string, cuerpo: string, clase = '') =>
  `<section class="sec ${clase}"><h2>${esc(titulo)}</h2>${cuerpo}</section>`;

function tabla(cabeceras: { t: string; a?: 'l' | 'r' | 'c' }[], filas: (string | number)[][], vacio = true): string {
  const th = cabeceras.map((c) => `<th class="${c.a ?? 'l'}">${esc(c.t)}</th>`).join('');
  const body = filas.length
    ? filas.map((f) => `<tr>${f.map((v, i) => `<td class="${cabeceras[i]?.a ?? 'l'}">${v}</td>`).join('')}</tr>`).join('')
    : vacio
      ? SIN_INFO(cabeceras.length)
      : '';
  return `<table class="t"><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table>`;
}

export interface OpcionesReporte {
  /** Fecha y hora de la consulta (texto ya formateado, ej. 16/11/2026 10:13). */
  fechaConsulta: string;
  /** Datos de la operación cuando el buró no los trae. */
  monto?: number | null;
  plazo?: number | null;
  entrada?: number | null;
  /** Rol de la persona en la operación (Codeudor / Cónyuge del deudor ...) y número de operación. */
  contexto?: string;
}

export function reporteBuroHtml(m: ReporteBuro, o: OpcionesReporte): string {
  const monto = m.solicitud.monto ?? o.monto ?? null;
  const plazo = m.solicitud.plazo ?? o.plazo ?? null;
  const entrada = m.solicitud.entrada ?? o.entrada ?? null;
  const pie = `Reporte generado por UnnoParts | ${o.fechaConsulta} | TransactionId: ${m.transaccion}`;

  // ---------------- Página 1 ----------------
  const cabecera = `
  <header class="cab">
    <div class="ala-cab">${ALA}</div>
    <div class="cab-izq">
      <div class="et">CLIENTE</div>
      <div class="nombre">${esc(m.cliente.nombre)}</div>
      <div class="doc"><span>Documento: ${esc(m.cliente.tipoDocumento)}</span><span>Número de documento: ${esc(m.cliente.numeroDocumento)}</span></div>
      ${o.contexto ? `<div class="doc">${esc(o.contexto)}</div>` : ''}
    </div>
    <div class="cab-der">
      <div class="kpis">
        <div><div class="et">MONTO</div><div class="v">${dinero(monto)}</div></div>
        <div><div class="et">PLAZO</div><div class="v">${plazo === null ? '—' : `${plazo} meses`}</div></div>
        <div><div class="et">ENTRADA</div><div class="v">${dinero(entrada)}</div></div>
      </div>
      <div class="tx">Consulta: ${esc(o.fechaConsulta)} &nbsp;·&nbsp; Tx: ${esc(m.transaccion)}</div>
    </div>
  </header>`;

  const b = m.score.bandas;
  const score = seccion(
    'Score del deudor',
    `<div class="score">
      <div class="score-g">${velocimetro({
        valor: m.score.valor,
        min: b.rojo[0],
        max: m.score.maximo,
        bandas: [
          { desde: b.rojo[0], hasta: b.amarillo[0], color: COLOR.rojo, etiqueta: String(b.rojo[0]) },
          { desde: b.amarillo[0], hasta: b.verde[0], color: COLOR.amarillo },
          { desde: b.verde[0], hasta: m.score.maximo, color: COLOR.verde }
        ]
      })}</div>
      <div class="score-d"><div class="decision">${esc(m.decision || '—')}</div><div class="et-g">SEGMENTACIÓN</div></div>
    </div>
    <div class="score-v">${m.score.valor ?? '—'} de ${m.score.maximo}</div>
    <div class="nota">${esc(m.segmentacion.modelo)}${m.segmentacion.evaluacion !== '' ? ` &nbsp;·&nbsp; Evaluación: ${esc(m.segmentacion.evaluacion)}` : ''}</div>`,
    'col'
  );
  const capacidad = seccion(
    'Capacidad de pago',
    `<div class="capacidad"><div class="cap-v">${dinero(m.capacidadPago)}</div>
      <div class="cuota-v">${dinero(m.cuotaMensual)}</div><div class="et-g">CUOTA MENSUAL</div></div>`,
    'col'
  );

  const politicas = seccion(
    'Resultado de políticas',
    tabla(
      [{ t: 'Política' }, { t: 'Valor', a: 'c' }, { t: 'Resultado', a: 'c' }],
      m.politicas.map((p) => [esc(p.politica), esc(p.valor), `<span class="${colorResultado(p.resultado)}">${esc(p.resultado)}</span>`])
    ).replace(/<td class="c"><span class="(r-\w+)">/g, '<td class="c $1"><span>'),
    'politicas'
  );

  const ic = m.ingresosComprometidos;
  const indicadores = seccion(
    'Indicadores clave',
    `<div class="ind-g">${velocimetro({
      valor: ic,
      min: 0,
      max: 100,
      aguja: ic !== null && ic <= 100,
      bandas: [
        { desde: 0, hasta: 40, color: COLOR.verde },
        { desde: 40, hasta: 70, color: COLOR.amarillo },
        { desde: 70, hasta: 100, color: COLOR.rojo }
      ]
    })}</div>
    <div class="ind-v">${ic === null ? '—' : `${ic} %`}</div>
    <div class="et-g c">INGRESOS COMPROMETIDOS</div>
    <div class="nota c">Cuota estimada mensual (buró): ${dinero(m.cuotaEstimadaBuro)}</div>
    <div class="nota c">Historial crediticio desde: ${esc(m.historialDesde || '—')}</div>`,
    'col'
  );
  const resultado = seccion(
    'Resultado',
    tabla([{ t: 'Detalle' }, { t: 'Valor', a: 'r' }], m.resultado.map((r) => [esc(r.detalle), esc(r.valor)])),
    'col'
  );
  const sugerencias = seccion(
    'Sugerencias',
    tabla(
      [{ t: 'Detalle' }, { t: 'Monto (USD)', a: 'r' }, { t: 'Plazo', a: 'c' }, { t: 'Cuota', a: 'r' }],
      m.sugerencias.map((s) => [esc(s.detalle), dinero(s.monto), s.plazo === null ? '' : `${s.plazo} meses`, dinero(s.cuota)])
    )
  );

  // ---------------- Página 2 ----------------
  const acreedores = seccion(
    'Acreedores comerciales',
    barras({ etiquetas: m.acreedoresComerciales.map((a) => a.mes), valores: m.acreedoresComerciales.map((a) => a.valor), color: COLOR.gris, alto: 215 }),
    'col'
  );
  const histComercial = seccion(
    'Histórico endeudamiento comercial',
    lineas({
      etiquetas: m.endeudamientoComercial.map((a) => a.mes),
      ancho: 420,
      alto: 215,
      series: [
        { nombre: 'Endeudamiento', color: COLOR.negro, valores: m.endeudamientoComercial.map((a) => a.valor), marca: 'cuadro' },
        { nombre: 'Vencidos', color: COLOR.turquesa, valores: m.endeudamientoComercial.map((a) => a.valor2 ?? 0), marca: 'circulo' }
      ]
    }) +
      leyenda([
        { nombre: 'Endeudamiento', color: COLOR.negro, tipo: 'linea-cuadro' },
        { nombre: 'Vencidos', color: COLOR.turquesa, tipo: 'linea-circulo' }
      ]),
    'col'
  );

  const dv = m.deudaVencida;
  const caja = (t: string, v: string) => `<div class="caja"><span>${esc(t)}</span><b>${v}</b></div>`;
  const deudaVencida = seccion(
    'Deuda vencida actual (SB - SEPS - SICOM)',
    `<div class="cajas3">${caja('Morosidad', 'Corte actual')}${caja('Operaciones en mora', String(dv.operacionesMora))}${caja('Saldo total en mora', dinero(dv.saldoMora))}</div>
     <div class="cajas2">
       ${caja('Saldo total operaciones impagos', dinero(dv.saldoImpagos))}${caja('Total operaciones impagos', String(dv.totalImpagos))}
       ${caja('Saldo total operaciones demanda judicial', dinero(dv.saldoDemanda))}${caja('Total operaciones demanda judicial', String(dv.totalDemanda))}
       ${caja('Saldo total operaciones cartera castigada', dinero(dv.saldoCastigada))}${caja('Total operaciones cartera castigada', String(dv.totalCastigada))}
     </div>
     <div class="nota">Acreedores financieros actuales (SB + SEPS): ${dv.acreedoresFinancieros}</div>`
  );
  const cuentas = seccion(
    'Manejo de cuentas corrientes',
    `<p class="centro">${
      m.habilitadoCuentasCorrientes
        ? 'Es persona habilitada para manejo de cuentas corrientes de acuerdo a normativa emitida por SB.'
        : 'Registra inhabilitación para el manejo de cuentas corrientes según la SB.'
    }</p>`
  );
  const seriesDeuda = [
    { nombre: 'Por vencer', color: COLOR.turquesa, k: 'porVencer' as const },
    { nombre: 'No dev. intereses', color: COLOR.turquesaClaro, k: 'noDevenga' as const },
    { nombre: 'Vencido', color: COLOR.negro, k: 'vencido' as const },
    { nombre: 'Demanda judicial', color: COLOR.grisAzul, k: 'demanda' as const },
    { nombre: 'Cartera castigada', color: COLOR.amarillo, k: 'castigada' as const }
  ];
  const porSistema = seccion(
    'Deuda actual por sistema',
    tabla(
      [
        { t: 'Sistema' }, { t: 'Por vencer', a: 'r' }, { t: 'No dev. int.', a: 'r' }, { t: 'Vencido', a: 'r' },
        { t: 'Dem. judicial', a: 'r' }, { t: 'Cart. castigada', a: 'r' }, { t: 'Total', a: 'r' }
      ],
      m.deudaPorSistema.map((d) => [esc(d.sistema), dinero(d.porVencer), dinero(d.noDevenga), dinero(d.vencido), dinero(d.demanda), dinero(d.castigada), dinero(d.total)])
    ) +
      (m.deudaPorSistema.some((d) => d.total > 0)
        ? barrasApiladas({
            categorias: m.deudaPorSistema.map((d) => d.sistema),
            series: seriesDeuda.map((s) => ({ nombre: s.nombre, color: s.color, valores: m.deudaPorSistema.map((d) => d[s.k]) }))
          }) + leyenda(seriesDeuda.map((s) => ({ nombre: s.nombre, color: s.color })))
        : '')
  );
  const financiero = seccion(
    'Detalle de deuda – sistema financiero',
    tabla(
      [
        { t: 'Corte', a: 'c' }, { t: 'Institución' }, { t: 'Deudor', a: 'c' }, { t: 'Tipo crédito' }, { t: 'Por vencer', a: 'r' },
        { t: 'Vencido', a: 'r' }, { t: 'Cart.', a: 'r' }, { t: 'Saldo', a: 'r' }
      ],
      m.detalleFinanciero.map((d) => [d.corte, esc(d.institucion), esc(d.deudor), esc(d.tipoCredito), dinero(d.porVencer), dinero(d.vencido), dinero(d.cartera), dinero(d.saldo)])
    )
  );

  // ---------------- Página 3 ----------------
  const comercial = seccion(
    'Detalle de deuda – sistema comercial',
    tabla(
      [
        { t: 'Corte', a: 'c' }, { t: 'Institución' }, { t: 'Deudor', a: 'c' }, { t: 'Por vencer', a: 'r' }, { t: 'Vencido', a: 'r' },
        { t: 'Cart.', a: 'r' }, { t: 'Saldo', a: 'r' }, { t: 'Días venc.', a: 'c' }
      ],
      m.detalleComercial.map((d) => [d.corte, esc(d.institucion), esc(d.deudor), dinero(d.porVencer), dinero(d.vencido), dinero(d.cartera), dinero(d.saldo), d.dias ?? ''])
    )
  );
  const sujeto = seccion(
    'Sujeto al día – SICOM',
    tabla([{ t: 'Institución' }, { t: 'Fecha de corte', a: 'c' }, { t: 'Mensaje' }], m.sujetoAlDia.map((s) => [esc(s.institucion), s.corte, esc(s.mensaje)]))
  );
  const pie1 = pastel(m.distribucion.map((d) => ({ nombre: d.institucion, valor: d.valor })));
  const distribucion = seccion(
    'Distribución por institución',
    m.distribucion.length
      ? pie1.svg + leyenda(m.distribucion.map((d, i) => ({ nombre: d.institucion, color: pie1.colores[i] })))
      : '<p class="vacio">Sin información disponible</p>',
    'col'
  );
  const rangos = [
    { nombre: '0-1 mes', color: COLOR.gris, k: 'r0a1' as const },
    { nombre: '1-3 meses', color: COLOR.turquesa, k: 'r1a3' as const },
    { nombre: '3-6 meses', color: '#e0bf6a', k: 'r3a6' as const },
    { nombre: '6-12 meses', color: '#c4862a', k: 'r6a12' as const },
    { nombre: '+12 meses', color: COLOR.rojo, k: 'r12' as const }
  ];
  const saldos = seccion(
    'Saldos por vencer',
    m.saldosPorVencer.length
      ? barrasApiladas({
          categorias: m.saldosPorVencer.map((s) => s.institucion),
          series: rangos.map((r) => ({ nombre: r.nombre, color: r.color, valores: m.saldosPorVencer.map((s) => s[r.k]) })),
          ancho: 420,
          alto: 250
        }) + leyenda(rangos.map((r) => ({ nombre: r.nombre, color: r.color })))
      : '<p class="vacio">Sin información disponible</p>',
    'col'
  );
  const seriesComp = [
    { nombre: 'Por vencer', color: COLOR.gris, k: 'porVencer' as const },
    { nombre: 'No dev. intereses', color: COLOR.turquesa, k: 'noDevenga' as const },
    { nombre: 'Vencido', color: '#e0bf6a', k: 'vencido' as const },
    { nombre: 'Demanda judicial', color: '#c4862a', k: 'demanda' as const },
    { nombre: 'Cartera castigada', color: COLOR.rojo, k: 'castigada' as const }
  ];
  const composicion = seccion(
    'Composición vencido / por vencer por institución',
    m.composicion.length
      ? barrasApiladas({
          categorias: m.composicion.map((c) => c.institucion),
          series: seriesComp.map((s) => ({ nombre: s.nombre, color: s.color, valores: m.composicion.map((c) => c[s.k]) })),
          alto: 215
        }) + leyenda(seriesComp.map((s) => ({ nombre: s.nombre, color: s.color })))
      : '<p class="vacio">Sin información disponible</p>'
  );

  // ---------------- Página 4 ----------------
  const evolucion = seccion(
    'Evolución de la deuda total y vencida',
    lineas({
      etiquetas: m.evolucionDeuda.map((e) => e.mes),
      series: [
        { nombre: 'Deuda total', color: COLOR.negro, valores: m.evolucionDeuda.map((e) => e.valor), marca: 'cuadro' },
        { nombre: 'Vencidos', color: COLOR.turquesa, valores: m.evolucionDeuda.map((e) => e.valor2 ?? 0), marca: 'circulo' }
      ]
    }) +
      leyenda([
        { nombre: 'Deuda total', color: COLOR.negro, tipo: 'linea-cuadro' },
        { nombre: 'Vencidos', color: COLOR.turquesa, tipo: 'linea-circulo' }
      ])
  );
  const histAsc = [...m.deudaHistorica].reverse();
  const histTitular = seccion(
    'Histórico de endeudamiento por saldo (titular)',
    histAsc.length
      ? lineas({
          etiquetas: histAsc.map((h) => h.mes),
          series: [
            { nombre: 'Saldo deuda', color: COLOR.negro, valores: histAsc.map((h) => h.saldo), marca: 'cuadro' },
            { nombre: 'Por vencer', color: COLOR.turquesa, valores: histAsc.map((h) => h.porVencer), marca: 'circulo' }
          ]
        }) +
          leyenda([
            { nombre: 'Saldo deuda', color: COLOR.negro, tipo: 'linea-cuadro' },
            { nombre: 'Por vencer', color: COLOR.turquesa, tipo: 'linea-circulo' }
          ])
      : '<p class="vacio">Sin información disponible</p>'
  );
  const deudaHist = seccion(
    'Deuda histórica (titular)',
    tabla(
      [
        { t: 'Mes' }, { t: 'Por vencer', a: 'r' }, { t: 'No dev. int.', a: 'r' }, { t: 'Vencido', a: 'r' },
        { t: 'Dem. judicial', a: 'r' }, { t: 'Cart. castigada', a: 'r' }, { t: 'Saldo', a: 'r' }
      ],
      m.deudaHistorica.map((h) => [h.mes, dinero(h.porVencer), dinero(h.noDevenga), dinero(h.vencido), dinero(h.demanda), dinero(h.castigada), dinero(h.saldo)])
    )
  );
  const otorgados = seccion(
    'Créditos otorgados – últimos 12 meses',
    tabla(
      [
        { t: 'Institución' }, { t: 'Tipo crédito' }, { t: 'Deudor', a: 'c' }, { t: 'Estado', a: 'c' }, { t: 'Valor', a: 'r' },
        { t: 'Concesión', a: 'c' }, { t: 'Vencimiento', a: 'c' }
      ],
      m.creditosOtorgados.map((c) => [esc(c.institucion), esc(c.tipoCredito), esc(c.deudor), esc(c.estado), dinero(c.valor), c.concesion, c.vencimiento])
    )
  );
  const bloqueVencidos = (t: string, r: ReporteBuro['resumen24']) => `
    <div class="sub">${esc(t)}</div>
    <div class="cajas3 res">
      <div class="caja doble"><div><span>Mayor plazo vencido:</span><b>${esc(r.mayorPlazo || '—')}</b></div><div><small>Fecha:</small><small>${esc(r.fechaPlazo || '—')}</small></div></div>
      <div class="caja doble"><div><span>Mayor valor vencido:</span><b>${r.mayorValor === null ? '—' : dinero(r.mayorValor)}</b></div><div><small>Fecha:</small><small>${esc(r.fechaValor || '—')}</small></div></div>
      <div class="caja"><span>Endeudamiento promedio:</span><b>${r.endeudamientoPromedio === null ? '—' : dinero(r.endeudamientoPromedio)}</b></div>
    </div>`;
  const resumenVenc = seccion(
    'Resumen histórico de vencidos',
    bloqueVencidos('Sistema financiero a 24 meses', m.resumen24) + bloqueVencidos('Sistema financiero a 6 meses', m.resumen6)
  );

  // ---------------- Página 5 ----------------
  const canceladas = seccion(
    'Operaciones canceladas',
    tabla(
      [{ t: 'Institución' }, { t: 'N° operación', a: 'c' }, { t: 'Valor original', a: 'r' }, { t: 'Fecha', a: 'c' }, { t: 'Forma' }],
      m.operacionesCanceladas.map((c) => [esc(c.institucion), esc(c.numero), dinero(c.valorOriginal), c.fecha, esc(c.forma)])
    )
  );
  const c = m.consultas;
  const consultasHtml = seccion(
    `Consultas al buró – últimos 12 meses (${c.total})`,
    (c.meses.some(Boolean)
      ? barras({
          etiquetas: c.meses,
          valores: c.porMes,
          colores: c.porMes.map((_, i) => (i >= 6 ? COLOR.amarillo : COLOR.gris)),
          alto: 200,
          ancho: 760
        })
      : '') +
      tabla([{ t: 'Entidad que consultó' }, { t: 'Meses' }], c.entidades.map((e) => [esc(e.entidad), esc(e.meses.join(', '))]))
  );

  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<title>Reporte_Buro_${esc(m.cliente.numeroDocumento)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
<style>${CSS(pie)}</style></head>
<body>
<div class="agua">USO INTERNO - CONFIDENCIAL</div>
<div class="ala-agua">${ALA}</div>
<main class="doc">
${cabecera}
<div class="fila2">${score}${capacidad}</div>
${politicas}
<div class="fila2">${indicadores}${resultado}</div>
${sugerencias}
<div class="salto"></div>
<div class="fila2">${acreedores}${histComercial}</div>
${deudaVencida}
${cuentas}
${porSistema}
${financiero}
<div class="salto"></div>
${comercial}
${sujeto}
<div class="fila2">${distribucion}${saldos}</div>
${composicion}
<div class="salto"></div>
${evolucion}
${histTitular}
${deudaHist}
${otorgados}
${resumenVenc}
<div class="salto"></div>
${canceladas}
${consultasHtml}
</main>
</body></html>`;
}

const CSS = (pie: string) => `
@page { size: A4; margin: 9mm 9mm 22mm 9mm;
  @bottom-left { content: "Información confidencial — solo para uso interno. Datos obtenidos del buró de crédito a través de UNNOPARTS; su uso indebido es sancionado conforme a la ley.\\A\\A ${pie.replace(/"/g, '\\"')}";
    white-space: pre-wrap; width: 178mm; font: 5.9pt Poppins, 'Segoe UI', Arial, sans-serif; color: #6b6f73; border-top: 1px solid #222; padding-top: 5px; vertical-align: top; }
  @bottom-right { content: "Pág. " counter(page); font: 7pt Poppins, 'Segoe UI', Arial, sans-serif; color: #6b6f73; border-top: 1px solid #222; padding-top: 7px; vertical-align: top; width: 14mm; text-align: right; }
}
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; padding: 0; }
.doc { zoom: 0.84; }
.cab .nombre, .kpis .v, .kpis .et { white-space: nowrap; }
body { font-family: Poppins, 'Segoe UI', Arial, sans-serif; color: #1d2125; font-size: 8.6pt; }
.agua { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-58deg); font: 700 58pt Poppins, 'Segoe UI', Arial, sans-serif;
  color: rgba(0,0,0,0.09); white-space: nowrap; z-index: 0; pointer-events: none; letter-spacing: 2px; }
.ala-agua { position: fixed; right: -10mm; bottom: -6mm; width: 120mm; color: rgba(0,0,0,0.07); transform: rotate(-12deg); z-index: 0; }
.ala-agua svg, .ala-cab svg { width: 100%; height: auto; display: block; }
section, header, .fila2 { position: relative; z-index: 1; }
.salto { break-before: page; height: 0; }
.cab { background: ${COLOR.negro}; color: #fff; display: flex; justify-content: space-between; align-items: center; padding: 6mm 7mm; margin-bottom: 4mm; overflow: hidden; position: relative; }
.ala-cab { position: absolute; left: 44%; top: -6mm; width: 60mm; color: rgba(255,255,255,0.14); transform: rotate(-12deg); }
.cab .et { font-size: 7pt; font-weight: 700; letter-spacing: .5px; color: #c9cdd1; }
.cab .nombre { font-size: 17pt; font-weight: 700; margin: 1mm 0 2mm; }
.cab .doc { font-size: 7.4pt; color: #aeb3b8; display: flex; gap: 5mm; }
.cab-der { text-align: right; position: relative; }
.kpis { display: flex; gap: 7mm; justify-content: flex-end; }
.kpis > div { text-align: center; }
.kpis .v { font-size: 12.5pt; font-weight: 700; margin-top: 1mm; }
.tx { font-size: 6.6pt; color: #aeb3b8; margin-top: 4mm; }
.fila2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm; }
.sec { margin-bottom: 4mm; break-inside: avoid; }
.sec h2 { background: ${COLOR.amarillo}; color: #111; font-size: 10.5pt; font-weight: 700; text-transform: uppercase; margin: 0 0 2.5mm; padding: 2.2mm 2mm; }
table.t { width: 100%; border-collapse: collapse; font-size: 7.6pt; background: rgba(255,255,255,0.85); }
table.t th { background: ${COLOR.negro}; color: #fff; font-weight: 700; padding: 1.6mm 2mm; border: 1px solid #fff; }
table.t td { padding: 1.3mm 2mm; border: 1px solid #c6cacd; }
table.t tbody tr:nth-child(even) td { background: rgba(234,237,238,0.85); }
table.t thead { display: table-header-group; }
table.t tr { break-inside: avoid; }
.l { text-align: left; } .r { text-align: right; } .c { text-align: center; }
td.r-verde { background: ${COLOR.verde} !important; color: #fff; }
td.r-rojo { background: ${COLOR.rojo} !important; color: #fff; }
td.r-amarillo { background: ${COLOR.amarillo} !important; color: #111; }
.vacio { text-align: center; font-style: italic; color: #555; }
.graf { width: 100%; height: auto; display: block; }
.score { display: grid; grid-template-columns: 62% 38%; align-items: start; }
.score-d { padding-top: 6mm; text-align: center; }
.decision { font-size: 11pt; font-weight: 700; }
.et-g { font-size: 6.8pt; color: #5c6166; margin-top: 3mm; letter-spacing: .3px; }
.score-v { font-size: 15pt; font-weight: 700; text-align: left; padding-left: 22mm; margin-top: 1mm; }
.nota { font-size: 7.4pt; color: #4b5055; margin-top: 1.5mm; }
.c { text-align: center; }
.capacidad { text-align: center; padding-top: 12mm; }
.cap-v { font-size: 36pt; font-weight: 700; color: #17202a; }
.cuota-v { font-size: 14pt; font-weight: 700; margin-top: 5mm; color: #17202a; }
.ind-g { width: 78%; margin: 0 auto; }
.ind-v { text-align: center; font-size: 14pt; font-weight: 700; margin-top: 1mm; }
.leyenda { display: flex; justify-content: center; gap: 4mm; flex-wrap: wrap; border: 1px solid #222; width: fit-content; margin: 1.5mm auto 0; padding: 1mm 2.5mm; font-size: 7.4pt; font-family: 'DejaVu Sans', Arial, sans-serif; }
.leyenda .li { display: inline-flex; align-items: center; gap: 1.5mm; }
.cajas3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2.5mm; margin-bottom: 2.5mm; }
.cajas2 { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5mm; }
.caja { border: 1px solid #c9cdd0; border-radius: 3mm; padding: 2.3mm 3.5mm; display: flex; justify-content: space-between; align-items: center; font-size: 7.6pt; color: #4b5055; background: rgba(255,255,255,0.85); }
.caja b { color: #111; font-size: 8.4pt; text-align: right; }
.caja.doble { flex-direction: column; align-items: stretch; gap: 1.5mm; }
.caja.doble > div { display: flex; justify-content: space-between; }
.caja small { font-size: 6.8pt; color: #4b5055; }
.sub { font-weight: 700; font-size: 8pt; margin: 1.5mm 0 1.5mm; }
.res { margin-bottom: 1.5mm; }
.centro { text-align: center; font-size: 9pt; margin: 2mm 0; }
`;
