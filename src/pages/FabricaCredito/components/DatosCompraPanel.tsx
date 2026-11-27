import { useEffect, useState } from 'react';
import { Alert, Autocomplete, Button, Grid, InputAdornment, MenuItem, Stack, TextField } from '@mui/material';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import SaveIcon from '@mui/icons-material/Save';
import type { AgenciaErp, Cotizacion, ExpedienteFcr, ProductoErp, VendedorErp } from '../models/fabricaCredito.models';
import {
  asignarmeVendedor,
  cotizar,
  guardarDatosCompra,
  obtenerAgencias,
  obtenerProductoErp,
  obtenerVendedores
} from '../services/fabricaCredito.service';
import { moneda, numeroONulo } from '../configs/formatos';
import { useFormasPago } from '../hooks';
import { Campo, Seccion } from './Comunes';
import CotizacionResumen from './CotizacionResumen';
import FormaPagoSelector from './FormaPagoSelector';
import ProductoErpAutocomplete from './ProductoErpAutocomplete';

interface Props {
  expediente: ExpedienteFcr;
  editable: boolean;
  onGuardado: (expediente: ExpedienteFcr) => void;
}

/**
 * Sección "A. Perfil de producto - datos de compra" de la SC, conectada a Openbravo:
 * producto y precio de la MASTER LIST, forma de pago (c_paymentterm) y factor de riesgo
 * (sscf_profile_credit_risk). El servidor calcula la cuota igual que la cotización del ERP.
 */
const DatosCompraPanel = ({ expediente, editable, onGuardado }: Props) => {
  const d = expediente.datosCompra;
  const formas = useFormasPago();
  const [agencias, setAgencias] = useState<AgenciaErp[]>([]);
  const [vendedores, setVendedores] = useState<VendedorErp[]>([]);
  const [adOrgId, setAdOrgId] = useState('');
  const [vendedorId, setVendedorId] = useState('');
  const [producto, setProducto] = useState<ProductoErp | null>(null);
  const [cantidad, setCantidad] = useState('1');
  const [formaId, setFormaId] = useState('');
  const [entrada, setEntrada] = useState('');
  const [cotizacion, setCotizacion] = useState<Cotizacion | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    setAdOrgId(d.adOrgId ?? '');
    setVendedorId(d.vendedorAdUserId ?? '');
    setCantidad(String(d.cantidad || 1));
    setFormaId(d.cPaymenttermId ?? '');
    setEntrada(d.entradaReal != null ? String(d.entradaReal) : '');
    if (d.mProductId) obtenerProductoErp(d.mProductId).then(setProducto).catch(() => setProducto(null));
    else setProducto(null);
  }, [expediente]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    obtenerAgencias().then(setAgencias).catch(() => {
    // Manejo del error
  });
  }, []);

  // Solo los vendedores de la agencia (ad_user de Openbravo con esa organización por defecto).
  useEffect(() => {
    setVendedores([]);
    if (adOrgId) obtenerVendedores(adOrgId).then(setVendedores).catch(() => {
    // Manejo del error
  });
  }, [adOrgId]);

  const asignarme = async () => {
    try {
      onGuardado(await asignarmeVendedor(expediente.id));
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  // Cotización en vivo al cambiar producto, forma de pago, cantidad o entrada.
  useEffect(() => {
    if (!producto?.tieneRiesgo) {
      setCotizacion(null);
      return;
    }
    let vigente = true;
    const t = setTimeout(() => {
      cotizar({
        mProductId: producto.mProductId,
        cPaymenttermId: formaId || null,
        cantidad: Math.max(1, Number(cantidad) || 1),
        entrada: numeroONulo(entrada)
      })
        .then((c) => vigente && setCotizacion(c))
        .catch(() => vigente && setCotizacion(null));
    }, 400);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [producto, formaId, cantidad, entrada]);

  const elegirPlazo = (meses: number) => {
    const forma = formas.find((f) => f.condicion === 'CREDITO' && f.meses === meses);
    if (forma) setFormaId(forma.cPaymenttermId);
  };

  const entradaBaja = cotizacion && numeroONulo(entrada) !== null && (numeroONulo(entrada) ?? 0) < cotizacion.entradaMinima;
  const puedeGuardar = editable && !!producto?.tieneRiesgo && !!formaId && !entradaBaja && !guardando;

  const guardar = async () => {
    if (!producto) return;
    try {
      setGuardando(true);
      onGuardado(
        await guardarDatosCompra(expediente.id, {
          adOrgId: adOrgId || null,
          vendedorAdUserId: vendedorId || null,
          mProductId: producto.mProductId,
          cPaymenttermId: formaId,
          cantidad: Math.max(1, Number(cantidad) || 1),
          entradaReal: numeroONulo(entrada) ?? cotizacion?.entradaMinima ?? null
        })
      );
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
      <Seccion titulo="Agencia y vendedor"
        accion={editable && (
          <Button size="small" startIcon={<HowToRegIcon />} onClick={asignarme}>Asignarme esta solicitud</Button>
        )}>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <Autocomplete
              options={agencias}
              value={agencias.find((a) => a.adOrgId === adOrgId) ?? null}
              onChange={(_, a) => { setAdOrgId(a?.adOrgId ?? ''); setVendedorId(''); }}
              getOptionLabel={(a) => a.nombre}
              isOptionEqualToValue={(a, b) => a.adOrgId === b.adOrgId}
              disabled={!editable}
              renderInput={(params) => <TextField {...params} size="small" label="Agencia (Openbravo)"
                helperText={d.adOrgId ? '' : 'La solicitud web propone la agencia más cercana al cliente'} />}
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField select fullWidth size="small" label="Vendedor de la agencia" value={vendedores.some((v) => v.adUserId === vendedorId) ? vendedorId : ''}
              disabled={!editable || !adOrgId} onChange={(e) => setVendedorId(e.target.value)}
              helperText={adOrgId && vendedores.length === 0 ? 'La agencia no tiene vendedores activos en Openbravo' : expediente.datosCompra.vendedorAdUserId ? `Asignado: ${d.vendedor ?? ''}` : ' '}>
              <MenuItem value="">—</MenuItem>
              {vendedores.map((v) => (
                <MenuItem key={v.adUserId} value={v.adUserId}>{v.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </Seccion>

      <Seccion titulo="A. Perfil de producto · datos de compra">
        <Grid container spacing={2}>
          <Grid item xs={12} md={8}>
            <ProductoErpAutocomplete value={producto} onChange={setProducto} disabled={!editable} />
          </Grid>
          <Grid item xs={6} md={2}>
            <TextField fullWidth size="small" type="number" label="Cantidad" value={cantidad} disabled={!editable}
              inputProps={{ min: 1 }} onChange={(e) => setCantidad(e.target.value)} />
          </Grid>
          <Grid item xs={6} md={2}>
            <TextField fullWidth size="small" type="number" label="Entrada real" value={entrada} disabled={!editable}
              placeholder={cotizacion ? String(cotizacion.entradaMinima) : ''}
              error={!!entradaBaja} helperText={cotizacion ? `Mínima ${moneda(cotizacion.entradaMinima)}` : ' '}
              InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
              onChange={(e) => setEntrada(e.target.value)} />
          </Grid>
          <Grid item xs={12}>
            <FormaPagoSelector formas={formas} condicion="CREDITO" soloCredito formaId={formaId} producto={producto}
              disabled={!editable} onForma={(f) => setFormaId(f?.cPaymenttermId ?? '')} />
          </Grid>
        </Grid>
        {producto && !producto.tieneRiesgo && (
          <Alert severity="error" sx={{ mt: 2 }}>
            La categoría “{producto.categoria}” no tiene factor de riesgo de cotización en Openbravo: no se puede vender a crédito.
          </Alert>
        )}
        {editable && (
          <Stack direction="row" justifyContent="flex-end" mt={2}>
            <Button variant="contained" startIcon={<SaveIcon />} onClick={guardar} disabled={!puedeGuardar}>
              Guardar datos de compra
            </Button>
          </Stack>
        )}
      </Seccion>

      {cotizacion && <CotizacionResumen cotizacion={cotizacion} onSeleccionarPlazo={editable ? elegirPlazo : undefined} mostrarAmortizacion={false} />}

      <Seccion titulo="Guardado en el expediente">
        {d.valorCuota == null ? (
          <Alert severity="info">Aún no se guardan los datos de compra.</Alert>
        ) : (
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}><Campo etiqueta="Producto" valor={`${d.productoCodigo ?? ''} · ${d.productoDescripcion ?? ''}`} /></Grid>
            <Grid item xs={6} md={2}><Campo etiqueta="Forma de pago" valor={d.formaPago} /></Grid>
            <Grid item xs={6} md={2}><Campo etiqueta="Entrada" valor={moneda(d.entradaReal)} /></Grid>
            <Grid item xs={6} md={2}><Campo etiqueta={`Cuota (${d.plazo} meses)`} valor={<b>{moneda(d.valorCuota)}</b>} /></Grid>
            <Grid item xs={6} md={2}><Campo etiqueta="Total a pagar" valor={moneda(d.valorFinal)} /></Grid>
          </Grid>
        )}
      </Seccion>
    </>
  );
};

export default DatosCompraPanel;
