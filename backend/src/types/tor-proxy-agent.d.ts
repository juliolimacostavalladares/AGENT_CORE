declare module 'tor-proxy-agent' {
  export interface TorResponse {
    err: Error | null
    response: {
      statusCode: number
      headers: Record<string, string>
    }
    body: string
  }

  export interface TorProxySettings {
    ipaddress: string
    port: number
    type: 4 | 5
  }

  export const setTorAddress: (ipaddress: string, port: number, type: 4 | 5) => void
  export const request: (options: { url: string; timeout?: number; headers?: Record<string, string> }) => Promise<TorResponse>
  export const newTorSession: () => Promise<void>
  export const proxySettings: TorProxySettings
  export const TorControlPort: {
    password?: string
    host: string
    port: number
    send: (commands: string[], done: (err: Error | null, data: string) => void) => void
  }

  const api: {
    setTorAddress: typeof setTorAddress
    request: typeof request
    newTorSession: typeof newTorSession
    proxySettings: TorProxySettings
    TorControlPort: typeof TorControlPort
  }

  export default api
}
