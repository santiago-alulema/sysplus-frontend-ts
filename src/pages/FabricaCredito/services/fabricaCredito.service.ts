import axios from 'axios';
import { request } from '@/utils/AxiosUtils';
import { BASE_URL } from '@/utils/EnvUrl';
import { Decrypt_User } from '@/services/Storage_Service';
import type {
  AgenciaErp,
  AnalistaErp,
  ConsultaBuro,
  VendedorErp,
  BandejaItem,
  Cotizacion,
  CotizarRequest,
  FormaPagoErp,
  ProductoErp,
  ConfirmacionDato,
  ConfirmacionFcr,
  ConfirmarReferencia,
  DatosCompra,
  DocumentoFcr,
  EtapaFcr,
  ExpedienteFcr,
  GuardarEtapaFcr,
  GuardarReferencia,
  PerfilEconomico,
  Persona,
  ReferenciaFcr,
  RequerimientoFcr,
  ResumenEtapa,
  SimularCuotaRequest,
  SimularCuotaResponse,
  SolicitudBusqueda,
  SolicitudFcr,
  TablaAmortizacion,
  VerificacionFcr
} from '../models/fabricaCredito.models';

// Las llamadas usan AxiosUtils.request: el interceptor ya muestra el mensaje de error del backend.
const BASE = 'fabrica-credito';
const EXP = `${BASE}/expedientes`;

// ---------- Mesas / listado ----------
export const obtenerEtapas = () => request<EtapaFcr[]>('get', `${BASE}/etapas`);
export const obtenerResumen = () => request<ResumenEtapa[]>('get', `${BASE}/resumen`);
export const obtenerBandeja = (filtros: { etapa?: string; texto?: string; desde?: string; hasta?: string; soloMios?: boolean; adOrgId?: string }) =>
  request<BandejaItem[]>('get', `${BASE}/bandeja`, undefined, {
    soloMios: filtros.soloMios || undefined,
    adOrgId: filtros.adOrgId || undefined,
    etapa: filtros.etapa || undefined,
    texto: filtros.texto || undefined,
    desde: filtros.desde || undefined,
    hasta: filtros.hasta || undefined
  });
export const buscarSolicitudes = (filtro: string) =>
  request<SolicitudBusqueda[]>('get', `${BASE}/solicitudes/buscar`, undefined, { filtro });
export const obtenerSolicitud = (solicitudId: string) => request<SolicitudFcr>('get', `${BASE}/solicitudes/${solicitudId}`);

// ---------- Expediente ----------
export const iniciarExpediente = (solicitudId: string) => request<ExpedienteFcr>('post', EXP, { solicitudId });
export const obtenerExpediente = (id: string) => request<ExpedienteFcr>('get', `${EXP}/${id}`);
export const guardarDatosCompra = (id: string, datos: DatosCompra) =>
  request<ExpedienteFcr>('put', `${EXP}/${id}/datos-compra`, datos);
export const asignarCodeudor = (id: string, solicitudCodeudorId: string | null) =>
  request<ExpedienteFcr>('put', `${EXP}/${id}/codeudor`, { solicitudCodeudorId });
export const guardarInforme = (
  id: string,
  informe: { infoBuro?: string | null; infoFuncionJudicial?: string | null; observaciones?: string | null }
) => request<ExpedienteFcr>('put', `${EXP}/${id}/informe`, informe);
export const obtenerAmortizacion = (id: string) => request<TablaAmortizacion>('get', `${EXP}/${id}/amortizacion`);

// ---------- Movimientos ----------
export const avanzarExpediente = (id: string, comentario?: string) =>
  request<ExpedienteFcr>('post', `${EXP}/${id}/avanzar`, { comentario });
export const devolverExpediente = (id: string, etapaId: number, comentario: string) =>
  request<ExpedienteFcr>('post', `${EXP}/${id}/devolver`, { etapaId, comentario });
export const calificarExpediente = (id: string, resultado: string, observacion?: string) =>
  request<ExpedienteFcr>('post', `${EXP}/${id}/calificar`, { resultado, observacion });
export const anularExpediente = (id: string, comentario: string) =>
  request<ExpedienteFcr>('post', `${EXP}/${id}/anular`, { comentario });

// ---------- Perfil económico ----------
export const obtenerPerfil = (id: string, persona: Persona) =>
  request<PerfilEconomico>('get', `${EXP}/${id}/perfil-economico/${persona}`);
export const guardarPerfil = (id: string, perfil: PerfilEconomico) =>
  request<PerfilEconomico>('put', `${EXP}/${id}/perfil-economico`, perfil);

// ---------- Mesa de confirmación ----------
export const obtenerConfirmacion = (id: string) => request<ConfirmacionFcr>('get', `${EXP}/${id}/confirmacion`);
export const guardarConfirmacionDatos = (
  id: string,
  datos: Pick<ConfirmacionDato, 'id' | 'resultado' | 'valorCorregido' | 'comentario'>[]
) => request<ConfirmacionDato[]>('put', `${EXP}/${id}/confirmacion/datos`, datos);
export const crearReferencia = (id: string, referencia: GuardarReferencia) =>
  request<ReferenciaFcr>('post', `${EXP}/${id}/referencias`, referencia);
export const actualizarReferencia = (id: string, referenciaId: string, referencia: GuardarReferencia) =>
  request<ReferenciaFcr>('put', `${EXP}/${id}/referencias/${referenciaId}`, referencia);
export const eliminarReferencia = (id: string, referenciaId: string) =>
  request<boolean>('delete', `${EXP}/${id}/referencias/${referenciaId}`);
export const confirmarReferencia = (id: string, referenciaId: string, confirmacion: ConfirmarReferencia) =>
  request<ReferenciaFcr>('put', `${EXP}/${id}/referencias/${referenciaId}/confirmar`, confirmacion);

// ---------- Verificación de terreno ----------
export const obtenerVerificacion = (id: string, persona: Persona) =>
  request<VerificacionFcr>('get', `${EXP}/${id}/verificacion/${persona}`);
export const guardarVerificacion = (id: string, verificacion: VerificacionFcr) =>
  request<VerificacionFcr>('put', `${EXP}/${id}/verificacion`, verificacion);

// ---------- Requerimientos / documentos ----------
export const obtenerRequerimientos = (id: string) => request<RequerimientoFcr[]>('get', `${EXP}/${id}/requerimientos`);
export const crearRequerimiento = (id: string, departamento: string, descripcion: string) =>
  request<RequerimientoFcr>('post', `${EXP}/${id}/requerimientos`, { departamento, descripcion });
export const atenderRequerimiento = (id: string, requerimientoId: string, estado: string, respuesta: string) =>
  request<RequerimientoFcr>('put', `${EXP}/${id}/requerimientos/${requerimientoId}`, { estado, respuesta });
export const obtenerDocumentos = (id: string) => request<DocumentoFcr[]>('get', `${EXP}/${id}/documentos`);
export const guardarDocumentos = (
  id: string,
  documentos: Pick<DocumentoFcr, 'requisitoId' | 'persona' | 'entregado' | 'observacion'>[]
) => request<DocumentoFcr[]>('put', `${EXP}/${id}/documentos`, documentos);

// ---------- Configuración de mesas ----------
export const obtenerConfiguracionEtapas = () =>
  request<{ esAdministrador: boolean; etapas: EtapaFcr[] }>('get', `${BASE}/configuracion/etapas`);
export const crearEtapa = (etapa: GuardarEtapaFcr) => request<EtapaFcr>('post', `${BASE}/configuracion/etapas`, etapa);
export const actualizarEtapa = (id: number, etapa: GuardarEtapaFcr) =>
  request<EtapaFcr>('put', `${BASE}/configuracion/etapas/${id}`, etapa);

// ---------- Simulador ----------
export const simularCuota = (parametros: SimularCuotaRequest) =>
  request<SimularCuotaResponse>('post', `${BASE}/simulador/cuota`, parametros);

// ---------- Openbravo: productos, formas de pago, cotizador y analistas ----------
const SIM = `${BASE}/simulador`;
export const buscarProductosErp = (filtro: string) => request<ProductoErp[]>('get', `${SIM}/productos`, undefined, { filtro });
export const obtenerProductoErp = (mProductId: string) => request<ProductoErp>('get', `${SIM}/productos/${mProductId}`);
export const obtenerFormasPago = () => request<FormaPagoErp[]>('get', `${SIM}/formas-pago`);
export const cotizar = (parametros: CotizarRequest) => request<Cotizacion>('post', `${SIM}/cotizar`, parametros);

export const obtenerAnalistas = () => request<AnalistaErp[]>('get', `${BASE}/analistas`);
export const reasignarAnalista = (id: string, adUserId: string) =>
  request<ExpedienteFcr>('put', `${EXP}/${id}/analista`, { adUserId });
export const asignarPendientes = () => request<{ asignados: number }>('post', `${BASE}/asignar-pendientes`);

// ---------- Archivos (blob / multipart con el token de la sesión) ----------
const autorizacion = () => {
  const token = Decrypt_User()?.Token ?? localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/** Abre un archivo protegido (PDF o imagen) en una pestaña nueva. */
export const abrirArchivo = async (url: string) => {
  const ventana = window.open('', '_blank');
  const { data, headers } = await axios.get<Blob>(`${BASE_URL}${url}`, { responseType: 'blob', headers: autorizacion() });
  const blob = new Blob([data], { type: String(headers['content-type'] ?? 'application/octet-stream') });
  const enlace = URL.createObjectURL(blob);
  if (ventana) ventana.location.href = enlace;
  else window.open(enlace, '_blank');
  setTimeout(() => URL.revokeObjectURL(enlace), 60_000);
};

export const subirArchivoDocumento = async (id: string, requisitoId: number, persona: string, archivo: File) => {
  const formData = new FormData();
  formData.append('archivo', archivo, archivo.name);
  const { data } = await axios.post<DocumentoFcr[]>(`${BASE_URL}${EXP}/${id}/documentos/${requisitoId}/${persona}/archivos`, formData, {
    headers: autorizacion()
  });
  return data;
};
export const verArchivoDocumento = (id: string, archivoId: string) => abrirArchivo(`${EXP}/${id}/documentos/archivos/${archivoId}`);
export const eliminarArchivoDocumento = (id: string, archivoId: string) =>
  request<DocumentoFcr[]>('delete', `${EXP}/${id}/documentos/archivos/${archivoId}`);

// ---------- Agencias y vendedores ----------
export const obtenerAgencias = () => request<AgenciaErp[]>('get', `${BASE}/agencias`);
export const obtenerVendedores = (adOrgId: string) => request<VendedorErp[]>('get', `${BASE}/agencias/${adOrgId}/vendedores`);
export const obtenerMiUsuarioErp = () => request<Partial<VendedorErp>>('get', `${BASE}/mi-usuario-erp`);
export const asignarmeVendedor = (id: string) => request<ExpedienteFcr>('put', `${EXP}/${id}/vendedor/asignarme`);

// ---------- Buró (Equifax) ----------
export const obtenerConsultasBuro = (id: string) => request<ConsultaBuro[]>('get', `${EXP}/${id}/buro`);
export const consultarBuro = (id: string, persona: string, forzarNueva = false) =>
  request<ConsultaBuro>('post', `${EXP}/${id}/buro`, { persona, forzarNueva });
export const abrirReporteBuro = (id: string, consultaId: string) => abrirArchivo(`${EXP}/${id}/buro/${consultaId}/reporte`);
