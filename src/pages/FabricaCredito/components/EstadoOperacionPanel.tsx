import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Grid, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Tooltip, Typography } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import type { EstadoOperacion } from '../models/fabricaCredito.models';
import { obtenerEstadoOperacion } from '../services/fabricaCredito.service';
import { SEMAFORO, fechaHora, moneda } from '../configs/formatos';
import { Campo, Seccion } from './Comunes';

/** Estado de la operación en la fábrica de crédito de Openbravo (solo lectura). */
const EstadoOperacionPanel = ({ solicitudId }: { solicitudId: string }) => {
  const [estado, setEstado] = useState<EstadoOperacion | null>(null);
  const [error, setError] = useState(false);

  const cargar = useCallback(async () => {
    setError(false);
    setEstado(null);
    try {
      setEstado(await obtenerEstadoOperacion(solicitudId));
    } catch {
      setError(true);
    }
  }, [solicitudId]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  if (error) return <Alert severity="warning" action={<Button onClick={cargar}>Reintentar</Button>}>No se pudo leer la operación en Openbravo.</Alert>;
  if (!estado) return <CircularProgress size={24} />;

  const colorEstado =
    estado.estadoDocumento === 'Aprobado' ? 'success' : estado.estadoDocumento === 'Rechazado' || estado.estadoDocumento === 'Anulado' ? 'error' : 'info';

  return (
    <>
      <Seccion
        titulo={`Operación ${estado.numeroOperacion}`}
        accion={
          <Stack direction="row" spacing={1} alignItems="center">
            {estado.estadoDocumento && <Chip label={estado.estadoDocumento} color={colorEstado} />}
            {estado.facturada && <Chip label="Facturada" color="success" variant="outlined" />}
            <Button startIcon={<RefreshIcon />} onClick={cargar}>Actualizar</Button>
          </Stack>
        }
      >
        <Grid container spacing={2}>
          <Grid item xs={6} md={3}><Campo etiqueta="Mesa actual" valor={estado.mesaActual} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Agencia" valor={estado.agencia} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Perfil / score" valor={[estado.perfil, estado.score].filter(Boolean).join(' · ')} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Forma de pago" valor={estado.formaPago} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Valor de compra" valor={moneda(estado.valorCompra)} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Entrada" valor={moneda(estado.entrada)} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Financiado" valor={moneda(estado.valorFinanciado)} /></Grid>
          <Grid item xs={6} md={3}><Campo etiqueta="Cuota" valor={estado.cuota ? `${moneda(estado.cuota)} × ${estado.plazo ?? '?'} meses` : null} /></Grid>
        </Grid>
      </Seccion>

      <Seccion titulo="Mesas de la fábrica (Openbravo)">
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(8, 1fr)' }, gap: 1 }}>
          {estado.etapas.map((e) => {
            const s = SEMAFORO[e.semaforo ?? 'W'] ?? SEMAFORO.W;
            return (
              <Tooltip key={e.codigo} title={`${s.texto}${e.usuario ? ` · ${e.usuario}` : ''}${e.completada ? ` · completada ${fechaHora(e.completada)}` : ''}`}>
                <Paper variant="outlined" sx={{ p: 1, borderTop: `4px solid ${s.color}`, outline: e.esActual ? '2px solid' : 'none', outlineColor: 'primary.main' }}>
                  <Typography variant="caption" fontWeight={e.esActual ? 700 : 400} display="block">{e.nombre}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block" noWrap>{e.usuario ?? '—'}</Typography>
                  {e.esActual && <Chip size="small" color="primary" label="Aquí" sx={{ mt: 0.5 }} />}
                </Paper>
              </Tooltip>
            );
          })}
        </Box>
      </Seccion>

      <Seccion titulo="Bitácora">
        {estado.bitacora.length === 0 ? (
          <Typography variant="body2" color="text.secondary">Sin movimientos.</Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Fecha</TableCell>
                <TableCell>Movimiento</TableCell>
                <TableCell>Evento</TableCell>
                <TableCell>Usuario</TableCell>
                <TableCell>Observación</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {estado.bitacora.map((b, i) => (
                <TableRow key={i}>
                  <TableCell>{fechaHora(b.fecha)}</TableCell>
                  <TableCell>{[b.desde, b.hacia].filter(Boolean).join(' → ') || '—'}</TableCell>
                  <TableCell>{b.evento ?? '—'}</TableCell>
                  <TableCell>{b.usuario ?? '—'}</TableCell>
                  <TableCell>{b.observacion ?? ''}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Seccion>
    </>
  );
};

export default EstadoOperacionPanel;
