import { configureMicrofrontendAuth } from "@/CustomElements/auth/configureMicrofrontendAuth"

const AdministracionJustificacionViaticos = () => {
  return (
      <mf-administracion-justificacion-viaticos ref={configureMicrofrontendAuth}
          style={{
            display: 'block',
            width: '100%',
            minHeight: '100%',
          }}/>
  )
}

export default AdministracionJustificacionViaticos