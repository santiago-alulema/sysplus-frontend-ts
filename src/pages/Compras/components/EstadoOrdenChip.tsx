import { Chip } from '@mui/material';
import { ETIQUETA_ESTADO } from '../configs/formatos';

const COLOR: Record<string, 'warning' | 'success' | 'error' | 'default' | 'info' | 'secondary'> = {
  PENDIENTE: 'warning',
  APROBADA: 'success',
  RECHAZADA: 'error',
  ANULADA: 'default',
  SOLICITADA_PROVEEDOR: 'info',
  FACTURADA: 'secondary'
};

const EstadoOrdenChip = ({ estado }: { estado: string }) => (
  <Chip size="small" label={ETIQUETA_ESTADO[estado] ?? estado} color={COLOR[estado] ?? 'default'} />
);

export default EstadoOrdenChip;
