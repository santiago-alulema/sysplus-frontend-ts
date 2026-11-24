import { Box, Grid, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import type { TablaAmortizacion } from '../models/fabricaCredito.models';
import { fechaCorta, moneda, porcentaje } from '../configs/formatos';
import { Campo } from './Comunes';

/** Hoja "10. T. AMORT." */
const TablaAmortizacionView = ({ tabla }: { tabla: TablaAmortizacion }) => (
  <>
    <Grid container spacing={2} mb={1}>
      <Grid item xs={6} md={2}><Campo etiqueta="Capital (valor pagaré)" valor={moneda(tabla.capital)} /></Grid>
      <Grid item xs={6} md={2}><Campo etiqueta="Cuota" valor={moneda(tabla.cuota)} /></Grid>
      <Grid item xs={6} md={2}><Campo etiqueta="Plazo" valor={`${tabla.plazo} meses`} /></Grid>
      <Grid item xs={6} md={2}><Campo etiqueta="Tasa anual" valor={porcentaje(tabla.tasaAnual)} /></Grid>
      <Grid item xs={6} md={2}><Campo etiqueta="Total interés" valor={moneda(tabla.totalInteres)} /></Grid>
    </Grid>
    <Box sx={{ maxHeight: 420, overflowY: 'auto' }}>
      <Table size="small" stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>N°</TableCell>
            <TableCell>Fecha de pago</TableCell>
            <TableCell align="right">Saldo inicial</TableCell>
            <TableCell align="right">Interés</TableCell>
            <TableCell align="right">Capital</TableCell>
            <TableCell align="right">Cuota</TableCell>
            <TableCell align="right">Saldo capital</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {tabla.filas.map((f) => (
            <TableRow key={f.numero}>
              <TableCell>{f.numero}</TableCell>
              <TableCell>{fechaCorta(f.fechaPago)}</TableCell>
              <TableCell align="right">{moneda(f.saldoInicial)}</TableCell>
              <TableCell align="right">{moneda(f.interes)}</TableCell>
              <TableCell align="right">{moneda(f.capital)}</TableCell>
              <TableCell align="right">{moneda(f.cuota)}</TableCell>
              <TableCell align="right">{moneda(f.saldoFinal)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  </>
);

export default TablaAmortizacionView;
