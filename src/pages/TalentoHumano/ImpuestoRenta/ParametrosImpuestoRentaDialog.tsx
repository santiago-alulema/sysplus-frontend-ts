import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ContentPasteIcon from '@mui/icons-material/ContentPaste';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import SaveIcon from '@mui/icons-material/Save';
import { showAlert } from '@/utils/modalAlerts';
import type { AnioImpuestoRenta, ParametrosImpuestoRenta, TramoImpuestoRenta } from './impuestoRenta.models';
import { guardarParametros, importarTabla, listarAnios, obtenerParametros } from './impuestoRenta.service';

const CARGAS_POR_DEFECTO: Record<string, number> = { '0': 7, '1': 9, '2': 11, '3': 14, '4': 17, '5': 20 };
const fmt = (v: number) => v.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Convierte "12.208", "12,208.50", "12.208,50", "5%" en número. */
const aNumero = (texto: string): number | null => {
  let s = texto.trim().replace(/\$|%|\s/g, '');
  if (!s || /adelante/i.test(texto)) return null;
  const coma = s.lastIndexOf(','), punto = s.lastIndexOf('.');
  if (coma > punto) s = s.replace(/\./g, '').replace(',', '.');          // 12.208,50
  else if (punto > -1 && coma > -1) s = s.replace(/,/g, '');              // 12,208.50
  else if (punto > -1 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); // 12.208 (miles)
  else if (coma > -1 && /^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
};

/** Validación igual a la del backend: empieza en 0, tramos contiguos, último "en adelante". */
export const validarTabla = (tabla: TramoImpuestoRenta[]): string[] => {
  const e: string[] = [];
  if (!tabla.length) return ['La tabla no tiene tramos.'];
  const t = [...tabla].sort((a, b) => a.fraccionBasica - b.fraccionBasica);
  if (t[0].fraccionBasica !== 0) e.push('El primer tramo debe empezar en 0.');
  t.forEach((x, i) => {
    if (x.porcentaje < 0 || x.porcentaje > 100) e.push(`Tramo ${i + 1}: porcentaje fuera de rango.`);
    if (i < t.length - 1) {
      if (x.excesoHasta == null) e.push(`Tramo ${i + 1}: solo el último tramo puede ser "en adelante".`);
      else if (x.excesoHasta <= x.fraccionBasica) e.push(`Tramo ${i + 1}: "exceso hasta" debe ser mayor a la fracción básica.`);
      else if (Math.abs(t[i + 1].fraccionBasica - x.excesoHasta) > 0.01) e.push(`Tramo ${i + 2}: debe empezar en ${fmt(x.excesoHasta)}.`);
      if (t[i + 1].impuestoFraccion < x.impuestoFraccion) e.push(`Tramo ${i + 2}: el impuesto de la fracción no puede bajar.`);
    } else if (x.excesoHasta != null) e.push('El último tramo debe ser "en adelante" (deje vacío "exceso hasta").');
  });
  return e;
};

interface Props {
  open: boolean;
  anioInicial: number;
  onClose: () => void;
  onGuardado: (anio: number) => void;
}

/** Mantenimiento de la tabla del SRI y de los parámetros del impuesto a la renta. */
const ParametrosImpuestoRentaDialog = ({ open, anioInicial, onClose, onGuardado }: Props) => {
  const [anios, setAnios] = useState<AnioImpuestoRenta[]>([]);
  const [anio, setAnio] = useState(anioInicial);
  const [p, setP] = useState<ParametrosImpuestoRenta | null>(null);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [pegar, setPegar] = useState(false);
  const [textoPegado, setTextoPegado] = useState('');
  const [copiarDe, setCopiarDe] = useState<number | ''>('');

  const cargarAnios = async () => {
    try {
      setAnios(await listarAnios());
    } catch {
      /* el error ya se mostró */
    }
  };

  const cargar = async (a: number) => {
    setCargando(true);
    try {
      const datos = await obtenerParametros(a);
      if (!Object.keys(datos.canastasPorCargas ?? {}).length) datos.canastasPorCargas = { ...CARGAS_POR_DEFECTO };
      setP(datos);
    } catch {
      /* el error ya se mostró */
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (open) {
      setAnio(anioInicial);
      cargarAnios();
      cargar(anioInicial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const errores = useMemo(() => (p ? validarTabla(p.tabla) : []), [p]);
  const setTramo = (i: number, cambio: Partial<TramoImpuestoRenta>) =>
    setP((x) => (x ? { ...x, tabla: x.tabla.map((t, j) => (j === i ? { ...t, ...cambio } : t)) } : x));

  const agregarTramo = () =>
    setP((x) => {
      if (!x) return x;
      const ultimo = x.tabla[x.tabla.length - 1];
      return { ...x, tabla: [...x.tabla, { fraccionBasica: ultimo?.excesoHasta ?? 0, excesoHasta: null, impuestoFraccion: 0, porcentaje: 0 }] };
    });

  /** Pegar desde Excel o desde el PDF: 4 columnas por fila (fracción, exceso hasta, impuesto, %). */
  const aplicarPegado = () => {
    const filas = textoPegado.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const tramos: TramoImpuestoRenta[] = [];
    for (const l of filas) {
      const linea = l.replace(/en\s+adelante/i, 'ADELANTE');
      // Con tabulador/punto y coma se respetan las celdas vacías (exceso hasta vacío = "en adelante")
      const celdas = /\t|;/.test(linea) ? linea.split(/\t|;/).map((x) => x.trim()) : linea.trim().split(/\s+/);
      if (celdas.length < 4) continue;
      const fb = aNumero(celdas[0]);
      const imp = aNumero(celdas[2]);
      let pct = aNumero(celdas[3]);
      if (fb == null || imp == null || pct == null) continue;
      if (pct > 0 && pct < 1) pct *= 100;
      tramos.push({ fraccionBasica: fb, excesoHasta: aNumero(celdas[1]), impuestoFraccion: imp, porcentaje: pct });
    }
    if (!tramos.length) {
      showAlert({ title: 'Sin tramos', message: 'No se reconocieron filas. Copie las 4 columnas de la tabla (fracción básica, exceso hasta, impuesto, %).', type: 'warning', callBackFunction: false });
      return;
    }
    setP((x) => (x ? { ...x, tabla: tramos.sort((a, b) => a.fraccionBasica - b.fraccionBasica) } : x));
    setPegar(false);
    setTextoPegado('');
  };

  const subirExcel = async (archivo?: File | null) => {
    if (!archivo) return;
    try {
      const tramos = await importarTabla(archivo);
      setP((x) => (x ? { ...x, tabla: tramos } : x));
    } catch {
      /* el error ya se mostró */
    }
  };

  const copiar = async () => {
    if (!copiarDe || !p) return;
    try {
      const origen = await obtenerParametros(Number(copiarDe));
      setP({ ...p, tabla: origen.tabla, porcentajeRebaja: origen.porcentajeRebaja, porcentajeAporteIess: origen.porcentajeAporteIess });
    } catch {
      /* el error ya se mostró */
    }
  };

  const guardar = async () => {
    if (!p) return;
    setGuardando(true);
    try {
      const g = await guardarParametros({ ...p, anio });
      setP(g);
      await cargarAnios();
      onGuardado(anio);
      showAlert({ title: 'Parámetros guardados', message: `Tabla ${anio} con ${g.tabla.length} tramos.`, type: 'success', callBackFunction: false });
    } catch {
      /* el error ya se mostró */
    } finally {
      setGuardando(false);
    }
  };

  const cambiarAnio = (a: number) => {
    setAnio(a);
    cargar(a);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        Parámetros del impuesto a la renta
        <Typography variant="body2" color="text.secondary">
          Tabla del SRI por año, canasta familiar básica y límite de gastos personales según cargas.
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ pt: '10px !important' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="flex-start">
          {/* ---- Años ---- */}
          <Paper variant="outlined" sx={{ width: { md: 200 }, flexShrink: 0, borderRadius: 2 }}>
            <List dense>
              {anios.map((a) => (
                <ListItemButton key={a.anio} selected={a.anio === anio} onClick={() => cambiarAnio(a.anio)}>
                  <ListItemText primary={a.anio}
                    secondary={`${a.tramos} tramos${a.canastaFamiliarBasica > 0 ? '' : ' · falta CFB'}`}
                    secondaryTypographyProps={{ color: a.tramos === 0 || a.canastaFamiliarBasica <= 0 ? 'error' : undefined }} />
                </ListItemButton>
              ))}
            </List>
            <Box sx={{ p: 1, borderTop: 1, borderColor: 'divider' }}>
              <TextField size="small" type="number" label="Otro año" fullWidth
                onKeyDown={(e) => { if (e.key === 'Enter') cambiarAnio(Number((e.target as HTMLInputElement).value)); }}
                helperText="Escriba y presione Enter" />
            </Box>
          </Paper>

          {/* ---- Edición ---- */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            {cargando || !p ? (
              <Box sx={{ py: 6, textAlign: 'center' }}><CircularProgress size={28} /></Box>
            ) : (
              <Stack spacing={2}>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 1.5 }}>
                  <TextField size="small" type="number" label="Canasta familiar básica" value={p.canastaFamiliarBasica}
                    error={p.canastaFamiliarBasica <= 0}
                    helperText="INEC, diciembre del año anterior"
                    onChange={(e) => setP({ ...p, canastaFamiliarBasica: Number(e.target.value) || 0 })}
                    InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} />
                  <TextField size="small" type="number" label="% rebaja gastos personales" value={p.porcentajeRebaja}
                    onChange={(e) => setP({ ...p, porcentajeRebaja: Number(e.target.value) || 0 })}
                    InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }} />
                  <TextField size="small" type="number" label="% aporte personal IESS" value={p.porcentajeAporteIess}
                    onChange={(e) => setP({ ...p, porcentajeAporteIess: Number(e.target.value) || 0 })}
                    InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }} />
                  <TextField size="small" label="Resolución SRI" value={p.resolucion ?? ''}
                    onChange={(e) => setP({ ...p, resolucion: e.target.value })} />
                </Box>

                {/* Tabla */}
                <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1, flexWrap: 'wrap', rowGap: 1 }}>
                    <Typography sx={{ fontWeight: 700, flex: 1 }}>Tabla {anio}</Typography>
                    <Button size="small" startIcon={<ContentPasteIcon />} onClick={() => setPegar(!pegar)}>Pegar</Button>
                    <Button size="small" component="label" startIcon={<UploadFileIcon />}>
                      Excel
                      <input hidden type="file" accept=".xls,.xlsx" onChange={(e) => { subirExcel(e.target.files?.[0]); e.target.value = ''; }} />
                    </Button>
                    <TextField size="small" select label="Copiar de" value={copiarDe} sx={{ width: 120 }}
                      onChange={(e) => setCopiarDe(Number(e.target.value))}>
                      {anios.filter((a) => a.anio !== anio && a.tramos > 0).map((a) => <MenuItem key={a.anio} value={a.anio}>{a.anio}</MenuItem>)}
                    </TextField>
                    <Tooltip title="Reemplaza los tramos por los del año elegido">
                      <span><IconButton size="small" disabled={!copiarDe} onClick={copiar}><ContentCopyIcon fontSize="small" /></IconButton></span>
                    </Tooltip>
                  </Stack>

                  {pegar && (
                    <Box sx={{ mb: 1.5 }}>
                      <TextField multiline minRows={5} fullWidth size="small" value={textoPegado}
                        onChange={(e) => setTextoPegado(e.target.value)}
                        placeholder={'Copie desde Excel o el PDF las 4 columnas, una fila por tramo:\n0\t12.208\t0\t0%\n12.208\t15.549\t0\t5%\n...\n109.956\ten adelante\t24.572\t37%'} />
                      <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                        <Button size="small" variant="contained" onClick={aplicarPegado}>Aplicar</Button>
                        <Button size="small" onClick={() => setPegar(false)}>Cancelar</Button>
                      </Stack>
                    </Box>
                  )}

                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>#</TableCell>
                        <TableCell>Fracción básica</TableCell>
                        <TableCell>Exceso hasta</TableCell>
                        <TableCell>Impuesto fracción básica</TableCell>
                        <TableCell>% fracción excedente</TableCell>
                        <TableCell />
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {p.tabla.map((t, i) => (
                        <TableRow key={i}>
                          <TableCell>{i + 1}</TableCell>
                          <TableCell>
                            <TextField size="small" type="number" value={t.fraccionBasica} variant="standard"
                              onChange={(e) => setTramo(i, { fraccionBasica: Number(e.target.value) || 0 })} />
                          </TableCell>
                          <TableCell>
                            <TextField size="small" type="number" value={t.excesoHasta ?? ''} variant="standard" placeholder="en adelante"
                              onChange={(e) => setTramo(i, { excesoHasta: e.target.value === '' ? null : Number(e.target.value) })} />
                          </TableCell>
                          <TableCell>
                            <TextField size="small" type="number" value={t.impuestoFraccion} variant="standard"
                              onChange={(e) => setTramo(i, { impuestoFraccion: Number(e.target.value) || 0 })} />
                          </TableCell>
                          <TableCell>
                            <TextField size="small" type="number" value={t.porcentaje} variant="standard"
                              InputProps={{ endAdornment: <InputAdornment position="end">%</InputAdornment> }}
                              onChange={(e) => setTramo(i, { porcentaje: Number(e.target.value) || 0 })} />
                          </TableCell>
                          <TableCell>
                            <IconButton size="small" onClick={() => setP({ ...p, tabla: p.tabla.filter((_, j) => j !== i) })}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <Button size="small" startIcon={<AddIcon />} onClick={agregarTramo} sx={{ mt: 1 }}>Agregar tramo</Button>
                  {errores.length > 0 ? (
                    <Alert severity="error" sx={{ mt: 1 }}>{errores.map((x) => <div key={x}>{x}</div>)}</Alert>
                  ) : (
                    <Chip size="small" color="success" label="Tabla válida" sx={{ mt: 1, ml: 1 }} />
                  )}
                </Paper>

                {/* Canastas por cargas */}
                <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                  <Typography sx={{ fontWeight: 700 }}>Límite de gastos personales (canastas según cargas)</Typography>
                  <Typography variant="caption" color="text.secondary">
                    Límite = canasta familiar básica × número de canastas. Rebaja = {p.porcentajeRebaja}% del menor entre gastos y límite. Común a todos los años.
                  </Typography>
                  <Stack direction="row" spacing={1.5} sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 1.5 }}>
                    {Object.keys(p.canastasPorCargas).sort().map((c) => (
                      <TextField key={c} size="small" type="number" sx={{ width: 130 }}
                        label={c === '5' ? '5 o más cargas' : `${c} carga${c === '1' ? '' : 's'}`}
                        value={p.canastasPorCargas[c]}
                        helperText={p.canastaFamiliarBasica > 0 ? `$ ${fmt(p.canastaFamiliarBasica * p.canastasPorCargas[c])}` : ' '}
                        onChange={(e) => setP({ ...p, canastasPorCargas: { ...p.canastasPorCargas, [c]: Number(e.target.value) || 0 } })} />
                    ))}
                  </Stack>
                </Paper>
                {p.actualizado && (
                  <Typography variant="caption" color="text.secondary">
                    Última modificación: {p.usuario} · {new Date(p.actualizado).toLocaleString('es-EC')}
                  </Typography>
                )}
              </Stack>
            )}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={onClose}>Cerrar</Button>
        <Button variant="contained" disabled={!p || errores.length > 0 || guardando} onClick={guardar}
          startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}>
          Guardar {anio}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ParametrosImpuestoRentaDialog;
