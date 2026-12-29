import { configureMicrofrontendAuth } from "@/CustomElements/auth/configureMicrofrontendAuth"

const SolicitadViaticos = () => {
  return (
    <mf-solicitud-viaticos ref={configureMicrofrontendAuth}
              style={{
                display: 'block',
                width: '100%',
                minHeight: '100%',
              }}/>
  )
}

export default SolicitadViaticos