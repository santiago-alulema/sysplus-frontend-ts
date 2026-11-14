import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PhonelinkEraseIcon from '@mui/icons-material/PhonelinkErase';
import HistoryIcon from '@mui/icons-material/History';
import SmartphoneIcon from '@mui/icons-material/Smartphone';
import BasePage from '@/componentesCommons/BasePage';
import CustomDataGridTs from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import type { DataGridColumn } from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import type { IActionConfig } from '@/componentesCommons/DataGridCommon/IActionConfig';
import { showAlert } from '@/utils/modalAlerts';
import type { ColaboradorMarcacion, HistorialReset } from './dispositivoMarcacion.models';
import { buscarColaboradores, obtenerHistorialResets, resetearDispositivo } from './dispositivoMarcacion.service';

const MIN_CARACTERES = 3;
const MOTIVOS_RAPIDOS = ['Cambio de celular', 'Celular robado o perdido', 'Celular formateado', 'Error al vincular el dispositivo'];

const formatearFecha = (valor?: string) =>
  valor
    ? new Date(valor).toLocaleString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '';

const escaparHtml = (t: string) =>
  t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Muestra solo el final del identificador para no saturar la tabla. */
const idCorto = (id?: string) => (!id ? '' : id.length > 10 ? `…${id.slice(-6)}` : id);

const ChipDispositivo = ({ c }: { c: ColaboradorMarcacion }) => {
  if (!c.tieneConfiguracionMarcacion) return <Chip size="small" variant="outlined" label="Sin configuración" />;
  if (c.tieneDispositivo)
    return (
      <Chip
        size="small"
        color="warning"
        icon={<SmartphoneIcon />}
        label={`Vinculado ${idCorto(c.idDispositivo)}`}
        title={c.idDispositivo}
      />
    );
  return <Chip size="small" color="success" label="Libre" title="Se grabará el dispositivo en la próxima marcación" />;
};

const DispositivoMarcacionPage = () => {
  const [filtro, setFiltro] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [buscado, setBuscado] = useState(false);
  const [colaboradores, setColaboradores] = useState<ColaboradorMarcacion[]>([]);
  const consultaActual = useRef(0);

  const [aResetear, setAResetear] = useState<ColaboradorMarcacion | null>(null);
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);

  const [historialDe, setHistorialDe] = useState<ColaboradorMarcacion | null>(null);
  const [historial, setHistorial] = useState<HistorialReset[] | null>(null);

  // Búsqueda mientras escribe (espera 400 ms y descarta respuestas viejas)
  useEffect(() => {
    const texto = filtro.trim();
    if (texto.length < MIN_CARACTERES) {
      setColaboradores([]);
      setBuscado(false);
      return;
    }
    const id = ++consultaActual.current;
    const t = setTimeout(async () => {
      setBuscando(true);
      try {
        const datos = await buscarColaboradores(texto);
        if (id === consultaActual.current) {
          setColaboradores(datos);
          setBuscado(true);
        }
      } catch {
        // AxiosUtils ya muestra el error
      } finally {
        if (id === consultaActual.current) setBuscando(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [filtro]);

  const columnas = useMemo<DataGridColumn<ColaboradorMarcacion>[]>(
    () => [
      { name: 'cedula', title: 'Cédula', width: '10%' },
      {
        name: 'nombre',
        title: 'Colaborador',
        width: '22%',
        getCellValue: (c) => (
          <Box>
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{c.nombre}</Typography>
            {c.correo && <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>{c.correo}</Typography>}
          </Box>
        )
      },
      {
        name: 'agencia',
        title: 'Agencia',
        width: '13%',
        getCellValue: (c) =>
          c.agenciaNombre ? (
            <Box>
              <Typography sx={{ fontSize: 13 }}>{c.agenciaNombre}</Typography>
              <Typography sx={{ fontSize: 11.5, color: 'text.secondary' }}>Cód. {c.agencia}</Typography>
            </Box>
          ) : (
            c.agencia ?? ''
          )
      },
      {
        name: 'activo',
        title: 'Estado',
        width: '8%',
        getCellValue: (c) => (
          <Chip size="small" variant="outlined" color={c.activo ? 'success' : 'default'} label={c.activo ? 'Activo' : 'Inactivo'} />
        )
      },
      { name: 'dispositivo', title: 'Dispositivo', width: '19%', getCellValue: (c) => <ChipDispositivo c={c} /> },
      { name: 'ultimoReset', title: 'Último reseteo', width: '13%', getCellValue: (c) => formatearFecha(c.ultimoReset) },
      { name: 'actions', title: 'Acciones', width: '10%', align: 'center', alignHeader: 'center' }
    ],
    []
  );

  const acciones: IActionConfig<ColaboradorMarcacion>[] = [
    {
      tooltip: 'Resetear dispositivo',
      icon: <PhonelinkEraseIcon />,
      color: 'warning',
      sizeIcon: 'small',
      typeInput: 'icon',
      hidden: (c) => !c.tieneDispositivo,
      onClick: (c) => {
        setMotivo('');
        setAResetear(c);
      }
    },
    {
      tooltip: 'Ver historial de reseteos',
      icon: <HistoryIcon />,
      sizeIcon: 'small',
      typeInput: 'icon',
      onClick: async (c) => {
        setHistorial(null);
        setHistorialDe(c);
        try {
          setHistorial(await obtenerHistorialResets(c.cedula));
        } catch {
          setHistorialDe(null);
        }
      }
    }
  ];

  const confirmarReset = async () => {
    if (!aResetear) return;
    setGuardando(true);
    try {
      const r = await resetearDispositivo(aResetear.cedula, motivo.trim());
      setColaboradores((lista) =>
        lista.map((c) =>
          c.cedula === r.cedula ? { ...c, idDispositivo: undefined, tieneDispositivo: false, ultimoReset: r.fecha } : c
        )
      );
      setAResetear(null);
      showAlert({
        title: 'Dispositivo liberado',
        message: `<strong>${escaparHtml(r.nombre)}</strong> ya puede marcar desde su nuevo celular. El dispositivo se registrará en su próxima marcación.`,
        type: 'success',
        callBackFunction: false
      });
    } catch {
      // AxiosUtils ya muestra el error (p. ej. si otra persona lo reseteó antes)
    } finally {
      setGuardando(false);
    }
  };

  const motivoValido = motivo.trim().length >= 5;

  return (
    <BasePage title="Dispositivo de marcación" showBreadcrumbs={false}>
      <Alert severity="info" sx={{ mb: 3 }}>
        Cuando un colaborador cambia de celular no puede marcar, porque su marcación está atada al dispositivo anterior.
        Búsquelo por nombre o cédula y use <strong>Resetear</strong>: el próximo celular desde el que marque quedará registrado.
      </Alert>

      <TextField
        fullWidth
        autoFocus
        label="Buscar colaborador"
        placeholder="Nombre, apellido o cédula"
        value={filtro}
        onChange={(e) => setFiltro(e.target.value)}
        helperText={
          filtro.trim().length > 0 && filtro.trim().length < MIN_CARACTERES
            ? `Escriba al menos ${MIN_CARACTERES} caracteres`
            : 'Puede escribir las palabras del nombre en cualquier orden'
        }
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon fontSize="small" />
            </InputAdornment>
          )
        }}
        sx={{ maxWidth: 560, mb: 2 }}
      />

      <Box sx={{ height: 4, mb: 1 }}>{buscando && <LinearProgress />}</Box>

      {buscado && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            {colaboradores.length === 50
              ? 'Se muestran los primeros 50 resultados. Escriba más para afinar la búsqueda.'
              : `${colaboradores.length} resultado(s)`}
          </Typography>
          <CustomDataGridTs
            gridId="gridDispositivoMarcacion"
            rows={colaboradores}
            columns={columnas}
            actions={acciones}
            getRowId={(c: ColaboradorMarcacion) => c.cedula}
            hasFilters={false}
            titleEmptyTable="No se encontraron colaboradores con ese nombre o cédula"
          />
        </>
      )}

      {/* ===== Confirmación de reseteo ===== */}
      <Dialog open={!!aResetear} onClose={() => !guardando && setAResetear(null)} maxWidth="sm" fullWidth>
        <DialogTitle>Resetear dispositivo de marcación</DialogTitle>
        <DialogContent>
          {aResetear && (
            <Stack spacing={2.5}>
              <Box sx={{ p: 2, borderRadius: 2, bgcolor: 'action.hover' }}>
                <Typography sx={{ fontWeight: 700 }}>{aResetear.nombre}</Typography>
                <Typography variant="body2" color="text.secondary">
                  Cédula {aResetear.cedula}
                  {aResetear.agenciaTexto ? ` · Agencia ${aResetear.agenciaTexto}` : ''}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1.5 }}>
                  Dispositivo actual:
                </Typography>
                <Typography sx={{ fontFamily: 'monospace', fontSize: 13, wordBreak: 'break-all' }}>
                  {aResetear.idDispositivo}
                </Typography>
              </Box>

              <Alert severity="warning">
                El dispositivo actual dejará de estar vinculado. El colaborador podrá marcar desde el primer celular que use después de este cambio.
              </Alert>

              <Box>
                <TextField
                  fullWidth
                  required
                  multiline
                  minRows={2}
                  label="Motivo"
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                  inputProps={{ maxLength: 500 }}
                  helperText="Queda registrado en el historial junto con su usuario."
                />
                <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: 'wrap', rowGap: 1 }}>
                  {MOTIVOS_RAPIDOS.map((m) => (
                    <Chip key={m} label={m} size="small" variant="outlined" onClick={() => setMotivo(m)} />
                  ))}
                </Stack>
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="outlined" onClick={() => setAResetear(null)} disabled={guardando}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            startIcon={guardando ? <CircularProgress size={16} color="inherit" /> : <PhonelinkEraseIcon />}
            onClick={confirmarReset}
            disabled={!motivoValido || guardando}
          >
            Resetear dispositivo
          </Button>
        </DialogActions>
      </Dialog>

      {/* ===== Historial ===== */}
      <Dialog open={!!historialDe} onClose={() => setHistorialDe(null)} maxWidth="md" fullWidth>
        <DialogTitle>
          Historial de reseteos
          {historialDe && (
            <Typography component="span" variant="body2" color="text.secondary" sx={{ display: 'block' }}>
              {historialDe.nombre} · {historialDe.cedula}
            </Typography>
          )}
        </DialogTitle>
        <DialogContent>
          {!historial ? (
            <Box sx={{ py: 4, textAlign: 'center' }}>
              <CircularProgress size={28} />
            </Box>
          ) : historial.length === 0 ? (
            <Typography color="text.secondary" sx={{ py: 3, textAlign: 'center' }}>
              Este colaborador no tiene reseteos registrados.
            </Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Fecha</TableCell>
                  <TableCell>Realizado por</TableCell>
                  <TableCell>Motivo</TableCell>
                  <TableCell>Dispositivo anterior</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {historial.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatearFecha(h.fecha)}</TableCell>
                    <TableCell>{h.usuarioNombre || h.usuario}</TableCell>
                    <TableCell>{h.motivo}</TableCell>
                    <TableCell sx={{ fontFamily: 'monospace', fontSize: 12, wordBreak: 'break-all' }}>
                      {h.idDispositivoAnterior}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button variant="outlined" onClick={() => setHistorialDe(null)}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>
    </BasePage>
  );
};

export default DispositivoMarcacionPage;
