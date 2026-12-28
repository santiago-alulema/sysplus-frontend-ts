import { Fragment, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import CompareArrowsIcon from '@mui/icons-material/CompareArrows';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import TuneIcon from '@mui/icons-material/Tune';
import SearchIcon from '@mui/icons-material/Search';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import BasePage from '@/componentesCommons/BasePage';
import { showAlert, showAlertConfirm } from '@/utils/modalAlerts';
import ConfiguracionCruceDialog from './ConfiguracionCruceDialog';
import { BASE_IESS, TEXTO_CAUSA } from './cruceNomina.models';
import type { AsientoManual, CausaCruce, DetalleCruce, EmpleadoCruce, PeriodoIess, ResultadoCruce } from './cruceNomina.models';
import { cargarIess, cruzar, eliminarPeriodoIess, excelCruce, periodosIess } from './cruceNomina.service';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const money = (v?: number | null) => (v ?? 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const iniciales = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('');
const COLOR_CAUSA: Record<CausaCruce, 'default' | 'warning' | 'error' | 'info' | 'secondary'> = {
  SOLO_ROL: 'warning', SOLO_CONTABLE: 'warning', NO_EN_IESS: 'error', SOLO_IESS: 'error', OTRO_MES: 'info', DIFERENCIA: 'secondary', ASIENTO_MANUAL: 'error'
};
const hoy = new Date();

const Kpi = ({ titulo, valor, detalle, color = 'primary' }: { titulo: string; valor: ReactNode; detalle?: ReactNode; color?: 'primary' | 'success' | 'error' | 'info' | 'warning' }) => (
  <Paper variant="outlined" sx={(t) => ({ p: 1.75, flex: 1, minWidth: 150, borderRadius: 3, bgcolor: alpha(t.palette[color].main, 0.05) })}>
    <Typography sx={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, textTransform: 'uppercase', letterSpacing: 0.4 }}>{titulo}</Typography>
    <Typography sx={{ fontSize: 20, fontWeight: 800, lineHeight: 1.3, fontVariantNumeric: 'tabular-nums' }}>{valor}</Typography>
    {detalle && <Typography sx={{ fontSize: 12, opacity: 0.85 }}>{detalle}</Typography>}
  </Paper>
);

/** Celda de diferencia: verde si cuadra, roja si no; clic abre el detalle. */
const Dif = ({ v, tol, onClick, empleados }: { v?: number | null; tol: number; onClick?: () => void; empleados?: number }) => {
  if (v == null) return <Typography sx={{ fontSize: 12, color: 'text.disabled', textAlign: 'right' }}>—</Typography>;
  const ok = Math.abs(v) <= tol;
  return (
    <Tooltip title={ok ? 'Cuadra' : `${empleados ?? ''} empleado(s) con diferencia · clic para ver`}>
      <Box onClick={ok ? undefined : onClick} sx={(t) => ({
        textAlign: 'right', px: 0.75, py: 0.25, borderRadius: 1, cursor: ok ? 'default' : 'pointer', fontWeight: 700, fontSize: 12.5,
        fontVariantNumeric: 'tabular-nums',
        color: ok ? t.palette.success.main : t.palette.error.main,
        bgcolor: ok ? 'transparent' : alpha(t.palette.error.main, 0.08),
        '&:hover': ok ? undefined : { bgcolor: alpha(t.palette.error.main, 0.16) }
      })}>
        {ok ? '✓' : money(v)}
      </Box>
    </Tooltip>
  );
};

const Causas = ({ causas }: { causas: CausaCruce[] }) => (
  <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
    {causas.map((c) => <Chip key={c} size="small" color={COLOR_CAUSA[c]} variant="outlined" label={TEXTO_CAUSA[c]} sx={{ height: 20, fontSize: 11 }} />)}
  </Stack>
);

const CruceNominaPage = () => {
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [desde, setDesde] = useState(1);
  const [hasta, setHasta] = useState(Math.max(1, hoy.getMonth()));
  const [tolerancia, setTolerancia] = useState(0.05);
  const [periodos, setPeriodos] = useState<PeriodoIess[]>([]);
  const [subiendo, setSubiendo] = useState(false);
  const [cruzando, setCruzando] = useState(false);
  const [res, setRes] = useState<ResultadoCruce | null>(null);
  const [vista, setVista] = useState(0);
  const [verAvisos, setVerAvisos] = useState(false);
  const [dlgConfig, setDlgConfig] = useState(false);
  const [celda, setCelda] = useState<{ concepto: string; mes: number } | null>(null);
  const [empleado, setEmpleado] = useState<EmpleadoCruce | null>(null);
  const [filtro, setFiltro] = useState('');
  const [soloDif, setSoloDif] = useState<'dif' | 'todos'>('dif');
  const [filtroManual, setFiltroManual] = useState<'revisar' | 'esperados' | 'todos'>('revisar');

  const cargarPeriodos = () => periodosIess(anio).then(setPeriodos).catch(() => { /* el error ya se mostró */ });
  useEffect(() => { cargarPeriodos(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [anio]);

  const subir = async (archivo?: File | null) => {
    if (!archivo) return;
    setSubiendo(true);
    try {
      const r = await cargarIess(archivo);
      await cargarPeriodos();
      showAlert({
        title: 'Planilla del IESS cargada',
        message: `${r.filas} filas · periodos: ${r.periodos.map((p) => `${MESES[p.mes - 1]} ${p.anio}`).join(', ')}`,
        type: 'success', callBackFunction: false
      });
    } catch {
      /* el error ya se mostró */
    } finally {
      setSubiendo(false);
    }
  };

  const quitarPeriodo = async (p: PeriodoIess) => {
    if (!(await showAlertConfirm({ title: 'Quitar planilla', message: `¿Quitar la planilla del IESS de ${MESES[p.mes - 1]} ${p.anio}?`, type: 'warning' }))) return;
    try {
      await eliminarPeriodoIess(p.anio, p.mes);
      await cargarPeriodos();
    } catch {
      /* el error ya se mostró */
    }
  };

  const ejecutar = async () => {
    setCruzando(true);
    try {
      setRes(await cruzar(anio, desde, hasta, tolerancia));
    } catch {
      /* el error ya se mostró */
    } finally {
      setCruzando(false);
    }
  };

  const meses = res ? Array.from({ length: res.mesHasta - res.mesDesde + 1 }, (_, i) => res.mesDesde + i) : [];
  const nombre = useMemo(() => new Map(res?.empleados.map((e) => [e.cedula, e.nombre]) ?? []), [res]);
  const nombreConcepto = (c: string) => (c === BASE_IESS ? 'Base aportable IESS' : res?.conceptos.find((x) => x.codigo === c)?.nombre ?? c);
  const resumen = (c: string, m: number) => res?.resumen.find((x) => x.concepto === c && x.mes === m);
  const totalBase = (campo: 'rol' | 'contable' | 'iess') => res?.resumen.filter((x) => x.concepto === BASE_IESS).reduce((s, x) => s + (x[campo] ?? 0), 0) ?? 0;
  const conceptosTablero = res ? [BASE_IESS, ...res.conceptos.map((c) => c.codigo)] : [];

  const filasCelda: DetalleCruce[] = useMemo(() => (res && celda
    ? res.detalle.filter((d) => d.concepto === celda.concepto && d.mes === celda.mes && !d.cuadra)
      .sort((a, b) => Math.abs(b.diferencia) - Math.abs(a.diferencia))
    : []), [res, celda]);

  const empleadosFiltrados = useMemo(() => {
    if (!res) return [];
    const f = filtro.trim().toUpperCase();
    return res.empleados.filter((e) => (soloDif === 'todos' || e.mesesConDiferencia > 0) &&
      (!f || e.nombre.toUpperCase().includes(f) || e.cedula.startsWith(f)));
  }, [res, filtro, soloDif]);

  const manualesFiltrados: AsientoManual[] = useMemo(() => {
    if (!res) return [];
    const f = filtro.trim().toUpperCase();
    return res.asientosManuales.filter((a) => (filtroManual === 'todos' || (filtroManual === 'esperados') === a.esperado) &&
      (!f || (a.nombre ?? '').toUpperCase().includes(f) || (a.cedula ?? '').startsWith(f) || a.documento.includes(f) || (a.descripcion ?? '').toUpperCase().includes(f)));
  }, [res, filtro, filtroManual]);
  const manualesRevisar = res?.asientosManuales.filter((a) => !a.esperado) ?? [];

  return (
    <BasePage title="Cruce de nómina" showBreadcrumbs={false}>
      {/* ===== Parámetros ===== */}
      <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 3 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
          <TextField size="small" type="number" label="Año" value={anio} sx={{ width: { md: 100 } }} onChange={(e) => setAnio(Number(e.target.value))} />
          <TextField size="small" select label="Desde" value={desde} sx={{ width: { md: 140 } }} onChange={(e) => { const v = Number(e.target.value); setDesde(v); if (hasta < v) setHasta(v); }}>
            {MESES.map((m, i) => <MenuItem key={m} value={i + 1}>{m}</MenuItem>)}
          </TextField>
          <TextField size="small" select label="Hasta" value={hasta} sx={{ width: { md: 140 } }} onChange={(e) => setHasta(Number(e.target.value))}>
            {MESES.map((m, i) => <MenuItem key={m} value={i + 1} disabled={i + 1 < desde}>{m}</MenuItem>)}
          </TextField>
          <TextField size="small" type="number" label="Tolerancia" value={tolerancia} sx={{ width: { md: 110 } }}
            onChange={(e) => setTolerancia(Math.max(0, Number(e.target.value) || 0))}
            InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} inputProps={{ step: '0.01' }} />
          <Tooltip title="Consolidado de Planillas del portal del IESS (uno o varios meses). Los meses que trae reemplazan a los cargados.">
            <Button component="label" variant="outlined" disabled={subiendo}
              startIcon={subiendo ? <CircularProgress size={16} /> : <UploadFileIcon />} sx={{ textTransform: 'none' }}>
              Subir planilla IESS
              <input hidden type="file" accept=".xls,.xlsx" onChange={(e) => { subir(e.target.files?.[0]); e.target.value = ''; }} />
            </Button>
          </Tooltip>
          <Box sx={{ flex: 1 }} />
          <Button startIcon={<TuneIcon />} onClick={() => setDlgConfig(true)}>Configuración</Button>
          <Button variant="contained" size="large" disabled={cruzando} onClick={ejecutar}
            startIcon={cruzando ? <CircularProgress size={18} color="inherit" /> : <CompareArrowsIcon />}>Cruzar</Button>
        </Stack>
        <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mt: 1.5, flexWrap: 'wrap', rowGap: 0.75 }}>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>Planilla IESS {anio}:</Typography>
          {MESES.map((m, i) => {
            const p = periodos.find((x) => x.mes === i + 1);
            return p ? (
              <Tooltip key={m} title={`${p.empleados} empleados · $ ${money(p.sueldo)} · cargó ${p.usuario ?? ''} ${p.cargado ? new Date(p.cargado).toLocaleDateString('es-EC') : ''}`}>
                <Chip size="small" color="success" icon={<CheckCircleIcon />} label={m.slice(0, 3)} onDelete={() => quitarPeriodo(p)} />
              </Tooltip>
            ) : <Chip key={m} size="small" variant="outlined" label={m.slice(0, 3)} sx={{ color: 'text.disabled' }} />;
          })}
        </Stack>
      </Paper>

      {!res && !cruzando && (
        <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: 3, borderStyle: 'dashed' }}>
          <CompareArrowsIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
          <Typography sx={{ fontWeight: 600, mt: 1 }}>Rol de pagos vs contabilidad vs planilla del IESS</Typography>
          <Typography variant="body2" color="text.secondary">
            Suba la planilla del IESS de los meses a revisar (queda guardada), elija el rango y presione Cruzar.
          </Typography>
        </Paper>
      )}
      {cruzando && <LinearProgress sx={{ mb: 2 }} />}

      {res && (
        <>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
            <Kpi titulo="Base rol" valor={`$ ${money(totalBase('rol'))}`} color="info" detalle={`${MESES[res.mesDesde - 1]} a ${MESES[res.mesHasta - 1]}`} />
            <Kpi titulo="Base contable" valor={`$ ${money(totalBase('contable'))}`} color="primary" detalle={`Dif. vs rol $ ${money(totalBase('rol') - totalBase('contable'))}`} />
            <Kpi titulo="Planilla IESS" valor={`$ ${money(totalBase('iess'))}`} color="warning" detalle={`${res.mesesConIess.length} mes(es) cargados`} />
            <Kpi titulo="Empleados con diferencia" valor={res.empleados.filter((e) => e.mesesConDiferencia > 0).length}
              color="error" detalle={`de ${res.empleados.length} cruzados`} />
          </Stack>

          {res.advertencias.length > 0 && (
            <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ mb: 2, borderRadius: 2 }}
              action={<Button color="inherit" size="small" onClick={() => setVerAvisos(!verAvisos)}>{verAvisos ? 'Ocultar' : 'Ver'}</Button>}>
              {res.advertencias.length} observación(es)
              <Collapse in={verAvisos}><Box component="ul" sx={{ m: 0, mt: 1, pl: 2 }}>{res.advertencias.map((a) => <li key={a}>{a}</li>)}</Box></Collapse>
            </Alert>
          )}

          <Paper variant="outlined" sx={{ borderRadius: 3 }}>
            <Stack direction="row" alignItems="center" sx={{ px: 1.5, borderBottom: 1, borderColor: 'divider' }}>
              <Tabs value={vista} onChange={(_, v) => setVista(v)} sx={{ flex: 1 }}>
                <Tab label="Tablero mensual" />
                <Tab label="Por empleado" />
                <Tab label={<Stack direction="row" spacing={0.75} alignItems="center"><span>Asientos manuales</span>
                  {manualesRevisar.length > 0 && <Chip size="small" color="error" label={manualesRevisar.length} sx={{ height: 18, fontSize: 11 }} />}</Stack>} />
              </Tabs>
              <Button startIcon={<DownloadIcon />} onClick={() => excelCruce(res.anio, res.mesDesde, res.mesHasta, res.tolerancia).catch(() => { /* el error ya se mostró */ })}>
                Excel
              </Button>
            </Stack>

            {vista === 0 && (
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ '& td, & th': { whiteSpace: 'nowrap' } }}>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ minWidth: 230, position: 'sticky', left: 0, bgcolor: 'background.paper', zIndex: 2 }}>Concepto</TableCell>
                      {meses.map((m) => (
                        <TableCell key={m} align="right">
                          {MESES[m - 1].slice(0, 3)}
                          {res.mesesConIess.includes(m) && <Typography component="span" sx={{ fontSize: 10, color: 'success.main', ml: 0.5 }}>IESS</Typography>}
                        </TableCell>
                      ))}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {conceptosTablero.map((c) => {
                      const esBase = c === BASE_IESS;
                      const lineas: { t: string; v: (m: number) => number | null | undefined; sub?: boolean; dif?: boolean; contra?: 'contable' | 'iess' }[] = [
                        { t: 'Rol', v: (m) => resumen(c, m)?.rol },
                        { t: 'Contable (mayor)', v: (m) => resumen(c, m)?.contable },
                        { t: '· Rol de pagos', v: (m) => resumen(c, m)?.contableNomina, sub: true },
                        { t: '· Liquidaciones de haberes', v: (m) => resumen(c, m)?.contableLiquidacion, sub: true },
                        { t: '· Asientos manuales', v: (m) => resumen(c, m)?.contableManual, sub: true },
                        { t: '· Otros documentos', v: (m) => resumen(c, m)?.contableOtro, sub: true },
                        { t: '  de ellos ajustes esperados', v: (m) => resumen(c, m)?.manualEsperado, sub: true },
                        ...(esBase ? [{ t: 'Planilla IESS', v: (m: number) => resumen(c, m)?.iess }] : []),
                        { t: 'Dif. rol − contable', v: (m: number) => resumen(c, m)?.difRolContable, dif: true, contra: 'contable' as const },
                        ...(esBase ? [{ t: 'Dif. rol − IESS', v: (m: number) => resumen(c, m)?.difRolIess, dif: true, contra: 'iess' as const }] : [])
                      ];
                      // Las sublíneas por origen solo se muestran si en algún mes tienen valor
                      const visibles = lineas.filter((l) => !l.sub || meses.some((m) => Math.abs(l.v(m) ?? 0) > 0.004));
                      return (
                        <Fragment key={c}>
                          <TableRow sx={(t) => ({ bgcolor: alpha(t.palette.primary.main, esBase ? 0.1 : 0.04) })}>
                            <TableCell colSpan={meses.length + 1} sx={{ fontWeight: 800, position: 'sticky', left: 0 }}>{nombreConcepto(c)}</TableCell>
                          </TableRow>
                          {visibles.map((l) => (
                            <TableRow key={l.t} hover>
                              <TableCell sx={{ pl: l.sub ? 5 : 3, fontSize: l.sub ? 11.5 : 12.5, color: l.sub ? 'text.secondary' : undefined, fontWeight: l.dif ? 700 : 400, position: 'sticky', left: 0, bgcolor: 'background.paper', whiteSpace: 'pre' }}>{l.t}</TableCell>
                              {meses.map((m) => (
                                <TableCell key={m} align="right" sx={{ fontSize: l.sub ? 11.5 : 12.5, color: l.sub ? 'text.secondary' : undefined, fontVariantNumeric: 'tabular-nums' }}>
                                  {l.dif
                                    ? <Dif v={l.v(m)} tol={res.tolerancia} empleados={resumen(c, m)?.empleadosConDiferencia} onClick={() => setCelda({ concepto: c, mes: m })} />
                                    : (l.v(m) == null || (l.sub && !l.v(m)) ? <Typography sx={{ fontSize: 12, color: 'text.disabled' }}>—</Typography> : money(l.v(m)))}
                                </TableCell>
                              ))}
                            </TableRow>
                          ))}
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </Box>
            )}

            {vista === 1 && (
              <Box sx={{ p: 1.5 }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 1.5 }}>
                  <ToggleButtonGroup size="small" exclusive value={soloDif} onChange={(_, v) => v && setSoloDif(v)}>
                    <ToggleButton value="dif" sx={{ textTransform: 'none' }}>Con diferencias</ToggleButton>
                    <ToggleButton value="todos" sx={{ textTransform: 'none' }}>Todos</ToggleButton>
                  </ToggleButtonGroup>
                  <TextField size="small" placeholder="Buscar nombre o cédula" value={filtro} onChange={(e) => setFiltro(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} sx={{ maxWidth: 360, flex: 1 }} />
                </Stack>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Empleado</TableCell><TableCell>Área</TableCell>
                      <TableCell align="center">Meses con diferencia</TableCell><TableCell align="right">Diferencias acumuladas</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {empleadosFiltrados.slice(0, 300).map((e) => (
                      <TableRow key={e.cedula} hover sx={{ cursor: 'pointer' }} onClick={() => setEmpleado(e)}>
                        <TableCell>
                          <Stack direction="row" spacing={1.25} alignItems="center">
                            <Avatar sx={{ width: 28, height: 28, fontSize: 11.5, bgcolor: e.mesesConDiferencia ? 'error.light' : 'success.light' }}>{iniciales(e.nombre)}</Avatar>
                            <Box>
                              <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{e.nombre}</Typography>
                              <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{e.cedula}</Typography>
                            </Box>
                          </Stack>
                        </TableCell>
                        <TableCell sx={{ fontSize: 12.5 }}>{e.area ?? ''}</TableCell>
                        <TableCell align="center">
                          {e.mesesConDiferencia ? <Chip size="small" color="error" variant="outlined" label={e.mesesConDiferencia} />
                            : <CheckCircleIcon fontSize="small" color="success" />}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 700 }}>{e.totalDiferencia ? `$ ${money(e.totalDiferencia)}` : '—'}</TableCell>
                      </TableRow>
                    ))}
                    {empleadosFiltrados.length === 0 && <TableRow><TableCell colSpan={4} align="center" sx={{ py: 4, color: 'text.secondary' }}>Sin empleados en esta vista</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </Box>
            )}
            {vista === 2 && (
              <Box sx={{ p: 1.5 }}>
                <Alert severity="info" sx={{ mb: 1.5, borderRadius: 2 }}>
                  Asientos manuales (diario) en las cuentas del cruce. Los que coinciden con un texto de "Asientos manuales esperados"
                  ({res.reglasManual.map((r) => r.texto).join(', ') || 'ninguno'}) no cuentan como diferencia; los demás hay que revisarlos.
                </Alert>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 1.5 }}>
                  <ToggleButtonGroup size="small" exclusive value={filtroManual} onChange={(_, v) => v && setFiltroManual(v)}>
                    <ToggleButton value="revisar" sx={{ textTransform: 'none' }}>Por revisar ({manualesRevisar.length})</ToggleButton>
                    <ToggleButton value="esperados" sx={{ textTransform: 'none' }}>Esperados ({res.asientosManuales.length - manualesRevisar.length})</ToggleButton>
                    <ToggleButton value="todos" sx={{ textTransform: 'none' }}>Todos</ToggleButton>
                  </ToggleButtonGroup>
                  <TextField size="small" placeholder="Buscar empleado, asiento o descripción" value={filtro} onChange={(e) => setFiltro(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} sx={{ maxWidth: 380, flex: 1 }} />
                  <Box sx={{ flex: 1 }} />
                  <Typography sx={{ alignSelf: 'center', fontWeight: 700 }}>Total: $ {money(manualesFiltrados.reduce((s, a) => s + a.valor, 0))}</Typography>
                </Stack>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small" sx={{ '& td, & th': { whiteSpace: 'nowrap' } }}>
                    <TableHead>
                      <TableRow>
                        <TableCell>Fecha</TableCell><TableCell>Asiento</TableCell><TableCell>Empleado</TableCell><TableCell>Cuenta</TableCell>
                        <TableCell>Descripción</TableCell><TableCell align="right">Valor</TableCell><TableCell>Estado</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {manualesFiltrados.slice(0, 500).map((a, i) => (
                        <TableRow key={`${a.documento}-${i}`} hover sx={{ cursor: a.cedula ? 'pointer' : 'default' }}
                          onClick={() => { const e = res.empleados.find((x) => x.cedula === a.cedula); if (e) setEmpleado(e); }}>
                          <TableCell sx={{ fontSize: 12.5 }}>{new Date(a.fecha).toLocaleDateString('es-EC', { timeZone: 'UTC' })}</TableCell>
                          <TableCell sx={{ fontSize: 12.5, fontWeight: 700 }}>{a.documento}</TableCell>
                          <TableCell>
                            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{a.nombre ?? '(sin tercero)'}</Typography>
                            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{a.cedula ?? ''}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography sx={{ fontSize: 12.5 }}>{a.cuenta}</Typography>
                            <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{nombreConcepto(a.concepto)}</Typography>
                          </TableCell>
                          <TableCell sx={{ fontSize: 12.5, whiteSpace: 'normal !important', minWidth: 260 }}>{a.descripcion}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700, color: a.valor < 0 ? 'error.main' : undefined }}>{money(a.valor)}</TableCell>
                          <TableCell>
                            {a.esperado
                              ? <Tooltip title={`Coincide con "${a.regla}"`}><Chip size="small" color="info" variant="outlined" label="Ajuste esperado" /></Tooltip>
                              : <Chip size="small" color="error" variant="outlined" label="Revisar" />}
                          </TableCell>
                        </TableRow>
                      ))}
                      {manualesFiltrados.length === 0 && <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>Sin asientos manuales en esta vista</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </Box>
              </Box>
            )}
          </Paper>
        </>
      )}

      {/* ===== Detalle de una celda del tablero ===== */}
      <Dialog open={!!celda} onClose={() => setCelda(null)} maxWidth="md" fullWidth>
        {celda && res && (
          <>
            <DialogTitle>
              {nombreConcepto(celda.concepto)} · {MESES[celda.mes - 1]} {res.anio}
              <Typography variant="body2" color="text.secondary">{filasCelda.length} empleado(s) con diferencia</Typography>
            </DialogTitle>
            <DialogContent sx={{ pt: '10px !important' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Empleado</TableCell><TableCell align="right">Rol</TableCell><TableCell align="right">Contable</TableCell>
                    <TableCell align="right">De ello manual</TableCell>
                    {celda.concepto === BASE_IESS && <TableCell align="right">IESS</TableCell>}
                    <TableCell align="right">Diferencia</TableCell><TableCell>Posible causa</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filasCelda.map((d) => (
                    <TableRow key={d.cedula} hover sx={{ cursor: 'pointer' }}
                      onClick={() => { const e = res.empleados.find((x) => x.cedula === d.cedula); if (e) { setCelda(null); setEmpleado(e); } }}>
                      <TableCell>
                        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{nombre.get(d.cedula) ?? d.cedula}</Typography>
                        <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{d.cedula}</Typography>
                      </TableCell>
                      <TableCell align="right">{money(d.rol)}</TableCell>
                      <TableCell align="right">{money(d.contable)}</TableCell>
                      <TableCell align="right" sx={{ color: 'text.secondary' }}>
                        {d.manual ? <Tooltip title={d.manualEsperado ? `Ajuste esperado: ${money(d.manualEsperado)}` : 'Asiento manual a revisar'}><span>{money(d.manual)}</span></Tooltip> : '—'}
                      </TableCell>
                      {celda.concepto === BASE_IESS && <TableCell align="right">{d.iess == null ? '—' : money(d.iess)}</TableCell>}
                      <TableCell align="right" sx={{ fontWeight: 800, color: 'error.main' }}>{money(d.diferencia)}</TableCell>
                      <TableCell><Causas causas={d.causas} /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}><Button variant="outlined" onClick={() => setCelda(null)}>Cerrar</Button></DialogActions>
          </>
        )}
      </Dialog>

      {/* ===== Detalle de un empleado: conceptos × meses ===== */}
      <Dialog open={!!empleado} onClose={() => setEmpleado(null)} maxWidth="lg" fullWidth>
        {empleado && res && (
          <>
            <DialogTitle>
              {empleado.nombre}
              <Typography variant="body2" color="text.secondary">{empleado.cedula}{empleado.area ? ` · ${empleado.area}` : ''}</Typography>
            </DialogTitle>
            <DialogContent sx={{ pt: '10px !important' }}>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" sx={{ '& td, & th': { whiteSpace: 'nowrap' } }}>
                  <TableHead>
                    <TableRow>
                      <TableCell>Concepto</TableCell>
                      {meses.map((m) => <TableCell key={m} align="right">{MESES[m - 1].slice(0, 3)}</TableCell>)}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {conceptosTablero.map((c) => {
                      const filas = res.detalle.filter((d) => d.cedula === empleado.cedula && d.concepto === c);
                      if (!filas.length) return null;
                      const esBase = c === BASE_IESS;
                      const d = (m: number) => filas.find((x) => x.mes === m);
                      return (
                        <Fragment key={c}>
                          <TableRow sx={(t) => ({ bgcolor: alpha(t.palette.primary.main, 0.06) })}>
                            <TableCell colSpan={meses.length + 1} sx={{ fontWeight: 800 }}>{nombreConcepto(c)}</TableCell>
                          </TableRow>
                          {[['Rol', 'rol'], ['Contable', 'contable'], ...(esBase ? [['IESS', 'iess']] : [])].map(([t, k]) => (
                            <TableRow key={t}>
                              <TableCell sx={{ pl: 3, fontSize: 12.5 }}>{t}</TableCell>
                              {meses.map((m) => {
                                const x = d(m);
                                const v = x ? (x as unknown as Record<string, number | null | undefined>)[k] : undefined;
                                return <TableCell key={m} align="right" sx={{ fontSize: 12.5 }}>{v == null ? '—' : money(v)}</TableCell>;
                              })}
                            </TableRow>
                          ))}
                          <TableRow>
                            <TableCell sx={{ pl: 3, fontSize: 12.5, fontWeight: 700 }}>Estado</TableCell>
                            {meses.map((m) => {
                              const x = d(m);
                              return (
                                <TableCell key={m} align="right">
                                  {!x ? '—' : x.cuadra ? <CheckCircleIcon fontSize="small" color="success" /> : (
                                    <Tooltip title={x.causas.map((c2) => TEXTO_CAUSA[c2]).join(' · ')}>
                                      <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="flex-end">
                                        <ErrorOutlineIcon fontSize="small" color="error" />
                                        <Typography sx={{ fontSize: 12, fontWeight: 700, color: 'error.main' }}>{money(x.diferencia)}</Typography>
                                      </Stack>
                                    </Tooltip>
                                  )}
                                </TableCell>
                              );
                            })}
                          </TableRow>
                        </Fragment>
                      );
                    })}
                  </TableBody>
                </Table>
              </Box>
              <Typography variant="caption" color="text.secondary">Pase el cursor sobre una diferencia para ver la posible causa.</Typography>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}><Button variant="outlined" onClick={() => setEmpleado(null)}>Cerrar</Button></DialogActions>
          </>
        )}
      </Dialog>

      <ConfiguracionCruceDialog open={dlgConfig} onClose={() => setDlgConfig(false)} onGuardado={() => { if (res) ejecutar(); }} />
    </BasePage>
  );
};

export default CruceNominaPage;
