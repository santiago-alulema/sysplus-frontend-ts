import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  LinearProgress,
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
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import UnfoldMoreIcon from '@mui/icons-material/UnfoldMore';
import UnfoldLessIcon from '@mui/icons-material/UnfoldLess';
import SearchIcon from '@mui/icons-material/Search';
import SaveIcon from '@mui/icons-material/Save';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { showAlert } from '@/utils/modalAlerts';
import type { PresupuestoCategoria, PresupuestoPeriodo } from '../models/compras.models';
import { guardarPresupuestos, listarPresupuestos } from '../services/compras.service';
import { formatearFecha, formatearMoneda } from '../configs/formatos';

interface Props {
  /** true: administradores pueden registrar montos. false: solo lectura (Contabilidad). */
  editable: boolean;
}

type Filtro = 'TODAS' | 'ALERTAS';
type Semaforo = { nivel: 'ok' | 'aviso' | 'error' | 'neutro'; texto: string };

/** Clave del período dentro del borrador: mes 1-12, o 0 para el presupuesto anual. */
const clave = (p: { mes?: number | null }) => p.mes ?? 0;
const aTexto = (v?: number) => (v === undefined || v === null ? '' : v.toFixed(2));
const montoValido = (t: string) => t === '' || /^\d+(\.\d{1,2})?$/.test(t);
/** True si el texto del borrador equivale al monto guardado ("15000" = 15000.00). */
const igual = (t: string, v?: number) => (t === '' ? v === undefined : v !== undefined && Number(t) === v);
const capitalizar = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const limpiarMonto = (t: string) => t.replace(',', '.').replace(/[^\d.]/g, '');
const porcentaje = (usado: number, total?: number) => (total ? Math.round((usado / total) * 100) : 0);

/** Período que resume la categoría: el actual si se está viendo el año en curso. */
const periodoReferencia = (c: PresupuestoCategoria) => c.periodos.find((p) => p.esPeriodoActual);

/** Estado de la categoría para el semáforo del encabezado. */
const semaforo = (c: PresupuestoCategoria): Semaforo => {
  const actual = periodoReferencia(c);
  if (!actual) {
    const registrados = c.periodos.filter((p) => p.presupuesto !== undefined).length;
    if (registrados === 0) return { nivel: 'error', texto: 'Sin montos registrados' };
    if (c.periodos.some((p) => p.disponible !== undefined && p.disponible < 0)) return { nivel: 'error', texto: 'Períodos excedidos' };
    return { nivel: 'neutro', texto: `${registrados} de ${c.periodos.length} períodos registrados` };
  }
  if (actual.presupuesto === undefined) return { nivel: 'error', texto: 'Sin presupuesto en el período actual' };
  if ((actual.disponible ?? 0) < 0) return { nivel: 'error', texto: 'Excedido' };
  const uso = porcentaje(actual.ejecutado + actual.reservado, actual.presupuesto);
  if (uso >= 85) return { nivel: 'aviso', texto: `Por agotarse (${uso}%)` };
  return { nivel: 'ok', texto: `Disponible ${100 - uso}%` };
};

const COLOR_SEMAFORO = { ok: 'success', aviso: 'warning', error: 'error', neutro: 'default' } as const;

const PresupuestosPanel = ({ editable }: Props) => {
  const [anio, setAnio] = useState(() => new Date().getFullYear());
  const [categorias, setCategorias] = useState<PresupuestoCategoria[] | null>(null);
  const [borradores, setBorradores] = useState<Record<number, Record<number, string>>>({});
  const [montoTodos, setMontoTodos] = useState<Record<number, string>>({});
  const [guardando, setGuardando] = useState<number | null>(null);
  const [abiertas, setAbiertas] = useState<Set<number>>(new Set());
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('TODAS');

  const borradorDe = (c: PresupuestoCategoria) =>
    Object.fromEntries(c.periodos.map((p) => [clave(p), aTexto(p.presupuesto)]));

  const cargar = useCallback(async () => {
    setCategorias(null);
    try {
      const datos = await listarPresupuestos(anio);
      setCategorias(datos);
      setBorradores(Object.fromEntries(datos.map((c) => [c.tipoCompraId, borradorDe(c)])));
      // Con una sola categoría se abre directamente
      setAbiertas(new Set(datos.length === 1 ? [datos[0].tipoCompraId] : []));
    } catch {
      setCategorias([]);
    }
  }, [anio]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const cambios = (c: PresupuestoCategoria) => {
    const b = borradores[c.tipoCompraId] ?? {};
    return c.periodos.filter((p) => !igual(b[clave(p)] ?? '', p.presupuesto));
  };

  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    return (categorias ?? []).filter(
      (c) =>
        (!texto || c.categoria.toLowerCase().includes(texto)) &&
        (filtro === 'TODAS' || ['error', 'aviso'].includes(semaforo(c).nivel))
    );
  }, [categorias, busqueda, filtro]);

  const conAlertas = useMemo(
    () => (categorias ?? []).filter((c) => ['error', 'aviso'].includes(semaforo(c).nivel)).length,
    [categorias]
  );

  const alternar = (id: number) =>
    setAbiertas((prev) => {
      const s = new Set(prev);
      if (s.has(id)) s.delete(id);
      else s.add(id);
      return s;
    });

  const editar = (tipoId: number, k: number, valor: string) =>
    setBorradores((prev) => ({ ...prev, [tipoId]: { ...prev[tipoId], [k]: limpiarMonto(valor) } }));

  const aplicarATodos = (c: PresupuestoCategoria) => {
    const valor = montoTodos[c.tipoCompraId] ?? '';
    if (!valor || !montoValido(valor)) return;
    setBorradores((prev) => ({
      ...prev,
      [c.tipoCompraId]: Object.fromEntries(c.periodos.map((p) => [clave(p), valor]))
    }));
  };

  const guardar = async (c: PresupuestoCategoria) => {
    const b = borradores[c.tipoCompraId] ?? {};
    const lista = cambios(c);
    if (lista.some((p) => !montoValido(b[clave(p)] ?? ''))) {
      showAlert({ title: 'Montos no válidos', message: 'Use números con punto decimal, por ejemplo 5000.00.', type: 'warning' });
      return;
    }
    try {
      setGuardando(c.tipoCompraId);
      const actualizada = await guardarPresupuestos({
        tipoCompraId: c.tipoCompraId,
        anio,
        montos: lista.map((p) => ({ mes: p.mes ?? null, monto: b[clave(p)] || null }))
      });
      setCategorias((prev) => prev?.map((x) => (x.tipoCompraId === c.tipoCompraId ? actualizada : x)) ?? null);
      setBorradores((prev) => ({ ...prev, [c.tipoCompraId]: borradorDe(actualizada) }));
      showAlert({ title: 'Presupuesto guardado', message: `Se actualizó el presupuesto ${anio} de <b>${c.categoria}</b>.`, type: 'success' });
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardando(null);
    }
  };

  // ---------- Fila de un período ----------
  const filaPeriodo = (c: PresupuestoCategoria, p: PresupuestoPeriodo) => {
    const valor = borradores[c.tipoCompraId]?.[clave(p)] ?? '';
    const uso = Math.min(porcentaje(p.ejecutado + p.reservado, p.presupuesto), 100);
    const excedido = p.disponible !== undefined && p.disponible < 0;
    const editado = !igual(valor, p.presupuesto);
    return (
      <TableRow key={clave(p)} sx={{ bgcolor: p.esPeriodoActual ? 'action.selected' : undefined }}>
        <TableCell sx={{ whiteSpace: 'nowrap' }}>
          {capitalizar(p.periodo)}
          {p.esPeriodoActual && <Chip size="small" label="Actual" sx={{ ml: 1, height: 20 }} />}
        </TableCell>
        <TableCell sx={{ width: 180 }}>
          {editable ? (
            <Tooltip
              title={p.usuarioModificacion ? `Última modificación: ${p.usuarioModificacion} · ${formatearFecha(p.fechaModificacion)}` : ''}
              placement="top"
              disableHoverListener={!p.usuarioModificacion}
            >
              <TextField
                size="small"
                value={valor}
                placeholder="Sin registrar"
                onChange={(e) => editar(c.tipoCompraId, clave(p), e.target.value)}
                error={!montoValido(valor)}
                inputProps={{ inputMode: 'decimal', style: { textAlign: 'right', paddingTop: 6, paddingBottom: 6 } }}
                InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
                sx={{ '& .MuiOutlinedInput-root': { bgcolor: editado ? 'action.selected' : undefined } }}
              />
            </Tooltip>
          ) : p.presupuesto === undefined ? (
            <Typography variant="body2" color="text.secondary">Sin registrar</Typography>
          ) : (
            formatearMoneda(p.presupuesto)
          )}
        </TableCell>
        <TableCell align="right">{formatearMoneda(p.ejecutado)}</TableCell>
        <TableCell align="right" sx={{ color: p.reservado ? 'warning.main' : undefined }}>
          {formatearMoneda(p.reservado)}
        </TableCell>
        <TableCell align="right" sx={{ fontWeight: 700, color: excedido ? 'error.main' : 'success.main' }}>
          {p.disponible === undefined ? '—' : formatearMoneda(p.disponible)}
        </TableCell>
        <TableCell sx={{ width: 140 }}>
          {p.presupuesto ? (
            <Stack direction="row" spacing={1} alignItems="center">
              <LinearProgress
                variant="determinate"
                value={uso}
                color={excedido ? 'error' : uso >= 85 ? 'warning' : 'primary'}
                sx={{ flexGrow: 1, height: 6, borderRadius: 3 }}
              />
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary', minWidth: 32 }}>{uso}%</Typography>
            </Stack>
          ) : null}
        </TableCell>
      </TableRow>
    );
  };

  // ---------- Encabezado colapsado de una categoría ----------
  const resumen = (c: PresupuestoCategoria, pendientes: number) => {
    const s = semaforo(c);
    const actual = periodoReferencia(c);
    const usoAnio = Math.min(porcentaje(c.totalEjecutado, c.totalPresupuesto), 100);
    return (
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 1, md: 3 }} alignItems={{ md: 'center' }} sx={{ width: '100%', pr: 1 }}>
        <Box sx={{ minWidth: 0, flex: '1 1 220px' }}>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <Typography sx={{ fontWeight: 700, fontSize: 15 }} noWrap>
              {c.categoria}
            </Typography>
            <Chip size="small" label={c.periodicidad === 'MENSUAL' ? 'Mensual' : 'Anual'} sx={{ height: 20 }} />
            {!c.estaActiva && <Chip size="small" variant="outlined" label="Inactiva" sx={{ height: 20 }} />}
            {pendientes > 0 && <Chip size="small" color="info" label={`${pendientes} sin guardar`} sx={{ height: 20 }} />}
          </Stack>
          <Typography sx={{ fontSize: 12.5, color: 'text.secondary', mt: 0.25 }}>
            {anio}: {formatearMoneda(c.totalPresupuesto)} presupuestado · {formatearMoneda(c.totalEjecutado)} ejecutado
          </Typography>
        </Box>

        {/* Período actual */}
        <Box sx={{ flex: { md: '0 0 180px' } }}>
          {actual ? (
            <>
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '.04em' }}>
                Disponible {c.periodicidad === 'MENSUAL' ? actual.periodo.split(' ')[0] : 'del año'}
              </Typography>
              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: 15,
                  color: actual.disponible === undefined ? 'text.secondary' : actual.disponible < 0 ? 'error.main' : 'success.main'
                }}
              >
                {actual.disponible === undefined ? 'Sin registrar' : formatearMoneda(actual.disponible)}
              </Typography>
            </>
          ) : (
            <Typography sx={{ fontSize: 12.5, color: 'text.secondary' }}>Año {anio}</Typography>
          )}
        </Box>

        {/* Uso del año */}
        <Box sx={{ flex: { md: '0 0 150px' }, width: { xs: '100%', md: 150 } }}>
          <Typography sx={{ fontSize: 11.5, color: 'text.secondary', mb: 0.5 }}>Uso del año {usoAnio}%</Typography>
          <LinearProgress
            variant="determinate"
            value={usoAnio}
            color={usoAnio >= 100 ? 'error' : usoAnio >= 85 ? 'warning' : 'primary'}
            sx={{ height: 6, borderRadius: 3 }}
          />
        </Box>

        <Box sx={{ flex: { md: '0 0 250px' }, textAlign: { md: 'right' } }}>
          <Chip size="small" color={COLOR_SEMAFORO[s.nivel]} variant={s.nivel === 'neutro' ? 'outlined' : 'filled'} label={s.texto} />
        </Box>
      </Stack>
    );
  };

  return (
    <Box>
      {/* ---------- Barra de herramientas ---------- */}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }} sx={{ mb: 2 }}>
        <Stack direction="row" alignItems="center" spacing={0.5}>
          <IconButton onClick={() => setAnio((a) => a - 1)} aria-label="año anterior">
            <ChevronLeftIcon />
          </IconButton>
          <Typography sx={{ fontWeight: 700, fontSize: 18, minWidth: 56, textAlign: 'center' }}>{anio}</Typography>
          <IconButton onClick={() => setAnio((a) => a + 1)} aria-label="año siguiente">
            <ChevronRightIcon />
          </IconButton>
        </Stack>

        <TextField
          size="small"
          placeholder="Buscar categoría"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            )
          }}
          sx={{ width: { xs: '100%', md: 260 } }}
        />

        <Stack direction="row" spacing={1}>
          <Chip
            label={`Todas (${categorias?.length ?? 0})`}
            color={filtro === 'TODAS' ? 'primary' : 'default'}
            variant={filtro === 'TODAS' ? 'filled' : 'outlined'}
            onClick={() => setFiltro('TODAS')}
          />
          <Chip
            label={`Con alertas (${conAlertas})`}
            color={filtro === 'ALERTAS' ? 'error' : 'default'}
            variant={filtro === 'ALERTAS' ? 'filled' : 'outlined'}
            onClick={() => setFiltro('ALERTAS')}
          />
        </Stack>

        <Box sx={{ flexGrow: 1 }} />

        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<UnfoldMoreIcon />}
            onClick={() => setAbiertas(new Set(visibles.map((c) => c.tipoCompraId)))}
            disabled={!visibles.length}
          >
            Expandir todo
          </Button>
          <Button
            variant="outlined"
            size="small"
            startIcon={<UnfoldLessIcon />}
            onClick={() => setAbiertas(new Set())}
            disabled={!abiertas.size}
          >
            Colapsar todo
          </Button>
        </Stack>
      </Stack>

      <Alert severity="info" sx={{ mb: 2 }}>
        El <b>ejecutado</b> suma las órdenes aprobadas según su <b>fecha de aprobación</b>; el <b>reservado</b> son las órdenes
        pendientes, que se descuentan del período actual. Si un período no tiene monto registrado, no se pueden crear ni aprobar
        órdenes de esa categoría en ese período. Haga clic en una categoría para ver o editar sus períodos.
      </Alert>

      {categorias === null ? (
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      ) : categorias.length === 0 ? (
        <Alert severity="warning">
          Ninguna categoría controla presupuesto.{' '}
          {editable ? 'Edite una categoría en la pestaña Categorías y elija si su presupuesto es mensual o anual.' : ''}
        </Alert>
      ) : visibles.length === 0 ? (
        <Alert severity="info">No hay categorías que coincidan con la búsqueda o el filtro.</Alert>
      ) : (
        <Box>
          {visibles.map((c) => {
            const pendientes = cambios(c).length;
            const mensual = c.periodicidad === 'MENSUAL';
            const abierta = abiertas.has(c.tipoCompraId);
            return (
              <Accordion
                key={c.tipoCompraId}
                expanded={abierta}
                onChange={() => alternar(c.tipoCompraId)}
                disableGutters
                TransitionProps={{ unmountOnExit: true }}
                sx={{
                  border: '1px solid',
                  borderColor: pendientes ? 'info.main' : 'divider',
                  borderRadius: '12px !important',
                  mb: 1.25,
                  boxShadow: 'none !important',
                  '&::before': { display: 'none' },
                  overflow: 'hidden'
                }}
              >
                <AccordionSummary
                  expandIcon={<ExpandMoreIcon />}
                  sx={{ px: 2, '& .MuiAccordionSummary-content': { my: 1.25, minWidth: 0 } }}
                >
                  {resumen(c, pendientes)}
                </AccordionSummary>

                <AccordionDetails sx={{ px: 2, pt: 0, pb: 2 }}>
                  {editable && (
                    <Stack
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1}
                      justifyContent="flex-end"
                      alignItems={{ sm: 'center' }}
                      sx={{ mb: 1.5 }}
                    >
                      {mensual && (
                        <>
                          <TextField
                            size="small"
                            placeholder="Monto"
                            value={montoTodos[c.tipoCompraId] ?? ''}
                            onChange={(e) => setMontoTodos((m) => ({ ...m, [c.tipoCompraId]: limpiarMonto(e.target.value) }))}
                            inputProps={{ inputMode: 'decimal' }}
                            InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
                            sx={{ width: { xs: '100%', sm: 150 } }}
                          />
                          <Button variant="outlined" startIcon={<ContentCopyIcon />} onClick={() => aplicarATodos(c)}>
                            Aplicar a los 12 meses
                          </Button>
                          <Box sx={{ flexGrow: 1 }} />
                        </>
                      )}
                      <Button
                        variant="outlined"
                        disabled={!pendientes || guardando === c.tipoCompraId}
                        onClick={() => setBorradores((prev) => ({ ...prev, [c.tipoCompraId]: borradorDe(c) }))}
                      >
                        Descartar
                      </Button>
                      <Button
                        variant="contained"
                        startIcon={guardando === c.tipoCompraId ? <CircularProgress size={16} color="inherit" /> : <SaveIcon />}
                        disabled={!pendientes || guardando === c.tipoCompraId}
                        onClick={() => guardar(c)}
                      >
                        Guardar{pendientes ? ` (${pendientes})` : ''}
                      </Button>
                    </Stack>
                  )}

                  <Box sx={{ overflowX: 'auto' }}>
                    <Table size="small" sx={{ minWidth: 720 }}>
                      <TableHead>
                        <TableRow>
                          <TableCell>Período</TableCell>
                          <TableCell>Presupuesto</TableCell>
                          <TableCell align="right">Ejecutado</TableCell>
                          <TableCell align="right">Reservado</TableCell>
                          <TableCell align="right">Disponible</TableCell>
                          <TableCell>Uso</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>{c.periodos.map((p) => filaPeriodo(c, p))}</TableBody>
                    </Table>
                  </Box>
                </AccordionDetails>
              </Accordion>
            );
          })}
        </Box>
      )}
    </Box>
  );
};

export default PresupuestosPanel;
