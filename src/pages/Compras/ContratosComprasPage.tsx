import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import BlockIcon from '@mui/icons-material/Block';
import RestoreIcon from '@mui/icons-material/Restore';
import BasePage from '@/componentesCommons/BasePage';
import CustomDataGridTs, { type DataGridColumn } from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import CustomModalTs from '@/componentesCommons/CustomModalTs';
import type { IActionConfig } from '@/componentesCommons/DataGridCommon/IActionConfig';
import { showAlert, showAlertConfirm } from '@/utils/modalAlerts';
import type { Contrato, ProveedorErp, TipoCompra } from './models/compras.models';
import {
  cambiarEstadoContrato,
  categoriasParaContratos,
  crearContrato,
  listarContratos,
  mensajeError,
  obtenerPdfContrato
} from './services/compras.service';
import { formatearFechaCorta, hoyIso } from './configs/formatos';
import ProveedorAutocomplete from './components/ProveedorAutocomplete';
import SelectorPdf from './components/SelectorPdf';
import VisorPdf from './components/VisorPdf';
import { usePermisosCompras } from './hooks';

type ContratoFila = Contrato & { estadoTexto: string };

const columnas: readonly DataGridColumn<ContratoFila>[] = [
  { name: 'numero', title: 'Número', width: '10%', dataType: 'text' },
  {
    name: 'proveedorNombre',
    title: 'Proveedor',
    width: '24%',
    getCellValue: (r) => (r.proveedorRuc ? `${r.proveedorNombre} (${r.proveedorRuc})` : r.proveedorNombre)
  },
  { name: 'tipoCompra', title: 'Categoría', width: '11%' },
  { name: 'fechaInicio', title: 'Inicio', width: '9%', getCellValue: (r) => formatearFechaCorta(r.fechaInicio) },
  { name: 'fechaFin', title: 'Fin', width: '9%', getCellValue: (r) => (r.fechaFin ? formatearFechaCorta(r.fechaFin) : 'Indefinido') },
  { name: 'estadoTexto', title: 'Estado', width: '10%' },
  { name: 'descripcion', title: 'Descripción', width: '17%', getCellValue: (r) => r.descripcion ?? '' },
  { name: 'actions', title: 'Acciones', width: '10%', align: 'center', hiddenFilterColumn: true, sortingEnabled: false, getCellValue: (r) => r }
];

const vacio = { numero: '', descripcion: '', fechaInicio: hoyIso(), fechaFin: '', tipoCompraId: '' as number | '' };

const ContratosComprasPage = () => {
  const permisos = usePermisosCompras();
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [categorias, setCategorias] = useState<TipoCompra[]>([]);
  const [incluirInactivos, setIncluirInactivos] = useState(false);
  const [verPdf, setVerPdf] = useState<Contrato | null>(null);

  const [abrirNuevo, setAbrirNuevo] = useState(false);
  const [proveedor, setProveedor] = useState<ProveedorErp | null>(null);
  const [form, setForm] = useState(vacio);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setContratos(await listarContratos(incluirInactivos));
    } catch {
      setContratos([]);
    }
  }, [incluirInactivos]);

  useEffect(() => {
    if (!permisos?.gestionaContratos) return;
    cargar();
  }, [cargar, permisos]);

  useEffect(() => {
    if (!permisos?.gestionaContratos) return;
    categoriasParaContratos()
      .then(setCategorias)
      .catch(() => setCategorias([]));
  }, [permisos]);

  const filas = useMemo<ContratoFila[]>(
    () =>
      contratos.map((c) => ({
        ...c,
        estadoTexto: !c.estaActivo ? 'Inactivo' : c.vigente ? 'Vigente' : 'Fuera de vigencia'
      })),
    [contratos]
  );

  const cambiarEstado = async (c: Contrato, activo: boolean) => {
    const ok = await showAlertConfirm({
      title: activo ? '¿Reactivar el contrato?' : '¿Desactivar el contrato?',
      message: activo
        ? `El contrato <b>${c.numero}</b> volverá a estar disponible para nuevas órdenes.`
        : `El contrato <b>${c.numero}</b> ya no se podrá anclar a nuevas órdenes. Las órdenes existentes lo conservan.`,
      type: 'question'
    });
    if (!ok) return;
    try {
      await cambiarEstadoContrato(c.id, activo);
      cargar();
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  const acciones: IActionConfig<ContratoFila>[] = [
    { tooltip: 'Ver PDF', icon: <VisibilityIcon />, sizeIcon: 'small', typeInput: 'icon', onClick: (r) => setVerPdf(r) },
    {
      tooltip: 'Desactivar',
      icon: <BlockIcon />,
      color: 'error',
      sizeIcon: 'small',
      typeInput: 'icon',
      hidden: (r) => !r.estaActivo,
      onClick: (r) => cambiarEstado(r, false)
    },
    {
      tooltip: 'Reactivar',
      icon: <RestoreIcon />,
      color: 'success',
      sizeIcon: 'small',
      typeInput: 'icon',
      hidden: (r) => r.estaActivo,
      onClick: (r) => cambiarEstado(r, true)
    }
  ];

  const guardar = async () => {
    if (!proveedor || !form.numero.trim() || !form.fechaInicio || !archivo) {
      showAlert({ title: 'Datos incompletos', message: 'Proveedor, número, fecha de inicio y PDF son obligatorios.', type: 'warning' });
      return;
    }
    if (form.fechaFin && form.fechaFin < form.fechaInicio) {
      showAlert({ title: 'Fechas', message: 'La fecha de fin no puede ser anterior a la de inicio.', type: 'warning' });
      return;
    }
    try {
      setGuardando(true);
      const creado = await crearContrato({
        proveedorId: proveedor.id,
        tipoCompraId: form.tipoCompraId === '' ? undefined : form.tipoCompraId,
        numero: form.numero.trim(),
        descripcion: form.descripcion.trim() || undefined,
        fechaInicio: form.fechaInicio,
        fechaFin: form.fechaFin || undefined,
        archivo
      });
      showAlert({ title: 'Contrato guardado', message: `Contrato <b>${creado.numero}</b> de ${creado.proveedorNombre}.`, type: 'success' });
      setAbrirNuevo(false);
      setProveedor(null);
      setForm(vacio);
      setArchivo(null);
      cargar();
    } catch (error) {
      showAlert({ title: 'No se pudo guardar', message: mensajeError(error), type: 'error' });
    } finally {
      setGuardando(false);
    }
  };

  if (!permisos) {
    return (
      <BasePage title="Contratos de proveedores">
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      </BasePage>
    );
  }
  if (!permisos.gestionaContratos) {
    return (
      <BasePage title="Contratos de proveedores">
        <Alert severity="warning">Solo los gestores de contratos y administradores de compras pueden usar esta pantalla.</Alert>
      </BasePage>
    );
  }

  return (
    <BasePage title="Contratos de proveedores">
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <FormControlLabel
          control={<Switch checked={incluirInactivos} onChange={(e) => setIncluirInactivos(e.target.checked)} />}
          label="Mostrar inactivos"
        />
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAbrirNuevo(true)}>
          Subir contrato
        </Button>
      </Stack>

      <CustomDataGridTs
        gridId="gridContratosCompras"
        rows={filas}
        columns={columnas}
        actions={acciones}
        getRowId={(r: ContratoFila) => r.id}
        searchLabel="Buscar"
        titleEmptyTable="No hay contratos registrados"
      />

      {/* ---------- Nuevo contrato ---------- */}
      <CustomModalTs open={abrirNuevo} handleClose={() => !guardando && setAbrirNuevo(false)} width="min(760px, 95%)" height="95vh">
        <Typography variant="h6" mb={2}>
          Subir contrato
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <ProveedorAutocomplete value={proveedor} onChange={setProveedor} disabled={guardando} />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              label="Número de contrato *"
              value={form.numero}
              inputProps={{ maxLength: 50 }}
              onChange={(e) => setForm({ ...form, numero: e.target.value })}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              select
              fullWidth
              label="Categoría"
              value={form.tipoCompraId}
              helperText="Vacío = sirve para cualquier categoría"
              onChange={(e) => setForm({ ...form, tipoCompraId: e.target.value === '' ? '' : Number(e.target.value) })}
            >
              <MenuItem value="">
                <em>Todas</em>
              </MenuItem>
              {categorias.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.nombre}
                  {t.usaContrato && <Chip size="small" label="usa contrato" sx={{ ml: 1 }} />}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              type="date"
              label="Vigente desde *"
              value={form.fechaInicio}
              InputLabelProps={{ shrink: true }}
              onChange={(e) => setForm({ ...form, fechaInicio: e.target.value })}
            />
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              type="date"
              label="Vigente hasta"
              value={form.fechaFin}
              helperText="Vacío = indefinido"
              InputLabelProps={{ shrink: true }}
              inputProps={{ min: form.fechaInicio }}
              onChange={(e) => setForm({ ...form, fechaFin: e.target.value })}
            />
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              multiline
              minRows={2}
              label="Descripción"
              value={form.descripcion}
              inputProps={{ maxLength: 1000 }}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            />
          </Grid>
          <Grid item xs={12}>
            <SelectorPdf archivo={archivo} onChange={setArchivo} texto="PDF del contrato" />
          </Grid>
          <Grid item xs={12}>
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button onClick={() => setAbrirNuevo(false)} disabled={guardando}>
                Cancelar
              </Button>
              <Button variant="contained" onClick={guardar} disabled={guardando}>
                {guardando ? 'Guardando…' : 'Guardar contrato'}
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </CustomModalTs>

      {/* ---------- Ver PDF ---------- */}
      <CustomModalTs open={!!verPdf} handleClose={() => setVerPdf(null)} width="80%" height="95vh">
        {verPdf && (
          <VisorPdf
            clave={verPdf.id}
            titulo={`Contrato ${verPdf.numero} · ${verPdf.proveedorNombre}`}
            cargar={() => obtenerPdfContrato(verPdf.id)}
          />
        )}
      </CustomModalTs>
    </BasePage>
  );
};

export default ContratosComprasPage;
