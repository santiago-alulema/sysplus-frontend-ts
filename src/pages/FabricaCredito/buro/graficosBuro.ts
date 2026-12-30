// Gráficos SVG del reporte de buró (sin librerías: se imprimen nítidos en el PDF).

export const COLOR = {
  negro: '#191a1b',
  amarillo: '#e6eb26',
  rojo: '#b9384d',
  verde: '#3a8e64',
  gris: '#9ea0a2',
  grisClaro: '#dcdddf',
  turquesa: '#3bbfc7',
  turquesaClaro: '#a9dfe3',
  grisAzul: '#7f8c92',
  texto: '#3b3f44',
  rejilla: '#c9cccf'
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f1 = (n: number) => Math.round(n * 10) / 10;

export const monedaCorta = (n: number) =>
  `$ ${n.toLocaleString('en-US', { maximumFractionDigits: n !== 0 && Math.abs(n) < 10 ? 2 : 0 })}`;

/** Escala "bonita" para el eje Y. */
function escala(max: number, pasos = 6): { tope: number; paso: number } {
  if (!(max > 0)) return { tope: 1, paso: 0.25 };
  const bruto = max / pasos;
  const mag = 10 ** Math.floor(Math.log10(bruto));
  const n = bruto / mag;
  const paso = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag;
  return { tope: Math.ceil(max / paso) * paso, paso };
}

const fmtEje = (v: number, moneda: boolean) =>
  moneda ? monedaCorta(v) : v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 1, maximumFractionDigits: 2 });

// ---------------------------------------------------------------------------
// Velocímetro
// ---------------------------------------------------------------------------
export interface Banda { desde: number; hasta: number; color: string; etiqueta?: string }

export function velocimetro(opts: {
  valor: number | null; min: number; max: number; bandas: Banda[]; aguja?: boolean; ancho?: number; etiquetaFin?: string;
}): string {
  const W = 300, H = 175, cx = 150, cy = 158, rExt = 138, rIn = 0;
  const ang = (v: number) => Math.PI * (1 - (Math.min(Math.max(v, opts.min), opts.max) - opts.min) / (opts.max - opts.min));
  const pt = (a: number, r: number) => [f1(cx + r * Math.cos(a)), f1(cy - r * Math.sin(a))];
  const sector = (d: number, h: number, r1: number, r0: number, color: string) => {
    const a0 = ang(d), a1 = ang(h);
    const [x0, y0] = pt(a0, r1), [x1, y1] = pt(a1, r1);
    if (r0 <= 0) return `<path d="M${cx} ${cy}L${x0} ${y0}A${r1} ${r1} 0 0 1 ${x1} ${y1}Z" fill="${color}"/>`;
    const [x2, y2] = pt(a1, r0), [x3, y3] = pt(a0, r0);
    return `<path d="M${x0} ${y0}A${r1} ${r1} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 0 0 ${x3} ${y3}Z" fill="${color}"/>`;
  };
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="graf" font-family="DejaVu Sans, Arial, sans-serif">`;
  // aro exterior gris con marcas
  s += sector(opts.min, opts.max, rExt, rExt - 9, COLOR.grisClaro);
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * (1 - i / 20);
    const [x0, y0] = pt(a, rExt), [x1, y1] = pt(a, rExt - 9);
    s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="#fff" stroke-width="1.6"/>`;
  }
  for (const b of opts.bandas) s += sector(b.desde, b.hasta, rExt - 11, rIn, b.color);
  // separadores blancos entre bandas
  for (const b of opts.bandas.slice(1)) {
    const [x0, y0] = pt(ang(b.desde), rExt - 11);
    s += `<line x1="${cx}" y1="${cy}" x2="${x0}" y2="${y0}" stroke="#fff" stroke-width="2"/>`;
  }
  // etiquetas de inicio de cada banda y del máximo
  const etiquetas = [...opts.bandas.map((b) => ({ v: b.desde, t: b.etiqueta ?? String(b.desde) })), { v: opts.max, t: opts.etiquetaFin ?? String(opts.max) }];
  for (const e of etiquetas) {
    const a = ang(e.v);
    const [x, y] = pt(a, rExt - 30);
    const ancla = a > Math.PI * 0.6 ? 'start' : a < Math.PI * 0.4 ? 'end' : 'middle';
    s += `<text x="${x}" y="${f1(y + 4)}" font-size="11" fill="#222" text-anchor="${ancla}">${esc(e.t)}</text>`;
  }
  if (opts.aguja !== false && opts.valor !== null && opts.valor !== undefined) {
    const a = ang(opts.valor);
    const [px, py] = pt(a, rExt - 4);
    const [l1x, l1y] = pt(a + Math.PI / 2, 5), [l2x, l2y] = pt(a - Math.PI / 2, 5);
    s += `<path d="M${l1x} ${l1y}L${px} ${py}L${l2x} ${l2y}Z" fill="#111"/><circle cx="${cx}" cy="${cy}" r="8" fill="#111"/>`;
  }
  return s + '</svg>';
}

// ---------------------------------------------------------------------------
// Ejes comunes
// ---------------------------------------------------------------------------
interface Marco { W: number; H: number; x0: number; x1: number; y0: number; y1: number }

function ejes(m: Marco, tope: number, paso: number, moneda: boolean): string {
  let s = '';
  for (let v = 0; v <= tope + paso / 2; v += paso) {
    const y = f1(m.y1 - ((m.y1 - m.y0) * v) / tope);
    s += `<line x1="${m.x0}" y1="${y}" x2="${m.x1}" y2="${y}" stroke="${COLOR.rejilla}" stroke-dasharray="4 3" stroke-width="0.8"/>`;
    s += `<line x1="${m.x0 - 4}" y1="${y}" x2="${m.x0}" y2="${y}" stroke="${COLOR.gris}"/>`;
    s += `<text x="${m.x0 - 7}" y="${f1(y + 3.5)}" font-size="10" fill="${COLOR.texto}" text-anchor="end">${esc(fmtEje(v, moneda))}</text>`;
  }
  s += `<line x1="${m.x0}" y1="${m.y0}" x2="${m.x0}" y2="${m.y1}" stroke="${COLOR.gris}"/>`;
  s += `<line x1="${m.x0}" y1="${m.y1}" x2="${m.x1}" y2="${m.y1}" stroke="${COLOR.gris}"/>`;
  return s;
}

function etiquetasX(m: Marco, etiquetas: string[], xs: number[], rotar: boolean): string {
  return etiquetas
    .map((t, i) =>
      rotar
        ? `<text transform="translate(${f1(xs[i] + 4)} ${m.y1 + 12}) rotate(-45)" font-size="10" fill="${COLOR.texto}" text-anchor="end">${esc(t)}</text>`
        : `<text x="${f1(xs[i])}" y="${m.y1 + 16}" font-size="10" fill="${COLOR.texto}" text-anchor="middle">${esc(t)}</text>`
    )
    .join('');
}

export function leyenda(items: { nombre: string; color: string; tipo?: 'caja' | 'linea-cuadro' | 'linea-circulo' }[]): string {
  return `<div class="leyenda">${items
    .map((i) => {
      const marca =
        i.tipo === 'linea-cuadro'
          ? `<svg width="30" height="12"><line x1="0" y1="6" x2="30" y2="6" stroke="${i.color}" stroke-width="1.6"/><rect x="10" y="1" width="10" height="10" fill="${i.color}"/></svg>`
          : i.tipo === 'linea-circulo'
            ? `<svg width="30" height="12"><line x1="0" y1="6" x2="30" y2="6" stroke="${i.color}" stroke-width="1.6"/><circle cx="15" cy="6" r="5" fill="${i.color}"/></svg>`
            : `<svg width="14" height="14"><rect x="0.5" y="0.5" width="13" height="13" fill="${i.color}" stroke="#555" stroke-width="0.5"/></svg>`;
      return `<span class="li">${marca}<span>${esc(i.nombre)}</span></span>`;
    })
    .join('')}</div>`;
}

// ---------------------------------------------------------------------------
// Barras simples
// ---------------------------------------------------------------------------
export function barras(opts: {
  etiquetas: string[]; valores: number[]; colores?: string[]; color?: string; moneda?: boolean; alto?: number; ancho?: number;
}): string {
  const W = opts.ancho ?? 420, H = opts.alto ?? 250;
  const rotar = opts.etiquetas.length > 6;
  const m: Marco = { W, H, x0: 48, x1: W - 8, y0: 10, y1: H - (rotar ? 52 : 26) };
  const max = Math.max(0, ...opts.valores);
  const { tope, paso } = escala(max || 1, 8);
  const n = Math.max(1, opts.valores.length);
  const banda = (m.x1 - m.x0) / n;
  const anchoBarra = banda * 0.78;
  const xs = opts.valores.map((_, i) => m.x0 + banda * i + banda / 2);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="graf" font-family="DejaVu Sans, Arial, sans-serif">`;
  s += ejes(m, tope, paso, !!opts.moneda);
  opts.valores.forEach((v, i) => {
    const h = ((m.y1 - m.y0) * v) / tope;
    if (h <= 0) return;
    s += `<rect x="${f1(xs[i] - anchoBarra / 2)}" y="${f1(m.y1 - h)}" width="${f1(anchoBarra)}" height="${f1(h)}" fill="${opts.colores?.[i] ?? opts.color ?? COLOR.gris}"/>`;
  });
  s += etiquetasX(m, opts.etiquetas, xs, rotar);
  return s + '</svg>';
}

// ---------------------------------------------------------------------------
// Barras apiladas
// ---------------------------------------------------------------------------
export function barrasApiladas(opts: {
  categorias: string[]; series: { nombre: string; color: string; valores: number[] }[]; alto?: number; ancho?: number;
}): string {
  const W = opts.ancho ?? 760, H = opts.alto ?? 205;
  const m: Marco = { W, H, x0: 64, x1: W - 10, y0: 10, y1: H - 26 };
  const totales = opts.categorias.map((_, i) => opts.series.reduce((s, x) => s + (x.valores[i] ?? 0), 0));
  const { tope, paso } = escala(Math.max(0, ...totales) || 1, 10);
  const n = Math.max(1, opts.categorias.length);
  const banda = (m.x1 - m.x0) / n;
  const anchoBarra = Math.min(banda * 0.78, 520);
  const xs = opts.categorias.map((_, i) => m.x0 + banda * i + banda / 2);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="graf" font-family="DejaVu Sans, Arial, sans-serif">`;
  s += ejes(m, tope, paso, true);
  opts.categorias.forEach((_, i) => {
    let base = m.y1;
    for (const serie of opts.series) {
      const v = serie.valores[i] ?? 0;
      const h = ((m.y1 - m.y0) * v) / tope;
      if (h <= 0) continue;
      s += `<rect x="${f1(xs[i] - anchoBarra / 2)}" y="${f1(base - h)}" width="${f1(anchoBarra)}" height="${f1(h)}" fill="${serie.color}"/>`;
      base -= h;
    }
  });
  s += etiquetasX(m, opts.categorias, xs, false);
  return s + '</svg>';
}

// ---------------------------------------------------------------------------
// Líneas
// ---------------------------------------------------------------------------
export function lineas(opts: {
  etiquetas: string[]; series: { nombre: string; color: string; valores: number[]; marca: 'cuadro' | 'circulo' }[];
  alto?: number; ancho?: number; moneda?: boolean;
}): string {
  const W = opts.ancho ?? 760, H = opts.alto ?? 185;
  const m: Marco = { W, H, x0: 70, x1: W - 16, y0: 10, y1: H - 52 };
  const max = Math.max(0, ...opts.series.flatMap((x) => x.valores));
  const { tope, paso } = escala(max || 1, 10);
  const n = opts.etiquetas.length;
  const xs = opts.etiquetas.map((_, i) => (n <= 1 ? (m.x0 + m.x1) / 2 : m.x0 + 22 + ((m.x1 - m.x0 - 44) * i) / (n - 1)));
  const y = (v: number) => f1(m.y1 - ((m.y1 - m.y0) * v) / tope);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="graf" font-family="DejaVu Sans, Arial, sans-serif">`;
  s += ejes(m, tope, paso, opts.moneda !== false);
  for (const serie of opts.series) {
    const pts = serie.valores.map((v, i) => `${f1(xs[i])},${y(v)}`).join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="${serie.color}" stroke-width="1.4"/>`;
    serie.valores.forEach((v, i) => {
      s +=
        serie.marca === 'cuadro'
          ? `<rect x="${f1(xs[i] - 5)}" y="${f1(y(v) - 5)}" width="10" height="10" fill="${serie.color}"/>`
          : `<circle cx="${f1(xs[i])}" cy="${y(v)}" r="5" fill="${serie.color}"/>`;
    });
  }
  s += etiquetasX(m, opts.etiquetas, xs, true);
  return s + '</svg>';
}

// ---------------------------------------------------------------------------
// Pastel
// ---------------------------------------------------------------------------
const PALETA = [COLOR.amarillo, COLOR.turquesa, COLOR.gris, COLOR.rojo, COLOR.verde, '#c58a2b', '#6d6f72', '#d7b84a'];

export function pastel(items: { nombre: string; valor: number }[]): { svg: string; colores: string[] } {
  const W = 360, H = 250, cx = 180, cy = 120, r = 92;
  const total = items.reduce((s, x) => s + x.valor, 0) || 1;
  const colores = items.map((_, i) => PALETA[i % PALETA.length]);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="graf" font-family="DejaVu Sans, Arial, sans-serif">`;
  s += `<circle cx="${cx + 5}" cy="${cy + 5}" r="${r}" fill="#808285"/>`;
  let a0 = Math.PI / 2;
  items.forEach((it, i) => {
    const frac = it.valor / total;
    const a1 = a0 - frac * 2 * Math.PI;
    if (frac >= 0.9999) {
      s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${colores[i]}" stroke="#555" stroke-width="0.6"/>`;
      s += `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - r}" stroke="#555" stroke-width="0.8"/>`;
    } else {
      const [x0, y0] = [cx + r * Math.cos(a0), cy - r * Math.sin(a0)];
      const [x1, y1] = [cx + r * Math.cos(a1), cy - r * Math.sin(a1)];
      s += `<path d="M${cx} ${cy}L${f1(x0)} ${f1(y0)}A${r} ${r} 0 ${frac > 0.5 ? 1 : 0} 1 ${f1(x1)} ${f1(y1)}Z" fill="${colores[i]}" stroke="#555" stroke-width="0.6"/>`;
    }
    // etiqueta con el valor
    const am = (a0 + a1) / 2;
    const [ex, ey] = [cx + r * Math.cos(am), cy - r * Math.sin(am)];
    const [lx, ly] = [cx + (r + 18) * Math.cos(am), cy - (r + 18) * Math.sin(am)];
    const derecha = Math.cos(am) >= 0;
    const tx = derecha ? f1(lx + 26) : f1(lx - 26);
    const etiqueta = `$ ${it.valor.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const ancho = etiqueta.length * 6.4 + 10;
    s += `<polyline points="${f1(ex)},${f1(ey)} ${f1(lx)},${f1(ly)} ${tx},${f1(ly)}" fill="none" stroke="#333" stroke-width="0.8"/>`;
    const rx = Math.min(Math.max(derecha ? tx : f1(tx - ancho), 2), f1(W - ancho - 4));
    s += `<rect x="${rx + 2}" y="${f1(ly - 9)}" width="${f1(ancho)}" height="17" fill="#888"/><rect x="${rx}" y="${f1(ly - 11)}" width="${f1(ancho)}" height="17" fill="#fff" stroke="#333" stroke-width="0.8"/>`;
    s += `<text x="${f1(rx + ancho / 2)}" y="${f1(ly + 1.5)}" font-size="10" text-anchor="middle" fill="#111">${esc(etiqueta)}</text>`;
    a0 = a1;
  });
  return { svg: s + '</svg>', colores };
}

// ---------------------------------------------------------------------------
// Ala de la marca (decoración / marca de agua)
// ---------------------------------------------------------------------------
export const ALA =
  '<svg viewBox="0 0 300 120" xmlns="http://www.w3.org/2000/svg"><path d="M10 100 L60 30 L290 0 L270 22 L190 40 L280 30 L262 50 L170 68 L250 62 L232 80 L120 98 Z" fill="currentColor"/></svg>';
