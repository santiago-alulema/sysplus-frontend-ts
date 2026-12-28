import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, Grid, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import CalculateIcon from '@mui/icons-material/Calculate';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BasePage from '@/componentesCommons/BasePage';
import CustomDataGridTs, { type DataGridColumn } from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import type { IActionConfig } from '@/componentesCommons/DataGridCommon/IActionConfig';
import type { AgenciaErp, MiUsuarioErp, SolicitudItem } from './models/fabricaCredito.models';
import { obtenerAgencias, obtenerMiUsuarioErp, obtenerSolicitudes } from './services/fabricaCredito.service';
import { fechaHora } from './configs/formatos';
import { SituacionChip } from './components/Comunes';

const SITUACIONES = [
  { valor: 'PENDIENTE', texto: 'Por atender' },
  { valor: 'VINCULADA', texto: 'Con operación' },
  { valor: 'CARGADA', texto: 'Cargadas a Openbravo' },
  { valor: 'TODAS', texto: 'Todas' }
];

const columnas: readonly DataGridColumn<SolicitudItem>[] = [
  { name: 'numeroSolicitud', title: 'Solicitud', width: '9%', dataType: 'text' },
  { name: 'fechaSolicitud', title: 'Fecha', width: '10%', getCellValue: (r) => fechaHora(r.fechaSolicitud),
    sortComparer: (a, b) => String(a).localeCompare(String(b)) },
  { name: 'cedula', title: 'Cédula', width: '9%', dataType: 'text' },
  { name: 'cliente', title: 'Cliente', width: '15%', dataType: 'text' },
  { name: 'celular', title: 'Celular', width: '7%', getCellValue: (r) => r.celular ?? '—' },
  { name: 'agencia', title: 'Agencia', width: '11%', getCellValue: (r) => r.agencia ?? 'Sin agencia' },
  { name: 'producto', title: 'Producto · código · año', width: '14%', getCellValue: (r) => r.producto ?? '—' },
  { name: 'plazoMeses', title: 'Plazo', width: '7%',
    getCellValue: (r) => (r.plazoMeses ? `${r.plazoMeses} meses` : r.formaPago ?? r.condicionPago ?? '—') },
  { name: 'numeroOperacion', title: 'Operación Openbravo', width: '12%',
    getCellValue: (r) => (r.numeroOperacion ? `${r.numeroOperacion} · ${r.mesaOpenbravo ?? '—'} · ${r.estadoOperacion ?? ''}` : '—') },
  // CustomDataGridTs solo dibuja los botones si existe la columna 'actions'.
  { name: 'actions', title: 'Abrir', width: '6%', align: 'center', hiddenFilterColumn: true, sortingEnabled: false,
    getCellValue: (r) => r.numeroSolicitud }
];

/** Solicitudes de crédito web de la agencia del usuario (el administrador ve todas). */
const SolicitudesCreditoPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const situacion = params.get('situacion') ?? 'PENDIENTE';

  const [filas, setFilas] = useState<SolicitudItem[]>([]);
  const [texto, setTexto] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [adOrgId, setAdOrgId] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [yo, setYo] = useState<MiUsuarioErp | null>(null);
  const [agencias, setAgencias] = useState<AgenciaErp[]>([]);

  useEffect(() => {
    obtenerMiUsuarioErp()
      .then((u) => {
        setYo(u);
        if (u.esAdministrador)
          obtenerAgencias()
            .then(setAgencias)
            .catch((): void => {
              // El interceptor ya mostró el error.
            });
      })
      .catch((): void => {
        // El interceptor ya mostró el error.
      });
  }, []);

  const cargar = useCallback(
    async (f?: { texto: string; desde: string; hasta: string; adOrgId: string }) => {
      const filtros = f ?? { texto, desde, hasta, adOrgId };
      try {
        setCargando(true);
        setError(null);
        setFilas(await obtenerSolicitudes({ situacion, ...filtros }));
      } catch (e) {
        setFilas([]);
        setError(typeof (e as { response?: { data?: unknown } })?.response?.data === 'string'
          ? String((e as { response: { data: string } }).response.data) : null);
      } finally {
        setCargando(false);
      }
    },
    [situacion, texto, desde, hasta, adOrgId]
  );

  useEffect(() => {
    cargar();
  }, [situacion]); // eslint-disable-line react-hooks/exhaustive-deps

  const limpiar = () => {
    setTexto('');
    setDesde('');
    setHasta('');
    setAdOrgId('');
    cargar({ texto: '', desde: '', hasta: '', adOrgId: '' });
  };

  const acciones: IActionConfig<SolicitudItem>[] = [
    {
      tooltip: 'Abrir solicitud',
      icon: <FolderOpenIcon />,
      sizeIcon: 'small',
      typeInput: 'icon',
      onClick: (r) => navigate(`/fabrica-credito/solicitud/${r.id}`)
    }
  ];

  const cambiarSituacion = (valor: string) => {
    const nuevos = new URLSearchParams(params);
    nuevos.set('situacion', valor);
    setParams(nuevos);
  };

  return (
    <BasePage title="Solicitudes de crédito">
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} mb={1} flexWrap="wrap">
        <Typography variant="body2" color="text.secondary">
          {yo?.esAdministrador
            ? 'Administrador: ve las solicitudes de todas las agencias.'
            : yo?.usuario?.adOrgId
              ? 'Solicitudes de su agencia. Revíselas, cree la operación en Openbravo y cargue los datos.'
              : 'Su usuario de Openbravo no tiene agencia por defecto.'}
        </Typography>
        <Button startIcon={<CalculateIcon />} onClick={() => navigate('/fabrica-credito-simulador')}>
          Simulador de cuota
        </Button>
      </Stack>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={situacion} onChange={(_, v) => cambiarSituacion(v)} variant="scrollable" scrollButtons="auto">
          {SITUACIONES.map((s) => (
            <Tab key={s.valor} value={s.valor}
              label={s.valor === 'TODAS' ? s.texto : <Stack direction="row" spacing={1} alignItems="center"><span>{s.texto}</span><SituacionChip valor={s.valor} soloPunto /></Stack>} />
          ))}
        </Tabs>
      </Box>

      <Grid container spacing={2} mb={2} alignItems="center">
        <Grid item xs={12} md={yo?.esAdministrador ? 3 : 4}>
          <TextField fullWidth size="small" label="Cédula, nombre o número de solicitud" value={texto}
            onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && cargar()} />
        </Grid>
        {yo?.esAdministrador && (
          <Grid item xs={12} md={3}>
            <TextField select fullWidth size="small" label="Agencia" value={adOrgId} onChange={(e) => setAdOrgId(e.target.value)}>
              <MenuItem value="">Todas</MenuItem>
              {agencias.map((a) => (
                <MenuItem key={a.adOrgId} value={a.adOrgId}>{a.nombre}</MenuItem>
              ))}
            </TextField>
          </Grid>
        )}
        <Grid item xs={6} md={2}>
          <TextField fullWidth size="small" type="date" label="Desde" InputLabelProps={{ shrink: true }} value={desde}
            onChange={(e) => setDesde(e.target.value)} />
        </Grid>
        <Grid item xs={6} md={2}>
          <TextField fullWidth size="small" type="date" label="Hasta" InputLabelProps={{ shrink: true }} value={hasta}
            onChange={(e) => setHasta(e.target.value)} />
        </Grid>
        <Grid item xs={12} md={yo?.esAdministrador ? 2 : 4}>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" startIcon={<SearchIcon />} onClick={() => cargar()} disabled={cargando}>Buscar</Button>
            <Button startIcon={<RefreshIcon />} onClick={limpiar}>Limpiar</Button>
          </Stack>
        </Grid>
      </Grid>

      {error && <Alert severity="warning" sx={{ mb: 2 }}>{error}</Alert>}

      <CustomDataGridTs
        gridId="gridSolicitudesCredito"
        rows={filas}
        columns={columnas}
        actions={acciones}
        getRowId={(r: SolicitudItem) => r.id}
        searchLabel="Filtrar"
        titleEmptyTable={cargando ? 'Cargando…' : 'No hay solicitudes'}
      />
      <Stack direction="row" spacing={1} mt={1}>
        {filas.length > 0 && <Chip size="small" label={`${filas.length} solicitud(es)`} />}
      </Stack>
    </BasePage>
  );
};

export default SolicitudesCreditoPage;
