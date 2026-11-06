import { useRef } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import { showAlert } from '@/utils/modalAlerts';
import { formatearTamanio } from '../configs/formatos';

export const TAMANIO_MAXIMO_MB = 10;

interface Props {
  archivo: File | null;
  onChange: (archivo: File) => void;
  error?: string;
  texto?: string;
}

/** Zona para arrastrar o elegir un PDF (valida tipo y tamaño). */
const SelectorPdf = ({ archivo, onChange, error, texto = 'Arrastre el PDF aquí o haga clic para seleccionarlo' }: Props) => {
  const input = useRef<HTMLInputElement>(null);

  const seleccionar = (lista: FileList | null) => {
    const file = lista?.[0];
    if (!file) return;
    const esPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!esPdf) {
      showAlert({ title: 'Archivo no válido', message: 'Solo se permiten archivos PDF.', type: 'warning' });
      return;
    }
    if (file.size > TAMANIO_MAXIMO_MB * 1024 * 1024) {
      showAlert({ title: 'Archivo muy grande', message: `El PDF no debe superar ${TAMANIO_MAXIMO_MB} MB.`, type: 'warning' });
      return;
    }
    onChange(file);
  };

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/pdf,.pdf"
        hidden
        onChange={(e) => {
          seleccionar(e.target.files);
          e.target.value = '';
        }}
      />
      <Box
        onClick={() => input.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          seleccionar(e.dataTransfer.files);
        }}
        sx={{
          border: '2px dashed',
          borderColor: error ? 'error.main' : 'divider',
          borderRadius: 2,
          p: 2.5,
          textAlign: 'center',
          cursor: 'pointer',
          '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' }
        }}
      >
        {archivo ? (
          <Stack direction="row" spacing={1} justifyContent="center" alignItems="center">
            <PictureAsPdfIcon color="error" />
            <Typography>
              {archivo.name} · {formatearTamanio(archivo.size)}
            </Typography>
            <Typography variant="caption" color="primary">
              (clic para cambiar)
            </Typography>
          </Stack>
        ) : (
          <Stack alignItems="center" spacing={1}>
            <UploadFileIcon color="action" fontSize="large" />
            <Typography>{texto}</Typography>
            <Typography variant="caption" color="text.secondary">
              Máximo {TAMANIO_MAXIMO_MB} MB
            </Typography>
          </Stack>
        )}
      </Box>
      {error && (
        <Typography variant="caption" color="error">
          {error}
        </Typography>
      )}
    </>
  );
};

export default SelectorPdf;
