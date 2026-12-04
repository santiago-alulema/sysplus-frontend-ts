import { useCallback, useEffect, useState } from 'react';
import {
  Alert, Autocomplete, Box, Button, Chip, CircularProgress, Grid, Stack, Table, TableBody, TableCell,
  TableHead, TableRow, TextField, Typography
} from '@mui/material';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import LinkIcon from '@mui/icons-material/Link';
import LinkOffIcon from '@mui/icons-material/LinkOff';
import SearchIcon from '@mui/icons-material/Search';
import { showAlert, showAlertConfirm } from '@/utils/modalAlerts';
import type { AccionCarga, OperacionCandidata, Solicitud, SolicitudItem, VistaPreviaCarga } from '../models/fabricaCredito.models';
import {
  buscarCodeudores, cargarOpenbravo, desvincularOperacion, obtenerOperaciones, obtenerSolicitud, vincularOperacion, vistaPreviaCarga
} from '../services/fabricaCredito.service';
import { fechaHora, moneda } from '../configs/formatos';
import { Campo, Seccion } from './Comunes';

const ACCION: Record<AccionCarga, { texto: string; color: 'success' | 'default' | 'warning' | 'error' | 'info' }> = {
  CARGAR: { texto: 'Se cargará', color: 'success' },
  YA_TIENE_VALOR: { texto: 'Ya tiene valor', color: 'default' },
  SIN_EQUIVALENCIA: { texto: 'Sin equivalencia', color: 'warning' },
  SIN_DATO: { texto: 'Sin dato', color: 'default' },
  NO_EXISTE: { texto: 'No existe en Openbravo', color: 'error' }
};

type Props = { solicitud: Solicitud; onCambio: (s: Solicitud) => void };

/** Paso 1: vincular la operación creada en Openbravo. Paso 2: cargar los datos de la solicitud al COM1. */
const OpenbravoPanel = ({ solicitud, onCambio }: Props) => {
  const vinculada = !!solicitud.sscfCreditOperationId;
  return vinculada
    ? <CargaPanel solicitud={solicitud} onCambio={onCambio} />
    : <VinculoPanel solicitud={solicitud} onCambio={onCambio} />;
};

// ---------------------------------------------------------------------------
const VinculoPanel = ({ solicitud, onCambio }: Props) => {
  const [operaciones, setOperaciones] = useState<OperacionCandidata[] | null>(null);
  const [numero, setNumero] = useState('');
  const [codeudor, setCodeudor] = useState<SolicitudItem | null>(null);
  const [opcionesCodeudor, setOpcionesCodeudor] = useState<SolicitudItem[]>([]);
  const [textoCodeudor, setTextoCodeudor] = useState('');
  const [guardando, setGuardando] = useState(false);

  const buscar = useCallback(async (n?: string) => {
    setOperaciones(null);
    try {
      setOperaciones(await obtenerOperaciones(solicitud.id, n));
    } catch {
      setOperaciones([]);
    }
  }, [solicitud.id]);

  useEffect(() => {
    buscar();
  }, [buscar]);

  useEffect(() => {
    if (textoCodeudor.trim().length < 3) return;
    const t = setTimeout(() => {
      buscarCodeudores(solicitud.id, textoCodeudor)
        .then(setOpcionesCodeudor)
        .catch((): void => {
          // El interceptor ya mostró el error.
        });
    }, 350);
    return () => clearTimeout(t);
  }, [textoCodeudor, solicitud.id]);

  const vincular = async (o: OperacionCandidata) => {
    if (codeudor && !o.tieneCodeudor) {
      showAlert({ title: 'La operación no tiene codeudor', message: 'Agregue el codeudor en Openbravo y vuelva a buscar.', type: 'warning' });
      return;
    }
    const ok = await showAlertConfirm({
      title: '¿Vincular la operación?',
      message: `Operación <b>${o.numeroOperacion}</b> · ${o.cliente}${codeudor ? `<br/>Codeudor: ${codeudor.cliente}` : ''}`,
      type: 'question'
    });
    if (!ok) return;
    try {
      setGuardando(true);
      onCambio(await vincularOperacion(solicitud.id, o.sscfCreditOperationId, codeudor?.id));
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <Alert severity="info" sx={{ mb: 2 }}>
        Revise la solicitud y cree en Openbravo la oportunidad, la cotización y la operación de crédito.
        Luego vincúlela aquí para cargar los datos del cliente al COM1.
      </Alert>
      {!solicitud.puedeGestionar && <Alert severity="warning" sx={{ mb: 2 }}>La solicitud es de otra agencia: solo lectura.</Alert>}

      <Seccion titulo="Codeudor (opcional)">
        <Autocomplete
          size="small"
          options={opcionesCodeudor}
          value={codeudor}
          onChange={(_, v) => setCodeudor(v)}
          onInputChange={(_, v) => setTextoCodeudor(v)}
          getOptionLabel={(o) => `${o.numeroSolicitud} · ${o.cedula} · ${o.cliente}`}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          filterOptions={(x) => x}
          noOptionsText="Escriba al menos 3 letras de la cédula o nombre"
          renderInput={(p) => <TextField {...p} label="Solicitud del codeudor (sus datos van al COM1 del codeudor)" />}
          sx={{ maxWidth: 640 }}
        />
      </Seccion>

      <Seccion
        titulo="Operaciones de crédito en Openbravo"
        accion={
          <Stack direction="row" spacing={1}>
            <TextField size="small" label="N.º de operación" value={numero} onChange={(e) => setNumero(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && buscar(numero)} />
            <Button startIcon={<SearchIcon />} onClick={() => buscar(numero)}>Buscar</Button>
          </Stack>
        }
      >
        <Typography variant="body2" color="text.secondary" mb={1}>
          Se muestran las operaciones de los últimos 6 meses con la cédula {solicitud.cedula}.
        </Typography>
        {operaciones === null ? (
          <CircularProgress size={24} />
        ) : operaciones.length === 0 ? (
          <Alert severity="warning">No hay operaciones para este cliente. Créela en Openbravo y vuelva a buscar.</Alert>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Operación</TableCell>
                <TableCell>Fecha</TableCell>
                <TableCell>Agencia</TableCell>
                <TableCell>Cliente</TableCell>
                <TableCell align="right">Financiado</TableCell>
                <TableCell>Plazo</TableCell>
                <TableCell>Mesa</TableCell>
                <TableCell>Codeudor</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {operaciones.map((o) => (
                <TableRow key={o.sscfCreditOperationId}>
                  <TableCell>{o.numeroOperacion}</TableCell>
                  <TableCell>{fechaHora(o.fecha)}</TableCell>
                  <TableCell>{o.agencia}</TableCell>
                  <TableCell>{o.cliente}<Typography variant="caption" display="block" color="text.secondary">{o.cedula} · {o.creadaPor}</Typography></TableCell>
                  <TableCell align="right">{moneda(o.valorFinanciado)}</TableCell>
                  <TableCell>{o.plazo ? `${o.plazo} m` : '—'}</TableCell>
                  <TableCell>{o.mesa ?? '—'}</TableCell>
                  <TableCell>{o.tieneCodeudor ? 'Sí' : 'No'}</TableCell>
                  <TableCell align="right">
                    {o.vinculadaA ? (
                      <Chip size="small" label={`Vinculada a ${o.vinculadaA}`} />
                    ) : (
                      <Button size="small" variant="contained" startIcon={<LinkIcon />} disabled={guardando || !solicitud.puedeGestionar}
                        onClick={() => vincular(o)}>
                        Vincular
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Seccion>
    </>
  );
};

// ---------------------------------------------------------------------------
const CargaPanel = ({ solicitud, onCambio }: Props) => {
  const [vista, setVista] = useState<VistaPreviaCarga | null>(null);
  const [error, setError] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [verTodos, setVerTodos] = useState(false);

  const leer = useCallback(async () => {
    setVista(null);
    setError(false);
    try {
      setVista(await vistaPreviaCarga(solicitud.id));
    } catch {
      setError(true);
    }
  }, [solicitud.id]);

  useEffect(() => {
    leer();
  }, [leer]);

  const bloqueos = vista?.avisos.filter((a) => a.startsWith('BLOQUEO:')).map((a) => a.substring(8).trim()) ?? [];
  const avisos = vista?.avisos.filter((a) => !a.startsWith('BLOQUEO:')) ?? [];
  const campos = (vista?.campos ?? []).filter((c) => verTodos || c.accion !== 'YA_TIENE_VALOR');

  const cargar = async () => {
    if (!vista) return;
    const ok = await showAlertConfirm({
      title: '¿Cargar los datos a Openbravo?',
      message: `Se completarán <b>${vista.porCargar}</b> campo(s) vacíos del COM1 de la operación <b>${vista.numeroOperacion}</b>. No se modifica lo que ya tiene valor.`,
      type: 'question'
    });
    if (!ok) return;
    try {
      setCargando(true);
      const r = await cargarOpenbravo(solicitud.id);
      setVista(r.vistaPrevia);
      showAlert({ title: r.camposCargados > 0 ? 'Datos cargados a Openbravo' : 'Sin cambios', message: r.mensajes.join('<br/>'),
        type: r.mensajes.some((m) => m.includes('no se pudo')) ? 'warning' : 'success' });
      onCambio(await obtenerSolicitud(solicitud.id));
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setCargando(false);
    }
  };

  const desvincular = async () => {
    const ok = await showAlertConfirm({
      title: '¿Desvincular la operación?',
      message: 'Lo que ya se cargó en Openbravo se mantiene; solo se quita el vínculo en SysPlus.',
      type: 'warning'
    });
    if (!ok) return;
    try {
      onCambio(await desvincularOperacion(solicitud.id));
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  return (
    <>
      <Seccion
        titulo="Operación vinculada"
        accion={solicitud.puedeGestionar && <Button color="inherit" startIcon={<LinkOffIcon />} onClick={desvincular}>Desvincular</Button>}
      >
        <Grid container spacing={2}>
          <Grid item xs={6} md={3}><Campo etiqueta="Operación" valor={vista?.numeroOperacion ?? '…'} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Codeudor" valor={solicitud.codeudorNombre ?? 'Sin codeudor'} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Vinculada" valor={`${fechaHora(solicitud.fechaVinculacion)} · ${solicitud.usuarioVincula ?? ''}`} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Última carga" valor={solicitud.fechaCargaOpenbravo ? `${fechaHora(solicitud.fechaCargaOpenbravo)} · ${solicitud.usuarioCargaOpenbravo ?? ''}` : 'Aún no se carga'} /></Grid>
        </Grid>
      </Seccion>

      <Seccion
        titulo="Datos para el COM1"
        accion={
          <Stack direction="row" spacing={1} alignItems="center">
            <Button size="small" onClick={() => setVerTodos((v) => !v)}>{verTodos ? 'Ocultar los que ya tienen valor' : 'Ver todos los campos'}</Button>
            <Button variant="contained" startIcon={cargando ? <CircularProgress size={16} color="inherit" /> : <CloudUploadIcon />}
              disabled={!vista || cargando || bloqueos.length > 0 || vista.porCargar === 0 || !solicitud.puedeGestionar}
              onClick={cargar}>
              Cargar a Openbravo{vista ? ` (${vista.porCargar})` : ''}
            </Button>
          </Stack>
        }
      >
        {error && <Alert severity="error" sx={{ mb: 1 }} action={<Button onClick={leer}>Reintentar</Button>}>No se pudo leer el COM1 en Openbravo.</Alert>}
        {bloqueos.map((b) => <Alert key={b} severity="error" sx={{ mb: 1 }}>{b}</Alert>)}
        {avisos.map((a) => <Alert key={a} severity="warning" sx={{ mb: 1 }}>{a}</Alert>)}
        {vista && vista.porCargar === 0 && bloqueos.length === 0 && (
          <Alert severity="success" sx={{ mb: 1 }}>No hay campos vacíos por completar: el COM1 ya tiene todo lo que aporta la solicitud.</Alert>
        )}
        {!vista && !error ? (
          <CircularProgress size={24} />
        ) : (
          <Box sx={{ overflowX: 'auto' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Persona</TableCell>
                  <TableCell>Campo</TableCell>
                  <TableCell>En la solicitud</TableCell>
                  <TableCell>En Openbravo</TableCell>
                  <TableCell>Acción</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {campos.map((c) => (
                  <TableRow key={`${c.persona}-${c.propiedad}`}>
                    <TableCell>{c.persona === 'DEUDOR' ? 'Deudor' : 'Codeudor'}</TableCell>
                    <TableCell>{c.campo}</TableCell>
                    <TableCell>{c.valorSolicitud ?? '—'}</TableCell>
                    <TableCell>{c.valorOpenbravo ?? '—'}</TableCell>
                    <TableCell>
                      <Chip size="small" label={ACCION[c.accion].texto} color={ACCION[c.accion].color}
                        variant={c.accion === 'CARGAR' ? 'filled' : 'outlined'} />
                      {c.detalle && <Typography variant="caption" display="block" color="text.secondary">{c.detalle}</Typography>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        )}
        <Typography variant="caption" color="text.secondary" display="block" mt={1}>
          Solo se completan los campos vacíos del COM1. Lo que falte (parroquia, barrio, referencias, etc.) se completa en Openbravo.
        </Typography>
      </Seccion>

      {solicitud.cargas.length > 0 && (
        <Seccion titulo="Historial de cargas">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Fecha</TableCell>
                <TableCell>Persona</TableCell>
                <TableCell>Usuario</TableCell>
                <TableCell>Resultado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {solicitud.cargas.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{fechaHora(c.fecha)}</TableCell>
                  <TableCell>{c.persona === 'DEUDOR' ? 'Deudor' : 'Codeudor'}</TableCell>
                  <TableCell>{c.usuario}</TableCell>
                  <TableCell>
                    <Chip size="small" label={c.exitoso ? `${c.campos} campo(s)` : 'Error'} color={c.exitoso ? 'success' : 'error'} variant="outlined" />
                    {c.mensaje && <Typography variant="caption" display="block" color="text.secondary">{c.mensaje}</Typography>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Seccion>
      )}
    </>
  );
};

export default OpenbravoPanel;
