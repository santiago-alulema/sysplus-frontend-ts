import { configureMicrofrontendAuth } from "@/CustomElements/auth/configureMicrofrontendAuth"

const reporteTransferencias = () => {
  return (
    <>
        <mf-reporte-solicitudes ref={configureMicrofrontendAuth}/>
    </>
  )
}

export default reporteTransferencias