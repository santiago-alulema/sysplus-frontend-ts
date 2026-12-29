import { configureMicrofrontendAuth } from "@/CustomElements/auth/configureMicrofrontendAuth"

const ConfirmacionDepositoViaticos = () => {
  return (
     <mf-confirmacion-deposito-viaticos ref={configureMicrofrontendAuth}
                  style={{
                    display: 'block',
                    width: '100%',
                    minHeight: '100%',
                  }}/>
  )
}

export default ConfirmacionDepositoViaticos