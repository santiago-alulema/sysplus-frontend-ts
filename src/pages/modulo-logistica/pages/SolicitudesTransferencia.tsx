import { configureMicrofrontendAuth } from "@/CustomElements/auth/configureMicrofrontendAuth"

const SolicitudesTransferencia = () => {
  return (
    <div>
      <mf-aceptar-transferencia-agencia ref={configureMicrofrontendAuth}/>
    </div>
  )
}

export default SolicitudesTransferencia