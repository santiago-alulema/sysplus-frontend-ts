import { useEffect, useState, type ChangeEvent } from 'react';
import { Alert, Box, Button, Grid, InputAdornment, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import CalculateIcon from '@mui/icons-material/Calculate';
import BasePage from '@/componentesCommons/BasePage';
import type { CondicionPago, Cotizacion, ProductoErp, SimularCuotaResponse } from './models/fabricaCredito.models';
import { cotizar, simularCuota } from './services/fabricaCredito.service';
import { moneda, numeroONulo, porcentaje } from './configs/formatos';
import { useFormasPago } from './hooks';
import { Campo, Seccion } from './components/Comunes';
import CotizacionResumen from './components/CotizacionResumen';
import FormaPagoSelector from './components/FormaPagoSelector';
import ProductoErpAutocomplete from './components/ProductoErpAutocomplete';
import TablaOpciones from './components/TablaOpciones';
import TablaAmortizacionView from './components/TablaAmortizacionView';

/**
 * Simulador con la fórmula de la LISTA DE PRECIOS (hoja "Calculo B2C"):
 * PVP_n = (precio − entrada) × factor × n + precio;  cuota = PAGO(tasa/12; n; −(PVP_n − entrada)).
 */
const SimuladorManual = () => {
  const [form, setForm] = useState({ precio: '', pvpSugerido: '', entrada: '120', factor: '0.02', tasa: '0.156', plazo: '' });
  const [resultado, setResultado] = useState<SimularCuotaResponse | null>(null);
  const [calculando, setCalculando] = useState(false);

  const set = (campo: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [campo]: e.target.value });

  const precio = numeroONulo(form.precio);
  const pvp = numeroONulo(form.pvpSugerido);
  const valido = (precio ?? pvp ?? 0) > 0 && numeroONulo(form.entrada) !== null && numeroONulo(form.factor) !== null;

  const calcular = async (plazoAmortizacion?: number) => {
    if (!valido) return;
    try {
      setCalculando(true);
      setResultado(
        await simularCuota({
          precio,
          pvpSugerido: precio ? null : pvp,
          entrada: numeroONulo(form.entrada) ?? 0,
          factor: numeroONulo(form.factor) ?? 0,
          tasaAnual: numeroONulo(form.tasa),
          plazoAmortizacion: plazoAmortizacion ?? numeroONulo(form.plazo)
        })
      );
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setCalculando(false);
    }
  };

  const dinero = { startAdornment: <InputAdornment position="start">$</InputAdornment> };

  return (
    <>
      <Seccion titulo="Parámetros (lista de precios)">
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6} md={2}>
            <TextField fullWidth size="small" type="number" label="Precio (POE inc. IVA)" value={form.precio} onChange={set('precio')}
              InputProps={dinero} helperText="Precio a crédito de la lista" />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <TextField fullWidth size="small" type="number" label="o PVP sugerido" value={form.pvpSugerido} onChange={set('pvpSugerido')}
              InputProps={dinero} disabled={!!form.precio} helperText="Precio = PVP/0.9 + 60 → termina en 9" />
          </Grid>
          <Grid item xs={12} sm={4} md={2}>
            <TextField fullWidth size="small" type="number" label="Entrada" value={form.entrada} onChange={set('entrada')} InputProps={dinero} />
          </Grid>
          <Grid item xs={12} sm={4} md={2}>
            <TextField fullWidth size="small" type="number" label="Factor" value={form.factor} onChange={set('factor')}
              inputProps={{ step: 0.001 }} helperText="Columna FACTOR (p. ej. 0.02)" />
          </Grid>
          <Grid item xs={12} sm={4} md={2}>
            <TextField fullWidth size="small" type="number" label="Tasa anual" value={form.tasa} onChange={set('tasa')}
              inputProps={{ step: 0.001 }} helperText="0.156 = 15.6 %" />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <TextField fullWidth size="small" type="number" label="Plazo para amortización" value={form.plazo} onChange={set('plazo')}
              helperText="Opcional" />
          </Grid>
        </Grid>
        <Stack direction="row" justifyContent="flex-end" mt={2}>
          <Button variant="contained" startIcon={<CalculateIcon />} onClick={() => calcular()} disabled={!valido || calculando}>
            Calcular
          </Button>
        </Stack>
      </Seccion>

      {resultado && (
        <>
          <Seccion titulo="Resultado">
            <Grid container spacing={2} mb={1}>
              <Grid item xs={6} md={2}><Campo etiqueta="Precio a crédito" valor={moneda(resultado.precio)} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Precio contado (−8 %)" valor={moneda(resultado.precioContado)} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Entrada" valor={`${moneda(resultado.entrada)} (${porcentaje(resultado.porcentajeEntrada)})`} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Factor" valor={resultado.factor} /></Grid>
              <Grid item xs={6} md={2}><Campo etiqueta="Tasa anual" valor={porcentaje(resultado.tasaAnual)} /></Grid>
            </Grid>
            <Typography variant="caption" color="text.secondary">Clic en un plazo para ver su tabla de amortización.</Typography>
            <TablaOpciones opciones={resultado.opciones} seleccionado={resultado.amortizacion?.plazo}
              onSeleccionar={(plazo) => { setForm({ ...form, plazo: String(plazo) }); calcular(plazo); }} />
          </Seccion>
          {resultado.amortizacion && (
            <Seccion titulo={`Tabla de amortización · ${resultado.amortizacion.plazo} meses`}>
              <TablaAmortizacionView tabla={resultado.amortizacion} />
            </Seccion>
          )}
        </>
      )}
      {!resultado && <Alert severity="info">Ingrese el precio, la entrada y el factor del modelo según la lista de precios vigente.</Alert>}
    </>
  );
};


/** Simulador conectado a Openbravo: mismos valores que la cotización rápida del ERP. */
const SimuladorErp = () => {
  const formas = useFormasPago();
  const [producto, setProducto] = useState<ProductoErp | null>(null);
  const [condicion, setCondicion] = useState<CondicionPago>('CREDITO');
  const [formaId, setFormaId] = useState('');
  const [cantidad, setCantidad] = useState('1');
  const [entrada, setEntrada] = useState('');
  const [fechaFactura, setFechaFactura] = useState('');
  const [resultado, setResultado] = useState<Cotizacion | null>(null);

  useEffect(() => {
    if (!producto || (!producto.tieneRiesgo && condicion === 'CREDITO')) {
      setResultado(null);
      return;
    }
    if (condicion !== 'CREDITO' && !formaId) {
      setResultado(null);
      return;
    }
    let vigente = true;
    const t = setTimeout(() => {
      cotizar({
        mProductId: producto.mProductId,
        cPaymenttermId: formaId || null,
        cantidad: Math.max(1, Number(cantidad) || 1),
        entrada: condicion === 'CREDITO' ? numeroONulo(entrada) : null,
        fechaFactura: fechaFactura || null
      })
        .then((r) => vigente && setResultado(r))
        .catch(() => vigente && setResultado(null));
    }, 400);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [producto, condicion, formaId, cantidad, entrada, fechaFactura]);

  const elegirPlazo = (meses: number) => {
    const forma = formas.find((f) => f.condicion === 'CREDITO' && f.meses === meses);
    if (forma) setFormaId(forma.cPaymenttermId);
  };

  return (
    <>
      <Seccion titulo="Producto y forma de pago (Openbravo)">
        <Grid container spacing={2}>
          <Grid item xs={12} md={8}>
            <ProductoErpAutocomplete value={producto} onChange={setProducto} />
          </Grid>
          <Grid item xs={6} md={2}>
            <TextField fullWidth size="small" type="number" label="Cantidad" value={cantidad} inputProps={{ min: 1 }}
              onChange={(e) => setCantidad(e.target.value)} />
          </Grid>
          <Grid item xs={6} md={2}>
            <TextField fullWidth size="small" type="date" label="Fecha de factura" InputLabelProps={{ shrink: true }}
              value={fechaFactura} onChange={(e) => setFechaFactura(e.target.value)} />
          </Grid>
          <Grid item xs={12} md={9}>
            <FormaPagoSelector formas={formas} condicion={condicion} onCondicion={(c) => { setCondicion(c); setFormaId(''); }}
              formaId={formaId} producto={producto} onForma={(f) => setFormaId(f?.cPaymenttermId ?? '')} />
          </Grid>
          {condicion === 'CREDITO' && (
            <Grid item xs={12} md={3}>
              <TextField fullWidth size="small" type="number" label="Entrada" value={entrada}
                placeholder={resultado ? String(resultado.entradaMinima) : ''}
                helperText={resultado ? `Mínima ${moneda(resultado.entradaMinima)}` : 'Vacío = entrada mínima'}
                InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
                onChange={(e) => setEntrada(e.target.value)} />
            </Grid>
          )}
        </Grid>
      </Seccion>
      {resultado ? (
        <CotizacionResumen cotizacion={resultado} onSeleccionarPlazo={condicion === 'CREDITO' ? elegirPlazo : undefined} />
      ) : (
        <Alert severity="info">
          {producto && !producto.tieneRiesgo && condicion === 'CREDITO'
            ? 'La categoría del producto no tiene factor de riesgo de cotización: no se puede vender a crédito.'
            : 'Elija el producto y la forma de pago. En crédito se muestran todos los plazos permitidos.'}
        </Alert>
      )}
    </>
  );
};

const SimuladorCuotaPage = () => {
  const [tab, setTab] = useState<'erp' | 'manual'>('erp');
  return (
    <BasePage title="Simulador de cuota">
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}>
          <Tab value="erp" label="Producto del ERP (Openbravo)" />
          <Tab value="manual" label="Parámetros manuales (lista Excel)" />
        </Tabs>
      </Box>
      {tab === 'erp' ? <SimuladorErp /> : <SimuladorManual />}
    </BasePage>
  );
};

export default SimuladorCuotaPage;
