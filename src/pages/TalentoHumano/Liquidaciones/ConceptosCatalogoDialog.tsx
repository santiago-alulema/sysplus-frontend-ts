import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  FormControlLabel,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import { showAlertConfirm } from '@/utils/modalAlerts';
import type { ConceptoLiquidacion, TipoConcepto } from './liquidaciones.models';
import { eliminarConcepto, guardarConcepto, listarConceptos } from './liquidaciones.service';

const NUEVO: ConceptoLiquidacion = { id: 0, nombre: '', tipo: 'INGRESO', descripcion: '', valorSugerido: 0, aportable: false, activo: true, orden: 0 };

interface Props {
  open: boolean;
  onClose: () => void;
  /** Se llama cada vez que cambia el catálogo, con los conceptos activos. */
  onCambio: (activos: ConceptoLiquidacion[]) => void;
}

const TipoToggle = ({ value, onChange }: { value: TipoConcepto; onChange: (t: TipoConcepto) => void }) => (
  <ToggleButtonGroup size="small" exclusive value={value} onChange={(_, v) => v && onChange(v)}>
    <ToggleButton value="INGRESO" color="success" sx={{ px: 1.5, textTransform: 'none' }}>
      <TrendingUpIcon fontSize="small" sx={{ mr: 0.5 }} /> Suma
    </ToggleButton>
    <ToggleButton value="EGRESO" color="error" sx={{ px: 1.5, textTransform: 'none' }}>
      <TrendingDownIcon fontSize="small" sx={{ mr: 0.5 }} /> Resta
    </ToggleButton>
  </ToggleButtonGroup>
);

/** Ventana para crear, editar, activar/desactivar y eliminar conceptos adicionales. */
const ConceptosCatalogoDialog = ({ open, onClose, onCambio }: Props) => {
  const [lista, setLista] = useState<ConceptoLiquidacion[]>([]);
  const [cargando, setCargando] = useState(false);
  const [form, setForm] = useState<ConceptoLiquidacion>(NUEVO);
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    setCargando(true);
    try {
      const d = await listarConceptos(true);
      setLista(d);
      onCambio(d.filter((c) => c.activo));
    } catch {
      /* AxiosUtils muestra el error */
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (open) {
      setForm(NUEVO);
      cargar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const guardar = async () => {
    setGuardando(true);
    try {
      await guardarConcepto(form);
      setForm(NUEVO);
      await cargar();
    } catch {
      /* */
    } finally {
      setGuardando(false);
    }
  };

  const cambiarActivo = async (c: ConceptoLiquidacion) => {
    try {
      await guardarConcepto({ ...c, activo: !c.activo });
      await cargar();
    } catch {
      /* */
    }
  };

  const eliminar = async (c: ConceptoLiquidacion) => {
    const ok = await showAlertConfirm({
      title: 'Eliminar concepto',
      message: `¿Eliminar <strong>${c.nombre}</strong>?<br/><small>Si ya se usó en liquidaciones guardadas, solo se desactivará.</small>`,
      type: 'warning'
    });
    if (!ok) return;
    try {
      await eliminarConcepto(c.id);
      if (form.id === c.id) setForm(NUEVO);
      await cargar();
    } catch {
      /* */
    }
  };

  const valido = form.nombre.trim().length >= 3 && form.valorSugerido >= 0;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        Conceptos adicionales de liquidación
        <Typography variant="body2" color="text.secondary">
          Bonos, ingresos y descuentos que se pueden agregar a cualquier liquidación. Indique si suman o restan.
        </Typography>
      </DialogTitle>
      <DialogContent>
        {/* Formulario crear / editar */}
        <Paper variant="outlined" sx={{ p: 2, mb: 2, borderColor: form.id ? 'primary.main' : undefined }}>
          <Typography sx={{ fontSize: 13, fontWeight: 700, mb: 1.5 }}>{form.id ? `Editando: ${form.nombre}` : 'Nuevo concepto'}</Typography>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} alignItems={{ md: 'center' }}>
            <TextField size="small" label="Nombre" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              inputProps={{ maxLength: 100 }} sx={{ flex: 2 }} autoFocus />
            <TipoToggle value={form.tipo} onChange={(tipo) => setForm({ ...form, tipo, aportable: tipo === 'INGRESO' ? form.aportable : false })} />
            <TextField size="small" type="number" label="Valor sugerido" value={form.valorSugerido}
              onChange={(e) => setForm({ ...form, valorSugerido: Math.max(0, parseFloat(e.target.value) || 0) })}
              InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }} sx={{ flex: 1 }} />
          </Stack>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mt: 1.5 }} alignItems={{ md: 'center' }}>
            <TextField size="small" label="Descripción (opcional)" value={form.descripcion ?? ''}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })} inputProps={{ maxLength: 300 }} sx={{ flex: 3 }} />
            <Tooltip title="Materia gravada del IESS: paga aporte personal y su valor ÷ 12 se suma al 13°">
              <FormControlLabel sx={{ m: 0, whiteSpace: 'nowrap', opacity: form.tipo === 'INGRESO' ? 1 : 0.4 }}
                control={<Switch size="small" checked={form.aportable} disabled={form.tipo !== 'INGRESO'}
                  onChange={(e) => setForm({ ...form, aportable: e.target.checked })} />}
                label="Aportable IESS" />
            </Tooltip>
            <TextField size="small" type="number" label="Orden" value={form.orden}
              onChange={(e) => setForm({ ...form, orden: parseInt(e.target.value) || 0 })} sx={{ width: 90 }} />
            {form.id > 0 && <Button onClick={() => setForm(NUEVO)}>Cancelar</Button>}
            <Button variant="contained" disabled={!valido || guardando} onClick={guardar}
              startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : form.id ? <EditOutlinedIcon /> : <AddIcon />}>
              {form.id ? 'Guardar cambios' : 'Agregar'}
            </Button>
          </Stack>
        </Paper>

        {/* Catálogo */}
        {cargando && lista.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}><CircularProgress size={28} /></Box>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Concepto</TableCell>
                <TableCell>Efecto</TableCell>
                <TableCell align="right">Valor sugerido</TableCell>
                <TableCell align="center">Activo</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {lista.map((c) => (
                <TableRow key={c.id} hover selected={form.id === c.id} sx={{ opacity: c.activo ? 1 : 0.5 }}>
                  <TableCell>
                    <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{c.nombre}</Typography>
                    {c.descripcion && <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{c.descripcion}</Typography>}
                  </TableCell>
                  <TableCell>
                    <Chip size="small" color={c.tipo === 'INGRESO' ? 'success' : 'error'} variant="outlined"
                      icon={c.tipo === 'INGRESO' ? <TrendingUpIcon /> : <TrendingDownIcon />}
                      label={c.tipo === 'INGRESO' ? 'Suma' : 'Resta'} />
                    {c.aportable && <Chip size="small" color="info" label="Aportable" sx={{ ml: 0.5 }} />}
                  </TableCell>
                  <TableCell align="right">{c.valorSugerido > 0 ? `$ ${c.valorSugerido.toFixed(2)}` : '—'}</TableCell>
                  <TableCell align="center"><Switch size="small" checked={c.activo} onChange={() => cambiarActivo(c)} /></TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    <Tooltip title="Editar"><IconButton size="small" onClick={() => setForm({ ...c, descripcion: c.descripcion ?? '' })}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title="Eliminar"><IconButton size="small" onClick={() => eliminar(c)}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {lista.length === 0 && (
                <TableRow><TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>Aún no hay conceptos.</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={onClose}>Cerrar</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConceptosCatalogoDialog;
