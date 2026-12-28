import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, Tab, Tabs, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import BasePage from '@/componentesCommons/BasePage';
import type { Solicitud } from './models/fabricaCredito.models';
import { obtenerSolicitud } from './services/fabricaCredito.service';
import { fechaHora } from './configs/formatos';
import { SituacionChip } from './components/Comunes';
import DatosSolicitud from './components/DatosSolicitud';
import OpenbravoPanel from './components/OpenbravoPanel';
import EstadoOperacionPanel from './components/EstadoOperacionPanel';

/** Solicitud de crédito: datos del cliente, vínculo y carga a Openbravo, y estado de la operación. */
const SolicitudCreditoPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [solicitud, setSolicitud] = useState<Solicitud | null>(null);
  const [error, setError] = useState(false);

  const cargar = useCallback(async () => {
    try {
      setError(false);
      setSolicitud(await obtenerSolicitud(id));
    } catch {
      setError(true);
    }
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const vinculada = !!solicitud?.sscfCreditOperationId;
  const tab = params.get('tab') ?? (vinculada ? 'openbravo' : 'solicitud');
  const cambiarTab = (v: string) => {
    const nuevos = new URLSearchParams(params);
    nuevos.set('tab', v);
    setParams(nuevos, { replace: true });
  };

  return (
    <BasePage title="Solicitud de crédito">
      <Button startIcon={<ArrowBackIcon />} onClick={() => navigate('/fabrica-credito')} sx={{ mb: 1 }}>Solicitudes</Button>
      {error && <Alert severity="error">No se pudo cargar la solicitud.</Alert>}
      {!solicitud && !error && <CircularProgress />}
      {solicitud && (
        <>
          <Stack direction="row" spacing={2} alignItems="center" mb={1} flexWrap="wrap">
            <Typography variant="h6">{solicitud.numeroSolicitud} · {solicitud.nombresApellidos}</Typography>
            <SituacionChip valor={solicitud.situacion} />
            <Typography variant="body2" color="text.secondary">
              {solicitud.cedula} · {solicitud.agencia ?? 'Sin agencia'} · recibida {fechaHora(solicitud.fechaSolicitud)}
              {solicitud.productoCodigo && ` · ${solicitud.productoCodigo}${solicitud.productoAnio ? ` (${solicitud.productoAnio})` : ''}`}
              {solicitud.plazoMeses && ` · ${solicitud.plazoMeses} meses`}
            </Typography>
          </Stack>

          <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => cambiarTab(v)}>
              <Tab value="solicitud" label="Solicitud" />
              <Tab value="openbravo" label={vinculada ? 'Carga a Openbravo' : 'Vincular operación'} />
              <Tab value="estado" label="Estado de la operación" disabled={!vinculada} />
            </Tabs>
          </Box>

          {tab === 'solicitud' && <DatosSolicitud s={solicitud} />}
          {tab === 'openbravo' && <OpenbravoPanel solicitud={solicitud} onCambio={setSolicitud} />}
          {tab === 'estado' && vinculada && <EstadoOperacionPanel solicitudId={solicitud.id} />}
        </>
      )}
    </BasePage>
  );
};

export default SolicitudCreditoPage;
