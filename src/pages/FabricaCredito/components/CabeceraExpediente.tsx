import { useState } from 'react';
import { Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import { showAlertConfirm } from '@/utils/modalAlerts';
import type { ExpedienteFcr } from '../models/fabricaCredito.models';
import { reasignarAnalista } from '../services/fabricaCredito.service';
import { fechaHora, moneda } from '../configs/formatos';
import { EtapaChip } from './Comunes';
import AnalistasDialog from './AnalistasDialog';

interface Props {
  expediente: ExpedienteFcr;
  onCambio?: (expediente: ExpedienteFcr) => void;
}

const CabeceraExpediente = ({ expediente: e, onCambio }: Props) => {
  const [reasignando, setReasignando] = useState(false);
  const dias = Math.max(0, Math.floor((Date.now() - new Date(e.fechaIngresoEtapa).getTime()) / 86_400_000));
  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={1}>
        <Box>
          <Typography variant="h6">
            {e.numero} · {e.deudor.nombresApellidos}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {e.deudor.cedula} · {e.deudor.numeroSolicitud} · {e.deudor.canton}, {e.deudor.provincia}
            {e.codeudor ? ` · Codeudor: ${e.codeudor.nombresApellidos}` : ''}
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <EtapaChip nombre={e.etapa.nombre} color={e.etapa.color} />
          {!e.etapa.esFinal && <Chip size="small" variant="outlined" label={`${dias} día(s) en la mesa`} />}
          {e.datosCompra.valorCuota != null && (
            <Chip size="small" variant="outlined" label={`${e.datosCompra.plazo} × ${moneda(e.datosCompra.valorCuota)}`} />
          )}
          <Chip size="small" color={e.analistaUsuario ? 'default' : 'warning'}
            label={`Analista: ${e.analistaNombre ?? e.analistaUsuario ?? 'sin asignar'}`} />
          {e.acciones.puedeReasignar && onCambio && (
            <Button size="small" startIcon={<SwapHorizIcon />} onClick={() => setReasignando(true)}>Reasignar</Button>
          )}
          <Typography variant="caption" color="text.secondary">Ingreso: {fechaHora(e.fechaCreacion)}</Typography>
        </Stack>
      </Stack>
      <AnalistasDialog
        abierto={reasignando}
        onCerrar={() => setReasignando(false)}
        onElegir={async (a) => {
          if (!(await showAlertConfirm({ title: `¿Asignar el expediente a ${a.nombre ?? a.usuario}?`, type: 'question' }))) return;
          try {
            onCambio?.(await reasignarAnalista(e.id, a.adUserId));
            setReasignando(false);
          } catch {
            // El interceptor ya mostró el error.
          }
        }}
      />
    </Paper>
  );
};

export default CabeceraExpediente;
