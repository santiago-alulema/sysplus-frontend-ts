import { useEffect, useState } from 'react';
import { Alert, Box, Button, Grid, InputAdornment, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import type { ExpedienteFcr, PerfilEconomico, Persona } from '../models/fabricaCredito.models';
import { guardarPerfil, obtenerPerfil } from '../services/fabricaCredito.service';
import { moneda } from '../configs/formatos';
import { Seccion } from './Comunes';

interface Props {
  expediente: ExpedienteFcr;
  editable: boolean;
}

type CampoNumerico = keyof Pick<PerfilEconomico,
  'sueldos' | 'honorarios' | 'otrosIngresosFijos' | 'otrosIngresosVariables' | 'ingresosConyuge' |
  'alimentacion' | 'educacion' | 'arriendo' | 'serviciosBasicos' | 'tarjetasCredito' | 'cuotaVehiculo' | 'otrosEgresos' |
  'totalActivos' | 'totalPasivos'>;

const INGRESOS: [CampoNumerico, string][] = [
  ['sueldos', 'Sueldos'],
  ['honorarios', 'Honorarios'],
  ['otrosIngresosFijos', 'Otros ingresos fijos'],
  ['otrosIngresosVariables', 'Otros ingresos variables'],
  ['ingresosConyuge', 'Ingresos cónyuge']
];
const EGRESOS: [CampoNumerico, string][] = [
  ['alimentacion', 'Alimentación'],
  ['educacion', 'Educación'],
  ['arriendo', 'Arriendo / cuota hipoteca'],
  ['serviciosBasicos', 'Servicios básicos'],
  ['tarjetasCredito', 'Tarjetas de crédito'],
  ['cuotaVehiculo', 'Cuota vehículo'],
  ['otrosEgresos', 'Otros egresos']
];

/** Sección "E. Estado de situación económica" de la SC. */
const PerfilEconomicoPanel = ({ expediente, editable }: Props) => {
  const [persona, setPersona] = useState<Persona>('DEUDOR');
  const [perfil, setPerfil] = useState<PerfilEconomico | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (persona === 'CODEUDOR' && !expediente.codeudor) setPersona('DEUDOR');
  }, [expediente.codeudor, persona]);

  useEffect(() => {
    setPerfil(null);
    obtenerPerfil(expediente.id, persona).then(setPerfil).catch(() => {
    // Manejo del error
  });
  }, [expediente.id, expediente.datosCompra.valorCuota, persona]);

  if (!perfil) return null;

  const valor = (c: CampoNumerico) => perfil[c];
  const cambiar = (c: CampoNumerico, v: string) => setPerfil({ ...perfil, [c]: v === '' ? 0 : Number(v) });
  const totalIngresos = INGRESOS.reduce((s, [c]) => s + (Number(valor(c)) || 0), 0);
  const totalEgresos = EGRESOS.reduce((s, [c]) => s + (Number(valor(c)) || 0), 0);
  const neto = totalIngresos - totalEgresos;
  const cuota = persona === 'DEUDOR' ? expediente.datosCompra.valorCuota : null;

  const guardar = async () => {
    try {
      setGuardando(true);
      setPerfil(await guardarPerfil(expediente.id, { ...perfil, persona }));
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardando(false);
    }
  };

  const campo = (c: CampoNumerico, etiqueta: string) => (
    <TextField key={c} fullWidth size="small" type="number" label={etiqueta} value={valor(c) ?? 0} disabled={!editable}
      onChange={(e) => cambiar(c, e.target.value)}
      InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} sx={{ mb: 1.5 }} />
  );

  return (
    <>
      {expediente.codeudor && (
        <ToggleButtonGroup exclusive size="small" value={persona} onChange={(_, v) => v && setPersona(v)} sx={{ mb: 2 }}>
          <ToggleButton value="DEUDOR">Deudor</ToggleButton>
          <ToggleButton value="CODEUDOR">Codeudor</ToggleButton>
        </ToggleButtonGroup>
      )}
      {!perfil.registrado && (
        <Alert severity="info" sx={{ mb: 2 }}>Aún no se registra el perfil económico. El sueldo se tomó de la solicitud.</Alert>
      )}
      <Seccion titulo="E.1 Ingresos / egresos mensuales">
        <Grid container spacing={3}>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2" mb={1}>Ingresos</Typography>
            {INGRESOS.map(([c, e]) => campo(c, e))}
            <TextField fullWidth size="small" label="Detalle otros ingresos fijos" value={perfil.detalleOtrosIngresosFijos ?? ''}
              disabled={!editable} onChange={(e) => setPerfil({ ...perfil, detalleOtrosIngresosFijos: e.target.value })} sx={{ mb: 1.5 }} />
            <TextField fullWidth size="small" label="Detalle otros ingresos variables" value={perfil.detalleOtrosIngresosVariables ?? ''}
              disabled={!editable} onChange={(e) => setPerfil({ ...perfil, detalleOtrosIngresosVariables: e.target.value })} />
          </Grid>
          <Grid item xs={12} md={6}>
            <Typography variant="subtitle2" mb={1}>Egresos</Typography>
            {EGRESOS.map(([c, e]) => campo(c, e))}
            <TextField fullWidth size="small" label="Detalle otros egresos" value={perfil.detalleOtrosEgresos ?? ''}
              disabled={!editable} onChange={(e) => setPerfil({ ...perfil, detalleOtrosEgresos: e.target.value })} />
          </Grid>
        </Grid>
      </Seccion>

      <Seccion titulo="E.2 / E.3 Activos y pasivos">
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>{campo('totalActivos', 'Total activos (bienes)')}</Grid>
          <Grid item xs={12} md={6}>{campo('totalPasivos', 'Total pasivos (deudas)')}</Grid>
          <Grid item xs={12}>
            <TextField fullWidth multiline minRows={2} size="small" label="Observación" value={perfil.observacion ?? ''} disabled={!editable}
              onChange={(e) => setPerfil({ ...perfil, observacion: e.target.value })} />
          </Grid>
        </Grid>
      </Seccion>

      <Box display="flex" gap={3} flexWrap="wrap" mb={2}>
        <Typography>Total ingresos: <b>{moneda(totalIngresos)}</b></Typography>
        <Typography>Total egresos: <b>{moneda(totalEgresos)}</b></Typography>
        <Typography>Ingreso neto: <b>{moneda(neto)}</b></Typography>
        {cuota != null && (
          <Typography color={neto - cuota < 0 ? 'error' : 'success.main'}>
            Capacidad de pago (neto − cuota {moneda(cuota)}): <b>{moneda(neto - cuota)}</b>
          </Typography>
        )}
      </Box>

      {editable && (
        <Stack direction="row" justifyContent="flex-end">
          <Button variant="contained" startIcon={<SaveIcon />} onClick={guardar} disabled={guardando}>Guardar perfil económico</Button>
        </Stack>
      )}
    </>
  );
};

export default PerfilEconomicoPanel;
