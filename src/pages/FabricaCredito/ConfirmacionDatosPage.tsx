import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack } from '@mui/material';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import { useNavigate, useParams } from 'react-router-dom';
import BasePage from '@/componentesCommons/BasePage';
import type { ExpedienteFcr } from './models/fabricaCredito.models';
import { obtenerExpediente } from './services/fabricaCredito.service';
import AccionesExpediente from './components/AccionesExpediente';
import CabeceraExpediente from './components/CabeceraExpediente';
import ConfirmacionDatosPanel from './components/ConfirmacionDatosPanel';
import RequerimientosPanel from './components/RequerimientosPanel';

/**
 * Mesa de confirmación de datos (hoja "4. CF DATOS"): confirmación telefónica de lo declarado
 * por el cliente en su solicitud y de sus referencias personales, comerciales, bancarias y laborales.
 */
const ConfirmacionDatosPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [expediente, setExpediente] = useState<ExpedienteFcr | null>(null);
  const [error, setError] = useState(false);

  const cargar = useCallback(() => {
    obtenerExpediente(id)
      .then(setExpediente)
      .catch(() => setError(true));
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <BasePage title="Mesa de confirmación de datos">
      {error && <Alert severity="error">No se pudo cargar el expediente.</Alert>}
      {!expediente && !error && (
        <Box display="flex" justifyContent="center" p={6}>
          <CircularProgress />
        </Box>
      )}
      {expediente && (
        <>
          <CabeceraExpediente expediente={expediente} onCambio={setExpediente} />
          {expediente.etapa.pantalla !== 'CONFIRMACION_DATOS' && !expediente.etapa.esFinal && (
            <Alert severity="info" sx={{ mb: 2 }}>
              El expediente está en la mesa “{expediente.etapa.nombre}”. Puede registrar confirmaciones, pero el avance se gestiona desde esa mesa.
            </Alert>
          )}
          <Stack direction="row" justifyContent="flex-start" mb={1}>
            <Button size="small" startIcon={<FolderOpenIcon />} onClick={() => navigate(`/fabrica-credito/expediente/${expediente.id}?tab=solicitud`)}>
              Ver expediente completo
            </Button>
          </Stack>
          <AccionesExpediente
            expediente={expediente}
            onCambio={(e) => {
              setExpediente(e);
              if (e.etapa.pantalla !== 'CONFIRMACION_DATOS') navigate('/fabrica-credito?etapa=CONFIRMACION_DATOS');
            }}
          />
          <ConfirmacionDatosPanel expedienteId={expediente.id} onCambio={cargar} />
          <RequerimientosPanel expedienteId={expediente.id} editable={expediente.acciones.puedeEditarCredito}
            cerrado={expediente.etapa.esFinal} onCambio={cargar} />
        </>
      )}
    </BasePage>
  );
};

export default ConfirmacionDatosPage;
