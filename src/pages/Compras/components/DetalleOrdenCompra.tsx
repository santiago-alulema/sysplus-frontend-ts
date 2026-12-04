import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Grid,
  Link,
  List,
  ListItem,
  ListItemText,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import BlockIcon from '@mui/icons-material/Block';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import { showAlert, showAlertConfirm } from '@/utils/modalAlerts';
import type { OrdenCompraDetalle } from '../models/compras.models';
import {
  anularOrden,
  aprobarOrden,
  marcarSolicitadaProveedor,
  mensajeError,
  obtenerDetalleOrden,
  obtenerPdfAdjunto,
  obtenerPdfContrato,
  rechazarOrden,
  registrarFactura
} from '../services/compras.service';
import {
  ETIQUETA_ESTADO,
  formatearFecha,
  formatearFechaCorta,
  formatearMoneda,
  formatearTamanio,
  hoyIso
} from '../configs/formatos';
import EstadoOrdenChip from './EstadoOrdenChip';
import SelectorPdf from './SelectorPdf';
import VisorPdf from './VisorPdf';
import ResumenPresupuesto from './ResumenPresupuesto';

interface Props {
  ordenId: string;
  /** Se invoca después de cualquier cambio de estado para refrescar el listado. */
  onCambio?: () => void;
}

type Documento = { clave: string; etiqueta: string; titulo: string; cargar: () => Promise<Blob> };

const Campo = ({ etiqueta, valor }: { etiqueta: string; valor?: ReactNode }) => (
  <Box mb={1.5}>
    <Typography variant="caption" color="text.secondary">
      {etiqueta}
    </Typography>
    <Typography variant="body2" component="div" sx={{ wordBreak: 'break-word' }}>
      {valor || '—'}
    </Typography>
  </Box>
);

const DetalleOrdenCompra = ({ ordenId, onCambio }: Props) => {
  const [orden, setOrden] = useState<OrdenCompraDetalle | null>(null);
  const [comentario, setComentario] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [documento, setDocumento] = useState(0);

  // Formulario de factura
  const [mostrarFactura, setMostrarFactura] = useState(false);
  const [numeroFactura, setNumeroFactura] = useState('');
  const [fechaFactura, setFechaFactura] = useState(hoyIso());
  const [archivoFactura, setArchivoFactura] = useState<File | null>(null);

  useEffect(() => {
    setOrden(null);
    setDocumento(0);
    obtenerDetalleOrden(ordenId)
      .then(setOrden)
      .catch(() => setOrden(null));
  }, [ordenId]);

  if (!orden) {
    return (
      <Box display="flex" justifyContent="center" p={6}>
        <CircularProgress />
      </Box>
    );
  }

  // ---------- Documentos disponibles ----------
  const documentos: Documento[] = [
    ...orden.adjuntos.map((a) => ({
      clave: a.id,
      etiqueta: a.tipo === 'FACTURA' ? 'Factura' : 'Orden',
      titulo: `${a.nombreOriginal} · ${formatearTamanio(a.tamanioBytes)}`,
      cargar: () => obtenerPdfAdjunto(orden.id, a.id)
    })),
    ...(orden.contratoId
      ? [
          {
            clave: `contrato-${orden.contratoId}`,
            etiqueta: 'Contrato',
            titulo: `Contrato ${orden.contratoNumero}`,
            cargar: () => obtenerPdfContrato(orden.contratoId!)
          }
        ]
      : [])
  ];
  const docActual = documentos[Math.min(documento, documentos.length - 1)];

  // ---------- Acciones ----------
  const ejecutar = async (accion: 'aprobar' | 'rechazar' | 'anular' | 'solicitar', pregunta: string) => {
    if (accion === 'rechazar' && !comentario.trim()) {
      showAlert({ title: 'Falta el motivo', message: 'Escriba el motivo del rechazo.', type: 'warning' });
      return;
    }
    const confirmado = await showAlertConfirm({
      title: pregunta,
      message: `Orden <b>${orden.numero}</b> por <b>${formatearMoneda(orden.monto)}</b>`,
      type: 'question'
    });
    if (!confirmado) return;

    try {
      setProcesando(true);
      const texto = comentario.trim() || undefined;
      const actualizada =
        accion === 'aprobar'
          ? await aprobarOrden(orden.id, texto)
          : accion === 'rechazar'
            ? await rechazarOrden(orden.id, comentario.trim())
            : accion === 'anular'
              ? await anularOrden(orden.id, texto)
              : await marcarSolicitadaProveedor(orden.id, texto);
      terminar(actualizada);
    } catch {
      // El interceptor de AxiosUtils ya muestra el mensaje del backend.
    } finally {
      setProcesando(false);
    }
  };

  const guardarFactura = async () => {
    if (!numeroFactura.trim() || !fechaFactura || !archivoFactura) {
      showAlert({
        title: 'Datos incompletos',
        message: 'Ingrese número, fecha y el PDF de la factura.',
        type: 'warning'
      });
      return;
    }
    try {
      setProcesando(true);
      const actualizada = await registrarFactura(orden.id, {
        numeroFactura: numeroFactura.trim(),
        fechaFactura,
        comentario: comentario.trim() || undefined,
        archivo: archivoFactura
      });
      setMostrarFactura(false);
      setNumeroFactura('');
      setArchivoFactura(null);
      setDocumento(actualizada.adjuntos.findIndex((a) => a.tipo === 'FACTURA'));
      terminar(actualizada);
    } catch (error) {
      showAlert({ title: 'No se pudo registrar la factura', message: mensajeError(error), type: 'error' });
    } finally {
      setProcesando(false);
    }
  };

  const terminar = (actualizada: OrdenCompraDetalle) => {
    setOrden(actualizada);
    setComentario('');
    showAlert({
      title: 'Listo',
      message: `La orden ${actualizada.numero} quedó en estado: ${ETIQUETA_ESTADO[actualizada.estado].toLowerCase()}.`,
      type: 'success'
    });
    onCambio?.();
  };

  const sinPresupuesto = !!orden.presupuesto && !orden.presupuesto.alcanza;
  const puedeActuar = orden.puedeResolver || orden.puedeAnular || orden.puedeMarcarSolicitada || orden.puedeRegistrarFactura;
  const etiquetaComentario = orden.puedeResolver
    ? 'Comentario (obligatorio para rechazar)'
    : orden.puedeAnular
      ? 'Motivo de anulación'
      : 'Comentario (opcional)';

  return (
    <Grid container spacing={3}>
      {/* ---------- Datos de la orden ---------- */}
      <Grid item xs={12} md={4}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <Typography variant="h6">{orden.numero}</Typography>
          <EstadoOrdenChip estado={orden.estado} />
        </Stack>

        <Campo etiqueta="Proveedor" valor={orden.proveedorNombre} />
        <Campo etiqueta="RUC" valor={orden.proveedorRuc} />
        <Campo etiqueta="Categoría" valor={orden.tipoCompra} />
        <Campo etiqueta="Monto" valor={<b style={{ fontSize: '1.1rem' }}>{formatearMoneda(orden.monto)}</b>} />
        {orden.contratoNumero && (
          <Campo
            etiqueta="Contrato"
            valor={
              <Link
                component="button"
                variant="body2"
                onClick={() => setDocumento(documentos.findIndex((d) => d.etiqueta === 'Contrato'))}
              >
                {orden.contratoNumero}
                {orden.contratoFechaFin ? ` (vence ${formatearFechaCorta(orden.contratoFechaFin)})` : ''}
              </Link>
            }
          />
        )}
        <Campo etiqueta="Descripción" valor={orden.descripcion} />
        <Campo
          etiqueta="Solicitante"
          valor={`${orden.solicitanteNombre || orden.solicitanteUsuario} · ${formatearFecha(orden.fechaCreacion)}`}
        />
        <Campo etiqueta="Aprobador asignado" valor={orden.aprobadorNombre || orden.aprobadorUsuario} />
        {orden.fechaSolicitudProveedor && (
          <Campo etiqueta="Solicitada al proveedor" valor={formatearFecha(orden.fechaSolicitudProveedor)} />
        )}
        {orden.numeroFactura && (
          <Campo
            etiqueta="Factura"
            valor={`${orden.numeroFactura} · ${formatearFechaCorta(orden.fechaFactura)} (registrada por ${orden.usuarioRegistroFactura})`}
          />
        )}

        {orden.periodoPresupuesto && (
          <Campo etiqueta="Presupuesto" valor={`Cargado al presupuesto de ${orden.periodoPresupuesto}`} />
        )}
        {orden.presupuesto && (
          <Box sx={{ mb: 2 }}>
            <ResumenPresupuesto estado={orden.presupuesto} modo="aprobacion" compacto />
          </Box>
        )}

        {orden.comentarioResolucion && (
          <Alert severity={orden.estado === 'RECHAZADA' ? 'error' : 'success'} sx={{ mb: 2 }}>
            {orden.comentarioResolucion}
          </Alert>
        )}

        {puedeActuar && (
          <>
            <Divider sx={{ my: 2 }} />
            <TextField
              fullWidth
              multiline
              minRows={2}
              size="small"
              label={etiquetaComentario}
              value={comentario}
              inputProps={{ maxLength: 1000 }}
              onChange={(e) => setComentario(e.target.value)}
              disabled={procesando}
            />
            <Stack direction="row" spacing={1} mt={2} flexWrap="wrap" useFlexGap>
              {orden.puedeResolver && (
                <>
                  <Button
                    variant="contained"
                    color="success"
                    startIcon={<CheckCircleIcon />}
                    disabled={procesando || sinPresupuesto}
                    title={sinPresupuesto ? 'La orden supera el saldo del presupuesto' : undefined}
                    onClick={() => ejecutar('aprobar', '¿Aprobar la orden de compra?')}
                  >
                    Aprobar
                  </Button>
                  <Button
                    variant="contained"
                    color="error"
                    startIcon={<CancelIcon />}
                    disabled={procesando}
                    onClick={() => ejecutar('rechazar', '¿Rechazar la orden de compra?')}
                  >
                    Rechazar
                  </Button>
                </>
              )}
              {orden.puedeAnular && (
                <Button
                  variant="outlined"
                  color="inherit"
                  startIcon={<BlockIcon />}
                  disabled={procesando}
                  onClick={() => ejecutar('anular', '¿Anular su orden de compra?')}
                >
                  Anular
                </Button>
              )}
              {orden.puedeMarcarSolicitada && (
                <Button
                  variant="contained"
                  color="info"
                  startIcon={<LocalShippingIcon />}
                  disabled={procesando}
                  onClick={() => ejecutar('solicitar', '¿Marcar como solicitada al proveedor?')}
                >
                  Solicitada a proveedor
                </Button>
              )}
              {orden.puedeRegistrarFactura && !mostrarFactura && (
                <Button
                  variant="contained"
                  color="secondary"
                  startIcon={<ReceiptLongIcon />}
                  disabled={procesando}
                  onClick={() => setMostrarFactura(true)}
                >
                  Registrar factura
                </Button>
              )}
            </Stack>

            {mostrarFactura && (
              <Box mt={2} p={2} border={1} borderColor="divider" borderRadius={1}>
                <Typography variant="subtitle2" mb={1.5}>
                  Factura del proveedor
                </Typography>
                <Stack spacing={2}>
                  <TextField
                    size="small"
                    label="Número de factura *"
                    placeholder="001-001-000000123"
                    value={numeroFactura}
                    inputProps={{ maxLength: 50 }}
                    onChange={(e) => setNumeroFactura(e.target.value)}
                  />
                  <TextField
                    size="small"
                    type="date"
                    label="Fecha de la factura *"
                    value={fechaFactura}
                    InputLabelProps={{ shrink: true }}
                    inputProps={{ max: hoyIso() }}
                    onChange={(e) => setFechaFactura(e.target.value)}
                  />
                  <SelectorPdf archivo={archivoFactura} onChange={setArchivoFactura} texto="PDF de la factura" />
                  <Stack direction="row" spacing={1} justifyContent="flex-end">
                    <Button size="small" onClick={() => setMostrarFactura(false)} disabled={procesando}>
                      Cancelar
                    </Button>
                    <Button size="small" variant="contained" onClick={guardarFactura} disabled={procesando}>
                      {procesando ? 'Guardando…' : 'Guardar factura'}
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            )}
          </>
        )}

        <Divider sx={{ my: 2 }} />
        <Typography variant="subtitle2">Historial</Typography>
        <List dense disablePadding>
          {orden.historial.map((h, i) => (
            <ListItem key={i} disableGutters alignItems="flex-start">
              <ListItemText
                primary={`${ETIQUETA_ESTADO[h.estadoNuevo] ?? h.accion} · ${h.usuario}`}
                secondary={
                  <>
                    {formatearFecha(h.fecha)}
                    {h.comentario ? ` — ${h.comentario}` : ''}
                  </>
                }
              />
            </ListItem>
          ))}
        </List>
      </Grid>

      {/* ---------- Documentos ---------- */}
      <Grid item xs={12} md={8}>
        {documentos.length > 1 && (
          <Tabs value={Math.min(documento, documentos.length - 1)} onChange={(_, v: number) => setDocumento(v)} sx={{ mb: 1 }}>
            {documentos.map((d) => (
              <Tab key={d.clave} label={d.etiqueta} />
            ))}
          </Tabs>
        )}
        {docActual ? (
          <VisorPdf clave={docActual.clave} titulo={docActual.titulo} cargar={docActual.cargar} />
        ) : (
          <Typography color="text.secondary">Sin documentos adjuntos</Typography>
        )}
      </Grid>
    </Grid>
  );
};

export default DetalleOrdenCompra;
