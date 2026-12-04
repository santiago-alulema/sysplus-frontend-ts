import { configureMicrofrontendAuth } from "@/CustomElements/auth/configureMicrofrontendAuth"

const SeguimientoSolicitudesRealizadas = () => {
  return (
    <div>
      <mf-seguimiento-solicitudes ref={configureMicrofrontendAuth}/>
    </div>
  )
}

export default SeguimientoSolicitudesRealizadas