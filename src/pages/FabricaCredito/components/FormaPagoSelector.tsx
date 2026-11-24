import { useEffect, useMemo } from 'react';
import { MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import type { CondicionPago, FormaPagoErp, ProductoErp } from '../models/fabricaCredito.models';

interface Props {
  formas: FormaPagoErp[];
  condicion: CondicionPago;
  onCondicion?: (c: CondicionPago) => void;
  formaId: string;
  onForma: (forma: FormaPagoErp | null) => void;
  producto?: ProductoErp | null;
  /** Oculta Efectivo y TCR (la fábrica solo procesa crédito). */
  soloCredito?: boolean;
  disabled?: boolean;
}

const TEXTO: Record<CondicionPago, string> = { EFECTIVO: 'Efectivo', CREDITO: 'Crédito', TCR: 'Tarjeta (TCR)' };

/** Condición de pago (Efectivo / Crédito / TCR) y forma de pago (c_paymentterm de Openbravo). */
const FormaPagoSelector = ({ formas, condicion, onCondicion, formaId, onForma, producto, soloCredito, disabled }: Props) => {
  const disponibles = useMemo(
    () =>
      formas.filter(
        (f) =>
          f.condicion === condicion &&
          (f.condicion !== 'CREDITO' ||
            !producto ||
            ((f.meses ?? 0) >= (producto.plazoMinimo ?? 0) && (f.meses ?? 0) <= (producto.plazoMaximo ?? 999)))
      ),
    [formas, condicion, producto]
  );

  // Si la forma elegida ya no aplica (cambió la condición o el producto), se limpia.
  useEffect(() => {
    if (formas.length && formaId && !disponibles.some((f) => f.cPaymenttermId === formaId)) onForma(null);
  }, [disponibles, formaId, formas.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
      {!soloCredito && (
        <ToggleButtonGroup exclusive size="small" value={condicion} disabled={disabled}
          onChange={(_, v) => v && onCondicion?.(v)}>
          {(Object.keys(TEXTO) as CondicionPago[]).map((c) => (
            <ToggleButton key={c} value={c}>{TEXTO[c]}</ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}
      <TextField select size="small" sx={{ minWidth: 240 }} label="Forma de pago" value={formaId} disabled={disabled}
        onChange={(e) => onForma(disponibles.find((f) => f.cPaymenttermId === e.target.value) ?? null)}>
        {disponibles.length === 0 && <MenuItem value="" disabled>Sin formas de pago</MenuItem>}
        {disponibles.map((f) => (
          <MenuItem key={f.cPaymenttermId} value={f.cPaymenttermId}>{f.nombre}</MenuItem>
        ))}
      </TextField>
    </Stack>
  );
};

export default FormaPagoSelector;
