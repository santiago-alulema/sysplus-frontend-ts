import { useEffect, useState } from 'react';
import { Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { showAlert } from '@/utils/modalAlerts';
import { mensajeError } from '../services/compras.service';

interface Props {
  /** Clave que identifica el documento; al cambiar se vuelve a cargar. */
  clave: string;
  cargar: () => Promise<Blob>;
  titulo?: string;
  alto?: string;
}

/** Descarga un PDF protegido (con token) y lo muestra en un iframe. */
const VisorPdf = ({ clave, cargar, titulo, alto = '70vh' }: Props) => {
  const [url, setUrl] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    let creada: string | null = null;
    let cancelado = false;
    setUrl(null);
    setCargando(true);
    cargar()
      .then((blob) => {
        if (cancelado) return;
        creada = URL.createObjectURL(blob);
        setUrl(creada);
      })
      .catch((error) => {
        if (!cancelado) showAlert({ title: 'PDF', message: mensajeError(error), type: 'error' });
      })
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
      if (creada) URL.revokeObjectURL(creada);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1} minHeight={30}>
        <Typography variant="body2" color="text.secondary" noWrap>
          {titulo}
        </Typography>
        {url && (
          <Button size="small" startIcon={<OpenInNewIcon />} href={url} target="_blank">
            Abrir en pestaña
          </Button>
        )}
      </Stack>
      <Box
        sx={{
          height: alto,
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}
      >
        {cargando && <CircularProgress />}
        {!cargando && url && (
          <iframe title={titulo ?? 'PDF'} src={url} style={{ width: '100%', height: '100%', border: 0 }} />
        )}
        {!cargando && !url && <Typography color="text.secondary">No se pudo cargar el documento</Typography>}
      </Box>
    </Box>
  );
};

export default VisorPdf;
