import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Alert,
  Avatar,
  Badge,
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
  IconButton,
  InputAdornment,
  LinearProgress,
  List,
  ListItemButton,
  ListItemText,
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
  Tooltip,
  Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import SearchIcon from '@mui/icons-material/Search';
import CalculateIcon from '@mui/icons-material/Calculate';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import SaveIcon from '@mui/icons-material/Save';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import BeachAccessOutlinedIcon from '@mui/icons-material/BeachAccessOutlined';
import PaidOutlinedIcon from '@mui/icons-material/PaidOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import BasePage from '@/componentesCommons/BasePage';
import { showAlert } from '@/utils/modalAlerts';
import ConceptosAdicionales from './ConceptosAdicionales';
import ConceptosCatalogoDialog from './ConceptosCatalogoDialog';
import {
  RegionDecimoCuarto,
  type ConceptoLiquidacion,
  type EmpleadoLiquidacion,
  type LiquidacionEntrada,
  type LiquidacionGuardada,
  type LiquidacionResultado,
  type ModoFondosReserva,
  type TipoSalida,
  type VacacionPeriodo
} from './liquidaciones.models';
import {
  buscarEmpleados,
  calcularLiquidacion,
  descargarExcel,
  descargarExcelGuardada,
  guardarLiquidacion,
  historialLiquidaciones,
  listarConceptos,
  obtenerLiquidacion,
  prepararLiquidacion
} from './liquidaciones.service';

// ======================================================================
//  utilidades
// ======================================================================
const money = (v?: number) => (v ?? 0).toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = (v?: number, d = 2) => (v ?? 0).toLocaleString('es-EC', { minimumFractionDigits: d, maximumFractionDigits: d });
const fecha = (v?: string) => (v ? new Date(v).toLocaleDateString('es-EC', { timeZone: 'UTC' }) : '');
const hoyIso = () => new Date().toISOString().slice(0, 10);
const iniciales = (n: string) => n.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('');
const tiempo = (anios: number) => {
  const a = Math.floor(anios);
  const m = Math.floor((anios - a) * 12);
  return `${a} año${a === 1 ? '' : 's'}${m ? ` ${m} mes${m === 1 ? '' : 'es'}` : ''}`;
};
const TIPOS: { valor: TipoSalida; texto: string }[] = [
  { valor: 'RENUNCIA', texto: 'Renuncia voluntaria' },
  { valor: 'DESPIDO', texto: 'Despido intempestivo' },
  { valor: 'MUTUO_ACUERDO', texto: 'Mutuo acuerdo' },
  { valor: 'OTRO', texto: 'Otro' }
];
type Color = 'primary' | 'success' | 'error' | 'info' | 'warning';

// ======================================================================
//  piezas visuales
// ======================================================================

/** Tarjeta de indicador. */
const Kpi = ({ titulo, valor, detalle, color = 'primary', destacado }: {
  titulo: string; valor: ReactNode; detalle?: ReactNode; color?: Color; destacado?: boolean;
}) => (
  <Paper
    variant="outlined"
    sx={(t) => ({
      p: 1.75,
      flex: 1,
      minWidth: 160,
      borderRadius: 3,
      borderColor: destacado ? t.palette[color].main : t.palette.divider,
      bgcolor: destacado ? t.palette[color].main : alpha(t.palette[color].main, 0.05),
      color: destacado ? t.palette[color].contrastText : undefined
    })}
  >
    <Typography sx={{ fontSize: 11.5, fontWeight: 700, opacity: 0.8, textTransform: 'uppercase', letterSpacing: 0.4 }}>{titulo}</Typography>
    <Typography sx={{ fontSize: destacado ? 25 : 20, fontWeight: 800, lineHeight: 1.3, fontVariantNumeric: 'tabular-nums' }}>{valor}</Typography>
    {detalle && <Typography sx={{ fontSize: 12, opacity: 0.8 }}>{detalle}</Typography>}
  </Paper>
);

/** Fila concepto / valor. */
const Fila = ({ t, v, total, sub, color }: { t: ReactNode; v: number; total?: boolean; sub?: boolean; color?: string }) => (
  <Stack direction="row" justifyContent="space-between" sx={{ py: 0.35, pl: sub ? 1.5 : 0 }}>
    <Typography sx={{ fontSize: sub ? 12.5 : 13.5, fontWeight: total ? 700 : 400, color: color ?? (sub ? 'text.secondary' : undefined) }}>{t}</Typography>
    <Typography sx={{ fontSize: sub ? 12.5 : 13.5, fontWeight: total ? 800 : 500, color, fontVariantNumeric: 'tabular-nums' }}>{money(v)}</Typography>
  </Stack>
);

/** Bloque del resumen; al hacer clic muestra el detalle. */
const Bloque = ({ titulo, total, children, color }: { titulo: string; total: number; children?: ReactNode; color?: string }) => {
  const [abierto, setAbierto] = useState(false);
  return (
    <Box sx={{ borderBottom: 1, borderColor: 'divider', py: 0.6 }}>
      <Stack direction="row" alignItems="center" sx={{ cursor: children ? 'pointer' : 'default' }} onClick={() => children && setAbierto(!abierto)}>
        <Typography sx={{ flex: 1, fontSize: 13.5, fontWeight: 600, color }}>{titulo}</Typography>
        <Typography sx={{ fontSize: 13.5, fontWeight: 700, color, fontVariantNumeric: 'tabular-nums' }}>{money(total)}</Typography>
        <Box sx={{ width: 28, display: 'flex', justifyContent: 'flex-end' }}>
          {children && <ExpandMoreIcon fontSize="small" sx={{ color: 'text.secondary', transition: '0.2s', transform: abierto ? 'rotate(180deg)' : 'none' }} />}
        </Box>
      </Stack>
      {children && <Collapse in={abierto}><Box sx={{ pb: 0.5, pr: 3.5 }}>{children}</Box></Collapse>}
    </Box>
  );
};

/** Grupo de campos con título. */
const Grupo = ({ titulo, icono, children }: { titulo: string; icono: ReactNode; children: ReactNode }) => (
  <Box>
    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
      <Box sx={{ color: 'primary.main', display: 'flex' }}>{icono}</Box>
      <Typography sx={{ fontSize: 13.5, fontWeight: 700 }}>{titulo}</Typography>
    </Stack>
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>{children}</Box>
  </Box>
);

const Numero = ({ label, value, onChange, adorno = '$', ayuda }: {
  label: string; value: number; onChange: (v: number) => void; adorno?: string; ayuda?: string;
}) => (
  <TextField
    size="small"
    type="number"
    label={label}
    value={Number.isFinite(value) ? value : 0}
    onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
    helperText={ayuda}
    InputProps={{ startAdornment: adorno ? <InputAdornment position="start">{adorno}</InputAdornment> : undefined }}
    inputProps={{ step: '0.01' }}
    fullWidth
  />
);

/** Tarjeta de un periodo de vacaciones. */
const PeriodoVacaciones = ({ v, onIncluir, onTomados }: {
  v: VacacionPeriodo; onIncluir: (b: boolean) => void; onTomados: (d: number) => void;
}) => {
  const [detalle, setDetalle] = useState(false);
  const ganados = v.diasCorresponde + v.diasAdicionales;
  const gozado = ganados > 0 ? Math.min(100, (v.diasTomados / ganados) * 100) : 0;
  return (
    <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 3, opacity: v.incluir ? 1 : 0.6, borderColor: v.incluir ? 'primary.light' : 'divider' }}>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Tooltip title={v.incluir ? 'Se paga en la liquidación' : 'No se paga'}>
          <Switch size="small" checked={v.incluir} onChange={(e) => onIncluir(e.target.checked)} />
        </Tooltip>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{v.titulo}</Typography>
          <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{fecha(v.desde)} – {fecha(v.hasta)}</Typography>
        </Box>
        {v.liquidadoEnOpenbravo && <Chip size="small" color="warning" label="Liquidado en OB" />}
        {v.origen === 'CALCULADO' && <Chip size="small" variant="outlined" label="Calculado" />}
        {v.origen === 'ARCHIVO' && <Chip size="small" color="secondary" variant="outlined" label="Archivo" />}
        <Box sx={{ textAlign: 'right', minWidth: 110 }}>
          <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>{v.incluir ? 'A pagar' : 'No se paga'}</Typography>
          <Typography sx={{ fontWeight: 800, fontSize: 18, color: v.incluir ? 'primary.main' : 'text.disabled' }}>$ {money(v.valor)}</Typography>
        </Box>
      </Stack>

      <Box sx={{ mt: 1.5, display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' }, gap: 1.5, alignItems: 'center' }}>
        <Box>
          <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Ganados</Typography>
          <Typography sx={{ fontWeight: 600 }}>
            {num(v.diasCorresponde)}
            {v.diasAdicionales > 0 && <Typography component="span" sx={{ fontSize: 12, color: 'success.main' }}> +{num(v.diasAdicionales)} adic.</Typography>}
          </Typography>
        </Box>
        <TextField size="small" type="number" label="Tomados" value={v.diasTomados}
          onChange={(e) => onTomados(parseFloat(e.target.value) || 0)} inputProps={{ step: '0.5' }} />
        <Box>
          <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>
            {v.origen === 'ARCHIVO' ? 'Días (archivo)' : v.diasAPagarDeOpenbravo ? 'No días total (OB)' : 'Días pendientes'}
          </Typography>
          <Typography sx={{ fontWeight: 700 }}>{num(v.diasAPagar)} días</Typography>
        </Box>
        <Box>
          <Typography sx={{ fontSize: 11, color: 'text.secondary' }}>Valor día</Typography>
          <Typography sx={{ fontWeight: 600 }}>$ {money(v.valorDia)}</Typography>
        </Box>
      </Box>
      <LinearProgress variant="determinate" value={gozado} sx={{ mt: 1.25, height: 6, borderRadius: 3 }} />
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 0.5 }}>
        <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>
          {num(gozado, 0)}% gozado{v.valorOpenbravo != null && ` · Saldo en Openbravo $ ${money(v.valorOpenbravo)}`}
        </Typography>
        <Button size="small" onClick={() => setDetalle(!detalle)}
          endIcon={<ExpandMoreIcon sx={{ transition: '0.2s', transform: detalle ? 'rotate(180deg)' : 'none' }} />}>
          Detalle por mes
        </Button>
      </Stack>
      <Collapse in={detalle}>
        <Table size="small" sx={{ mt: 1 }}>
          <TableHead>
            <TableRow><TableCell>Mes</TableCell><TableCell align="right">Días</TableCell><TableCell align="right">Sueldo</TableCell><TableCell align="right">÷ 24</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {v.meses.map((m) => (
              <TableRow key={m.etiqueta}>
                <TableCell>{m.etiqueta}</TableCell><TableCell align="right">{m.dias}</TableCell>
                <TableCell align="right">{money(m.valor)}</TableCell><TableCell align="right">{money(m.valor / 24)}</TableCell>
              </TableRow>
            ))}
            <TableRow sx={{ '& td': { fontWeight: 700 } }}>
              <TableCell>Total</TableCell><TableCell align="right">{v.totalDias}</TableCell>
              <TableCell align="right">{money(v.totalSueldo)}</TableCell><TableCell align="right">{money(v.totalPorcentaje)}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </Collapse>
    </Paper>
  );
};

// ======================================================================
//  página
// ======================================================================
const LiquidacionesPage = () => {
  const [vista, setVista] = useState(0);
  const [seccion, setSeccion] = useState(0);

  // búsqueda
  const [filtro, setFiltro] = useState('');
  const [empleados, setEmpleados] = useState<EmpleadoLiquidacion[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [empleado, setEmpleado] = useState<EmpleadoLiquidacion | null>(null);
  const consulta = useRef(0);

  // parámetros iniciales
  const [fechaSalida, setFechaSalida] = useState(hoyIso());
  const [archivo, setArchivo] = useState<File | null>(null);
  const [vacArchivo, setVacArchivo] = useState(false);
  const [preparando, setPreparando] = useState(false);

  // cálculo
  const [entrada, setEntrada] = useState<LiquidacionEntrada | null>(null);
  const [res, setRes] = useState<LiquidacionResultado | null>(null);
  const [recalculando, setRecalculando] = useState(false);
  const [verAvisos, setVerAvisos] = useState(false);
  const version = useRef(0);

  // guardar / historial / conceptos
  const [dlgGuardar, setDlgGuardar] = useState(false);
  const [tipo, setTipo] = useState<TipoSalida>('RENUNCIA');
  const [guardando, setGuardando] = useState(false);
  const [historial, setHistorial] = useState<LiquidacionGuardada[]>([]);
  const [filtroHist, setFiltroHist] = useState('');
  const [catalogo, setCatalogo] = useState<ConceptoLiquidacion[]>([]);
  const [dlgConceptos, setDlgConceptos] = useState(false);

  useEffect(() => {
    listarConceptos().then(setCatalogo).catch(() => { /* el error ya se mostró */ });
  }, []);

  useEffect(() => {
    const texto = filtro.trim();
    if (empleado || texto.length < 3) {
      setEmpleados([]);
      return;
    }
    const id = ++consulta.current;
    const t = setTimeout(async () => {
      setBuscando(true);
      try {
        const d = await buscarEmpleados(texto);
        if (id === consulta.current) setEmpleados(d);
      } catch {
        /* AxiosUtils muestra el error */
      } finally {
        if (id === consulta.current) setBuscando(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [filtro, empleado]);

  // Recalcula automáticamente 500 ms después de cada cambio
  useEffect(() => {
    if (!entrada) return;
    const v = ++version.current;
    const t = setTimeout(async () => {
      setRecalculando(true);
      try {
        const r = await calcularLiquidacion(entrada);
        if (v === version.current) setRes(r);
      } catch {
        /* */
      } finally {
        if (v === version.current) setRecalculando(false);
      }
    }, 500);
    return () => clearTimeout(t);
  }, [entrada]);

  const cargarHistorial = async () => {
    try {
      setHistorial(await historialLiquidaciones(filtroHist.trim()));
    } catch {
      /* */
    }
  };
  useEffect(() => {
    if (vista === 1) cargarHistorial();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vista]);

  const aplicarResultado = (r: LiquidacionResultado) => {
    r.entrada.conceptos = r.entrada.conceptos ?? [];
    if (!r.entrada.vacaciones?.length)
      r.entrada.vacaciones = r.vacaciones.map((v) => ({ desde: v.desde, diasTomados: v.diasTomados, incluir: v.incluir }));
    version.current++;
    setRes(r);
    setEntrada(r.entrada);
    setSeccion(0);
  };

  const preparar = async () => {
    if (!empleado) return;
    setPreparando(true);
    try {
      aplicarResultado(await prepararLiquidacion(empleado.cedula, fechaSalida, archivo, vacArchivo));
    } catch {
      /* */
    } finally {
      setPreparando(false);
    }
  };

  const set = <K extends keyof LiquidacionEntrada>(k: K, v: LiquidacionEntrada[K]) =>
    setEntrada((e) => (e ? { ...e, [k]: v } : e));

  const setVacacion = (p: VacacionPeriodo, cambio: { diasTomados?: number; incluir?: boolean }) =>
    setEntrada((e) => {
      if (!e) return e;
      const existe = e.vacaciones.some((v) => v.desde === p.desde);
      return {
        ...e,
        vacaciones: existe
          ? e.vacaciones.map((v) => (v.desde === p.desde ? { ...v, ...cambio } : v))
          : [...e.vacaciones, { desde: p.desde, diasTomados: p.diasTomados, incluir: p.incluir, ...cambio }]
      };
    });

  const setSueldoPlanilla = (anio: number, mes: number, sueldo: number) =>
    setEntrada((e) => (e ? { ...e, planilla: e.planilla.map((p) => (p.anio === anio && p.mes === mes ? { ...p, sueldo } : p)) } : e));

  const guardar = async () => {
    if (!entrada) return;
    setGuardando(true);
    try {
      const g = await guardarLiquidacion(entrada, tipo);
      setDlgGuardar(false);
      showAlert({
        title: 'Liquidación guardada',
        message: `N° ${g.id} · ${g.nombre}<br/>Monto a pagar: <strong>$ ${money(g.montoAPagar)}</strong>`,
        type: 'success',
        callBackFunction: false
      });
    } catch {
      /* */
    } finally {
      setGuardando(false);
    }
  };

  const abrirGuardada = async (id: number) => {
    try {
      const r = await obtenerLiquidacion(id);
      aplicarResultado(r);
      setEmpleado({ cBpartnerId: r.entrada.cBpartnerId ?? '', cedula: r.entrada.cedula, nombre: r.entrada.nombre,
        fechaIngreso: r.entrada.fechaIngreso, sueldoActual: r.entrada.sueldoMensual });
      setFechaSalida(r.entrada.fechaSalida.slice(0, 10));
      setVista(0);
    } catch {
      /* */
    }
  };

  const limpiar = () => {
    setEmpleado(null);
    setFiltro('');
    setEntrada(null);
    setRes(null);
    setArchivo(null);
    setVacArchivo(false);
  };

  const ingresosAd = entrada?.conceptos.filter((c) => c.tipo === 'INGRESO') ?? [];
  const egresosAd = entrada?.conceptos.filter((c) => c.tipo === 'EGRESO') ?? [];
  const vacPagadas = res?.vacaciones.filter((v) => v.incluir) ?? [];

  return (
    <BasePage title="Liquidaciones de personal" showBreadcrumbs={false}>
      <Tabs value={vista} onChange={(_, v) => setVista(v)} sx={{ mb: 2 }}>
        <Tab icon={<CalculateIcon fontSize="small" />} iconPosition="start" label="Calcular" />
        <Tab icon={<ReceiptLongOutlinedIcon fontSize="small" />} iconPosition="start" label="Historial" />
      </Tabs>

      {vista === 0 && (
        <>
          {/* ================== 1. Empleado y fecha de salida ================== */}
          <Paper variant="outlined" sx={{ p: 2, mb: 2, borderRadius: 3 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
              <Box sx={{ flex: 2, position: 'relative', minWidth: 0 }}>
                {empleado ? (
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Avatar sx={{ bgcolor: 'primary.main', width: 46, height: 46, fontWeight: 700 }}>{iniciales(empleado.nombre)}</Avatar>
                    <Box sx={{ minWidth: 0, flex: 1 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 16 }} noWrap>{empleado.nombre}</Typography>
                      <Stack direction="row" spacing={0.75} sx={{ mt: 0.5, flexWrap: 'wrap', rowGap: 0.5 }}>
                        <Chip size="small" icon={<BadgeOutlinedIcon />} label={empleado.cedula} />
                        {empleado.fechaIngreso && <Chip size="small" icon={<EventOutlinedIcon />} label={`Ingreso ${fecha(empleado.fechaIngreso)}`} />}
                        <Chip size="small" icon={<PaidOutlinedIcon />} label={`Sueldo $ ${money(empleado.sueldoActual)}`} />
                      </Stack>
                    </Box>
                    <Button size="small" onClick={limpiar}>Cambiar</Button>
                  </Stack>
                ) : (
                  <>
                    <TextField fullWidth autoFocus label="Buscar empleado" placeholder="Nombre o cédula (Openbravo)"
                      value={filtro} onChange={(e) => setFiltro(e.target.value)}
                      InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} />
                    {buscando && <LinearProgress />}
                    {empleados.length > 0 && (
                      <Paper elevation={8} sx={{ position: 'absolute', zIndex: 10, width: '100%', maxHeight: 340, overflow: 'auto', mt: 0.5, borderRadius: 2 }}>
                        <List dense>
                          {empleados.map((e) => (
                            <ListItemButton key={e.cBpartnerId} onClick={() => { setEmpleado(e); setEmpleados([]); }}>
                              <Avatar sx={{ width: 30, height: 30, fontSize: 13, mr: 1.5, bgcolor: e.estado === 'A' ? 'primary.main' : 'grey.400' }}>
                                {iniciales(e.nombre)}
                              </Avatar>
                              <ListItemText primary={e.nombre}
                                secondary={`${e.cedula} · Ingreso ${fecha(e.fechaIngreso)} · ${e.estado === 'A' ? 'Activo' : 'Inactivo'}`} />
                            </ListItemButton>
                          ))}
                        </List>
                      </Paper>
                    )}
                  </>
                )}
              </Box>
              <TextField size="small" type="date" label="Fecha de salida" value={fechaSalida}
                onChange={(e) => setFechaSalida(e.target.value)} InputLabelProps={{ shrink: true }} sx={{ width: { md: 170 } }} />
              <Tooltip title="Consolidado de Planillas del portal del IESS. Si no lo sube se usan los roles de Openbravo.">
                <Button component="label" variant="outlined" color={archivo ? 'success' : 'primary'}
                  startIcon={archivo ? <CheckCircleIcon /> : <UploadFileIcon />}
                  sx={{ textTransform: 'none', maxWidth: { md: 240 }, justifyContent: 'flex-start' }}>
                  <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {archivo ? archivo.name : 'Planilla IESS (opcional)'}
                  </Box>
                  <input hidden type="file" accept=".xls,.xlsx" onChange={(e) => { setArchivo(e.target.files?.[0] ?? null); if (!e.target.files?.[0]) setVacArchivo(false); }} />
                </Button>
              </Tooltip>
              <Tooltip title={archivo
                ? 'Lee las vacaciones de la hoja 2 del archivo (columna 1: periodo, columna 2: días) en lugar de Openbravo'
                : 'Primero suba el archivo'}>
                <FormControlLabel
                  sx={(t) => ({ m: 0, pl: 0.5, pr: 1.5, borderRadius: 2, border: 1, whiteSpace: 'nowrap',
                    borderColor: vacArchivo ? t.palette.primary.main : t.palette.divider,
                    bgcolor: vacArchivo ? alpha(t.palette.primary.main, 0.08) : undefined })}
                  control={<Checkbox size="small" checked={vacArchivo} disabled={!archivo} onChange={(e) => setVacArchivo(e.target.checked)} />}
                  label={<Stack direction="row" spacing={0.5} alignItems="center"><BeachAccessOutlinedIcon fontSize="small" /><span>VACACIONES</span></Stack>}
                />
              </Tooltip>
              <Button variant="contained" size="large" disabled={!empleado || !fechaSalida || preparando} onClick={preparar}
                startIcon={preparando ? <CircularProgress size={18} color="inherit" /> : <CalculateIcon />}>
                {entrada ? 'Volver a cargar' : 'Calcular'}
              </Button>
            </Stack>
          </Paper>

          {!entrada && !preparando && (
            <Paper variant="outlined" sx={{ p: 5, textAlign: 'center', borderRadius: 3, borderStyle: 'dashed' }}>
              <CalculateIcon sx={{ fontSize: 48, color: 'text.disabled' }} />
              <Typography sx={{ fontWeight: 600, mt: 1 }}>Seleccione el empleado y la fecha de salida</Typography>
              <Typography variant="body2" color="text.secondary">
                Se cargan los roles, las vacaciones y el sueldo desde Openbravo. Luego puede ajustar cualquier valor y el cálculo se actualiza solo.
              </Typography>
            </Paper>
          )}

          {entrada && res && (
            <>
              {/* ================== 2. Indicadores ================== */}
              <Box sx={{ height: 4, mb: 1 }}>{recalculando && <LinearProgress />}</Box>
              <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 2 }}>
                <Kpi titulo="Tiempo de servicio" valor={tiempo(res.aniosServicio)} color="info"
                  detalle={`${fecha(entrada.fechaIngreso)} – ${fecha(entrada.fechaSalida)}`} />
                <Kpi titulo="Ingresos" valor={`$ ${money(res.totalIngresos)}`} color="success" detalle="Incluye indemnizaciones" />
                <Kpi titulo="Egresos" valor={`$ ${money(res.totalEgresos)}`} color="error" detalle="IESS, préstamos y descuentos" />
                <Kpi titulo="Si es renuncia" valor={`$ ${money(res.montoRenuncia)}`} destacado detalle="Sin despido intempestivo" />
                <Kpi titulo="Si es despido" valor={`$ ${money(res.montoDespido)}`} color="warning" destacado detalle="Con desahucio y despido" />
              </Stack>

              {res.advertencias.length > 0 && (
                <Alert severity="warning" icon={<WarningAmberIcon />} sx={{ mb: 2, borderRadius: 2 }}
                  action={<Button color="inherit" size="small" onClick={() => setVerAvisos(!verAvisos)}>{verAvisos ? 'Ocultar' : 'Ver'}</Button>}>
                  {res.advertencias.length} observación(es) del cálculo
                  <Collapse in={verAvisos}>
                    <Box component="ul" sx={{ m: 0, mt: 1, pl: 2 }}>{res.advertencias.map((a) => <li key={a}>{a}</li>)}</Box>
                  </Collapse>
                </Alert>
              )}

              <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} alignItems="flex-start">
                {/* ================== 3. Ajustes por secciones ================== */}
                <Paper variant="outlined" sx={{ flex: 3, minWidth: 0, width: '100%', borderRadius: 3 }}>
                  <Tabs value={seccion} onChange={(_, v) => setSeccion(v)} variant="scrollable" sx={{ px: 1, borderBottom: 1, borderColor: 'divider' }}>
                    <Tab label="Datos generales" />
                    <Tab label={<Badge color="primary" badgeContent={entrada.conceptos.length} sx={{ pr: 1.5 }}>Bonos y descuentos</Badge>} />
                    <Tab label={<Badge color="primary" badgeContent={vacPagadas.length} sx={{ pr: 1.5 }}>Vacaciones</Badge>} />
                    <Tab label="Remuneración mensual" />
                  </Tabs>

                  <Box sx={{ p: 2 }}>
                    {seccion === 0 && (
                      <Stack spacing={3}>
                        <Grupo titulo="Fechas y región" icono={<EventOutlinedIcon fontSize="small" />}>
                          <TextField size="small" type="date" label="Fecha de ingreso" value={entrada.fechaIngreso.slice(0, 10)}
                            onChange={(e) => set('fechaIngreso', e.target.value)} InputLabelProps={{ shrink: true }} />
                          <TextField size="small" type="date" label="Fecha de salida" value={entrada.fechaSalida.slice(0, 10)}
                            onChange={(e) => set('fechaSalida', e.target.value)} InputLabelProps={{ shrink: true }} />
                          <TextField size="small" select label="Región para el 14°" value={entrada.region}
                            onChange={(e) => set('region', Number(e.target.value) as RegionDecimoCuarto)}>
                            <MenuItem value={RegionDecimoCuarto.Sierra}>Sierra / Amazonía (desde agosto)</MenuItem>
                            <MenuItem value={RegionDecimoCuarto.Costa}>Costa / Galápagos (desde marzo)</MenuItem>
                          </TextField>
                          <Numero label="Salario básico unificado" value={entrada.salarioBasico} onChange={(v) => set('salarioBasico', v)} />
                        </Grupo>
                        <Divider />
                        <Grupo titulo="Remuneración" icono={<PaidOutlinedIcon fontSize="small" />}>
                          <Numero label="Sueldo mensual" value={entrada.sueldoMensual} onChange={(v) => set('sueldoMensual', v)}
                            ayuda="Para el proporcional del último mes" />
                          <Numero label="Última remuneración completa" value={entrada.ultimaRemuneracionCompleta}
                            onChange={(v) => set('ultimaRemuneracionCompleta', v)} ayuda="Base de desahucio y despido" />
                          <Numero label="Comisiones del último mes" value={entrada.comisionesUltimoMes} onChange={(v) => set('comisionesUltimoMes', v)} />
                          <FormControlLabel sx={{ gridColumn: '1 / -1' }}
                            control={<Checkbox size="small" checked={!!entrada.ultimoMesPagadoEnRol}
                              onChange={(e) => set('ultimoMesPagadoEnRol', e.target.checked)} />}
                            label="El último mes ya se pagó en el rol mensual (no se vuelve a pagar ni a descontar IESS)" />
                          <TextField size="small" select label="Fondos de reserva" value={entrada.fondosReservaModo ?? 'MENSUALIZADO'}
                            onChange={(e) => set('fondosReservaModo', e.target.value as ModoFondosReserva)}
                            helperText={entrada.fondosReservaModo === 'IESS' ? 'No afecta la liquidación'
                              : entrada.fondosReservaModo === 'MANUAL' ? 'Ingrese el valor abajo'
                              : res.fondosReservaDesde ? `8,33% desde ${fecha(res.fondosReservaDesde)}` : 'Aún no cumple el año: no aplica'}>
                            <MenuItem value="MENSUALIZADO">Mensualizado (se paga al empleado)</MenuItem>
                            <MenuItem value="IESS">Depositado en el IESS</MenuItem>
                            <MenuItem value="MANUAL">Valor manual</MenuItem>
                          </TextField>
                          {entrada.fondosReservaModo === 'MANUAL' && (
                            <Numero label="Fondos de reserva (manual)" value={entrada.fondosReserva} onChange={(v) => set('fondosReserva', v)} />
                          )}
                          <Numero label="Movilización" value={entrada.movilizacion} onChange={(v) => set('movilizacion', v)} />
                          <Numero label="Años para desahucio" adorno="" value={entrada.aniosDesahucio ?? res.aniosDesahucio}
                            onChange={(v) => set('aniosDesahucio', v)} ayuda="Años completos; 0 si no cumple un año" />
                        </Grupo>
                        <Divider />
                        <Grupo titulo="Descuentos de ley y décimos" icono={<ReceiptLongOutlinedIcon fontSize="small" />}>
                          <Numero label="% aporte personal IESS" adorno="%" value={entrada.porcentajeAporteIess}
                            onChange={(v) => set('porcentajeAporteIess', v)} />
                          <Numero label="Préstamos quirografarios" value={entrada.prestamosQuirografarios}
                            onChange={(v) => set('prestamosQuirografarios', v)} />
                          <FormControlLabel control={<Checkbox size="small" checked={entrada.decimoTerceroMensualizado}
                            onChange={(e) => set('decimoTerceroMensualizado', e.target.checked)} />} label="Cobra el 13° mensualizado" />
                          <FormControlLabel control={<Checkbox size="small" checked={entrada.decimoCuartoMensualizado}
                            onChange={(e) => set('decimoCuartoMensualizado', e.target.checked)} />} label="Cobra el 14° mensualizado" />
                          <FormControlLabel disabled={entrada.decimoTerceroMensualizado}
                            control={<Checkbox size="small" checked={!!entrada.decimoTerceroAnteriorPendiente}
                              onChange={(e) => set('decimoTerceroAnteriorPendiente', e.target.checked)} />}
                            label="Aún no he pagado el 13° del periodo anterior (dic–nov)" />
                          <FormControlLabel disabled={entrada.decimoCuartoMensualizado}
                            control={<Checkbox size="small" checked={!!entrada.decimoCuartoAnteriorPendiente}
                              onChange={(e) => set('decimoCuartoAnteriorPendiente', e.target.checked)} />}
                            label={`Aún no he pagado el 14° del periodo anterior (${entrada.region === RegionDecimoCuarto.Sierra ? 'ago–jul' : 'mar–feb'})`} />
                        </Grupo>
                      </Stack>
                    )}

                    {seccion === 1 && (
                      <ConceptosAdicionales catalogo={catalogo} conceptos={entrada.conceptos}
                        onChange={(c) => set('conceptos', c)} onParametrizar={() => setDlgConceptos(true)} />
                    )}

                    {seccion === 2 && (
                      <Stack spacing={1.5}>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                          <BeachAccessOutlinedIcon color="primary" />
                          <Typography sx={{ fontWeight: 700, flex: 1 }}>Vacaciones por periodo</Typography>
                          {res.vacaciones.some((v) => v.origen === 'ARCHIVO')
                            ? <Chip size="small" color="secondary" label="Desde el archivo (hoja 2)" />
                            : res.vacaciones.some((v) => v.origen === 'OPENBRAVO')
                              ? <Chip size="small" color="info" label="Desde Openbravo" />
                              : <Chip size="small" variant="outlined" label="Calculado por aniversario" />}
                          <Chip size="small" color="primary" label={`Total $ ${money(res.totalVacaciones)}`} />
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          Active los periodos que se pagan. Los días pendientes salen de «No días total» de Openbravo;
                          el valor del día es lo ganado en el periodo ÷ 24.
                        </Typography>
                        {[...res.vacaciones].reverse().map((v) => (
                          <PeriodoVacaciones key={v.desde} v={v}
                            onIncluir={(b) => setVacacion(v, { incluir: b })}
                            onTomados={(d) => setVacacion(v, { diasTomados: d })} />
                        ))}
                      </Stack>
                    )}

                    {seccion === 3 && (
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                          <Typography sx={{ fontWeight: 700, flex: 1 }}>Remuneración aportada por mes</Typography>
                          <Chip size="small" color={entrada.fuentePlanilla === 'IESS' ? 'success' : 'default'}
                            label={entrada.fuentePlanilla === 'IESS' ? 'Consolidado IESS' : 'Roles Openbravo'} />
                        </Stack>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 1.25 }}>
                          {entrada.planilla.map((p) => (
                            <TextField key={`${p.anio}-${p.mes}`} size="small" type="number"
                              label={`${p.anio}-${String(p.mes).padStart(2, '0')} · ${p.dias} días`} value={p.sueldo}
                              onChange={(e) => setSueldoPlanilla(p.anio, p.mes, parseFloat(e.target.value) || 0)}
                              InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} />
                          ))}
                        </Box>
                      </Box>
                    )}
                  </Box>
                </Paper>

                {/* ================== 4. Resumen ================== */}
                <Paper variant="outlined" sx={{ flex: 2, width: '100%', p: 2, borderRadius: 3, position: { lg: 'sticky' }, top: 16 }}>
                  <Typography sx={{ fontWeight: 800 }}>Resumen de la liquidación</Typography>
                  <Typography variant="caption" color="text.secondary">Haga clic en un rubro para ver el detalle</Typography>

                  <Typography sx={{ fontSize: 11.5, fontWeight: 800, color: 'success.main', mt: 1.5 }}>INGRESOS</Typography>
                  <Bloque titulo={entrada.ultimoMesPagadoEnRol ? 'Último mes (ya pagado en rol)' : 'Último mes de trabajo'} total={res.ultimoMesAPagar}>
                    <Fila sub t={`Sueldo (${res.diasUltimoMes} días)`} v={res.sueldoUltimoMes} />
                    <Fila sub t="Comisiones" v={entrada.comisionesUltimoMes} />
                    {entrada.ultimoMesPagadoEnRol && <Fila sub t="(-) Pagado en el rol mensual" v={-res.totalUltimoMes} color="error.main" />}
                  </Bloque>
                  <Bloque titulo="Décimo tercer sueldo" total={res.decimoTercero}>
                    {res.decimoTerceroMeses.map((m) => <Fila key={m.etiqueta} sub t={m.etiqueta} v={m.valor} />)}
                    <Fila sub t="Remuneración ÷ 12" v={res.decimoTercero - res.decimoTerceroAportables} />
                    {res.decimoTerceroAportables > 0 && <Fila sub t="+ Ingresos aportables ÷ 12" v={res.decimoTerceroAportables} color="info.main" />}
                  </Bloque>
                  {res.decimoTerceroAnterior > 0 && (
                    <Bloque titulo="13° periodo anterior (pendiente)" total={res.decimoTerceroAnterior} color="warning.dark">
                      <Typography sx={{ fontSize: 12, color: 'text.secondary', pl: 1.5 }}>
                        {fecha(res.decimoTerceroAnteriorDesde)} – {fecha(res.decimoTerceroAnteriorHasta)}
                      </Typography>
                      {res.decimoTerceroAnteriorMeses.map((m) => <Fila key={m.etiqueta} sub t={m.etiqueta} v={m.valor} />)}
                      <Fila sub t="Total ÷ 12" v={res.decimoTerceroAnterior} />
                    </Bloque>
                  )}
                  <Bloque titulo="Décimo cuarto sueldo" total={res.decimoCuarto}>
                    <Typography sx={{ fontSize: 12.5, color: 'text.secondary', pl: 1.5 }}>
                      {res.decimoCuartoDias} días × SBU $ {money(res.salarioBasico)} ÷ 360 · desde {fecha(res.decimoCuartoDesde)}
                    </Typography>
                  </Bloque>
                  {res.decimoCuartoAnterior > 0 && (
                    <Bloque titulo="14° periodo anterior (pendiente)" total={res.decimoCuartoAnterior} color="warning.dark">
                      <Typography sx={{ fontSize: 12.5, color: 'text.secondary', pl: 1.5 }}>
                        {res.decimoCuartoAnteriorDias} días × SBU $ {money(res.salarioBasico)} ÷ 360 · {fecha(res.decimoCuartoAnteriorDesde)} – {fecha(res.decimoCuartoAnteriorHasta)}
                      </Typography>
                    </Bloque>
                  )}
                  <Bloque titulo="Vacaciones" total={res.totalVacaciones}>
                    {vacPagadas.map((v) => <Fila key={v.desde} sub t={`${v.titulo} (${num(v.diasAPagar)} días)`} v={v.valor} />)}
                  </Bloque>
                  <Bloque titulo="Indemnizaciones" total={res.totalIndemnizaciones}>
                    <Fila sub t={`Desahucio 25% × ${res.aniosDesahucio}`} v={res.desahucio} />
                    <Fila sub t={`Despido intempestivo (${res.mesesDespido} rem.)`} v={res.despidoIntempestivo} />
                  </Bloque>
                  {(res.fondosReservaMeses.length > 0 || res.fondosReserva > 0) && (
                    <Bloque titulo={entrada.fondosReservaModo === 'IESS' ? 'Fondos de reserva (IESS)' : 'Fondos de reserva'} total={res.fondosReserva}>
                      {entrada.fondosReservaModo === 'IESS' && (
                        <Typography sx={{ fontSize: 12, color: 'text.secondary', pl: 1.5 }}>Depositados en el IESS: no se pagan en la liquidación</Typography>
                      )}
                      {entrada.fondosReservaModo !== 'MANUAL' && res.fondosReservaMeses.map((m) => {
                        const clave = m.fecha.slice(0, 7);
                        const esSalida = clave === entrada.fechaSalida.slice(0, 7);
                        return (
                          <Stack key={m.etiqueta} direction="row" alignItems="center">
                            <Tooltip title={esSalida ? 'Mes de salida: se paga en la liquidación' : 'Marque si este mes ya se pagó'}>
                              <span>
                                <Checkbox size="small" sx={{ p: 0.25 }} disabled={esSalida || entrada.fondosReservaModo === 'IESS'}
                                  checked={m.pagadoEnRol}
                                  onChange={(e) => set('fondosReservaMesesPagados', e.target.checked
                                    ? [...entrada.fondosReservaMesesPagados, clave]
                                    : entrada.fondosReservaMesesPagados.filter((x) => x !== clave))} />
                              </span>
                            </Tooltip>
                            <Box sx={{ flex: 1 }}>
                              <Fila sub t={`${m.etiqueta} · ${m.dias} días × ${money(m.base)}${m.pagadoEnRol ? ' (ya pagado)' : ''}`}
                                v={m.pagadoEnRol || entrada.fondosReservaModo === 'IESS' ? 0 : m.valor} />
                            </Box>
                          </Stack>
                        );
                      })}
                    </Bloque>
                  )}
                  {entrada.movilizacion > 0 && <Bloque titulo="Movilización" total={entrada.movilizacion} />}
                  {(ingresosAd.length > 0 || entrada.otrosIngresos > 0) && (
                    <Bloque titulo="Bonos e ingresos adicionales" total={res.totalConceptosIngreso + entrada.otrosIngresos} color="success.main">
                      {entrada.otrosIngresos > 0 && <Fila sub t="Otros ingresos" v={entrada.otrosIngresos} />}
                      {ingresosAd.map((c, i) => <Fila key={i} sub t={c.aportable ? `${c.nombre} (aportable)` : c.nombre} v={c.valor} />)}
                    </Bloque>
                  )}
                  <Box sx={{ py: 0.75 }}><Fila total t="Total ingresos" v={res.totalIngresos} color="success.main" /></Box>

                  <Typography sx={{ fontSize: 11.5, fontWeight: 800, color: 'error.main', mt: 1 }}>EGRESOS</Typography>
                  <Bloque titulo={`Aporte IESS ${entrada.porcentajeAporteIess}%`} total={res.aporteIess}>
                    <Fila sub t="Último mes de trabajo" v={res.ultimoMesAPagar} />
                    {res.totalIngresosAportables > 0 && <Fila sub t="+ Ingresos aportables" v={res.totalIngresosAportables} color="info.main" />}
                    <Fila sub t={`Base × ${entrada.porcentajeAporteIess}%`} v={res.aporteIess} />
                  </Bloque>
                  {entrada.prestamosQuirografarios > 0 && <Bloque titulo="Préstamos quirografarios" total={entrada.prestamosQuirografarios} />}
                  {(egresosAd.length > 0 || entrada.otrosDescuentos > 0) && (
                    <Bloque titulo="Descuentos adicionales" total={res.totalConceptosEgreso + entrada.otrosDescuentos} color="error.main">
                      {entrada.otrosDescuentos > 0 && <Fila sub t="Otros descuentos" v={entrada.otrosDescuentos} />}
                      {egresosAd.map((c, i) => <Fila key={i} sub t={c.nombre} v={c.valor} />)}
                    </Bloque>
                  )}
                  <Box sx={{ py: 0.75 }}><Fila total t="Total egresos" v={res.totalEgresos} color="error.main" /></Box>

                  <Stack direction="row" spacing={1.5} sx={{ mt: 1.5 }}>
                    <Box sx={(t) => ({ flex: 1, p: 1.5, borderRadius: 2, bgcolor: alpha(t.palette.warning.main, 0.14) })}>
                      <Typography variant="caption" color="text.secondary">Si es despido</Typography>
                      <Typography sx={{ fontSize: 19, fontWeight: 800 }}>$ {money(res.montoDespido)}</Typography>
                    </Box>
                    <Box sx={{ flex: 1, p: 1.5, borderRadius: 2, bgcolor: 'primary.main', color: 'primary.contrastText' }}>
                      <Typography variant="caption">Si es renuncia</Typography>
                      <Typography sx={{ fontSize: 19, fontWeight: 800 }}>$ {money(res.montoRenuncia)}</Typography>
                    </Box>
                  </Stack>
                  <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                    <Button fullWidth variant="outlined" startIcon={<DownloadIcon />} onClick={() => descargarExcel(entrada).catch(() => { /* el error ya se mostró */ })}>
                      Reporte Excel
                    </Button>
                    <Button fullWidth variant="contained" startIcon={<SaveIcon />} onClick={() => setDlgGuardar(true)}>
                      Guardar
                    </Button>
                  </Stack>
                </Paper>
              </Stack>
            </>
          )}
        </>
      )}

      {/* ================== Historial ================== */}
      {vista === 1 && (
        <Paper variant="outlined" sx={{ p: 2, borderRadius: 3 }}>
          <Stack direction="row" spacing={1} sx={{ mb: 2, maxWidth: 520 }}>
            <TextField fullWidth size="small" label="Buscar por nombre o cédula" value={filtroHist}
              onChange={(e) => setFiltroHist(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && cargarHistorial()}
              InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }} />
            <Button variant="outlined" onClick={cargarHistorial}>Buscar</Button>
          </Stack>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>N°</TableCell>
                <TableCell>Empleado</TableCell>
                <TableCell>Salida</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell align="right">A pagar</TableCell>
                <TableCell>Registró</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {historial.map((h) => (
                <TableRow key={h.id} hover>
                  <TableCell>{h.id}</TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Avatar sx={{ width: 30, height: 30, fontSize: 12 }}>{iniciales(h.nombre)}</Avatar>
                      <Box>
                        <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{h.nombre}</Typography>
                        <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{h.cedula}</Typography>
                      </Box>
                    </Stack>
                  </TableCell>
                  <TableCell>{fecha(h.fechaSalida)}</TableCell>
                  <TableCell>
                    <Chip size="small" variant="outlined" color={h.tipoSalida === 'DESPIDO' ? 'warning' : 'default'}
                      label={TIPOS.find((t) => t.valor === h.tipoSalida)?.texto ?? h.tipoSalida} />
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>$ {money(h.montoAPagar)}</TableCell>
                  <TableCell>
                    <Typography sx={{ fontSize: 13 }}>{h.usuario}</Typography>
                    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{new Date(h.fecha).toLocaleString('es-EC')}</Typography>
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Button size="small" onClick={() => abrirGuardada(h.id)}>Abrir</Button>
                    <Tooltip title="Reporte Excel">
                      <IconButton size="small" onClick={() => descargarExcelGuardada(h.id).catch(() => { /* el error ya se mostró */ })}>
                        <DownloadIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {historial.length === 0 && (
                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>Sin liquidaciones guardadas</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </Paper>
      )}

      <ConceptosCatalogoDialog open={dlgConceptos} onClose={() => setDlgConceptos(false)} onCambio={setCatalogo} />

      <Dialog open={dlgGuardar} onClose={() => !guardando && setDlgGuardar(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Guardar liquidación</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField select size="small" label="Tipo de salida" value={tipo} onChange={(e) => setTipo(e.target.value as TipoSalida)}>
              {TIPOS.map((t) => <MenuItem key={t.valor} value={t.valor}>{t.texto}</MenuItem>)}
            </TextField>
            <TextField size="small" multiline minRows={2} label="Observación" value={entrada?.observacion ?? ''}
              onChange={(e) => set('observacion', e.target.value)} inputProps={{ maxLength: 1000 }} />
            {res && (
              <Alert severity="info">
                Monto a pagar: <strong>$ {money(tipo === 'DESPIDO' ? res.montoDespido : res.montoRenuncia)}</strong>
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="outlined" onClick={() => setDlgGuardar(false)} disabled={guardando}>Cancelar</Button>
          <Button variant="contained" onClick={guardar} disabled={guardando}
            startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}>Guardar</Button>
        </DialogActions>
      </Dialog>
    </BasePage>
  );
};

export default LiquidacionesPage;
