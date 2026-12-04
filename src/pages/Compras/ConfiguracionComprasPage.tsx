import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import BasePage from '@/componentesCommons/BasePage';
import CustomDataGridTs, { type DataGridColumn } from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import CustomModalTs from '@/componentesCommons/CustomModalTs';
import type { IActionConfig } from '@/componentesCommons/DataGridCommon/IActionConfig';
import { showAlert } from '@/utils/modalAlerts';
import type { CategoriaConfig, GrupoCompras, PeriodicidadPresupuesto, UsuarioCompras } from './models/compras.models';
import {
  guardarCategoria,
  guardarGrupo,
  guardarUsuarioCompras,
  listarCategoriasConfig,
  listarGrupos,
  listarUsuariosCompras
} from './services/compras.service';
import { usePermisosCompras } from './hooks';
import PresupuestosPanel from './components/PresupuestosPanel';

type Pestania = 'categorias' | 'presupuestos' | 'grupos' | 'usuarios';
const ETIQUETA_PERIODICIDAD: Record<PeriodicidadPresupuesto, string> = { MENSUAL: 'Mensual', ANUAL: 'Anual' };
const siNo = (v: boolean) => (v ? 'Sí' : 'No');
const accionEditar = <T,>(onClick: (r: T) => void): IActionConfig<T>[] => [
  { tooltip: 'Editar', icon: <EditIcon />, sizeIcon: 'small', typeInput: 'icon', onClick }
];

const ConfiguracionComprasPage = () => {
  const permisos = usePermisosCompras();
  const [pestania, setPestania] = useState<Pestania>('categorias');
  const [categorias, setCategorias] = useState<CategoriaConfig[]>([]);
  const [grupos, setGrupos] = useState<GrupoCompras[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioCompras[]>([]);

  const [categoria, setCategoria] = useState<CategoriaConfig | null>(null);
  const [grupo, setGrupo] = useState<GrupoCompras | null>(null);
  const [usuario, setUsuario] = useState<(UsuarioCompras & { nuevo?: boolean }) | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    try {
      const [c, g, u] = await Promise.all([listarCategoriasConfig(), listarGrupos(), listarUsuariosCompras()]);
      setCategorias(c);
      setGrupos(g);
      setUsuarios(u);
    } catch {
      // El interceptor ya mostró el error.
    }
  }, []);

  useEffect(() => {
    if (permisos?.esAdministrador) cargar();
  }, [permisos, cargar]);

  const nombreGrupo = useMemo(() => new Map(grupos.map((g) => [g.id, g.nombre])), [grupos]);
  const nombresGrupos = (ids: number[]) => ids.map((id) => nombreGrupo.get(id) ?? id).join(', ');

  // ---------- Columnas ----------
  const colCategorias: readonly DataGridColumn<CategoriaConfig>[] = [
    { name: 'codigo', title: 'Código', width: '14%' },
    { name: 'nombre', title: 'Nombre', width: '18%' },
    { name: 'usaContrato', title: 'Usa contrato', width: '10%', getCellValue: (r) => siNo(r.usaContrato) },
    {
      name: 'periodicidadPresupuesto',
      title: 'Presupuesto',
      width: '11%',
      getCellValue: (r) => (r.periodicidadPresupuesto ? ETIQUETA_PERIODICIDAD[r.periodicidadPresupuesto] : 'Sin control')
    },
    { name: 'estaActivo', title: 'Activa', width: '8%', getCellValue: (r) => siNo(r.estaActivo) },
    { name: 'grupos', title: 'Grupos con permiso', width: '31%', getCellValue: (r) => (r.gruposIds.length ? nombresGrupos(r.gruposIds) : 'Todos los usuarios') },
    { name: 'actions', title: 'Acciones', width: '8%', align: 'center', hiddenFilterColumn: true, sortingEnabled: false, getCellValue: (r) => r }
  ];
  const colGrupos: readonly DataGridColumn<GrupoCompras>[] = [
    { name: 'nombre', title: 'Grupo', width: '20%' },
    { name: 'esAdministrador', title: 'Admin', width: '8%', getCellValue: (r) => siNo(r.esAdministrador) },
    { name: 'esContabilidad', title: 'Contabilidad', width: '10%', getCellValue: (r) => siNo(r.esContabilidad) },
    { name: 'gestionaContratos', title: 'Contratos', width: '9%', getCellValue: (r) => siNo(r.gestionaContratos) },
    { name: 'estaActivo', title: 'Activo', width: '8%', getCellValue: (r) => siNo(r.estaActivo) },
    { name: 'usuarios', title: 'Miembros', width: '37%', getCellValue: (r) => r.usuarios.join(', ') },
    { name: 'actions', title: 'Acciones', width: '8%', align: 'center', hiddenFilterColumn: true, sortingEnabled: false, getCellValue: (r) => r }
  ];
  const colUsuarios: readonly DataGridColumn<UsuarioCompras>[] = [
    { name: 'usuario', title: 'Usuario', width: '16%' },
    { name: 'nombre', title: 'Nombre', width: '20%', getCellValue: (r) => r.nombre ?? '' },
    { name: 'correo', title: 'Correo', width: '22%', getCellValue: (r) => r.correo ?? '' },
    { name: 'estaActivo', title: 'Activo', width: '8%', getCellValue: (r) => siNo(r.estaActivo) },
    { name: 'grupos', title: 'Grupos', width: '26%', getCellValue: (r) => nombresGrupos(r.gruposIds) },
    { name: 'actions', title: 'Acciones', width: '8%', align: 'center', hiddenFilterColumn: true, sortingEnabled: false, getCellValue: (r) => r }
  ];

  // ---------- Guardar ----------
  const ejecutarGuardado = async (accion: () => Promise<unknown>, cerrar: () => void, mensaje: string) => {
    try {
      setGuardando(true);
      await accion();
      cerrar();
      showAlert({ title: 'Guardado', message: mensaje, type: 'success' });
      cargar();
    } catch {
      // El interceptor ya mostró el error.
    } finally {
      setGuardando(false);
    }
  };

  const guardarCat = () => {
    if (!categoria) return;
    const { id, ...resto } = categoria;
    const dto = { ...resto, periodicidadPresupuesto: resto.periodicidadPresupuesto || null };
    if (!dto.codigo.trim() || !dto.nombre.trim()) {
      showAlert({ title: 'Datos incompletos', message: 'Código y nombre son obligatorios.', type: 'warning' });
      return;
    }
    ejecutarGuardado(() => guardarCategoria(id > 0 ? id : null, dto), () => setCategoria(null), `Categoría ${dto.nombre} guardada.`);
  };

  const guardarGru = () => {
    if (!grupo) return;
    const { id, ...dto } = grupo;
    if (!dto.nombre.trim()) {
      showAlert({ title: 'Datos incompletos', message: 'El nombre es obligatorio.', type: 'warning' });
      return;
    }
    ejecutarGuardado(() => guardarGrupo(id > 0 ? id : null, dto), () => setGrupo(null), `Grupo ${dto.nombre} guardado.`);
  };

  const guardarUsu = () => {
    if (!usuario) return;
    if (!usuario.usuario.trim()) {
      showAlert({ title: 'Datos incompletos', message: 'El usuario es obligatorio.', type: 'warning' });
      return;
    }
    const { nuevo: _nuevo, ...dto } = usuario;
    ejecutarGuardado(() => guardarUsuarioCompras(dto), () => setUsuario(null), `Usuario ${dto.usuario.toUpperCase()} guardado.`);
  };

  // ---------- Render ----------
  if (!permisos) {
    return (
      <BasePage title="Configuración de compras">
        <Box display="flex" justifyContent="center" p={4}>
          <CircularProgress />
        </Box>
      </BasePage>
    );
  }
  if (!permisos.esAdministrador) {
    return (
      <BasePage title="Configuración de compras">
        <Alert severity="warning">Solo los administradores de compras pueden usar esta pantalla.</Alert>
      </BasePage>
    );
  }

  const botonNuevo = {
    categorias: { texto: 'Nueva categoría', accion: () => setCategoria({ id: 0, codigo: '', nombre: '', estaActivo: true, usaContrato: false, periodicidadPresupuesto: null, gruposIds: [] }) },
    presupuestos: null,
    grupos: { texto: 'Nuevo grupo', accion: () => setGrupo({ id: 0, nombre: '', descripcion: '', esAdministrador: false, esContabilidad: false, gestionaContratos: false, estaActivo: true, usuarios: [] }) },
    usuarios: { texto: 'Nuevo usuario', accion: () => setUsuario({ usuario: '', nombre: '', correo: '', estaActivo: true, gruposIds: [], nuevo: true }) }
  }[pestania];

  const selectorGrupos = (ids: number[], onChange: (ids: number[]) => void, label: string, helper?: string) => (
    <Autocomplete
      multiple
      options={grupos}
      getOptionLabel={(g) => g.nombre}
      value={grupos.filter((g) => ids.includes(g.id))}
      onChange={(_, v) => onChange(v.map((g) => g.id))}
      renderInput={(params) => <TextField {...params} label={label} helperText={helper} />}
    />
  );

  return (
    <BasePage title="Configuración de compras">
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Tabs value={pestania} onChange={(_, v: Pestania) => setPestania(v)}>
          <Tab value="categorias" label="Categorías" />
          <Tab value="presupuestos" label="Presupuestos" />
          <Tab value="grupos" label="Grupos" />
          <Tab value="usuarios" label="Usuarios" />
        </Tabs>
        {botonNuevo && (
          <Button variant="contained" startIcon={<AddIcon />} onClick={botonNuevo.accion}>
            {botonNuevo.texto}
          </Button>
        )}
      </Box>

      {pestania === 'categorias' && (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            Una categoría sin grupos la puede usar cualquier usuario. Si le asigna grupos, solo sus miembros la verán al crear órdenes.
          </Alert>
          <CustomDataGridTs gridId="gridCfgCategorias" rows={categorias} columns={colCategorias} actions={accionEditar<CategoriaConfig>((r) => setCategoria({ ...r }))} getRowId={(r: CategoriaConfig) => r.id} />
        </>
      )}
      {pestania === 'presupuestos' && <PresupuestosPanel editable />}
      {pestania === 'grupos' && (
        <CustomDataGridTs gridId="gridCfgGrupos" rows={grupos} columns={colGrupos} actions={accionEditar<GrupoCompras>((r) => setGrupo({ ...r }))} getRowId={(r: GrupoCompras) => r.id} />
      )}
      {pestania === 'usuarios' && (
        <>
          <Alert severity="info" sx={{ mb: 2 }}>
            Usuario = el mismo con el que inicia sesión en SysPlus. El correo se usa para las notificaciones de aprobación, rechazo y facturación.
          </Alert>
          <CustomDataGridTs gridId="gridCfgUsuarios" rows={usuarios} columns={colUsuarios} actions={accionEditar<UsuarioCompras>((r) => setUsuario({ ...r }))} getRowId={(r: UsuarioCompras) => r.usuario} />
        </>
      )}

      {/* ---------- Modal categoría ---------- */}
      <CustomModalTs open={!!categoria} handleClose={() => setCategoria(null)} width="min(620px, 95%)">
        {categoria && (
          <Stack spacing={2}>
            <Typography variant="h6">{categoria.id ? 'Editar categoría' : 'Nueva categoría'}</Typography>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={5}>
                <TextField fullWidth label="Código *" value={categoria.codigo} inputProps={{ maxLength: 30 }} onChange={(e) => setCategoria({ ...categoria, codigo: e.target.value.toUpperCase() })} />
              </Grid>
              <Grid item xs={12} sm={7}>
                <TextField fullWidth label="Nombre *" value={categoria.nombre} inputProps={{ maxLength: 100 }} onChange={(e) => setCategoria({ ...categoria, nombre: e.target.value })} />
              </Grid>
            </Grid>
            <Stack direction="row" spacing={2}>
              <FormControlLabel control={<Checkbox checked={categoria.usaContrato} onChange={(e) => setCategoria({ ...categoria, usaContrato: e.target.checked })} />} label="Usa contrato" />
              <FormControlLabel control={<Checkbox checked={categoria.estaActivo} onChange={(e) => setCategoria({ ...categoria, estaActivo: e.target.checked })} />} label="Activa" />
            </Stack>
            <TextField
              select
              label="Control de presupuesto"
              value={categoria.periodicidadPresupuesto ?? ''}
              SelectProps={{ displayEmpty: true }}
              InputLabelProps={{ shrink: true }}
              onChange={(e) =>
                setCategoria({ ...categoria, periodicidadPresupuesto: (e.target.value || null) as PeriodicidadPresupuesto | null })
              }
              helperText={
                categoria.periodicidadPresupuesto
                  ? 'Registre los montos en la pestaña Presupuestos. Sin monto para el período no se pueden crear ni aprobar órdenes.'
                  : 'Las órdenes de esta categoría no se controlan contra un presupuesto.'
              }
            >
              <MenuItem value="">Sin presupuesto</MenuItem>
              <MenuItem value="MENSUAL">Mensual (un monto por mes)</MenuItem>
              <MenuItem value="ANUAL">Anual (un monto por año)</MenuItem>
            </TextField>
            {selectorGrupos(categoria.gruposIds, (ids) => setCategoria({ ...categoria, gruposIds: ids }), 'Grupos con permiso', 'Vacío = todos los usuarios')}
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button onClick={() => setCategoria(null)} disabled={guardando}>Cancelar</Button>
              <Button variant="contained" onClick={guardarCat} disabled={guardando}>Guardar</Button>
            </Stack>
          </Stack>
        )}
      </CustomModalTs>

      {/* ---------- Modal grupo ---------- */}
      <CustomModalTs open={!!grupo} handleClose={() => setGrupo(null)} width="min(620px, 95%)">
        {grupo && (
          <Stack spacing={2}>
            <Typography variant="h6">{grupo.id ? 'Editar grupo' : 'Nuevo grupo'}</Typography>
            <TextField label="Nombre *" value={grupo.nombre} inputProps={{ maxLength: 100 }} onChange={(e) => setGrupo({ ...grupo, nombre: e.target.value })} />
            <TextField label="Descripción" value={grupo.descripcion ?? ''} inputProps={{ maxLength: 500 }} onChange={(e) => setGrupo({ ...grupo, descripcion: e.target.value })} />
            <Stack direction="row" flexWrap="wrap">
              <FormControlLabel control={<Checkbox checked={grupo.esAdministrador} onChange={(e) => setGrupo({ ...grupo, esAdministrador: e.target.checked })} />} label="Administrador" />
              <FormControlLabel control={<Checkbox checked={grupo.esContabilidad} onChange={(e) => setGrupo({ ...grupo, esContabilidad: e.target.checked })} />} label="Contabilidad" />
              <FormControlLabel control={<Checkbox checked={grupo.gestionaContratos} onChange={(e) => setGrupo({ ...grupo, gestionaContratos: e.target.checked })} />} label="Gestiona contratos" />
              <FormControlLabel control={<Checkbox checked={grupo.estaActivo} onChange={(e) => setGrupo({ ...grupo, estaActivo: e.target.checked })} />} label="Activo" />
            </Stack>
            <Autocomplete
              multiple
              options={usuarios.map((u) => u.usuario)}
              getOptionLabel={(u) => {
                const datos = usuarios.find((x) => x.usuario === u);
                return datos?.nombre ? `${u} — ${datos.nombre}` : u;
              }}
              value={grupo.usuarios}
              onChange={(_, v) => setGrupo({ ...grupo, usuarios: v })}
              renderInput={(params) => <TextField {...params} label="Miembros" helperText="Los usuarios se registran en la pestaña Usuarios" />}
            />
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button onClick={() => setGrupo(null)} disabled={guardando}>Cancelar</Button>
              <Button variant="contained" onClick={guardarGru} disabled={guardando}>Guardar</Button>
            </Stack>
          </Stack>
        )}
      </CustomModalTs>

      {/* ---------- Modal usuario ---------- */}
      <CustomModalTs open={!!usuario} handleClose={() => setUsuario(null)} width="min(620px, 95%)">
        {usuario && (
          <Stack spacing={2}>
            <Typography variant="h6">{usuario.nuevo ? 'Nuevo usuario' : `Editar ${usuario.usuario}`}</Typography>
            <TextField label="Usuario *" value={usuario.usuario} disabled={!usuario.nuevo} inputProps={{ maxLength: 100 }} helperText="Mismo usuario del login de SysPlus" onChange={(e) => setUsuario({ ...usuario, usuario: e.target.value.toUpperCase().trim() })} />
            <TextField label="Nombre" value={usuario.nombre ?? ''} inputProps={{ maxLength: 200 }} onChange={(e) => setUsuario({ ...usuario, nombre: e.target.value })} />
            <TextField label="Correo" type="email" value={usuario.correo ?? ''} inputProps={{ maxLength: 200 }} onChange={(e) => setUsuario({ ...usuario, correo: e.target.value })} />
            <FormControlLabel control={<Checkbox checked={usuario.estaActivo} onChange={(e) => setUsuario({ ...usuario, estaActivo: e.target.checked })} />} label="Activo" />
            {selectorGrupos(usuario.gruposIds, (ids) => setUsuario({ ...usuario, gruposIds: ids }), 'Grupos')}
            <Stack direction="row" spacing={2} justifyContent="flex-end">
              <Button onClick={() => setUsuario(null)} disabled={guardando}>Cancelar</Button>
              <Button variant="contained" onClick={guardarUsu} disabled={guardando}>Guardar</Button>
            </Stack>
          </Stack>
        )}
      </CustomModalTs>
    </BasePage>
  );
};

export default ConfiguracionComprasPage;
