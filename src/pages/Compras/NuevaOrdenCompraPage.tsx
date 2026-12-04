import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Stack,
  TextField,
  Tooltip
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useNavigate } from 'react-router-dom';
import BasePage from '@/componentesCommons/BasePage';
import CustomModalTs from '@/componentesCommons/CustomModalTs';
import { showAlert } from '@/utils/modalAlerts';
import type { Contrato, EstadoPresupuesto, ProveedorErp, TipoCompra } from './models/compras.models';
import {
  contratosDisponibles,
  crearOrdenCompra,
  mensajeError,
  obtenerEstadoPresupuesto,
  obtenerPdfContrato,
  obtenerTiposCompra
} from './services/compras.service';
import { formatearFechaCorta, formatearMoneda } from './configs/formatos';
import ProveedorAutocomplete from './components/ProveedorAutocomplete';
import SelectorPdf from './components/SelectorPdf';
import VisorPdf from './components/VisorPdf';
import ResumenPresupuesto from './components/ResumenPresupuesto';

const NuevaOrdenCompraPage = () => {
  const navigate = useNavigate();

  const [tipos, setTipos] = useState<TipoCompra[]>([]);
  const [proveedor, setProveedor] = useState<ProveedorErp | null>(null);
  const [tipoCompraId, setTipoCompraId] = useState<number | ''>('');
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [cargandoContratos, setCargandoContratos] = useState(false);
  const [contratoId, setContratoId] = useState('');
  const [contratoVista, setContratoVista] = useState<Contrato | null>(null);
  const [monto, setMonto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [archivo, setArchivo] = useState<File | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [intentoEnviar, setIntentoEnviar] = useState(false);
  const [presupuesto, setPresupuesto] = useState<EstadoPresupuesto | null>(null);
  const [cargandoPresupuesto, setCargandoPresupuesto] = useState(false);

  useEffect(() => {
    obtenerTiposCompra()
      .then(setTipos)
      .catch(() => {
        // El interceptor de AxiosUtils ya muestra el error.
      });
  }, []);

  const tipo = tipos.find((t) => t.id === tipoCompraId);
  const exigeContrato = !!tipo?.usaContrato;

  // Contratos vigentes del proveedor para la categoría (solo si la categoría los exige)
  useEffect(() => {
    setContratoId('');
    setContratos([]);
    if (!exigeContrato || !proveedor || tipoCompraId === '') return;

    let vigente = true;
    setCargandoContratos(true);
    contratosDisponibles(proveedor.id, tipoCompraId)
      .then((lista) => {
        if (!vigente) return;
        setContratos(lista);
        if (lista.length === 1) setContratoId(lista[0].id);
      })
      .catch(() => setContratos([]))
      .finally(() => vigente && setCargandoContratos(false));
    return () => {
      vigente = false;
    };
  }, [exigeContrato, proveedor, tipoCompraId]);

  const montoNumero = useMemo(() => Number(monto), [monto]);
  const montoValido = /^\d+(\.\d{1,2})?$/.test(monto) && montoNumero > 0;

  // Presupuesto de la categoría (si lo controla): se recalcula al cambiar categoría o monto
  const controlaPresupuesto = !!tipo?.periodicidadPresupuesto;
  useEffect(() => {
    if (!controlaPresupuesto || tipoCompraId === '') {
      setPresupuesto(null);
      return;
    }
    let vigente = true;
    setCargandoPresupuesto(true);
    const t = setTimeout(() => {
      obtenerEstadoPresupuesto(tipoCompraId, montoValido ? monto : undefined)
        .then((e) => vigente && setPresupuesto(e))
        .catch(() => vigente && setPresupuesto(null))
        .finally(() => vigente && setCargandoPresupuesto(false));
    }, 350);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [controlaPresupuesto, tipoCompraId, monto, montoValido]);

  const errores = {
    proveedor: !proveedor ? 'Seleccione el proveedor' : '',
    tipo: tipoCompraId === '' ? 'Seleccione la categoría' : '',
    contrato: exigeContrato && !contratoId ? 'Esta categoría exige un contrato vigente' : '',
    monto: !montoValido ? 'Ingrese un monto válido (ej. 1250.50)' : '',
    archivo: !archivo ? 'Adjunte el PDF de la compra' : '',
    presupuesto: presupuesto && !presupuesto.alcanza ? 'La orden no cabe en el presupuesto' : ''
  };
  const bloqueadaPorPresupuesto = !!errores.presupuesto;
  const formularioValido = Object.values(errores).every((e) => !e);
  const mostrarError = (campo: keyof typeof errores) => intentoEnviar && !!errores[campo];

  const enviar = async () => {
    setIntentoEnviar(true);
    if (!formularioValido || !proveedor || !archivo || tipoCompraId === '') return;

    try {
      setEnviando(true);
      const orden = await crearOrdenCompra({
        proveedorId: proveedor.id,
        tipoCompraId,
        monto,
        descripcion: descripcion.trim() || undefined,
        contratoId: exigeContrato ? contratoId : undefined,
        archivo
      });
      showAlert({
        title: 'Orden enviada',
        message: `Se creó la orden <b>${orden.numero}</b> y fue enviada a <b>${
          orden.aprobadorNombre || orden.aprobadorUsuario
        }</b> para su aprobación.`,
        type: 'success'
      });
      navigate('/compras-mis-solicitudes');
    } catch (error) {
      showAlert({ title: 'No se pudo crear la orden', message: mensajeError(error), type: 'error' });
    } finally {
      setEnviando(false);
    }
  };

  const contratoSeleccionado = contratos.find((c) => c.id === contratoId) ?? null;

  return (
    <BasePage title="Nueva orden de compra">
      <Grid container spacing={3} maxWidth={900}>
        <Grid item xs={12}>
          <ProveedorAutocomplete
            value={proveedor}
            onChange={setProveedor}
            error={mostrarError('proveedor')}
            helperText={mostrarError('proveedor') ? errores.proveedor : undefined}
          />
        </Grid>

        <Grid item xs={12} sm={6}>
          <TextField
            select
            fullWidth
            label="Categoría *"
            value={tipoCompraId}
            onChange={(e) => setTipoCompraId(Number(e.target.value))}
            error={mostrarError('tipo')}
            helperText={
              mostrarError('tipo') ? errores.tipo : tipo?.usaContrato ? 'Esta categoría requiere contrato' : ' '
            }
          >
            {tipos.length === 0 && (
              <MenuItem disabled value="">
                No tiene categorías habilitadas
              </MenuItem>
            )}
            {tipos.map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {t.nombre}
                {t.usaContrato ? ' · con contrato' : ''}
              </MenuItem>
            ))}
          </TextField>
        </Grid>

        <Grid item xs={12} sm={6}>
          <TextField
            fullWidth
            label="Monto *"
            value={monto}
            onChange={(e) => setMonto(e.target.value.replace(',', '.').replace(/[^\d.]/g, ''))}
            inputProps={{ inputMode: 'decimal' }}
            InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
            error={mostrarError('monto')}
            helperText={mostrarError('monto') ? errores.monto : montoValido ? formatearMoneda(montoNumero) : ' '}
          />
        </Grid>

        {controlaPresupuesto && (
          <Grid item xs={12}>
            <ResumenPresupuesto estado={presupuesto} modo="nueva" cargando={cargandoPresupuesto} />
          </Grid>
        )}

        {exigeContrato && (
          <Grid item xs={12}>
            {!proveedor ? (
              <Alert severity="info">Seleccione el proveedor para ver sus contratos vigentes.</Alert>
            ) : !cargandoContratos && contratos.length === 0 ? (
              <Alert severity="warning">
                El proveedor no tiene contratos vigentes para esta categoría. Pida que lo suban en
                “Contratos de proveedores” antes de crear la orden.
              </Alert>
            ) : (
              <Stack direction="row" spacing={1} alignItems="flex-start">
                <TextField
                  select
                  fullWidth
                  label="Contrato *"
                  value={contratoId}
                  disabled={cargandoContratos}
                  onChange={(e) => setContratoId(e.target.value)}
                  error={mostrarError('contrato')}
                  helperText={
                    mostrarError('contrato')
                      ? errores.contrato
                      : contratoSeleccionado?.descripcion ?? (cargandoContratos ? 'Cargando contratos…' : ' ')
                  }
                >
                  {contratos.map((c) => (
                    <MenuItem key={c.id} value={c.id}>
                      {c.numero} · vigente desde {formatearFechaCorta(c.fechaInicio)}
                      {c.fechaFin ? ` hasta ${formatearFechaCorta(c.fechaFin)}` : ' (indefinido)'} · {c.tipoCompra}
                    </MenuItem>
                  ))}
                </TextField>
                <Tooltip title="Ver contrato">
                  <span>
                    <IconButton
                      sx={{ mt: 1 }}
                      disabled={!contratoSeleccionado}
                      onClick={() => setContratoVista(contratoSeleccionado)}
                    >
                      <VisibilityIcon />
                    </IconButton>
                  </span>
                </Tooltip>
              </Stack>
            )}
          </Grid>
        )}

        <Grid item xs={12}>
          <TextField
            fullWidth
            multiline
            minRows={3}
            label="Descripción / justificación"
            value={descripcion}
            inputProps={{ maxLength: 1000 }}
            onChange={(e) => setDescripcion(e.target.value)}
            helperText={`${descripcion.length}/1000`}
          />
        </Grid>

        <Grid item xs={12}>
          <SelectorPdf
            archivo={archivo}
            onChange={setArchivo}
            error={mostrarError('archivo') ? errores.archivo : undefined}
          />
        </Grid>

        <Grid item xs={12}>
          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button variant="outlined" onClick={() => navigate('/compras-mis-solicitudes')} disabled={enviando}>
              Cancelar
            </Button>
            <Button
              variant="contained"
              startIcon={<SendIcon />}
              onClick={enviar}
              disabled={enviando || bloqueadaPorPresupuesto}
              title={bloqueadaPorPresupuesto ? 'La orden supera el presupuesto disponible' : undefined}
            >
              {enviando ? 'Enviando…' : 'Enviar a aprobación'}
            </Button>
          </Stack>
        </Grid>
      </Grid>

      <CustomModalTs open={!!contratoVista} handleClose={() => setContratoVista(null)} width="80%" height="95vh">
        {contratoVista && (
          <VisorPdf
            clave={contratoVista.id}
            titulo={`Contrato ${contratoVista.numero} · ${contratoVista.proveedorNombre}`}
            cargar={() => obtenerPdfContrato(contratoVista.id)}
          />
        )}
      </CustomModalTs>
    </BasePage>
  );
};

export default NuevaOrdenCompraPage;
