import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  FormControlLabel,
  Grid,
  InputAdornment,
  Paper,
  Radio,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import BasePage from '@/componentesCommons/BasePage';
import { Seccion } from './components/Comunes';
import { fechaHora, moneda, numeroONulo } from './configs/formatos';
import {
  buscarPersona,
  consultarBuro,
  obtenerConsulta,
  obtenerHistorial,
  ROL_TEXTO,
  type BusquedaBuro,
  type HistorialBuro,
  type PersonaOperacion,
  type ResultadoBuro
} from './buro/buroDemanda.service';
import { parsearBuro, type ReporteBuro } from './buro/buroModelo';
import { reporteBuroHtml } from './buro/reporteBuroHtml';
import { imprimirReporte } from './buro/imprimirReporte';

const CEDULA = /^\d{10}(\d{3})?$/;

const colorDecision = (d: string): 'success' | 'error' | 'warning' | 'default' => {
  const t = d.toUpperCase();
  if (t.includes('APROB')) return 'success';
  if (t.includes('RECHAZ') || t.includes('NEGAD')) return 'error';
  if (t) return 'warning';
  return 'default';
};

const colorPolitica = (r: string): 'success' | 'error' | 'warning' => {
  const t = r.toUpperCase();
  if (t.includes('RECHAZ')) return 'error';
  if (t.includes('EVALU') || t.includes('REVIS')) return 'warning';
  return 'success';
};

const Kpi = ({ titulo, valor, detalle, color }: { titulo: string; valor: ReactNode; detalle?: ReactNode; color?: string }) => (
  <Paper variant="outlined" sx={{ p: 1.5, height: '100%' }}>
    <Typography variant="caption" color="text.secondary" display="block">
      {titulo}
    </Typography>
    <Typography variant="h6" fontWeight={700} sx={{ color }}>
      {valor}
    </Typography>
    {detalle && (
      <Typography variant="caption" color="text.secondary">
        {detalle}
      </Typography>
    )}
  </Paper>
);

/** Resumen de lo relevante del reporte para decidir sin abrir el PDF. */
const ResumenBuro = ({ m, r }: { m: ReporteBuro; r: ResultadoBuro }) => {
  const dv = m.deudaVencida;
  const deudaTotal = m.deudaPorSistema.reduce((s, d) => s + (d.total ?? 0), 0);
  const comprometidos = m.ingresosComprometidos;
  return (
    <>
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" mb={2} useFlexGap>
        <Typography variant="h6" fontWeight={700}>
          {m.cliente.nombre || r.operacion.nombre || r.cedula}
        </Typography>
        <Chip size="small" label={ROL_TEXTO[r.operacion.rol] ?? r.operacion.rol} />
        <Chip size="small" variant="outlined" label={`Op. ${r.operacion.numeroOperacion} · Deudor: ${r.operacion.deudor}`} />
        <Chip size="small" variant="outlined" label={`${m.proveedor} · ${fechaHora(r.fechaConsulta)}`} />
        {r.reutilizada && <Chip size="small" color="info" label="Consulta vigente reutilizada" />}
      </Stack>

      <Grid container spacing={1.5} mb={2}>
        <Grid item xs={6} md={2}>
          <Kpi titulo="Decisión" valor={<Chip color={colorDecision(m.decision)} label={m.decision || '—'} />} />
        </Grid>
        <Grid item xs={6} md={2}>
          <Kpi titulo="Score" valor={m.score.valor ?? '—'} detalle={`de ${m.score.maximo}`} />
        </Grid>
        <Grid item xs={6} md={2}>
          <Kpi titulo="Capacidad de pago" valor={moneda(m.capacidadPago)} />
        </Grid>
        <Grid item xs={6} md={2}>
          <Kpi titulo="Cuota mensual" valor={moneda(m.cuotaMensual)} />
        </Grid>
        <Grid item xs={6} md={2}>
          <Kpi
            titulo="Ingresos comprometidos"
            valor={comprometidos === null ? '—' : `${Math.round(comprometidos * 100)} %`}
            color={comprometidos !== null && comprometidos > 0.7 ? 'error.main' : undefined}
          />
        </Grid>
        <Grid item xs={6} md={2}>
          <Kpi titulo="Deuda total reportada" valor={moneda(deudaTotal)} detalle={`${dv.acreedoresFinancieros} acreedor(es) financiero(s)`} />
        </Grid>
        <Grid item xs={6} md={3}>
          <Kpi
            titulo="Impagos (vencido)"
            valor={moneda(dv.saldoImpagos)}
            detalle={`${dv.totalImpagos} operación(es)`}
            color={dv.saldoImpagos > 0 ? 'error.main' : undefined}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <Kpi
            titulo="Cartera castigada"
            valor={moneda(dv.saldoCastigada)}
            detalle={`${dv.totalCastigada} operación(es)`}
            color={dv.saldoCastigada > 0 ? 'error.main' : undefined}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <Kpi
            titulo="Demanda judicial"
            valor={moneda(dv.saldoDemanda)}
            detalle={`${dv.totalDemanda} operación(es)`}
            color={dv.saldoDemanda > 0 ? 'error.main' : undefined}
          />
        </Grid>
        <Grid item xs={6} md={3}>
          <Kpi titulo="Consultas al buró (12 meses)" valor={m.consultas.total} detalle={m.habilitadoCuentasCorrientes ? 'Habilitado cuentas corrientes' : 'NO habilitado cuentas corrientes'} />
        </Grid>
      </Grid>

      {m.politicas.length > 0 && (
        <Box mb={2}>
          <Typography variant="subtitle2" fontWeight={600} mb={1}>
            Resultado de políticas
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Política</TableCell>
                <TableCell align="right">Valor</TableCell>
                <TableCell>Resultado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {m.politicas.map((p, i) => (
                <TableRow key={i}>
                  <TableCell>{p.politica}</TableCell>
                  <TableCell align="right">{p.valor}</TableCell>
                  <TableCell>
                    <Chip size="small" color={colorPolitica(p.resultado)} label={p.resultado || '—'} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}

      {m.detalleFinanciero.length + m.detalleComercial.length > 0 && (
        <Box mb={2}>
          <Typography variant="subtitle2" fontWeight={600} mb={1}>
            Deudas vigentes
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Institución</TableCell>
                <TableCell>Sistema</TableCell>
                <TableCell align="right">Por vencer</TableCell>
                <TableCell align="right">Vencido</TableCell>
                <TableCell align="right">Castigada</TableCell>
                <TableCell align="right">Saldo</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {m.detalleFinanciero.map((d, i) => (
                <TableRow key={`f${i}`}>
                  <TableCell>{d.institucion}</TableCell>
                  <TableCell>Financiero</TableCell>
                  <TableCell align="right">{moneda(d.porVencer)}</TableCell>
                  <TableCell align="right">{moneda(d.vencido)}</TableCell>
                  <TableCell align="right">{moneda(d.cartera)}</TableCell>
                  <TableCell align="right">{moneda(d.saldo)}</TableCell>
                </TableRow>
              ))}
              {m.detalleComercial.map((d, i) => (
                <TableRow key={`c${i}`}>
                  <TableCell>{d.institucion}</TableCell>
                  <TableCell>Comercial</TableCell>
                  <TableCell align="right">{moneda(d.porVencer)}</TableCell>
                  <TableCell align="right">{moneda(d.vencido)}</TableCell>
                  <TableCell align="right">{moneda(d.cartera)}</TableCell>
                  <TableCell align="right">{moneda(d.saldo)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}

      {m.mensajes.length > 0 && (
        <Alert severity="info" sx={{ mb: 1 }}>
          {m.mensajes.map((t, i) => (
            <div key={i}>{t}</div>
          ))}
        </Alert>
      )}
    </>
  );
};

const BuroDemandaPage = () => {
  const [cedula, setCedula] = useState('');
  const [busqueda, setBusqueda] = useState<BusquedaBuro | null>(null);
  const [seleccion, setSeleccion] = useState<PersonaOperacion | null>(null);
  const [ingresos, setIngresos] = useState('');
  const [forzar, setForzar] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [consultando, setConsultando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoBuro | null>(null);
  const [historial, setHistorial] = useState<HistorialBuro[]>([]);

  const cargarHistorial = (c?: string) => {
    obtenerHistorial(c)
      .then(setHistorial)
      .catch((): void => {});
  };

  useEffect(() => cargarHistorial(), []);

  const modelo = useMemo(() => {
    if (!resultado) return null;
    try {
      return parsearBuro(resultado.json);
    } catch {
      return null;
    }
  }, [resultado]);

  const buscar = async (e?: FormEvent) => {
    e?.preventDefault();
    const c = cedula.trim();
    if (!CEDULA.test(c)) return;
    setBuscando(true);
    setResultado(null);
    setSeleccion(null);
    try {
      const b = await buscarPersona(c);
      setBusqueda(b);
      if (b.operaciones.length === 1) elegir(b.operaciones[0]);
      cargarHistorial(c);
    } catch {
      setBusqueda(null);
    } finally {
      setBuscando(false);
    }
  };

  const elegir = (op: PersonaOperacion) => {
    setSeleccion(op);
    setIngresos(op.ingresos ? String(op.ingresos) : '');
  };

  const consultar = async () => {
    if (!busqueda || !seleccion) return;
    setConsultando(true);
    try {
      const r = await consultarBuro({
        cedula: busqueda.cedula,
        sscfCreditOperationId: seleccion.sscfCreditOperationId,
        rol: seleccion.rol,
        forzarNueva: forzar,
        ingresos: numeroONulo(ingresos)
      });
      setResultado(r);
      setForzar(false);
      cargarHistorial(busqueda.cedula);
    } catch {
      /* el interceptor ya muestra el error */
    } finally {
      setConsultando(false);
    }
  };

  const abrirHistorial = async (h: HistorialBuro) => {
    try {
      setResultado(await obtenerConsulta(h.id));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      /* interceptor */
    }
  };

  const descargar = () => {
    if (!resultado || !modelo) return;
    const op = resultado.operacion;
    const html = reporteBuroHtml(modelo, {
      fechaConsulta: fechaHora(resultado.fechaConsulta),
      monto: op.monto,
      plazo: op.plazo,
      entrada: op.entrada,
      contexto: `${ROL_TEXTO[op.rol] ?? op.rol} · Operación ${op.numeroOperacion} · Deudor ${op.deudor}`
    });
    imprimirReporte(html);
  };

  const cedulaValida = CEDULA.test(cedula.trim());

  return (
    <BasePage title="Consulta de buró a demanda (codeudores y cónyuges)">
      <Seccion titulo="1. Buscar persona en Openbravo">
        <Box component="form" onSubmit={buscar} display="flex" gap={2} alignItems="flex-start" flexWrap="wrap">
          <TextField
            label="Cédula / RUC del codeudor o cónyuge"
            size="small"
            value={cedula}
            onChange={(e) => setCedula(e.target.value.replace(/\D/g, '').slice(0, 13))}
            error={cedula.length > 0 && !cedulaValida}
            helperText={cedula.length > 0 && !cedulaValida ? '10 dígitos (cédula) o 13 (RUC)' : ' '}
            sx={{ width: 320 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              )
            }}
          />
          <Button type="submit" variant="contained" disabled={!cedulaValida || buscando}>
            {buscando ? 'Buscando…' : 'Buscar'}
          </Button>
        </Box>

        {busqueda && busqueda.operaciones.length === 0 && (
          <Alert severity="warning">
            La cédula {busqueda.cedula} no está registrada como codeudor ni como cónyuge en ninguna operación abierta de Openbravo (en proceso, o aprobada y aún sin facturar; creadas en los
            últimos {busqueda.diasOperacion} días). Solo se puede consultar el buró de personas ingresadas en una operación en curso.
          </Alert>
        )}

        {busqueda && busqueda.operaciones.length > 0 && (
          <>
            <Typography variant="body2" color="text.secondary" mb={1}>
              Seleccione la operación sobre la que se hace la consulta:
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox" />
                  <TableCell>Operación</TableCell>
                  <TableCell>Rol</TableCell>
                  <TableCell>Nombre</TableCell>
                  <TableCell>Deudor</TableCell>
                  <TableCell>Agencia</TableCell>
                  <TableCell>Mesa</TableCell>
                  <TableCell align="right">Monto</TableCell>
                  <TableCell align="right">Plazo</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {busqueda.operaciones.map((op) => {
                  const clave = `${op.sscfCreditOperationId}-${op.rol}`;
                  const activo = seleccion?.sscfCreditOperationId === op.sscfCreditOperationId && seleccion?.rol === op.rol;
                  return (
                    <TableRow key={clave} hover selected={activo} onClick={() => elegir(op)} sx={{ cursor: 'pointer' }}>
                      <TableCell padding="checkbox">
                        <Radio size="small" checked={activo} />
                      </TableCell>
                      <TableCell>{op.numeroOperacion}</TableCell>
                      <TableCell>{ROL_TEXTO[op.rol] ?? op.rol}</TableCell>
                      <TableCell>{op.nombre || '—'}</TableCell>
                      <TableCell>
                        {op.deudor}
                        {op.cedulaDeudor ? ` (${op.cedulaDeudor})` : ''}
                      </TableCell>
                      <TableCell>{op.agencia}</TableCell>
                      <TableCell>{op.mesa || '—'}</TableCell>
                      <TableCell align="right">{moneda(op.monto)}</TableCell>
                      <TableCell align="right">{op.plazo ? `${op.plazo} meses` : '—'}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </>
        )}
      </Seccion>

      {busqueda && seleccion && (
        <Seccion titulo="2. Consultar buró">
          {busqueda.ultimaConsulta && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Ya existe una consulta del {fechaHora(busqueda.ultimaConsulta.fecha)} ({busqueda.ultimaConsulta.proveedor}). Si tiene menos de{' '}
              {busqueda.diasVigencia} días se reutiliza sin costo; marque «Forzar nueva consulta» solo si necesita datos actualizados.
            </Alert>
          )}
          <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
            <TextField
              label="Ingresos mensuales"
              size="small"
              value={ingresos}
              onChange={(e) => setIngresos(e.target.value)}
              helperText="Por defecto, el sueldo registrado en la COM1"
              sx={{ width: 220 }}
              InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
            />
            <FormControlLabel control={<Checkbox checked={forzar} onChange={(e) => setForzar(e.target.checked)} />} label="Forzar nueva consulta" />
            <Button variant="contained" color="primary" startIcon={<FactCheckIcon />} onClick={consultar} disabled={consultando}>
              {consultando ? 'Consultando…' : 'Consultar buró'}
            </Button>
          </Box>
        </Seccion>
      )}

      {resultado && (
        <Seccion
          titulo="Resumen del buró"
          accion={
            <Button variant="outlined" startIcon={<PictureAsPdfIcon />} onClick={descargar} disabled={!modelo}>
              Reporte PDF
            </Button>
          }
        >
          {modelo ? (
            <ResumenBuro m={modelo} r={resultado} />
          ) : (
            <Alert severity="error">No se pudo interpretar la respuesta del buró (formato desconocido).</Alert>
          )}
          <Typography variant="caption" color="text.secondary">
            El reporte se abre en el diálogo de impresión: elija «Guardar como PDF».
          </Typography>
        </Seccion>
      )}

      <Seccion titulo={busqueda ? `Historial de consultas · ${busqueda.cedula}` : 'Últimas consultas a demanda'}>
        {historial.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Sin consultas registradas.
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Fecha</TableCell>
                <TableCell>Cédula</TableCell>
                <TableCell>Nombre</TableCell>
                <TableCell>Rol</TableCell>
                <TableCell>Operación</TableCell>
                <TableCell>Proveedor</TableCell>
                <TableCell>Usuario</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {historial.map((h) => (
                <TableRow key={h.id} hover>
                  <TableCell>{fechaHora(h.fecha)}</TableCell>
                  <TableCell>{h.cedula}</TableCell>
                  <TableCell>{h.nombre || '—'}</TableCell>
                  <TableCell>{ROL_TEXTO[h.rol] ?? h.rol}</TableCell>
                  <TableCell>{h.numeroOperacion || '—'}</TableCell>
                  <TableCell>
                    {h.proveedor}
                    {h.reutilizada ? ' (reutilizada)' : ''}
                  </TableCell>
                  <TableCell>{h.usuario}</TableCell>
                  <TableCell align="right">
                    <Button size="small" onClick={() => abrirHistorial(h)}>
                      Ver
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Seccion>
    </BasePage>
  );
};

export default BuroDemandaPage;
