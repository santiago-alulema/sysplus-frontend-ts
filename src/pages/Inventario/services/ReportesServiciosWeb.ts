import { ReportesEndPoint } from "@/pages/Inventario/services/ReportesEndPoint";
import { request } from "@/utils/AxiosUtils";

export const descargarReportesPorUsuariosServicioWeb = (empresId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_POR_USUARIOS}/${empresId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true

    );


export const descargarReporteDiarioServicioWeb = (empresId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_DIARIOS}/${empresId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true

    );


export const descargarReporteDiarioExcelServicioWeb = (empresId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_DIARIOS_EXCEL}/${empresId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true

    );

export const descargarReporteFinalPdfServicioWeb = (empresId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_FINAL_PDF}/${empresId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true

    );

export const descargarReporteFinalExcelServicioWeb = (empresId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_FINAL_EXCEL}/${empresId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );


export const descargarReporteParaReconteoServicioWeb = (tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_PARA_SUBIR_RECONTEO}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );

export const descargarActaInvetarioServicioWeb = (tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_ACTA_FIRMAS}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );



export const descargarFinalConsolidadoExcelServicioWeb = (empresaId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_FINAL_CONSOLIDADO_EXCEL}/${empresaId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );









    ////// AL CIERRE //// 

    
export const descargarReporteCierreMotosExcel_SW = (empresaId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_CONSOLIDADO_TOMA_FISICA_MOTOS_EXCEL_CIERRE}/${empresaId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );




export const descargarReporteCierreMotosPdf_SW = (empresaId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_CONSOLIDADO_TOMA_FISICA_MOTOS_PDF_CIERRE}/${empresaId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );

    //// AL FINAL


    
export const descargarReporteFinalMotosExcel_SW = (empresaId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_CONSOLIDADO_TOMA_FISICA_MOTOS_EXCEL_FINAL}/${empresaId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );




export const descargarReporteFinalMotosPdf_SW = (empresaId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_CONSOLIDADO_TOMA_FISICA_MOTOS_PDF_FINAL}/${empresaId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );

    //// ACCESORIOS

    
export const descargarReporteAccesoriosMotosExcel_SW = (empresaId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_CONSOLIDADO_TOMA_FISICA_EXCEL_ACCESORIOS}/${empresaId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );




export const descargarReporteAccesoriosMotosPdf_SW = (empresaId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_CONSOLIDADO_TOMA_FISICA_PDF_ACCESORIOS}/${empresaId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );

    ////---


export const descargarFinalConsolidadoPdfServicioWeb = (empresaId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_FINAL_CONSOLIDADO_PDF}/${empresaId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );


export const descargarFinalConsolidadoTXTServicioWeb = (empresaId: string, tomaFisicaId: string) =>
    request<string>(
        'get',
        `${ReportesEndPoint.DESCARGAR_REPORTE_FINAL_CONSOLIDADO_TXT}/${empresaId}/${tomaFisicaId}`,
        undefined,
        undefined,
        true
    );


