import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import BasePage from '@/componentesCommons/BasePage';
import type { EtapaFcr, GuardarEtapaFcr } from './models/fabricaCredito.models';
import { actualizarEtapa, crearEtapa, obtenerConfiguracionEtapas } from './services/fabricaCredito.service';
import { OPCIONES } from './configs/formatos';
import { EtapaChip } from './components/Comunes';

const VACIA: GuardarEtapaFcr = {
  codigo: '',
  nombre: '',
  descripcion: '',
  orden: 35,
  pantalla: 'GENERAL',
  permiteResolver: false,
  validaAlAvanzar: true,
  grupoPermiso: '',
  color: 'default',
  estaActivo: true,
  esMesaVentas: false,
  asignaAnalista: false
};

/** Mesas de trabajo de la fábrica: agregar, quitar (desactivar) o reordenar. */
const ConfiguracionMesasPage = () => {
  const [etapas, setEtapas] = useState<EtapaFcr[]>([]);
  const [esAdministrador, setEsAdministrador] = useState(false);
  const [edicion, setEdicion] = useState<{ id?: number; datos: GuardarEtapaFcr; especial?: boolean } | null>(null);

  const cargar = () =>
    obtenerConfiguracionEtapas()
      .then((r) => {
        setEtapas(r.etapas);
        setEsAdministrador(r.esAdministrador);
      })
      .catch(() => {
    // Manejo del error
  });

  useEffect(() => {
    cargar();
  }, []);

  const guardar = async () => {
    if (!edicion) return;
    try {
      if (edicion.id) await actualizarEtapa(edicion.id, edicion.datos);
      else await crearEtapa(edicion.datos);
      setEdicion(null);
      cargar();
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  const d = edicion?.datos;
  const set = <K extends keyof GuardarEtapaFcr>(campo: K, valor: GuardarEtapaFcr[K]) =>
    setEdicion((e) => e && { ...e, datos: { ...e.datos, [campo]: valor } });

  return (
    <BasePage title="Configuración de mesas · Fábrica de crédito">
      <Alert severity="info" sx={{ mb: 2 }}>
        El expediente recorre las mesas activas en orden ascendente. Para agregar una mesa nueva use un orden intermedio
        (p. ej. 35 entre confirmación y verificación). Para quitarla, desactívela (no debe tener expedientes).
        La “pantalla” define qué formulario de trabajo usa la mesa y qué se valida antes de avanzar.
      </Alert>
      {esAdministrador && (
        <Stack direction="row" justifyContent="flex-end" mb={2}>
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setEdicion({ datos: { ...VACIA } })}>Nueva mesa</Button>
        </Stack>
      )}
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Orden</TableCell>
            <TableCell>Mesa</TableCell>
            <TableCell>Código</TableCell>
            <TableCell>Pantalla</TableCell>
            <TableCell>Tipo</TableCell>
            <TableCell>Permisos</TableCell>
            <TableCell>Activa</TableCell>
            <TableCell />
          </TableRow>
        </TableHead>
        <TableBody>
          {etapas.map((e) => (
            <TableRow key={e.id} sx={{ opacity: e.estaActivo ? 1 : 0.5 }}>
              <TableCell>{e.orden}</TableCell>
              <TableCell><EtapaChip nombre={e.nombre} color={e.color} /></TableCell>
              <TableCell>{e.codigo}</TableCell>
              <TableCell>{OPCIONES.pantalla.find((p) => p.valor === e.pantalla)?.texto ?? e.pantalla}</TableCell>
              <TableCell>
                {e.esInicial ? 'Inicial' : e.esFinal ? `Final (${e.resultado})` : e.esMesaVentas ? 'Ventas' : e.permiteResolver ? 'Trabajo · califica' : 'Trabajo'}
                {e.asignaAnalista ? ' · asigna analista' : ''}
              </TableCell>
              <TableCell>{e.grupoPermiso || 'Todos'}</TableCell>
              <TableCell>{e.estaActivo ? 'Sí' : 'No'}</TableCell>
              <TableCell align="right">
                {esAdministrador && (
                  <Tooltip title="Editar">
                    <IconButton size="small" onClick={() => setEdicion({
                      id: e.id,
                      especial: e.esInicial || e.esFinal,
                      datos: {
                        codigo: e.codigo,
                        nombre: e.nombre,
                        descripcion: e.descripcion ?? '',
                        orden: e.orden,
                        pantalla: e.pantalla,
                        permiteResolver: e.permiteResolver,
                        validaAlAvanzar: e.validaAlAvanzar,
                        grupoPermiso: e.grupoPermiso ?? '',
                        color: e.color,
                        estaActivo: e.estaActivo,
                        esMesaVentas: e.esMesaVentas,
                        asignaAnalista: e.asignaAnalista
                      }
                    })}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Dialog open={!!edicion} onClose={() => setEdicion(null)} maxWidth="md" fullWidth>
        <DialogTitle>{edicion?.id ? 'Editar mesa' : 'Nueva mesa'}</DialogTitle>
        {d && (
          <DialogContent>
            <Grid container spacing={2} mt={0}>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth size="small" label="Código" value={d.codigo} disabled={!!edicion?.id}
                  onChange={(e) => set('codigo', e.target.value.toUpperCase().replace(/\s+/g, '_'))} helperText="Ej. MESA_LEGAL" />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField fullWidth size="small" label="Nombre" value={d.nombre} onChange={(e) => set('nombre', e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={2}>
                <TextField fullWidth size="small" type="number" label="Orden" value={d.orden} onChange={(e) => set('orden', Number(e.target.value))} />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth size="small" label="Descripción" value={d.descripcion ?? ''} onChange={(e) => set('descripcion', e.target.value)} />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth size="small" label="Pantalla de trabajo" value={d.pantalla} disabled={edicion?.especial}
                  onChange={(e) => set('pantalla', e.target.value as GuardarEtapaFcr['pantalla'])}>
                  {OPCIONES.pantalla.map((p) => (
                    <MenuItem key={p.valor} value={p.valor}>{p.texto}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField select fullWidth size="small" label="Color" value={d.color} onChange={(e) => set('color', e.target.value)}>
                  {OPCIONES.colores.map((c) => (
                    <MenuItem key={c} value={c}><EtapaChip nombre={c} color={c} /></MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={3}>
                <TextField fullWidth size="small" label="Departamentos" value={d.grupoPermiso ?? ''}
                  onChange={(e) => set('grupoPermiso', e.target.value.toUpperCase())} helperText="Separados por coma; vacío = todos" />
              </Grid>
              <Grid item xs={12}>
                <FormControlLabel control={<Checkbox checked={d.validaAlAvanzar} disabled={edicion?.especial}
                  onChange={(e) => set('validaAlAvanzar', e.target.checked)} />} label="Validar lo pendiente antes de avanzar" />
                <FormControlLabel control={<Checkbox checked={d.permiteResolver} disabled={edicion?.especial}
                  onChange={(e) => set('permiteResolver', e.target.checked)} />} label="Desde esta mesa se aprueba / rechaza" />
                <FormControlLabel control={<Checkbox checked={d.estaActivo} disabled={edicion?.especial}
                  onChange={(e) => set('estaActivo', e.target.checked)} />} label="Activa" />
                <FormControlLabel control={<Checkbox checked={d.esMesaVentas} disabled={edicion?.especial}
                  onChange={(e) => set('esMesaVentas', e.target.checked)} />} label="Mesa de ventas (agencia y vendedor)" />
                <FormControlLabel control={<Checkbox checked={d.asignaAnalista} disabled={edicion?.especial}
                  onChange={(e) => set('asignaAnalista', e.target.checked)} />} label="Al llegar se asigna el analista en rueda" />
              </Grid>
            </Grid>
          </DialogContent>
        )}
        <DialogActions>
          <Button onClick={() => setEdicion(null)}>Cancelar</Button>
          <Button variant="contained" onClick={guardar} disabled={!d?.codigo || !d?.nombre || !d?.orden}>Guardar</Button>
        </DialogActions>
      </Dialog>
    </BasePage>
  );
};

export default ConfiguracionMesasPage;
