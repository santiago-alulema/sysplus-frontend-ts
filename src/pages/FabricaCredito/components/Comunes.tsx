import type { ReactNode } from 'react';
import { Box, Chip, Paper, Typography } from '@mui/material';

export const Campo = ({ etiqueta: titulo, valor }: { etiqueta: string; valor?: ReactNode }) => (
  <Box mb={1.25}>
    <Typography variant="caption" color="text.secondary" display="block">
      {titulo}
    </Typography>
    <Typography variant="body2" sx={{ wordBreak: 'break-word' }}>
      {valor === undefined || valor === null || valor === '' ? '—' : valor}
    </Typography>
  </Box>
);

export const Seccion = ({ titulo, children, accion }: { titulo: string; children: ReactNode; accion?: ReactNode }) => (
  <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5} gap={1} flexWrap="wrap">
      <Typography variant="subtitle1" fontWeight={600}>
        {titulo}
      </Typography>
      {accion}
    </Box>
    {children}
  </Paper>
);

const SITUACION: Record<string, { texto: string; color: 'warning' | 'info' | 'success' }> = {
  PENDIENTE: { texto: 'Por atender', color: 'warning' },
  VINCULADA: { texto: 'Con operación', color: 'info' },
  CARGADA: { texto: 'Cargada a Openbravo', color: 'success' }
};

export const SituacionChip = ({ valor, soloPunto }: { valor: string; soloPunto?: boolean }) => {
  const s = SITUACION[valor];
  if (!s) return null;
  return soloPunto ? (
    <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: `${s.color}.main`, display: 'inline-block' }} />
  ) : (
    <Chip size="small" label={s.texto} color={s.color} />
  );
};
