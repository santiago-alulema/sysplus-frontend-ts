import { configureMicrofrontendAuth } from "@/CustomElements/auth/configureMicrofrontendAuth"

const AdministradorSolicitudes = () => {
  return (
    <div>
        <mf-administracion-solicitudes ref={configureMicrofrontendAuth}/>
    </div>
  )
}

export default AdministradorSolicitudes