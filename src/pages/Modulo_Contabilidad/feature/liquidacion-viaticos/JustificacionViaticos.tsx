import { configureMicrofrontendAuth } from "@/CustomElements/auth/configureMicrofrontendAuth"

const JustificacionViaticos = () => {
  return (
    <mf-justificacion-viaticos ref={configureMicrofrontendAuth}
              style={{
                display: 'block',
                width: '100%',
                minHeight: '100%',
              }}/>
  )
}

export default JustificacionViaticos