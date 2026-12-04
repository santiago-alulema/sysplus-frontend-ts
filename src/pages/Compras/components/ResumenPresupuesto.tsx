import { Alert, Box, Chip, Grid, Paper, Skeleton, Stack, Tooltip, Typography } from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import type { EstadoPresupuesto } from '../models/compras.models';
import { formatearMoneda } from '../configs/formatos';

interface Props {
  estado: EstadoPresupuesto | null;
  /** nueva: la orden se compara contra el disponible (descontando pendientes).
   *  aprobacion: contra presupuesto − ejecutado (la orden ya está entre las pendientes). */
  modo: 'nueva' | 'aprobacion';
  cargando?: boolean;
  /** Para columnas angostas: cifras en 2 columnas. */
  compacto?: boolean;
}

const Dato = ({ titulo, valor, color, ayuda }: { titulo: string; valor: string; color?: string; ayuda?: string }) => (
  <Tooltip title={ayuda ?? ''} placement="top" arrow disableHoverListener={!ayuda}>
    <Box>
      <Typography sx={{ fontSize: 11.5, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '.04em' }}>
        {titulo}
      </Typography>
      <Typography sx={{ fontSize: 17, fontWeight: 700, color: color ?? 'text.primary', whiteSpace: 'nowrap' }}>
        {valor}
      </Typography>
    </Box>
  </Tooltip>
);

const Leyenda = ({ color, texto }: { color: string; texto: string }) => (
  <Stack direction="row" spacing={0.75} alignItems="center">
    <Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: color }} />
    <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{texto}</Typography>
  </Stack>
);

/** Tarjeta con la situación del presupuesto de la categoría en el período actual. */
const ResumenPresupuesto = ({ estado, modo, cargando, compacto }: Props) => {
  if (cargando && !estado) {
    return <Skeleton variant="rounded" height={150} />;
  }
  if (!estado) return null;

  const aprobacion = modo === 'aprobacion';
  const monto = estado.montoOrden ?? 0;
  const saldo = aprobacion ? estado.saldoParaAprobar : estado.disponible;
  const quedara = saldo - monto;

  // Barra: ejecutado | reservado (solo en nueva) | esta orden | libre
  const reservadoBarra = aprobacion ? 0 : Math.max(estado.reservado, 0);
  const total = Math.max(estado.presupuesto, estado.ejecutado + reservadoBarra + monto, 1);
  const pct = (v: number) => `${Math.max(0, (v / total) * 100)}%`;
  const colorOrden = estado.alcanza ? 'success.main' : 'error.main';
  const ancho = compacto ? 6 : 3;

  return (
    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3, boxShadow: 'none !important' }}>
      <Stack direction="row" spacing={1.25} alignItems="center" sx={{ mb: 2, flexWrap: 'wrap', rowGap: 1 }}>
        <AccountBalanceWalletOutlinedIcon sx={{ color: 'text.secondary' }} />
        <Typography sx={{ fontWeight: 700, fontSize: 15, flexGrow: 1 }}>
          Presupuesto {estado.periodicidad === 'MENSUAL' ? 'mensual' : 'anual'} · {compacto ? '' : `${estado.categoria} · `}
          {estado.periodo}
        </Typography>
        {estado.tienePresupuesto && estado.montoOrden !== undefined && (
          <Chip
            size="small"
            color={estado.alcanza ? 'success' : 'error'}
            label={estado.alcanza ? 'Dentro del presupuesto' : 'Excede el presupuesto'}
          />
        )}
      </Stack>

      {!estado.tienePresupuesto ? (
        <Alert severity="error">{estado.mensaje}</Alert>
      ) : (
        <>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={6} sm={ancho}>
              <Dato titulo="Presupuesto" valor={formatearMoneda(estado.presupuesto)} />
            </Grid>
            <Grid item xs={6} sm={ancho}>
              <Dato titulo="Ejecutado" valor={formatearMoneda(estado.ejecutado)} ayuda="Órdenes aprobadas en el período" />
            </Grid>
            <Grid item xs={6} sm={ancho}>
              <Dato
                titulo={aprobacion ? 'Otras pendientes' : 'Reservado'}
                valor={formatearMoneda(estado.reservado)}
                color="warning.main"
                ayuda="Órdenes pendientes de aprobación: se descontarán cuando se aprueben"
              />
            </Grid>
            <Grid item xs={6} sm={ancho}>
              <Dato
                titulo={aprobacion ? 'Saldo para aprobar' : 'Disponible'}
                valor={formatearMoneda(saldo)}
                color={saldo < 0 ? 'error.main' : 'success.main'}
                ayuda={aprobacion ? 'Presupuesto − ejecutado' : 'Presupuesto − ejecutado − reservado'}
              />
            </Grid>
          </Grid>

          <Box
            sx={{
              display: 'flex',
              height: 12,
              borderRadius: 6,
              overflow: 'hidden',
              bgcolor: 'action.hover',
              border: '1px solid',
              borderColor: 'divider'
            }}
          >
            <Box sx={{ width: pct(estado.ejecutado), bgcolor: 'primary.main' }} />
            {reservadoBarra > 0 && <Box sx={{ width: pct(reservadoBarra), bgcolor: 'warning.light' }} />}
            {monto > 0 && <Box sx={{ width: pct(monto), bgcolor: colorOrden }} />}
          </Box>
          <Stack direction="row" spacing={2} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 0.5 }}>
            <Leyenda color="primary.main" texto="Ejecutado" />
            {reservadoBarra > 0 && <Leyenda color="warning.light" texto="Reservado" />}
            {monto > 0 && <Leyenda color={colorOrden} texto="Esta orden" />}
          </Stack>

          {estado.montoOrden !== undefined && (
            <Alert severity={estado.alcanza ? 'success' : 'error'} sx={{ mt: 2 }}>
              {estado.alcanza
                ? `${aprobacion ? 'Al aprobar' : 'Con esta orden'} quedarán ${formatearMoneda(quedara)} ${
                    aprobacion ? 'de saldo' : 'disponibles'
                  } en ${estado.periodo}.`
                : estado.mensaje}
            </Alert>
          )}
        </>
      )}
    </Paper>
  );
};

export default ResumenPresupuesto;
