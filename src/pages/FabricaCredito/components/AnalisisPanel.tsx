import { useEffect, useState } from 'react';
import { Alert, Button, Grid, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import SaveIcon from '@mui/icons-material/Save';
import { showAlert, showAlertConfirm } from '@/utils/modalAlerts';
import type {
  ConfirmacionFcr,
  ExpedienteFcr,
  PerfilEconomico,
  Persona,
  SolicitudFcr,
  VerificacionFcr
} from '../models/fabricaCredito.models';
import {
  calificarExpediente,
  guardarInforme,
  obtenerConfirmacion,
  obtenerPerfil,
  obtenerVerificacion
} from '../services/fabricaCredito.service';
import { etiqueta, fechaHora, moneda } from '../configs/formatos';
import { Campo, ResultadoChip, Seccion } from './Comunes';

interface Props {
  expediente: ExpedienteFcr;
  editable: boolean;
  onGuardado: (expediente: ExpedienteFcr) => void;
}

interface DatosPersona {
  perfil?: PerfilEconomico;
  verificacion?: VerificacionFcr;
}

/** Hojas "6. INF.CRED." (informe de crédito) y "7. CALIFICACION". */
const AnalisisPanel = ({ expediente, editable, onGuardado }: Props) => {
  const [informe, setInforme] = useState({ infoBuro: '', infoFuncionJudicial: '', observaciones: '' });
  const [confirmacion, setConfirmacion] = useState<ConfirmacionFcr | null>(null);
  const [datos, setDatos] = useState<Partial<Record<Persona, DatosPersona>>>({});
  const [observacion, setObservacion] = useState('');
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    setInforme({
      infoBuro: expediente.infoBuro ?? '',
      infoFuncionJudicial: expediente.infoFuncionJudicial ?? '',
      observaciones: expediente.observaciones ?? ''
    });
  }, [expediente]);

  useEffect(() => {
    const personas: Persona[] = expediente.codeudor ? ['DEUDOR', 'CODEUDOR'] : ['DEUDOR'];
    obtenerConfirmacion(expediente.id).then(setConfirmacion).catch(() => {
    // Manejo del error
  });
    Promise.all(
      personas.map(async (p) => {
        const [perfil, verificacion] = await Promise.all([obtenerPerfil(expediente.id, p), obtenerVerificacion(expediente.id, p)]);
        return [p, { perfil, verificacion }] as const;
      })
    )
      .then((lista) => setDatos(Object.fromEntries(lista)))
      .catch(() => {
    // Manejo del error
  });
  }, [expediente.id, expediente.codeudor, expediente.datosCompra.valorCuota]);

  const guardar = async () => {
    try {
      setProcesando(true);
      onGuardado(await guardarInforme(expediente.id, informe));
      showAlert({ title: 'Informe guardado', type: 'success' });
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setProcesando(false);
    }
  };

  const calificar = async (resultado: 'APROBADO' | 'RECHAZADO' | 'PENDIENTE') => {
    if (resultado !== 'APROBADO' && !observacion.trim()) {
      showAlert({ title: 'Ingrese la observación', message: 'La observación es obligatoria para rechazar o dejar pendiente.', type: 'warning' });
      return;
    }
    const mensajes = {
      APROBADO: 'Con la aprobación se autoriza la facturación del producto, mas NO la entrega del mismo.',
      RECHAZADO: 'El expediente se cerrará como rechazado.',
      PENDIENTE: 'El expediente queda en esta mesa; el pendiente debe ser solventado por el vendedor.'
    };
    const ok = await showAlertConfirm({ title: `¿Calificar como ${resultado.toLowerCase()}?`, message: mensajes[resultado], type: 'question' });
    if (!ok) return;
    try {
      setProcesando(true);
      // Guarda primero el informe para no perder lo escrito.
      await guardarInforme(expediente.id, informe);
      onGuardado(await calificarExpediente(expediente.id, resultado, observacion.trim() || undefined));
      setObservacion('');
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setProcesando(false);
    }
  };

  const resumenConfirmacion = (p: Persona) => {
    if (!confirmacion) return '—';
    const filas = confirmacion.datos.filter((d) => d.persona === p);
    const refs = confirmacion.referencias.filter((r) => r.persona === p);
    const conf = filas.filter((d) => d.resultado === 'CONFIRMADO').length;
    const corr = filas.filter((d) => d.resultado === 'CORREGIDO').length;
    const no = filas.filter((d) => d.resultado === 'NO_CONFIRMADO').length;
    const refOk = refs.filter((r) => r.resultado === 'CONFIRMADO').length;
    return `Datos: ${conf} confirmados, ${corr} corregidos, ${no} no confirmados · Referencias: ${refOk} de ${refs.length} confirmadas`;
  };

  const bloquePersona = (p: Persona, s: SolicitudFcr) => {
    const d = datos[p];
    return (
      <Seccion key={p} titulo={p === 'DEUDOR' ? 'Datos del cliente' : 'Datos del codeudor'}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}><Campo etiqueta="Nombre" valor={s.nombresApellidos} /></Grid>
          <Grid item xs={6} md={2}><Campo etiqueta="Cédula" valor={s.cedula} /></Grid>
          <Grid item xs={6} md={2}><Campo etiqueta="Edad" valor={s.edad ? `${s.edad} años` : null} /></Grid>
          <Grid item xs={12} md={4}><Campo etiqueta="Lugar de trabajo" valor={s.empresaTrabajo} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Antigüedad" valor={s.tiempoLaborando} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Actividad económica" valor={s.actividadEconomica ?? etiqueta(s.origenIngreso)} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Ingresos mensuales" valor={moneda(d?.perfil?.totalIngresos ?? s.salarioMensual)} /></Grid>
          <Grid item xs={6} md={3}>
            <Campo etiqueta={p === 'DEUDOR' ? 'Capacidad de pago (neto − cuota)' : 'Ingreso neto'}
              valor={moneda(p === 'DEUDOR' ? d?.perfil?.capacidadPago ?? d?.perfil?.ingresoNeto : d?.perfil?.ingresoNeto)} />
          </Grid>
          <Grid item xs={12} md={6}><Campo etiqueta="Confirmación de datos" valor={resumenConfirmacion(p)} /></Grid>
          <Grid item xs={12} md={6}>
            <Campo etiqueta="Verificación domiciliar" valor={d?.verificacion
              ? <><ResultadoChip valor={d.verificacion.resultado} /> {d.verificacion.observaciones ?? ''}</>
              : '—'} />
          </Grid>
        </Grid>
      </Seccion>
    );
  };

  const dc = expediente.datosCompra;

  return (
    <>
      {bloquePersona('DEUDOR', expediente.deudor)}
      {expediente.codeudor && bloquePersona('CODEUDOR', expediente.codeudor)}

      <Seccion titulo="Datos de la compra">
        <Grid container spacing={2}>
          <Grid item xs={12} md={4}><Campo etiqueta="Producto" valor={dc.productoDescripcion} /></Grid>
          <Grid item xs={6} md={2}><Campo etiqueta="Precio" valor={moneda(dc.precioDescuento ?? dc.precioNormal)} /></Grid>
          <Grid item xs={6} md={2}><Campo etiqueta="Entrada mínima / real" valor={`${moneda(dc.entradaMinima)} / ${moneda(dc.entradaReal)}`} /></Grid>
          <Grid item xs={6} md={2}><Campo etiqueta="Plazo / cuota" valor={dc.plazo ? `${dc.plazo} m · ${moneda(dc.valorCuota)}` : null} /></Grid>
          <Grid item xs={6} md={2}><Campo etiqueta="Monto financiado" valor={moneda(dc.saldoFinanciar)} /></Grid>
        </Grid>
      </Seccion>

      <Seccion titulo="Informe de crédito">
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <TextField fullWidth multiline minRows={3} size="small" label="Información de buró" disabled={!editable}
              value={informe.infoBuro} onChange={(e) => setInforme({ ...informe, infoBuro: e.target.value })} />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField fullWidth multiline minRows={3} size="small" label="Información función judicial" disabled={!editable}
              value={informe.infoFuncionJudicial} onChange={(e) => setInforme({ ...informe, infoFuncionJudicial: e.target.value })} />
          </Grid>
          <Grid item xs={12}>
            <TextField fullWidth multiline minRows={2} size="small" label="Observaciones del analista" disabled={!editable}
              value={informe.observaciones} onChange={(e) => setInforme({ ...informe, observaciones: e.target.value })} />
          </Grid>
        </Grid>
        {editable && (
          <Stack direction="row" justifyContent="flex-end" mt={2}>
            <Button startIcon={<SaveIcon />} onClick={guardar} disabled={procesando}>Guardar informe</Button>
          </Stack>
        )}
      </Seccion>

      <Seccion titulo="Calificación de crédito">
        {expediente.calificaciones.length > 0 && (
          <Table size="small" sx={{ mb: 2 }}>
            <TableHead>
              <TableRow>
                <TableCell>Calificación</TableCell>
                <TableCell>Resultado</TableCell>
                <TableCell>Observación</TableCell>
                <TableCell>Usuario</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {expediente.calificaciones.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>{c.nivel}</TableCell>
                  <TableCell><ResultadoChip valor={c.resultado} /></TableCell>
                  <TableCell>{c.observacion ?? '—'}</TableCell>
                  <TableCell>{c.nombreUsuario ?? c.usuario} · {fechaHora(c.fecha)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {expediente.acciones.puedeResolver ? (
          <>
            <TextField fullWidth multiline minRows={2} size="small" label={`Observación de la calificación ${expediente.calificaciones.length + 1}`}
              value={observacion} onChange={(e) => setObservacion(e.target.value)} sx={{ mb: 2 }} />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} justifyContent="flex-end">
              <Button color="warning" variant="outlined" startIcon={<HourglassTopIcon />} disabled={procesando} onClick={() => calificar('PENDIENTE')}>
                Dejar pendiente
              </Button>
              <Button color="error" variant="contained" startIcon={<CancelIcon />} disabled={procesando} onClick={() => calificar('RECHAZADO')}>
                Rechazar
              </Button>
              <Button color="success" variant="contained" startIcon={<CheckCircleIcon />} disabled={procesando} onClick={() => calificar('APROBADO')}>
                Aprobar
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" display="block" mt={1}>
              Con la aprobación se autoriza la facturación del producto mas NO la entrega del mismo.
              Si la calificación deja un pendiente, este debe ser solventado de inmediato por el vendedor.
            </Typography>
          </>
        ) : (
          !expediente.etapa.esFinal && (
            <Alert severity="info">La calificación se realiza en la mesa de análisis.</Alert>
          )
        )}
      </Seccion>
    </>
  );
};

export default AnalisisPanel;
