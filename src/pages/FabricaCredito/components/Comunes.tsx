import type { ReactNode } from 'react';
import { Box, Chip, Paper, Typography } from '@mui/material';
import { COLOR_RESULTADO, etiqueta } from '../configs/formatos';

type ColorChip = 'default' | 'primary' | 'secondary' | 'info' | 'success' | 'warning' | 'error';

export const EtapaChip = ({ nombre, color }: { nombre: string; color?: string | null }) => (
  <Chip size="small" label={nombre} color={(color as ColorChip) ?? 'default'} />
);

export const ResultadoChip = ({ valor, texto }: { valor: string; texto?: string }) => (
  <Chip
    size="small"
    variant={valor === 'PENDIENTE' ? 'outlined' : 'filled'}
    label={texto ?? etiqueta(valor)}
    color={COLOR_RESULTADO[valor] ?? 'default'}
  />
);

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
