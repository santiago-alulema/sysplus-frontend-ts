import { useEffect, useState } from 'react';
import { Autocomplete, CircularProgress, TextField } from '@mui/material';
import type { ProductoErp } from '../models/fabricaCredito.models';
import { buscarProductosErp } from '../services/fabricaCredito.service';
import { moneda } from '../configs/formatos';

interface Props {
  value: ProductoErp | null;
  onChange: (producto: ProductoErp | null) => void;
  disabled?: boolean;
}

/** Busca productos en Openbravo (precio MASTER LIST + factor de riesgo de cotización). */
const ProductoErpAutocomplete = ({ value, onChange, disabled }: Props) => {
  const [texto, setTexto] = useState('');
  const [opciones, setOpciones] = useState<ProductoErp[]>([]);
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    if (texto.trim().length < 2 || (value && texto === etiqueta(value))) return;
    let vigente = true;
    const t = setTimeout(() => {
      setBuscando(true);
      buscarProductosErp(texto.trim())
        .then((lista) => vigente && setOpciones(lista))
        .catch(() => vigente && setOpciones([]))
        .finally(() => vigente && setBuscando(false));
    }, 350);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [texto, value]);

  return (
    <Autocomplete
      fullWidth
      disabled={disabled}
      options={value && !opciones.some((o) => o.mProductId === value.mProductId) ? [value, ...opciones] : opciones}
      value={value}
      onChange={(_, v) => onChange(v)}
      inputValue={texto}
      onInputChange={(_, v) => setTexto(v)}
      filterOptions={(x) => x}
      getOptionLabel={etiqueta}
      isOptionEqualToValue={(a, b) => a.mProductId === b.mProductId}
      getOptionDisabled={(o) => !o.tieneRiesgo}
      loading={buscando}
      noOptionsText={texto.trim().length < 2 ? 'Escriba código, modelo o categoría' : 'Sin resultados'}
      renderOption={(props, o) => (
        <li {...props} key={o.mProductId}>
          {o.codigo} · {o.nombre} · {moneda(o.precio)}
          {o.tieneRiesgo ? ` · factor ${o.riesgo}%` : ' · sin factor de riesgo'}
        </li>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          size="small"
          label="Producto (Openbravo · MASTER LIST)"
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {buscando && <CircularProgress size={18} />}
                {params.InputProps.endAdornment}
              </>
            )
          }}
        />
      )}
    />
  );
};

const etiqueta = (p: ProductoErp) => `${p.codigo} · ${p.nombre}`;

export default ProductoErpAutocomplete;
