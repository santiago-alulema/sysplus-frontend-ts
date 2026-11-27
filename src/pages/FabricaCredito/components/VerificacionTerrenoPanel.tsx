import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Grid,
  Link,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { showAlert } from '@/utils/modalAlerts';
import type { ExpedienteFcr, Persona, VerificacionFcr } from '../models/fabricaCredito.models';
import { guardarVerificacion, obtenerVerificacion } from '../services/fabricaCredito.service';
import { OPCIONES, etiqueta, fechaHora, type Opcion } from '../configs/formatos';
import { Campo, Seccion } from './Comunes';

interface Props {
  expediente: ExpedienteFcr;
  editable: boolean;
  onCambio?: () => void;
}

type CampoTexto = keyof VerificacionFcr;

/** Ficha de verificación domiciliar (hoja "5. F. VER."). */
const VerificacionTerrenoPanel = ({ expediente, editable, onCambio }: Props) => {
  const [persona, setPersona] = useState<Persona>('DEUDOR');
  const [v, setV] = useState<VerificacionFcr | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (persona === 'CODEUDOR' && !expediente.codeudor) setPersona('DEUDOR');
  }, [expediente.codeudor, persona]);

  useEffect(() => {
    setV(null);
    obtenerVerificacion(expediente.id, persona).then(setV).catch(() => {
    // Manejo del error
  });
  }, [expediente.id, persona]);

  if (!v) {
    return (
      <Stack alignItems="center" p={4}>
        <CircularProgress />
      </Stack>
    );
  }

  const set = (c: CampoTexto, valor: string) => setV({ ...v, [c]: valor });
  const texto = (c: CampoTexto, label: string, md = 6, multiline = false) => (
    <Grid item xs={12} md={md}>
      <TextField fullWidth size="small" label={label} value={(v[c] as string | null | undefined) ?? ''} disabled={!editable}
        multiline={multiline} minRows={multiline ? 2 : undefined} onChange={(e) => set(c, e.target.value)} />
    </Grid>
  );
  const seleccion = (c: CampoTexto, label: string, opciones: Opcion[], comentario?: CampoTexto) => (
    <>
      <Grid item xs={12} md={4}>
        <TextField select fullWidth size="small" label={label} value={(v[c] as string | null | undefined) ?? ''} disabled={!editable}
          onChange={(e) => set(c, e.target.value)}>
          <MenuItem value="">—</MenuItem>
          {opciones.map((o) => (
            <MenuItem key={o.valor} value={o.valor}>{o.texto}</MenuItem>
          ))}
        </TextField>
      </Grid>
      {comentario && texto(comentario, 'Comentarios', 8)}
    </>
  );

  const guardar = async () => {
    if (v.resultado !== 'PENDIENTE' && !v.ubicabilidad) {
      showAlert({ title: 'Falta la ubicabilidad', message: 'Indique si se ubicó el domicilio antes de registrar el resultado.', type: 'warning' });
      return;
    }
    try {
      setGuardando(true);
      setV(await guardarVerificacion(expediente.id, { ...v, persona }));
      onCambio?.();
      showAlert({ title: 'Verificación guardada', type: 'success' });
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardando(false);
    }
  };

  const solicitud = persona === 'DEUDOR' ? expediente.deudor : expediente.codeudor;

  return (
    <>
      {expediente.codeudor && (
        <ToggleButtonGroup exclusive size="small" value={persona} onChange={(_, p) => p && setPersona(p)} sx={{ mb: 2 }}>
          <ToggleButton value="DEUDOR">Deudor</ToggleButton>
          <ToggleButton value="CODEUDOR">Codeudor</ToggleButton>
        </ToggleButtonGroup>
      )}

      <Seccion titulo="Datos de la solicitud">
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}><Campo etiqueta="Cliente" valor={solicitud ? `${solicitud.nombresApellidos} (${solicitud.cedula})` : ''} /></Grid>
          <Grid item xs={12} md={5}><Campo etiqueta="Dirección domicilio" valor={v.direccionDeclarada} /></Grid>
          <Grid item xs={12} md={3}><Campo etiqueta="Ciudad" valor={`${v.cantonDeclarado ?? ''}, ${v.provinciaDeclarada ?? ''}`} /></Grid>
          <Grid item xs={12} md={4}><Campo etiqueta="Referencia" valor={v.referenciaDeclarada} /></Grid>
          <Grid item xs={12} md={3}><Campo etiqueta="Celular" valor={v.celularDeclarado} /></Grid>
          <Grid item xs={12} md={2}><Campo etiqueta="Tipo de vivienda declarada" valor={etiqueta(v.tipoViviendaDeclarada)} /></Grid>
          <Grid item xs={12} md={3}>
            <Campo etiqueta="Ubicación" valor={v.ubicacionDeclarada
              ? <Link href={v.ubicacionDeclarada} target="_blank" rel="noopener">Abrir mapa</Link> : null} />
          </Grid>
        </Grid>
      </Seccion>

      <Seccion titulo="Ubicabilidad">
        <Grid container spacing={2}>
          {seleccion('ubicabilidad', 'Resultado', OPCIONES.ubicabilidad, 'ubicabilidadComentario')}
          {seleccion('zona', 'Zona', OPCIONES.zona, 'zonaComentario')}
          {seleccion('tipoVivienda', 'Tipo de vivienda', OPCIONES.tipoVivienda, 'tipoViviendaComentario')}
          {seleccion('tipoConstruccion', 'Tipo de construcción', OPCIONES.tipoConstruccion, 'tipoConstruccionComentario')}
          {seleccion('accesibilidad', 'Accesibilidad', OPCIONES.accesibilidad, 'accesibilidadComentario')}
          {seleccion('seguridadZona', 'Seguridad de la zona', OPCIONES.seguridad, 'seguridadZonaComentario')}
          {texto('referenciaUbicacion', 'Referencia de ubicación', 6, true)}
          {texto('ubicacionUrl', 'Croquis / enlace de ubicación (Google Maps)', 6)}
        </Grid>
      </Seccion>

      <Seccion titulo="Levantamiento de información">
        <Grid container spacing={2}>
          {texto('contactoViviendaNombre', 'Contacto en la vivienda', 6)}
          {texto('contactoViviendaRelacion', 'Relación con el cliente', 6)}
          {seleccion('viveEnCasa', '¿Vive en la casa?', OPCIONES.siNo, 'viveEnCasaComentario')}
          {seleccion('tenenciaVivienda', 'Tenencia de la vivienda', OPCIONES.tenencia, 'tenenciaViviendaComentario')}
          {texto('contactoBarrioNombre', 'Contacto en el barrio', 6)}
          {texto('contactoBarrioReferencia', 'Referencia del contacto', 6)}
          {texto('contactoBarrioComentario', 'Comentarios del contacto del barrio', 12, true)}
        </Grid>
      </Seccion>

      <Seccion titulo="Preguntas de rigor">
        <Grid container spacing={2}>
          {seleccion('conoceCliente', '¿Conoce al cliente?', OPCIONES.siNo)}
          {texto('tiempoConoce', '¿Qué tiempo lo conoce?', 8)}
          {texto('responsabilidadPagos', '¿Qué puede comentar de su responsabilidad en el pago de sus deudas?', 12, true)}
          {texto('problemasConocidos', '¿Sabe si ha tenido algún problema?', 12, true)}
        </Grid>
      </Seccion>

      <Seccion titulo="Resultado de la verificación">
        <Grid container spacing={2}>
          {seleccion('resultado', 'Resultado', OPCIONES.resultadoVerificacion)}
          {texto('verificadorNombre', 'Nombre del verificador', 4)}
          <Grid item xs={12} md={4}>
            <TextField fullWidth size="small" type="datetime-local" label="Fecha de verificación" InputLabelProps={{ shrink: true }}
              disabled={!editable}
              value={v.fechaVerificacion ? toLocalInput(v.fechaVerificacion) : ''}
              onChange={(e) => setV({ ...v, fechaVerificacion: e.target.value ? new Date(e.target.value).toISOString() : null })} />
          </Grid>
          {texto('observaciones', 'Observaciones', 12, true)}
        </Grid>
        {v.registrado && (
          <Typography variant="caption" color="text.secondary">
            Asignada: {fechaHora(v.fechaAsignacion)} · Verificador: {v.verificadorUsuario ?? '—'}
          </Typography>
        )}
      </Seccion>

      {!editable && <Alert severity="info">Solo lectura.</Alert>}
      {editable && (
        <Stack direction="row" justifyContent="flex-end">
          <Button variant="contained" startIcon={<SaveIcon />} onClick={guardar} disabled={guardando}>
            Guardar verificación
          </Button>
        </Stack>
      )}
    </>
  );
};

const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default VerificacionTerrenoPanel;
