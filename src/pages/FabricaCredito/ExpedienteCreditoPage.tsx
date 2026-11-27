import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, Tab, Tabs } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import BasePage from '@/componentesCommons/BasePage';
import type { ExpedienteFcr, TablaAmortizacion } from './models/fabricaCredito.models';
import { obtenerAmortizacion, obtenerExpediente } from './services/fabricaCredito.service';
import AccionesExpediente from './components/AccionesExpediente';
import AnalisisPanel from './components/AnalisisPanel';
import BuroPanel from './components/BuroPanel';
import CabeceraExpediente from './components/CabeceraExpediente';
import CodeudorPanel from './components/CodeudorPanel';
import ConfirmacionDatosPanel from './components/ConfirmacionDatosPanel';
import DatosCompraPanel from './components/DatosCompraPanel';
import DocumentosPanel from './components/DocumentosPanel';
import HistorialPanel from './components/HistorialPanel';
import PerfilEconomicoPanel from './components/PerfilEconomicoPanel';
import RequerimientosPanel from './components/RequerimientosPanel';
import SolicitudResumen from './components/SolicitudResumen';
import TablaAmortizacionView from './components/TablaAmortizacionView';
import VerificacionTerrenoPanel from './components/VerificacionTerrenoPanel';
import { TAB_POR_PANTALLA } from './configs/formatos';

const TABS = [
  { valor: 'solicitud', texto: 'Solicitud (deudor)' },
  { valor: 'codeudor', texto: 'Codeudor' },
  { valor: 'compra', texto: 'Datos de compra (ventas)' },
  { valor: 'perfil', texto: 'Perfil económico' },
  { valor: 'confirmacion', texto: 'Confirmación de datos' },
  { valor: 'verificacion', texto: 'Verificación de terreno' },
  { valor: 'documentos', texto: 'Documentos y requerimientos' },
  { valor: 'buro', texto: 'Buró (Equifax)' },
  { valor: 'analisis', texto: 'Informe y calificación' },
  { valor: 'amortizacion', texto: 'Tabla de amortización' },
  { valor: 'historial', texto: 'Historial' }
];

/** Expediente de la fábrica de crédito: todo lo que antes estaba en las hojas del Excel. */
const TABS_VENTAS = ['codeudor', 'compra', 'perfil'];
const TABS_CREDITO = ['confirmacion', 'verificacion', 'buro', 'analisis'];

const ExpedienteCreditoPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [expediente, setExpediente] = useState<ExpedienteFcr | null>(null);
  const [error, setError] = useState(false);
  const [amortizacion, setAmortizacion] = useState<TablaAmortizacion | null>(null);

  const cargar = useCallback(() => {
    obtenerExpediente(id)
      .then((e) => {
        setExpediente(e);
        setError(false);
      })
      .catch(() => setError(true));
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  const tab = params.get('tab') ?? (expediente ? TAB_POR_PANTALLA[expediente.etapa.pantalla] ?? 'solicitud' : 'solicitud');

  useEffect(() => {
    setAmortizacion(null);
    if (tab === 'amortizacion' && expediente?.datosCompra.valorCuota != null) {
      obtenerAmortizacion(expediente.id).then(setAmortizacion).catch(() => {
    // Manejo del error
  });
    }
  }, [tab, expediente]);

  if (error) {
    return (
      <BasePage title="Expediente de crédito">
        <Alert severity="error">No se pudo cargar el expediente.</Alert>
      </BasePage>
    );
  }
  if (!expediente) {
    return (
      <BasePage title="Expediente de crédito">
        <Box display="flex" justifyContent="center" p={6}>
          <CircularProgress />
        </Box>
      </BasePage>
    );
  }

  const { puedeTrabajar, puedeEditarVentas: editaVentas, puedeEditarCredito: editaCredito } = expediente.acciones;
  const avisoArea =
    !puedeTrabajar || expediente.etapa.esFinal
      ? null
      : TABS_VENTAS.includes(tab) && !editaVentas
        ? 'Solo lectura: esta sección la modifica ventas. Si hay que corregirla, devuelva el expediente a la mesa de ventas.'
        : TABS_CREDITO.includes(tab) && !editaCredito
          ? 'Solo lectura: esta sección la trabaja el área de crédito cuando el expediente sale de la mesa de ventas.'
          : null;
  const cambiarTab = (valor: string) => {
    const nuevos = new URLSearchParams(params);
    nuevos.set('tab', valor);
    setParams(nuevos, { replace: true });
  };

  return (
    <BasePage title="Expediente de crédito">
      <CabeceraExpediente expediente={expediente} onCambio={setExpediente} />
      <AccionesExpediente expediente={expediente} onCambio={setExpediente} />

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
        <Tabs value={tab} onChange={(_, v) => cambiarTab(v)} variant="scrollable" scrollButtons="auto">
          {TABS.map((t) => (
            <Tab key={t.valor} value={t.valor} label={t.texto} />
          ))}
        </Tabs>
      </Box>

      {avisoArea && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {avisoArea}
        </Alert>
      )}
      {tab === 'solicitud' && <SolicitudResumen solicitud={expediente.deudor} titulo="Solicitud del deudor" />}
      {tab === 'codeudor' && <CodeudorPanel expediente={expediente} editable={editaVentas} onGuardado={setExpediente} />}
      {tab === 'compra' && <DatosCompraPanel expediente={expediente} editable={editaVentas} onGuardado={setExpediente} />}
      {tab === 'perfil' && <PerfilEconomicoPanel expediente={expediente} editable={editaVentas} />}
      {tab === 'confirmacion' && (
        <>
          <Stack direction="row" justifyContent="flex-end" mb={1}>
            <Button size="small" endIcon={<OpenInNewIcon />} onClick={() => navigate(`/fabrica-credito/confirmacion/${expediente.id}`)}>
              Abrir mesa de confirmación
            </Button>
          </Stack>
          <ConfirmacionDatosPanel expedienteId={expediente.id} onCambio={cargar} />
        </>
      )}
      {tab === 'verificacion' && <VerificacionTerrenoPanel expediente={expediente} editable={editaCredito} onCambio={cargar} />}
      {tab === 'documentos' && (
        <>
          <RequerimientosPanel expedienteId={expediente.id} editable={editaCredito} cerrado={expediente.etapa.esFinal} onCambio={cargar} />
          <DocumentosPanel expedienteId={expediente.id} editable={puedeTrabajar} codeudorId={expediente.codeudor?.id} onCambio={cargar} />
        </>
      )}
      {tab === 'buro' && <BuroPanel expediente={expediente} onCambio={cargar} />}
      {tab === 'analisis' && <AnalisisPanel expediente={expediente} editable={editaCredito} onGuardado={setExpediente} />}
      {tab === 'amortizacion' &&
        (expediente.datosCompra.valorCuota == null ? (
          <Alert severity="info">Registre los datos de compra para generar la tabla de amortización.</Alert>
        ) : amortizacion ? (
          <TablaAmortizacionView tabla={amortizacion} />
        ) : (
          <CircularProgress />
        ))}
      {tab === 'historial' && <HistorialPanel historial={expediente.historial} />}
    </BasePage>
  );
};

export default ExpedienteCreditoPage;
