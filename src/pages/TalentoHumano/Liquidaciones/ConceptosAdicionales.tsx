import { useMemo, useRef, useState } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import TuneIcon from '@mui/icons-material/Tune';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import type { ConceptoLiquidacion, ConceptoLiquidacionValor } from './liquidaciones.models';

const money = (v: number) => v.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const COLOR = { INGRESO: 'success', EGRESO: 'error' } as const;

interface Props {
  catalogo: ConceptoLiquidacion[];
  conceptos: ConceptoLiquidacionValor[];
  onChange: (conceptos: ConceptoLiquidacionValor[]) => void;
  onParametrizar: () => void;
}

/**
 * Detalle de bonos, ingresos y descuentos adicionales de la liquidación.
 * Cada cambio actualiza la entrada y la página recalcula automáticamente.
 */
const ConceptosAdicionales = ({ catalogo, conceptos, onChange, onParametrizar }: Props) => {
  const [seleccion, setSeleccion] = useState<ConceptoLiquidacion | null>(null);
  const [valor, setValor] = useState('');
  const [detalle, setDetalle] = useState('');
  const valorRef = useRef<HTMLInputElement>(null);

  const opciones = useMemo(
    () => [...catalogo.filter((c) => c.activo)].sort((a, b) => (a.tipo === b.tipo ? a.orden - b.orden : a.tipo === 'INGRESO' ? -1 : 1)),
    [catalogo]
  );
  const sugeridos = opciones.slice(0, 8);

  const totalIngreso = conceptos.filter((c) => c.tipo === 'INGRESO').reduce((s, c) => s + (c.valor || 0), 0);
  const totalEgreso = conceptos.filter((c) => c.tipo === 'EGRESO').reduce((s, c) => s + (c.valor || 0), 0);
  const monto = parseFloat(valor);
  const puedeAgregar = !!seleccion && monto > 0;

  const elegir = (c: ConceptoLiquidacion | null) => {
    setSeleccion(c);
    if (c && c.valorSugerido > 0) setValor(String(c.valorSugerido));
    setTimeout(() => valorRef.current?.focus(), 50);
  };

  const agregar = () => {
    if (!seleccion || !(monto > 0)) return;
    onChange([
      ...conceptos,
      { conceptoId: seleccion.id, nombre: seleccion.nombre, tipo: seleccion.tipo, valor: Math.round(monto * 100) / 100, detalle: detalle.trim() || undefined, aportable: seleccion.tipo === 'INGRESO' && seleccion.aportable }
    ]);
    setSeleccion(null);
    setValor('');
    setDetalle('');
  };

  const editar = (i: number, cambio: Partial<ConceptoLiquidacionValor>) =>
    onChange(conceptos.map((c, j) => (j === i ? { ...c, ...cambio } : c)));

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Box>
          <Typography sx={{ fontWeight: 700 }}>Bonos, ingresos y descuentos adicionales</Typography>
          <Typography variant="caption" color="text.secondary">
            Los conceptos en verde suman a la liquidación y los rojos restan. El total se recalcula al instante.
          </Typography>
        </Box>
        <Button size="small" startIcon={<TuneIcon />} onClick={onParametrizar}>
          Parametrizar
        </Button>
      </Stack>

      {/* Barra para agregar */}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mb: 1 }}>
        <Autocomplete
          size="small"
          sx={{ flex: 2 }}
          options={opciones}
          value={seleccion}
          onChange={(_, v) => elegir(v)}
          groupBy={(o) => (o.tipo === 'INGRESO' ? 'Suman a la liquidación' : 'Restan de la liquidación')}
          getOptionLabel={(o) => o.nombre}
          isOptionEqualToValue={(a, b) => a.id === b.id}
          renderOption={(props, o) => (
            <li {...props} key={o.id}>
              {o.tipo === 'INGRESO' ? <TrendingUpIcon fontSize="small" color="success" sx={{ mr: 1 }} /> : <TrendingDownIcon fontSize="small" color="error" sx={{ mr: 1 }} />}
              <Box sx={{ flex: 1 }}>
                {o.nombre}
                {o.descripcion && <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{o.descripcion}</Typography>}
              </Box>
              {o.aportable && <Chip size="small" color="info" label="Aportable" sx={{ height: 18, fontSize: 10.5, mr: 1 }} />}
              {o.valorSugerido > 0 && <Typography variant="caption" color="text.secondary">$ {money(o.valorSugerido)}</Typography>}
            </li>
          )}
          renderInput={(p) => <TextField {...p} label="Concepto" placeholder="Buscar bono o descuento…" />}
          noOptionsText="No hay conceptos. Use «Parametrizar» para crearlos."
        />
        <TextField
          size="small"
          type="number"
          label="Valor"
          inputRef={valorRef}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && agregar()}
          InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
          inputProps={{ min: 0, step: '0.01' }}
          sx={{ flex: 1 }}
        />
        <TextField
          size="small"
          label="Detalle (opcional)"
          value={detalle}
          onChange={(e) => setDetalle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && agregar()}
          inputProps={{ maxLength: 200 }}
          sx={{ flex: 1.5 }}
        />
        <Button
          variant="contained"
          color={seleccion ? COLOR[seleccion.tipo] : 'primary'}
          startIcon={<AddIcon />}
          disabled={!puedeAgregar}
          onClick={agregar}
        >
          Agregar
        </Button>
      </Stack>

      {/* Accesos rápidos */}
      {conceptos.length === 0 && sugeridos.length > 0 && (
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1, mt: 1.5 }}>
          {sugeridos.map((c) => (
            <Chip
              key={c.id}
              size="small"
              variant="outlined"
              color={COLOR[c.tipo]}
              icon={c.tipo === 'INGRESO' ? <TrendingUpIcon /> : <TrendingDownIcon />}
              label={c.nombre}
              onClick={() => elegir(c)}
            />
          ))}
        </Stack>
      )}

      {/* Detalle agregado */}
      {conceptos.length > 0 && (
        <Stack spacing={1} sx={{ mt: 1.5 }}>
          {conceptos.map((c, i) => {
            const color = COLOR[c.tipo];
            return (
              <Stack
                key={i}
                direction="row"
                spacing={1.5}
                alignItems="center"
                sx={(t) => ({
                  px: 1.5,
                  py: 0.75,
                  borderRadius: 2,
                  borderLeft: 4,
                  borderColor: `${color}.main`,
                  bgcolor: alpha(t.palette[color].main, 0.06)
                })}
              >
                {c.tipo === 'INGRESO' ? <TrendingUpIcon color="success" /> : <TrendingDownIcon color="error" />}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>{c.nombre}</Typography>
                    {c.tipo === 'INGRESO' && (
                      <Tooltip title={c.aportable ? 'Aportable: paga IESS y suma ÷12 al 13°. Clic para quitar.' : 'No aportable. Clic para marcar como aportable.'}>
                        <Chip size="small" clickable color={c.aportable ? 'info' : 'default'} variant={c.aportable ? 'filled' : 'outlined'}
                          label={c.aportable ? 'Aportable IESS' : 'No aportable'} onClick={() => editar(i, { aportable: !c.aportable })}
                          sx={{ height: 20, fontSize: 11 }} />
                      </Tooltip>
                    )}
                  </Stack>
                  <TextField
                    variant="standard"
                    placeholder="Agregar detalle…"
                    value={c.detalle ?? ''}
                    onChange={(e) => editar(i, { detalle: e.target.value })}
                    InputProps={{ disableUnderline: true, sx: { fontSize: 12, color: 'text.secondary' } }}
                    fullWidth
                  />
                </Box>
                <TextField
                  size="small"
                  type="number"
                  value={c.valor}
                  onChange={(e) => editar(i, { valor: Math.max(0, parseFloat(e.target.value) || 0) })}
                  InputProps={{
                    startAdornment: <InputAdornment position="start">{c.tipo === 'INGRESO' ? '+ $' : '− $'}</InputAdornment>,
                    sx: { fontWeight: 700, color: `${color}.main` }
                  }}
                  inputProps={{ min: 0, step: '0.01', style: { textAlign: 'right' } }}
                  sx={{ width: 150 }}
                />
                <Tooltip title="Quitar">
                  <IconButton size="small" onClick={() => onChange(conceptos.filter((_, j) => j !== i))}>
                    <DeleteOutlineIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            );
          })}

          <Stack direction="row" spacing={1} justifyContent="flex-end" sx={{ pt: 0.5 }}>
            <Chip size="small" color="success" variant="outlined" label={`Suman $ ${money(totalIngreso)}`} />
            <Chip size="small" color="error" variant="outlined" label={`Restan $ ${money(totalEgreso)}`} />
            <Chip size="small" color={totalIngreso - totalEgreso >= 0 ? 'success' : 'error'} label={`Neto $ ${money(totalIngreso - totalEgreso)}`} />
          </Stack>
        </Stack>
      )}
    </Paper>
  );
};

export default ConceptosAdicionales;
