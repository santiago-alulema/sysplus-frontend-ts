import { configureMicrofrontendAuth } from "@/CustomElements/auth/configureMicrofrontendAuth"

const CrearSolicitudTransferencia = () => {
  return (
    <div>
        <mf-realizar-solicitud-transferencia ref={configureMicrofrontendAuth}/>
    </div>
  )
}

export default CrearSolicitudTransferencia