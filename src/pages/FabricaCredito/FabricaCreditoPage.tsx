import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Box, Button, FormControlLabel, Grid, Stack, Switch, Tab, Tabs, TextField } from '@mui/material';
import GroupsIcon from '@mui/icons-material/Groups';
import CalculateIcon from '@mui/icons-material/Calculate';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate, useSearchParams } from 'react-router-dom';
import BasePage from '@/componentesCommons/BasePage';
import CustomDataGridTs, { type DataGridColumn } from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import type { IActionConfig } from '@/componentesCommons/DataGridCommon/IActionConfig';
import { showAlert, showAlertConfirm } from '@/utils/modalAlerts';
import type { BandejaItem, ResumenEtapa } from './models/fabricaCredito.models';
import { asignarPendientes, iniciarExpediente, obtenerBandeja, obtenerMiUsuarioErp, obtenerResumen } from './services/fabricaCredito.service';
import AnalistasDialog from './components/AnalistasDialog';
import { etiqueta, fechaHora, moneda, rutaExpediente } from './configs/formatos';

const ACTIVAS = 'ACTIVAS';
const TODAS = 'TODAS';

const columnas: readonly DataGridColumn<BandejaItem>[] = [
  { name: 'numeroSolicitud', title: 'Solicitud', width: '9%', dataType: 'text' },
  { name: 'fechaSolicitud', title: 'Fecha', width: '9%', getCellValue: (r) => fechaHora(r.fechaSolicitud),
    sortComparer: (a, b) => String(a).localeCompare(String(b)) },
  { name: 'cedula', title: 'Cédula', width: '8%', dataType: 'text' },
  { name: 'cliente', title: 'Cliente', width: '14%',
    getCellValue: (r) => (r.codeudor ? `${r.cliente} (codeudor: ${r.codeudor})` : r.cliente) },
  { name: 'agencia', title: 'Agencia', width: '9%', getCellValue: (r) => r.agencia ?? '—' },
  { name: 'origenIngreso', title: 'Ingresos', width: '9%',
    getCellValue: (r) => `${etiqueta(r.origenIngreso)} · ${moneda(r.salarioMensual)}` },
  { name: 'producto', title: 'Producto / cuota', width: '12%',
    getCellValue: (r) => (r.producto ? `${r.producto}${r.valorCuota ? ` · ${r.plazo}m ${moneda(r.valorCuota)}` : ''}` : '—') },
  { name: 'analista', title: 'Analista', width: '8%', getCellValue: (r) => r.analista ?? (r.expedienteId ? 'Sin asignar' : '—') },
  { name: 'etapaNombre', title: 'Mesa', width: '10%' },
  { name: 'diasEnEtapa', title: 'Días', width: '4%', align: 'center', dataType: 'number' },
  // CustomDataGridTs solo dibuja los botones si existe la columna 'actions'.
  { name: 'actions', title: 'Acciones', width: '6%', align: 'center', hiddenFilterColumn: true, sortingEnabled: false,
    getCellValue: (r) => r.numeroSolicitud }
];

/** Listado de solicitudes de crédito y la mesa (proceso) en la que se encuentran. */
const FabricaCreditoPage = () => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const etapa = params.get('etapa') ?? ACTIVAS;

  const [resumen, setResumen] = useState<ResumenEtapa[]>([]);
  const [filas, setFilas] = useState<BandejaItem[]>([]);
  const [texto, setTexto] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [cargando, setCargando] = useState(false);
  const [soloMios, setSoloMios] = useState(false);
  const [miAgencia, setMiAgencia] = useState<{ adOrgId?: string | null; nombre?: string } | null>(null);
  const [soloMiAgencia, setSoloMiAgencia] = useState(false);
  const [verAnalistas, setVerAnalistas] = useState(false);

  const cargar = useCallback(
    async (filtros?: { texto: string; desde: string; hasta: string }) => {
      const f = filtros ?? { texto, desde, hasta };
      try {
        setCargando(true);
        const [r, b] = await Promise.all([obtenerResumen(), obtenerBandeja({ etapa, soloMios, adOrgId: soloMiAgencia ? miAgencia?.adOrgId ?? undefined : undefined, ...f })]);
        setResumen(r);
        setFilas(b);
      } catch {
        // El interceptor ya mostró el error.
      } finally {
        setCargando(false);
      }
    },
    [etapa, texto, desde, hasta, soloMios, soloMiAgencia, miAgencia]
  );

  // Recarga al cambiar de pestaña (mesa); los filtros se aplican con "Buscar".
  useEffect(() => {
    cargar();
  }, [etapa, soloMios, soloMiAgencia]); // eslint-disable-line react-hooks/exhaustive-deps

  // Agencia del usuario en Openbravo (para que ventas vea solo las solicitudes de su agencia).
  useEffect(() => {
    obtenerMiUsuarioErp().then((u) => setMiAgencia(u.adOrgId ? { adOrgId: u.adOrgId } : null)).catch(() => {
    // Manejo del error
  });
  }, []);

  const limpiar = () => {
    setTexto('');
    setDesde('');
    setHasta('');
    cargar({ texto: '', desde: '', hasta: '' });
  };

  const totalActivas = useMemo(() => resumen.filter((r) => !r.esFinal).reduce((s, r) => s + r.total, 0), [resumen]);

  const abrir = async (fila: BandejaItem) => {
    if (fila.expedienteId) {
      navigate(rutaExpediente(fila.expedienteId, fila.pantalla));
      return;
    }
    const ok = await showAlertConfirm({
      title: '¿Ingresar la solicitud a la fábrica?',
      message: `<b>${fila.numeroSolicitud}</b> · ${fila.cliente}`,
      type: 'question'
    });
    if (!ok) return;
    try {
      const expediente = await iniciarExpediente(fila.solicitudId);
      navigate(rutaExpediente(expediente.id, expediente.etapa.pantalla));
    } catch {
      // El interceptor ya mostró el error.
    }
  };

  const acciones: IActionConfig<BandejaItem>[] = [
    {
      tooltip: 'Iniciar proceso',
      icon: <PlayArrowIcon />,
      sizeIcon: 'small',
      typeInput: 'icon',
      color: 'success',
      hidden: (r) => !!r.expedienteId,
      onClick: abrir
    },
    {
      tooltip: 'Abrir expediente',
      icon: <FolderOpenIcon />,
      sizeIcon: 'small',
      typeInput: 'icon',
      hidden: (r) => !r.expedienteId,
      onClick: abrir
    }
  ];

  const cambiarEtapa = (valor: string) => {
    const nuevos = new URLSearchParams(params);
    nuevos.set('etapa', valor);
    setParams(nuevos);
  };

  return (
    <BasePage title="Fábrica de crédito">
      <Stack direction="row" justifyContent="flex-end" alignItems="center" spacing={1} mb={1}>
        {miAgencia?.adOrgId && (
          <FormControlLabel control={<Switch checked={soloMiAgencia} onChange={(e) => setSoloMiAgencia(e.target.checked)} />} label="Solo mi agencia" />
        )}
        <FormControlLabel control={<Switch checked={soloMios} onChange={(e) => setSoloMios(e.target.checked)} />} label="Mis expedientes" />
        <Button startIcon={<GroupsIcon />} onClick={() => setVerAnalistas(true)}>Analistas</Button>
        <Button startIcon={<CalculateIcon />} onClick={() => navigate('/fabrica-credito-simulador')}>Simulador de cuota</Button>
      </Stack>
      <AnalistasDialog
        abierto={verAnalistas}
        onCerrar={() => setVerAnalistas(false)}
        accionExtra={
          <Button
            onClick={async () => {
              try {
                const r = await asignarPendientes();
                showAlert({ title: `Se asignaron ${r.asignados} expediente(s)`, type: 'success' });
                cargar();
              } catch {
                // El interceptor ya mostró el error.
              }
            }}
          >
            Asignar pendientes ahora
          </Button>
        }
      />

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={etapa} onChange={(_, v) => cambiarEtapa(v)} variant="scrollable" scrollButtons="auto">
          <Tab value={ACTIVAS} label={<Badge color="primary" badgeContent={totalActivas} max={999} sx={{ pr: 2 }}>En curso</Badge>} />
          {resumen.map((r) => (
            <Tab key={r.codigo} value={r.codigo}
              label={<Badge color={(r.color as 'default') || 'default'} badgeContent={r.total} max={999} sx={{ pr: 2 }}>{r.nombre}</Badge>} />
          ))}
          <Tab value={TODAS} label="Todas" />
        </Tabs>
      </Box>

      <Grid container spacing={2} mb={2} alignItems="center">
        <Grid item xs={12} md={4}>
          <TextField fullWidth size="small" label="Cédula, nombre, SC-… o FCR-…" value={texto}
            onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && cargar()} />
        </Grid>
        <Grid item xs={6} md={2}>
          <TextField fullWidth size="small" type="date" label="Desde" InputLabelProps={{ shrink: true }} value={desde}
            onChange={(e) => setDesde(e.target.value)} />
        </Grid>
        <Grid item xs={6} md={2}>
          <TextField fullWidth size="small" type="date" label="Hasta" InputLabelProps={{ shrink: true }} value={hasta}
            onChange={(e) => setHasta(e.target.value)} />
        </Grid>
        <Grid item xs={12} md={4}>
          <Stack direction="row" spacing={1}>
            <Button variant="contained" startIcon={<SearchIcon />} onClick={() => cargar()} disabled={cargando}>Buscar</Button>
            <Button startIcon={<RefreshIcon />} onClick={limpiar}>
              Limpiar
            </Button>
          </Stack>
        </Grid>
      </Grid>

      <CustomDataGridTs
        gridId="gridFabricaCredito"
        rows={filas}
        columns={columnas}
        actions={acciones}
        getRowId={(r: BandejaItem) => r.solicitudId}
        searchLabel="Filtrar"
        titleEmptyTable={cargando ? 'Cargando…' : 'No hay solicitudes en esta mesa'}
      />
    </BasePage>
  );
};

export default FabricaCreditoPage;
