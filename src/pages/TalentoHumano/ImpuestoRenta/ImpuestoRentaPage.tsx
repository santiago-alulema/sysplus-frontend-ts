import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Switch,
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
import CalculateIcon from '@mui/icons-material/Calculate';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import DownloadIcon from '@mui/icons-material/Download';
import SaveIcon from '@mui/icons-material/Save';
import TuneIcon from '@mui/icons-material/Tune';
import SearchIcon from '@mui/icons-material/Search';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import BasePage from '@/componentesCommons/BasePage';
import { showAlert } from '@/utils/modalAlerts';
import ParametrosImpuestoRentaDialog from './ParametrosImpuestoRentaDialog';
import type { CalculoIRGuardado, EmpleadoIR, EmpleadoIRIn, EntradaIR, ResultadoIR } from './impuestoRenta.models';
import {
  calcularIR,
  descargarPlantilla,
  excelIR,
  excelIRGuardado,
  guardarIR,
  historialIR,
  obtenerIR,
  prepararIR
} from './impuestoRenta.service';

const money = (v?: number) => (v ?? 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const iniciales = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('');
const hoy = new Date();

const Kpi = ({ titulo, valor, detalle, color = 'primary', destacado }: {
  titulo: string; valor: ReactNode; detalle?: ReactNode; color?: 'primary' | 'success' | 'error' | 'info' | 'warning'; destacado?: boolean;
}) => (
  <Paper variant="outlined" sx={(t) => ({
    p: 1.75, flex: 1, minWidth: 150, borderRadius: 3,
    borderColor: destacado ? t.palette[color].main : t.palette.divider,
    bgcolor: destacado ? t.palette[color].main : alpha(t.palette[color].main, 0.05),
    color: destacado ? t.palette[color].contrastText : undefined
  })}>
    <Typography sx={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, textTransform: 'uppercase', letterSpacing: 0.4 }}>{titulo}</Typography>
    <Typography sx={{ fontSize: destacado ? 24 : 20, fontWeight: 800, lineHeight: 1.3, fontVariantNumeric: 'tabular-nums' }}>{valor}</Typography>
    {detalle && <Typography sx={{ fontSize: 12, opacity: 0.8 }}>{detalle}</Typography>}
  </Paper>
);

/** Paso del cálculo en el detalle de un colaborador. */
const Paso = ({ n, titulo, children, total }: { n: number; titulo: string; children?: ReactNode; total?: ReactNode }) => (
  <Stack direction="row" spacing={1.5} sx={{ py: 1 }}>
    <Avatar sx={{ width: 26, height: 26, fontSize: 13, bgcolor: 'primary.main' }}>{n}</Avatar>
    <Box sx={{ flex: 1 }}>
      <Stack direction="row" justifyContent="space-between">
        <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{titulo}</Typography>
        {total && <Typography sx={{ fontWeight: 800, fontSize: 14, fontVariantNumeric: 'tabular-nums' }}>{total}</Typography>}
      </Stack>
      <Box sx={{ fontSize: 12.5, color: 'text.secondary' }}>{children}</Box>
    </Box>
  </Stack>
);

const ImpuestoRentaPage = () => {
  const [vista, setVista] = useState(0);
  const [anio, setAnio] = useState(hoy.getFullYear());
  const [mes, setMes] = useState(hoy.getMonth() + 1);
  const [proyectarVariables, setProyectarVariables] = useState(false);
  const [cierreAnual, setCierreAnual] = useState(false);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [preparando, setPreparando] = useState(false);

  const [entrada, setEntrada] = useState<EntradaIR | null>(null);
  const [res, setRes] = useState<ResultadoIR | null>(null);
  const [recalculando, setRecalculando] = useState(false);
  const version = useRef(0);

  const [filtro, setFiltro] = useState('');
  const [ver, setVer] = useState<'descontar' | 'todos' | 'sinFormulario'>('descontar');
  const [detalle, setDetalle] = useState<EmpleadoIR | null>(null);
  const [verAvisos, setVerAvisos] = useState(false);
  const [dlgParametros, setDlgParametros] = useState(false);
  const [dlgGuardar, setDlgGuardar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [historial, setHistorial] = useState<CalculoIRGuardado[]>([]);

  // Recalcula al editar cargas, gastos o sueldos
  useEffect(() => {
    if (!entrada || !res || entrada === res.entrada) return;
    const v = ++version.current;
    const t = setTimeout(async () => {
      setRecalculando(true);
      try {
        const r = await calcularIR(entrada);
        if (v === version.current) {
          r.cedulasNoEncontradas = res.cedulasNoEncontradas;
          setRes(r);
        }
      } catch {
        /* el error ya se mostró */
      } finally {
        if (v === version.current) setRecalculando(false);
      }
    }, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entrada]);

  useEffect(() => {
    if (vista === 1) historialIR().then(setHistorial).catch(() => { /* el error ya se mostró */ });
  }, [vista]);

  // El detalle abierto se mantiene sincronizado con el último cálculo
  useEffect(() => {
    if (detalle && res) setDetalle(res.empleados.find((x) => x.datos.cedula === detalle.datos.cedula) ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [res]);

  const aplicar = (r: ResultadoIR) => {
    version.current++;
    setRes(r);
    setEntrada(r.entrada);
  };

  const preparar = async () => {
    setPreparando(true);
    try {
      aplicar(await prepararIR(anio, mes, proyectarVariables, archivo, cierreAnual));
      setVer('descontar');
    } catch {
      /* el error ya se mostró */
    } finally {
      setPreparando(false);
    }
  };

  const editarEmpleado = (cedula: string, cambio: Partial<EmpleadoIRIn>) =>
    setEntrada((e) => (e ? { ...e, empleados: e.empleados.map((x) => (x.cedula === cedula ? { ...x, ...cambio } : x)) } : e));

  const filas = useMemo(() => {
    if (!res) return [];
    const f = filtro.trim().toUpperCase();
    return res.empleados.filter((x) =>
      (ver === 'todos' || (ver === 'descontar' ? x.debeDescontar : !x.datos.tieneFormulario)) &&
      (!f || x.datos.nombre.toUpperCase().includes(f) || x.datos.cedula.startsWith(f)));
  }, [res, filtro, ver]);

  const guardar = async () => {
    if (!entrada) return;
    setGuardando(true);
    try {
      const g = await guardarIR(entrada);
      setDlgGuardar(false);
      showAlert({ title: 'Cálculo guardado', message: `N° ${g.id} · ${g.aDescontar} colaboradores a descontar · $ ${money(g.retencionMensual)} mensual`, type: 'success', callBackFunction: false });
    } catch {
      /* el error ya se mostró */
    } finally {
      setGuardando(false);
    }
  };

  const abrir = async (id: number) => {
    try {
      const r = await obtenerIR(id);
      aplicar(r);
      setAnio(r.entrada.anio);
      setMes(r.entrada.mes);
      setProyectarVariables(r.entrada.proyectarVariables);
      setCierreAnual(!!r.entrada.cierreAnual);
      setVista(0);
    } catch {
      /* el error ya se mostró */
    }
  };

  const mesesRestantes = 12 - mes + 1;

  return (
    <BasePage title="Impuesto a la renta" showBreadcrumbs={false}>
      <Stack direction="row" alignItems="center" sx={{ mb: 2 }}>
        <Tabs value={vista} onChange={(_, v) => setVista(v)} sx={{ flex: 1 }}>
          <Tab icon={<CalculateIcon fontSize="small" />} iconPosition="start" label="Calcular" />
          <Tab icon={<ReceiptLongOutlinedIcon fontSize="small" />} iconPosition="start" label="Historial" />
        </Tabs>
        <Button startIcon={<TuneIcon />} onClick={() => setDlgParametros(true)}>Parámetros y tabla SRI</Button>
      </Stack>

      {vista === 0 && (
        <>
          {/* ===== 1. Periodo y archivo ===== */}
          <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 3 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
              <TextField size="small" type="number" label="Año" value={anio} sx={{ width: { md: 110 } }}
                onChange={(e) => setAnio(Number(e.target.value))} />
              <TextField size="small" select label="Retener desde" value={cierreAnual ? 12 : mes} sx={{ width: { md: 170 } }} disabled={cierreAnual}
                helperText={cierreAnual ? 'Enero a diciembre (roles reales)' : `${mesesRestantes} mes(es) para retener`}
                onChange={(e) => setMes(Number(e.target.value))}>
                {MESES.map((m, i) => <MenuItem key={m} value={i + 1}>{m}</MenuItem>)}
              </TextField>
              <Tooltip title="Excel con Cédula, Cargas y Gastos personales proyectados (formulario SRI-GP)">
                <Button component="label" variant="outlined" color={archivo ? 'success' : 'primary'}
                  startIcon={archivo ? <CheckCircleIcon /> : <UploadFileIcon />}
                  sx={{ textTransform: 'none', maxWidth: { md: 260 }, justifyContent: 'flex-start' }}>
                  <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {archivo ? archivo.name : 'Gastos personales (Excel)'}
                  </Box>
                  <input hidden type="file" accept=".xls,.xlsx" onChange={(e) => { setArchivo(e.target.files?.[0] ?? null); e.target.value = ''; }} />
                </Button>
              </Tooltip>
              <Button size="small" startIcon={<DescriptionOutlinedIcon />}
                onClick={() => descargarPlantilla().catch(() => { /* el error ya se mostró */ })}>
                Plantilla
              </Button>
              <Tooltip title="Además del sueldo, proyecta el promedio mensual de comisiones, horas extras y bonos del año">
                <FormControlLabel sx={{ m: 0 }} control={<Switch size="small" checked={proyectarVariables && !cierreAnual} disabled={cierreAnual}
                  onChange={(e) => setProyectarVariables(e.target.checked)} />} label="Proyectar variables" />
              </Tooltip>
              <Tooltip title="Usa los 12 roles reales del año (incluye a quienes salieron), sin proyectar nada. Muestra el saldo que falta retener o lo retenido de más.">
                <FormControlLabel sx={{ m: 0 }} control={<Checkbox size="small" checked={cierreAnual}
                  onChange={(e) => setCierreAnual(e.target.checked)} />} label="Cierre anual" />
              </Tooltip>
              <Box sx={{ flex: 1 }} />
              <Button variant="contained" size="large" disabled={preparando} onClick={preparar}
                startIcon={preparando ? <CircularProgress size={18} color="inherit" /> : <CalculateIcon />}>
                Calcular
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {cierreAnual
                ? `Cierre anual ${anio}: se toman los roles reales de enero a diciembre de Openbravo, sin proyección, incluidos quienes salieron en el año.`
                : `Lo pagado de enero a ${mes > 1 ? MESES[mes - 2].toLowerCase() : '—'} se toma de los roles de Openbravo; desde ${MESES[mes - 1].toLowerCase()} se proyecta el sueldo actual.`}
            </Typography>
          </Paper>

          {!res && !preparando && (
            <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: 3, borderStyle: 'dashed' }}>
              <CalculateIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
              <Typography sx={{ fontWeight: 600, mt: 1 }}>Elija el año, el mes desde el que se retiene y suba los gastos personales</Typography>
              <Typography variant="body2" color="text.secondary">
                Se calculan todos los colaboradores activos. Quienes no estén en el Excel se calculan sin rebaja por gastos personales.
              </Typography>
            </Paper>
          )}

          {res && entrada && (
            <>
              <Box sx={{ height: 4, mb: 1 }}>{recalculando && <LinearProgress />}</Box>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
                <Kpi titulo="Colaboradores" valor={res.totalEmpleados} color="info"
                  detalle={`${res.totalEmpleados - res.sinFormulario} con formulario de gastos`} />
                <Kpi titulo="Sin formulario" valor={res.sinFormulario} color="warning" detalle="Calculados sin rebaja" />
                <Kpi titulo="Impuesto anual" valor={`$ ${money(res.totalImpuestoAnual)}`} color="error" detalle={`Año ${res.entrada.anio}`} />
                <Kpi titulo="A descontar" valor={res.aDescontar} destacado detalle="colaboradores con retención" />
                <Kpi titulo={res.entrada.cierreAnual ? 'Saldo a retener' : 'Retención mensual'} valor={`$ ${money(res.totalRetencionMensual)}`} destacado color="warning"
                  detalle={res.entrada.cierreAnual ? `cierre anual ${res.entrada.anio}` : `desde ${MESES[res.entrada.mes - 1].toLowerCase()} · ${12 - res.entrada.mes + 1} meses`} />
              </Stack>

              {res.advertencias.length > 0 && (
                <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ mb: 2, borderRadius: 2 }}
                  action={<Button color="inherit" size="small" onClick={() => setVerAvisos(!verAvisos)}>{verAvisos ? 'Ocultar' : 'Ver'}</Button>}>
                  {res.advertencias.length} observación(es)
                  <Collapse in={verAvisos}><Box component="ul" sx={{ m: 0, mt: 1, pl: 2 }}>{res.advertencias.map((a) => <li key={a}>{a}</li>)}</Box></Collapse>
                </Alert>
              )}

              <Paper variant="outlined" sx={{ borderRadius: 3 }}>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} sx={{ p: 1.5, borderBottom: 1, borderColor: 'divider' }}>
                  <ToggleButtonGroup size="small" exclusive value={ver} onChange={(_, v) => v && setVer(v)}>
                    <ToggleButton value="descontar" sx={{ textTransform: 'none' }}>A descontar ({res.aDescontar})</ToggleButton>
                    <ToggleButton value="sinFormulario" sx={{ textTransform: 'none' }}>Sin formulario ({res.sinFormulario})</ToggleButton>
                    <ToggleButton value="todos" sx={{ textTransform: 'none' }}>Todos ({res.totalEmpleados})</ToggleButton>
                  </ToggleButtonGroup>
                  <TextField size="small" placeholder="Buscar nombre o cédula" value={filtro} onChange={(e) => setFiltro(e.target.value)}
                    InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
                    sx={{ flex: 1, maxWidth: 360 }} />
                  <Box sx={{ flex: 1 }} />
                  <Button variant="outlined" startIcon={<DownloadIcon />} onClick={() => excelIR(entrada).catch(() => { /* el error ya se mostró */ })}>Excel</Button>
                  <Button variant="contained" startIcon={<SaveIcon />} onClick={() => setDlgGuardar(true)}>Guardar</Button>
                </Stack>
                <Box sx={{ overflowX: 'auto' }}>
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        <TableCell>Colaborador</TableCell>
                        <TableCell align="center">Cargas</TableCell>
                        <TableCell align="right">Ingresos año</TableCell>
                        <TableCell align="right">Base imponible</TableCell>
                        <TableCell align="right">Impuesto causado</TableCell>
                        <TableCell align="right">Rebaja</TableCell>
                        <TableCell align="right">Impuesto</TableCell>
                        <TableCell align="right">Retenido</TableCell>
                        <TableCell align="right">{res.entrada.cierreAnual ? 'Saldo a retener' : 'Retención mensual'}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {filas.map((x) => (
                        <TableRow key={x.datos.cedula} hover sx={{ cursor: 'pointer' }} onClick={() => setDetalle(x)}>
                          <TableCell>
                            <Stack direction="row" spacing={1.25} alignItems="center">
                              <Avatar sx={{ width: 30, height: 30, fontSize: 12, bgcolor: x.debeDescontar ? 'warning.main' : 'grey.400' }}>
                                {iniciales(x.datos.nombre)}
                              </Avatar>
                              <Box>
                                <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{x.datos.nombre}</Typography>
                                <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
                                  {x.datos.cedula}{x.datos.cargo ? ` · ${x.datos.cargo}` : ''}
                                  {!x.datos.tieneFormulario && <Chip size="small" label="Sin formulario" color="warning" variant="outlined" sx={{ ml: 1, height: 18, fontSize: 10.5 }} />}
                                </Typography>
                              </Box>
                            </Stack>
                          </TableCell>
                          <TableCell align="center">{x.datos.cargas}</TableCell>
                          <TableCell align="right">{money(x.totalIngresos)}</TableCell>
                          <TableCell align="right">{money(x.baseImponible)}</TableCell>
                          <TableCell align="right">{money(x.impuestoCausado)}</TableCell>
                          <TableCell align="right" sx={{ color: 'success.main' }}>{x.rebaja > 0 ? `− ${money(x.rebaja)}` : '—'}</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>{money(x.impuestoAPagar)}</TableCell>
                          <TableCell align="right">{money(x.datos.retenidoAcumulado)}</TableCell>
                          <TableCell align="right">
                            {x.debeDescontar
                              ? <Chip color="warning" label={`$ ${money(x.retencionMensual)}`} sx={{ fontWeight: 800 }} />
                              : <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>{x.retenidoEnExceso > 0 ? `Exceso ${money(x.retenidoEnExceso)}` : 'No retiene'}</Typography>}
                          </TableCell>
                        </TableRow>
                      ))}
                      {filas.length === 0 && (
                        <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4, color: 'text.secondary' }}>Sin colaboradores en esta vista</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </Box>
              </Paper>
            </>
          )}
        </>
      )}

      {vista === 1 && (
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>N°</TableCell><TableCell>Periodo</TableCell><TableCell align="right">Colaboradores</TableCell>
                <TableCell align="right">A descontar</TableCell><TableCell align="right">Retención mensual</TableCell>
                <TableCell align="right">Impuesto anual</TableCell><TableCell>Registró</TableCell><TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {historial.map((h) => (
                <TableRow key={h.id} hover>
                  <TableCell>{h.id}</TableCell>
                  <TableCell>{h.anio} · desde {MESES[h.mes - 1].toLowerCase()}{h.observacion && <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{h.observacion}</Typography>}</TableCell>
                  <TableCell align="right">{h.empleados}</TableCell>
                  <TableCell align="right">{h.aDescontar}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>$ {money(h.retencionMensual)}</TableCell>
                  <TableCell align="right">$ {money(h.impuestoAnual)}</TableCell>
                  <TableCell>{h.usuario}<Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{new Date(h.fecha).toLocaleString('es-EC')}</Typography></TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Button size="small" onClick={() => abrir(h.id)}>Abrir</Button>
                    <Button size="small" startIcon={<DownloadIcon />} onClick={() => excelIRGuardado(h.id).catch(() => { /* el error ya se mostró */ })}>Excel</Button>
                  </TableCell>
                </TableRow>
              ))}
              {historial.length === 0 && <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>Sin cálculos guardados</TableCell></TableRow>}
            </TableBody>
          </Table>
        </Paper>
      )}

      {/* ===== Detalle de un colaborador ===== */}
      <Dialog open={!!detalle} onClose={() => setDetalle(null)} maxWidth="sm" fullWidth>
        {detalle && res && (
          <>
            <DialogTitle>
              {detalle.datos.nombre}
              <Typography variant="body2" color="text.secondary">
                {detalle.datos.cedula}{detalle.datos.cargo ? ` · ${detalle.datos.cargo}` : ''}{detalle.datos.agencia ? ` · ${detalle.datos.agencia}` : ''}
              </Typography>
            </DialogTitle>
            <DialogContent sx={{ pt: '10px !important' }}>
              <Stack direction="row" spacing={1.5} sx={{ mb: 1 }}>
                <TextField size="small" type="number" label="Cargas" value={detalle.datos.cargas} sx={{ width: 100 }}
                  onChange={(e) => editarEmpleado(detalle.datos.cedula, { cargas: Math.max(0, Number(e.target.value) || 0), tieneFormulario: true })} />
                <TextField size="small" type="number" label="Gastos personales" value={detalle.datos.gastosPersonales}
                  onChange={(e) => editarEmpleado(detalle.datos.cedula, { gastosPersonales: Math.max(0, Number(e.target.value) || 0), tieneFormulario: true })}
                  InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} />
                <TextField size="small" type="number" label="Sueldo a proyectar" value={detalle.datos.sueldoProyectado}
                  onChange={(e) => editarEmpleado(detalle.datos.cedula, { sueldoProyectado: Math.max(0, Number(e.target.value) || 0) })}
                  InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} />
              </Stack>
              <Divider />
              <Paso n={1} titulo="Ingresos del año" total={`$ ${money(detalle.totalIngresos)}`}>
                En roles ({detalle.datos.mesesConRol} meses): $ {money(detalle.datos.ingresosAcumulados)}<br />
                {!res.entrada.cierreAnual && <>Proyectado: {res.entrada.proyectarVariables ? `(sueldo ${money(detalle.datos.sueldoProyectado)} + variables ${money(detalle.datos.variablesPromedio)})` : `sueldo ${money(detalle.datos.sueldoProyectado)}`} × {detalle.mesesRestantes} meses = $ {money(detalle.ingresosProyectados)}</>}
                {detalle.datos.ingresosOtrosEmpleadores > 0 && <><br />Otros empleadores: $ {money(detalle.datos.ingresosOtrosEmpleadores)}</>}
              </Paso>
              <Paso n={2} titulo="(−) Aporte personal IESS" total={`$ ${money(detalle.totalAporteIess)}`}>
                Ya aportado: $ {money(detalle.datos.aporteIessAcumulado)} · proyectado {res.parametros.porcentajeAporteIess}%: $ {money(detalle.aporteIessProyectado)}
              </Paso>
              <Paso n={3} titulo="Base imponible" total={`$ ${money(detalle.baseImponible)}`} />
              <Paso n={4} titulo="Impuesto causado" total={`$ ${money(detalle.impuestoCausado)}`}>
                Tramo desde $ {money(detalle.tramoFraccionBasica)}: impuesto de la fracción + {detalle.tramoPorcentaje}% del excedente
              </Paso>
              <Paso n={5} titulo="(−) Rebaja por gastos personales" total={`$ ${money(detalle.rebaja)}`}>
                Límite {detalle.numeroCanastas} canastas × $ {money(res.parametros.canastaFamiliarBasica)} = $ {money(detalle.limiteGastos)} ·
                considerados $ {money(detalle.gastosConsiderados)} × {res.parametros.porcentajeRebaja}%
              </Paso>
              <Paso n={6} titulo="Impuesto a pagar en el año" total={`$ ${money(detalle.impuestoAPagar)}`}>
                (−) Ya retenido: $ {money(detalle.datos.retenidoAcumulado)} → saldo $ {money(detalle.saldo)}
              </Paso>
              <Box sx={(t) => ({ mt: 1, p: 2, borderRadius: 2, bgcolor: detalle.debeDescontar ? alpha(t.palette.warning.main, 0.15) : 'action.hover' })}>
                <Typography variant="caption" color="text.secondary">
                  {res.entrada.cierreAnual
                    ? (detalle.retenidoEnExceso > 0 ? `Cierre anual: retenido de más $ ${money(detalle.retenidoEnExceso)}` : 'Cierre anual: saldo que falta retener')
                    : `Retención mensual desde ${MESES[res.entrada.mes - 1].toLowerCase()} (${detalle.mesesRestantes} meses)`}
                </Typography>
                <Typography sx={{ fontSize: 26, fontWeight: 800 }}>$ {money(detalle.retencionMensual)}</Typography>
              </Box>
              {detalle.observaciones.length > 0 && (
                <Alert severity="info" sx={{ mt: 1.5 }}>{detalle.observaciones.map((o) => <div key={o}>{o}</div>)}</Alert>
              )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}><Button variant="outlined" onClick={() => setDetalle(null)}>Cerrar</Button></DialogActions>
          </>
        )}
      </Dialog>

      <Dialog open={dlgGuardar} onClose={() => !guardando && setDlgGuardar(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Guardar cálculo</DialogTitle>
        <DialogContent sx={{ pt: '10px !important' }}>
          <TextField fullWidth multiline minRows={2} size="small" label="Observación" sx={{ mt: 1 }}
            value={entrada?.observacion ?? ''} onChange={(e) => setEntrada((x) => (x ? { ...x, observacion: e.target.value } : x))} />
          {res && <Alert severity="info" sx={{ mt: 2 }}>{res.aDescontar} colaboradores · $ {money(res.totalRetencionMensual)} mensual</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="outlined" onClick={() => setDlgGuardar(false)} disabled={guardando}>Cancelar</Button>
          <Button variant="contained" onClick={guardar} disabled={guardando}
            startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}>Guardar</Button>
        </DialogActions>
      </Dialog>

      <ParametrosImpuestoRentaDialog open={dlgParametros} anioInicial={anio} onClose={() => setDlgParametros(false)}
        onGuardado={(a) => { if (entrada && a === entrada.anio) setEntrada({ ...entrada }); }} />
    </BasePage>
  );
};

export default ImpuestoRentaPage;
