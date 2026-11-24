import { Alert, Grid, Stack, Typography } from '@mui/material';
import type { Cotizacion } from '../models/fabricaCredito.models';
import { moneda, porcentaje } from '../configs/formatos';
import { Campo, Seccion } from './Comunes';
import TablaAmortizacionView from './TablaAmortizacionView';
import TablaOpciones from './TablaOpciones';

interface Props {
  cotizacion: Cotizacion;
  onSeleccionarPlazo?: (meses: number) => void;
  mostrarAmortizacion?: boolean;
}

/** Resultado de la cotización con los mismos valores que la cotización rápida del ERP. */
const CotizacionResumen = ({ cotizacion: c, onSeleccionarPlazo, mostrarAmortizacion = true }: Props) => {
  const credito = !c.formaPago || c.formaPago.condicion === 'CREDITO';
  return (
    <>
      {c.advertencias.map((a) => (
        <Alert key={a} severity="warning" sx={{ mb: 1 }}>{a}</Alert>
      ))}
      <Seccion titulo={`${c.producto.codigo} · ${c.producto.nombre}`}>
        <Grid container spacing={2}>
          <Grid item xs={6} md={2}><Campo etiqueta="Precio sin IVA (MASTER LIST)" valor={moneda(c.producto.precioSinIva)} /></Grid>
          <Grid item xs={6} md={2}><Campo etiqueta={`Precio con IVA (${porcentaje(c.iva, 0)})${c.cantidad > 1 ? ` × ${c.cantidad}` : ''}`} valor={moneda(c.precioTotal)} /></Grid>
          {credito && (
            <>
              <Grid item xs={6} md={2}><Campo etiqueta="Entrada mínima" valor={`${moneda(c.entradaMinima)} (${c.producto.porcentajeEntrada ?? 0} %)`} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Factor de riesgo" valor={porcentaje(c.factor)} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Tasa anual" valor={porcentaje(c.tasaAnual)} /></Grid>
              <Grid item xs={6} md={2}>
                <Campo etiqueta="Plazos permitidos" valor={`${c.producto.plazoMinimo ?? '—'} a ${c.producto.plazoMaximo ?? '—'} meses`} />
              </Grid>
            </>
          )}
        </Grid>
      </Seccion>

      {c.formaPago && (
        <Seccion titulo={`Cotización · ${c.formaPago.nombre}`}>
          <Grid container spacing={2}>
            {credito ? (
              <>
                <Grid item xs={6} md={2}><Campo etiqueta="Entrada" valor={moneda(c.entrada)} /></Grid>
                <Grid item xs={6} md={2}><Campo etiqueta="PVP a plazo" valor={moneda(c.totalCredito)} /></Grid>
                <Grid item xs={6} md={2}><Campo etiqueta="Saldo a financiar" valor={moneda(c.saldoFinanciar)} /></Grid>
                <Grid item xs={6} md={2}><Campo etiqueta={`Cuota (${c.formaPago.meses} meses)`} valor={<b>{moneda(c.cuota)}</b>} /></Grid>
                <Grid item xs={6} md={2}><Campo etiqueta="IVA" valor={moneda(c.impuesto)} /></Grid>
                <Grid item xs={6} md={2}><Campo etiqueta="Total a pagar" valor={moneda(c.total)} /></Grid>
              </>
            ) : (
              <>
                <Grid item xs={6} md={3}><Campo etiqueta="Total" valor={<b>{moneda(c.total)}</b>} /></Grid>
                <Grid item xs={6} md={3}><Campo etiqueta="IVA" valor={moneda(c.impuesto)} /></Grid>
              </>
            )}
          </Grid>
        </Seccion>
      )}

      {credito && c.opciones.length > 0 && (
        <Seccion titulo="Cuota por plazo">
          <Stack spacing={1}>
            {onSeleccionarPlazo && <Typography variant="caption" color="text.secondary">Clic en un plazo para elegirlo.</Typography>}
            <TablaOpciones opciones={c.opciones} seleccionado={c.formaPago?.meses} onSeleccionar={onSeleccionarPlazo} />
          </Stack>
        </Seccion>
      )}

      {mostrarAmortizacion && c.amortizacion && (
        <Seccion titulo={`Tabla de amortización · ${c.amortizacion.plazo} meses`}>
          <TablaAmortizacionView tabla={c.amortizacion} />
        </Seccion>
      )}
    </>
  );
};

export default CotizacionResumen;
