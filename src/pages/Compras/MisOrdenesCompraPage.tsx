import { useEffect, useMemo, useState } from 'react';
import { Button, Stack } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useNavigate } from 'react-router-dom';
import BasePage from '@/componentesCommons/BasePage';
import CustomDataGridTs from '@/componentesCommons/DataGridCommon/CustomDataGridTs';
import CustomModalTs from '@/componentesCommons/CustomModalTs';
import type { IActionConfig } from '@/componentesCommons/DataGridCommon/IActionConfig';
import type { OrdenCompraListado } from './models/compras.models';
import { obtenerMisSolicitudes } from './services/compras.service';
import { columnasOrdenCompra } from './configs/columnasOrdenCompra';
import DetalleOrdenCompra from './components/DetalleOrdenCompra';

const MisOrdenesCompraPage = () => {
  const navigate = useNavigate();
  const [ordenes, setOrdenes] = useState<OrdenCompraListado[]>([]);
  const [ordenSeleccionada, setOrdenSeleccionada] = useState<string | null>(null);

  const cargar = () =>
    obtenerMisSolicitudes().then(setOrdenes).catch(() => {
      // El interceptor de AxiosUtils ya muestra el error.
    });

  useEffect(() => {
    cargar();
  }, []);

  const columnas = useMemo(() => columnasOrdenCompra('solicitante', true), []);

  const acciones: IActionConfig<OrdenCompraListado>[] = [
    {
      tooltip: 'Ver detalle',
      icon: <VisibilityIcon />,
      sizeIcon: 'small',
      typeInput: 'icon',
      onClick: (row) => setOrdenSeleccionada(row.id)
    }
  ];

  return (
    <BasePage title="Mis órdenes de compra">
      <Stack direction="row" justifyContent="flex-end" mb={2}>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/compras-nueva-orden')}>
          Nueva orden
        </Button>
      </Stack>

      <CustomDataGridTs
        gridId="gridMisOrdenesCompra"
        rows={ordenes}
        columns={columnas}
        actions={acciones}
        getRowId={(row: OrdenCompraListado) => row.id}
        searchLabel="Buscar"
        titleEmptyTable="Aún no ha creado órdenes de compra"
      />

      <CustomModalTs
        open={!!ordenSeleccionada}
        handleClose={() => setOrdenSeleccionada(null)}
        width="90%"
        height="95vh"
      >
        {ordenSeleccionada && <DetalleOrdenCompra ordenId={ordenSeleccionada} onCambio={cargar} />}
      </CustomModalTs>
    </BasePage>
  );
};

export default MisOrdenesCompraPage;
