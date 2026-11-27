import { useEffect, useState } from 'react';
import type { FormaPagoErp } from './models/fabricaCredito.models';
import { obtenerFormasPago } from './services/fabricaCredito.service';

/** Formas de pago de Openbravo (c_paymentterm), cargadas una vez por pantalla. */
export const useFormasPago = () => {
  const [formas, setFormas] = useState<FormaPagoErp[]>([]);
  useEffect(() => {
    obtenerFormasPago().then(setFormas).catch(() => {
    // Manejo del error
  });
  }, []);
  return formas;
};
