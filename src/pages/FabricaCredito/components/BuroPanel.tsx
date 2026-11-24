import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  FormControlLabel,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Switch,
  Typography
} from '@mui/material';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import TravelExploreIcon from '@mui/icons-material/TravelExplore';
import { showAlertConfirm } from '@/utils/modalAlerts';
import type { ConsultaBuro, ExpedienteFcr, Persona } from '../models/fabricaCredito.models';
import { abrirReporteBuro, consultarBuro, obtenerConsultasBuro } from '../services/fabricaCredito.service';
import { fechaHora, moneda } from '../configs/formatos';
import { Campo, Seccion } from './Comunes';

interface Props {
  expediente: ExpedienteFcr;
  onCambio?: () => void;
}

const colorDecision = (d?: string | null): 'success' | 'warning' | 'error' | 'default' => {
  const t = (d ?? '').toUpperCase();
  if (t.includes('RECHAZ')) return 'error';
  if (t.startsWith('AA') || t.includes('APROBAR')) return 'success';
  if (t.startsWith('A') || t.includes('ANALISTA')) return 'warning';
  return 'default';
};

const colorScore = (s?: number | null) => (s == null ? 'inherit' : s >= 869 ? 'success' : s >= 415 ? 'warning' : 'error');

/** Buró Equifax: consulta (reutiliza la vigente de sysplus.buro_infojson), resumen y reporte PDF con gráficos. */
const BuroPanel = ({ expediente, onCambio }: Props) => {
  const [consultas, setConsultas] = useState<ConsultaBuro[]>([]);
  const [forzar, setForzar] = useState(false);
  const [consultando, setConsultando] = useState(false);

  const cargar = useCallback(() => {
    obtenerConsultasBuro(expediente.id).then(setConsultas).catch(() => undefined);
  }, [expediente.id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const consultar = async (persona: Persona) => {
    const s = persona === 'DEUDOR' ? expediente.deudor : expediente.codeudor;
    if (!s) return;
    const ok = await showAlertConfirm({
      title: `¿Consultar el buró del ${persona === 'DEUDOR' ? 'deudor' : 'codeudor'}?`,
      message: `${s.nombresApellidos} · C.I. ${s.cedula}<br/>${forzar
        ? '<b>Se hará una consulta nueva a Equifax (tiene costo).</b>'
        : 'Si existe una consulta vigente en el buró se reutiliza sin costo.'}`,
      type: 'question'
    });
    if (!ok) return;
    try {
      setConsultando(true);
      await consultarBuro(expediente.id, persona, forzar);
      cargar();
      onCambio?.();
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setConsultando(false);
    }
  };

  const editable = expediente.acciones.puedeEditarCredito;

  return (
    <>
      {editable && (
        <Seccion titulo="Consultar buró de crédito (Equifax)">
          {expediente.datosCompra.saldoFinanciar == null && (
            <Alert severity="warning" sx={{ mb: 2 }}>Registre primero los datos de compra: Equifax evalúa el monto y el plazo.</Alert>
          )}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ sm: 'center' }}>
            <Button variant="contained" startIcon={<TravelExploreIcon />} disabled={consultando || expediente.datosCompra.saldoFinanciar == null}
              onClick={() => consultar('DEUDOR')}>
              Consultar deudor
            </Button>
            {expediente.codeudor && (
              <Button variant="outlined" startIcon={<TravelExploreIcon />} disabled={consultando || expediente.datosCompra.saldoFinanciar == null}
                onClick={() => consultar('CODEUDOR')}>
                Consultar codeudor
              </Button>
            )}
            <FormControlLabel control={<Switch checked={forzar} onChange={(e) => setForzar(e.target.checked)} />}
              label="Forzar consulta nueva (con costo)" />
          </Stack>
          {consultando && <LinearProgress sx={{ mt: 2 }} />}
        </Seccion>
      )}

      {consultas.length === 0 && <Alert severity="info">Aún no se consulta el buró para este expediente.</Alert>}

      {consultas.map((c) => {
        const uso = c.cuotaFabrica != null && c.capacidadPago ? (c.cuotaFabrica / c.capacidadPago) * 100 : null;
        return (
          <Paper key={c.id} variant="outlined" sx={{ p: 2, mb: 2 }}>
            <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1} mb={2}>
              <Box>
                <Typography variant="subtitle1" fontWeight={600}>
                  {c.persona === 'DEUDOR' ? 'Deudor' : 'Codeudor'} · C.I. {c.cedula}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Equifax {fechaHora(c.fechaConsulta)} · consulta {c.idConsulta}
                  {c.reutilizada ? ' · reutilizada (vigente)' : ' · nueva'} · {c.usuario}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip label={c.decision ?? 'Sin decisión'} color={colorDecision(c.decision ?? c.segmentacionCliente)} sx={{ fontWeight: 700, fontSize: 16 }} />
                <Button startIcon={<PictureAsPdfIcon />} onClick={() => abrirReporteBuro(expediente.id, c.id).catch(() => undefined)}>
                  Reporte PDF
                </Button>
              </Stack>
            </Stack>

            <Grid container spacing={2}>
              <Grid item xs={12} md={4}>
                <Typography variant="caption" color="text.secondary">Score de riesgo</Typography>
                <Typography variant="h5" fontWeight={700}>{c.score ?? '—'}<Typography component="span" variant="body2"> / 999</Typography></Typography>
                <LinearProgress variant="determinate" value={Math.min(100, ((c.score ?? 0) / 999) * 100)} color={colorScore(c.score)}
                  sx={{ height: 10, borderRadius: 5 }} />
                <Typography variant="caption" color="text.secondary">Inclusión {c.scoreInclusion ?? '—'} · Sobreendeudamiento {c.segmentoSobreendeudamiento ?? '—'}</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <Typography variant="caption" color="text.secondary">Uso de la capacidad de pago</Typography>
                <Typography variant="h5" fontWeight={700}>{uso != null ? `${uso.toFixed(0)} %` : '—'}</Typography>
                <LinearProgress variant="determinate" value={Math.min(100, uso ?? 0)}
                  color={uso == null ? 'inherit' : uso < 70 ? 'success' : uso < 100 ? 'warning' : 'error'} sx={{ height: 10, borderRadius: 5 }} />
                <Typography variant="caption" color="text.secondary">Cuota {moneda(c.cuotaFabrica)} / capacidad {moneda(c.capacidadPago)}</Typography>
              </Grid>
              <Grid item xs={12} md={4}>
                <Campo etiqueta="Sugerencia" valor={c.mensajeSugerencias ?? c.segmentacionCliente} />
                <Campo etiqueta="Ingresos" valor={`${c.mensajeIngresos ?? '—'} · ${c.nivelIngresos ?? ''}`} />
              </Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Monto aprobado" valor={moneda(c.montoAprobado)} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Cuota sugerida" valor={moneda(c.cuotaSugerida)} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Ingreso estimado" valor={moneda(c.incomePredictor)} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Gasto financiero" valor={moneda(c.gastoFinanciero)} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Deuda total" valor={moneda(c.deudaTotal)} /></Grid>
              <Grid item xs={6} md={2}>
                <Campo etiqueta="Vencido · judicial · castigo"
                  valor={<Typography variant="body2" color={(c.deudaVencida ?? 0) + (c.demandaJudicial ?? 0) + (c.carteraCastigada ?? 0) > 0 ? 'error' : 'inherit'}>
                    {moneda(c.deudaVencida)} · {moneda(c.demandaJudicial)} · {moneda(c.carteraCastigada)}
                  </Typography>} />
              </Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Operaciones vigentes" valor={c.operacionesVigentes} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Máx. días vencido" valor={c.maximoDiasVencido} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Historial crediticio" valor={c.antiguedadCrediticia} /></Grid>
              <Grid item xs={6} md={6}>
                <Campo etiqueta="Parámetros enviados"
                  valor={`Ingresos ${moneda(c.ingresos)} · gasto hogar ${moneda(c.gastoHogar)} · monto ${moneda(c.monto)} · ${c.plazo ?? '—'} meses · entrada ${moneda(c.entrada)}`} />
              </Grid>
            </Grid>
          </Paper>
        );
      })}
    </>
  );
};

export default BuroPanel;
