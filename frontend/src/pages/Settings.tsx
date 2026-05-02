import { useState, useEffect } from 'react'
import { Wifi, WifiOff, RefreshCw, Globe, Shield, Play, Square, Settings as SettingsIcon, AlertCircle } from 'lucide-react'
import { torApi } from '../services/api'

export default function Settings() {
  const [torConfig, setTorConfig] = useState({
    controlPort: 9051,
    controlHost: '127.0.0.1',
    httpProxyPort: 9050,
    password: ''
  })
  const [torConnected, setTorConnected] = useState(false)
  const [currentIP, setCurrentIP] = useState<string>('')
  const [browserConfig, setBrowserConfig] = useState({
    useTor: true,
    headless: true,
    maxRequestsPerIdentity: 10
  })
  const [browserInitialized, setBrowserInitialized] = useState(false)
  const [stats, setStats] = useState({
    identityChanges: 0,
    requestCount: 0
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    checkTorStatus()
  }, [])

  const checkTorStatus = async () => {
    try {
      const data = await torApi.getStatus()
      setTorConnected(data.connected || false)
      if (data.stats) {
        setStats({
          identityChanges: data.stats.identityChanges || 0,
          requestCount: data.stats.requestCount || 0
        })
      }
    } catch (err) {
      console.error('Failed to check Tor status:', err)
    }
  }

  const connectTor = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await torApi.connect(torConfig)
      if (data.success) {
        setTorConnected(true)
        if (data.config) {
          setStats({
            identityChanges: data.config.identityChanges || 0,
            requestCount: data.config.requestCount || 0
          })
        }
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const disconnectTor = async () => {
    try {
      setLoading(true)
      await torApi.disconnect()
      setTorConnected(false)
      setBrowserInitialized(false)
      setCurrentIP('')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const rotateIdentity = async () => {
    try {
      const data = await torApi.newIdentity()
      if (data.success) {
        setStats(prev => ({ ...prev, identityChanges: prev.identityChanges + 1 }))
        checkIP()
      }
    } catch (err: any) {
      setError(err.message)
    }
  }

  const checkIP = async () => {
    try {
      const data = await torApi.getCurrentIp()
      if (data.success) {
        setCurrentIP(data.ip)
      }
    } catch (err: any) {
      console.error('Failed to check IP:', err)
    }
  }

  const initBrowser = async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch('http://localhost:4000/api/browser/init', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(browserConfig)
      })
      const data = await response.json()

      if (data.success) {
        setBrowserInitialized(true)
        setCurrentIP(data.currentIP || '')
      } else {
        setError(data.error || 'Failed to initialize browser')
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const closeBrowser = async () => {
    try {
      setLoading(true)
      await fetch('http://localhost:4000/api/browser/close', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })
      setBrowserInitialized(false)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <SettingsIcon className="w-8 h-8 text-[#e67e50]" />
          Platform Settings
        </h1>
        <p className="text-gray-400 mt-1">Configure your orchestration engine and Tor networking.</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-8 backdrop-blur-sm">
          <p className="text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5"/> {error}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-8 w-full">
        {/* Tor Configuration */}
        <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl flex flex-col overflow-hidden">
          <div className="p-5 border-b border-[#333333] bg-[#131313]/50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#e67e50]" />
              Tor Network Node
            </h2>
            {torConnected ? (
              <span className="flex items-center gap-2 bg-green-500/10 text-green-400 px-3 py-1 rounded-full text-xs font-medium border border-green-500/20">
                <Wifi className="w-3.5 h-3.5" /> Connected
              </span>
            ) : (
              <span className="flex items-center gap-2 bg-gray-500/10 text-gray-400 px-3 py-1 rounded-full text-xs font-medium border border-gray-500/20">
                <WifiOff className="w-3.5 h-3.5" /> Disconnected
              </span>
            )}
          </div>

          <div className="p-6 flex-1 flex flex-col gap-5">
            <div>
              <label className="text-xs font-medium text-gray-400 block mb-2 uppercase tracking-wider">Control Port</label>
              <input
                type="number"
                value={torConfig.controlPort}
                onChange={(e) => setTorConfig({ ...torConfig, controlPort: Number(e.target.value) })}
                className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white text-sm focus:border-[#e67e50] focus:outline-none transition-colors"
                disabled={torConnected}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-400 block mb-2 uppercase tracking-wider">Control Host</label>
              <input
                type="text"
                value={torConfig.controlHost}
                onChange={(e) => setTorConfig({ ...torConfig, controlHost: e.target.value })}
                className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white text-sm focus:border-[#e67e50] focus:outline-none transition-colors"
                disabled={torConnected}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-400 block mb-2 uppercase tracking-wider">HTTP Proxy Port</label>
              <input
                type="number"
                value={torConfig.httpProxyPort}
                onChange={(e) => setTorConfig({ ...torConfig, httpProxyPort: Number(e.target.value) })}
                className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white text-sm focus:border-[#e67e50] focus:outline-none transition-colors"
                disabled={torConnected}
              />
            </div>

            <div className="mt-4 flex items-center gap-3">
              {torConnected ? (
                <>
                  <button
                    onClick={disconnectTor}
                    disabled={loading}
                    className="flex-1 bg-red-500/10 text-red-400 border border-red-500/20 px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-red-500/20 transition-colors disabled:opacity-50"
                  >
                    Disconnect Node
                  </button>
                  <button
                    onClick={rotateIdentity}
                    disabled={loading}
                    className="flex-1 bg-gradient-to-r from-[#e67e50] to-[#d46d3f] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-[#e67e50]/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" /> Rotate IP
                  </button>
                </>
              ) : (
                <button
                  onClick={connectTor}
                  disabled={loading}
                  className="w-full bg-gradient-to-r from-[#e67e50] to-[#d46d3f] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-[#e67e50]/20 disabled:opacity-50 flex items-center justify-center"
                >
                  {loading ? 'Establishing Connection...' : 'Connect Node'}
                </button>
              )}
            </div>

            {currentIP && (
              <div className="mt-2 p-4 bg-[#121212] border border-[#333333] rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">Assigned IP</p>
                  <p className="text-white font-mono text-sm">{currentIP}</p>
                </div>
                <Globe className="w-5 h-5 text-gray-600" />
              </div>
            )}
          </div>
        </div>

        {/* Browser Configuration */}
        <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl flex flex-col overflow-hidden">
          <div className="p-5 border-b border-[#333333] bg-[#131313]/50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-[#e67e50]" />
              Stealth Engine
            </h2>
            {browserInitialized ? (
              <span className="bg-green-500/10 text-green-400 px-3 py-1 rounded-full text-xs font-medium border border-green-500/20">Active</span>
            ) : (
              <span className="bg-gray-500/10 text-gray-400 px-3 py-1 rounded-full text-xs font-medium border border-gray-500/20">Inactive</span>
            )}
          </div>

          <div className="p-6 flex-1 flex flex-col gap-6">
            <div className="flex items-center justify-between bg-[#121212] p-4 rounded-xl border border-[#333333]">
              <div>
                <span className="text-sm font-medium text-white block">Force Tor Routing</span>
                <span className="text-xs text-gray-500">Route all requests via Tor</span>
              </div>
              <button
                onClick={() => setBrowserConfig({ ...browserConfig, useTor: !browserConfig.useTor })}
                disabled={browserInitialized}
                className={`w-12 h-6 rounded-full transition-colors relative ${browserConfig.useTor ? 'bg-[#e67e50]' : 'bg-[#333333]'} disabled:opacity-50`}
              >
                <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${browserConfig.useTor ? 'left-7' : 'left-1'}`}></div>
              </button>
            </div>

            <div className="flex items-center justify-between bg-[#121212] p-4 rounded-xl border border-[#333333]">
              <div>
                <span className="text-sm font-medium text-white block">Headless Engine</span>
                <span className="text-xs text-gray-500">Run without visual UI interface</span>
              </div>
              <button
                onClick={() => setBrowserConfig({ ...browserConfig, headless: !browserConfig.headless })}
                disabled={browserInitialized}
                className={`w-12 h-6 rounded-full transition-colors relative ${browserConfig.headless ? 'bg-[#e67e50]' : 'bg-[#333333]'} disabled:opacity-50`}
              >
                <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${browserConfig.headless ? 'left-7' : 'left-1'}`}></div>
              </button>
            </div>

            <div>
              <label className="text-xs font-medium text-gray-400 block mb-2 uppercase tracking-wider">Rotation Threshold (Requests)</label>
              <input
                type="number"
                value={browserConfig.maxRequestsPerIdentity}
                onChange={(e) => setBrowserConfig({ ...browserConfig, maxRequestsPerIdentity: Number(e.target.value) })}
                className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white text-sm focus:border-[#e67e50] focus:outline-none transition-colors"
                disabled={browserInitialized}
              />
            </div>

            <div className="mt-auto pt-4 flex items-center gap-3">
              {browserInitialized ? (
                <button
                  onClick={closeBrowser}
                  disabled={loading}
                  className="flex-1 bg-red-500/10 text-red-400 border border-red-500/20 px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-red-500/20 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Square className="w-4 h-4 fill-current" /> Terminate Engine
                </button>
              ) : (
                <button
                  onClick={initBrowser}
                  disabled={!torConnected || loading}
                  className="w-full bg-gradient-to-r from-[#e67e50] to-[#d46d3f] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-[#e67e50]/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <Play className="w-4 h-4 fill-current" /> Ignite Engine
                </button>
              )}
            </div>

            {stats.identityChanges > 0 && (
              <div className="grid grid-cols-2 gap-3 mt-2">
                <div className="p-3 bg-[#121212] border border-[#333333] rounded-xl">
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">Rotations</p>
                  <p className="text-white font-bold text-lg">{stats.identityChanges}</p>
                </div>
                <div className="p-3 bg-[#121212] border border-[#333333] rounded-xl">
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-0.5">Requests</p>
                  <p className="text-white font-bold text-lg">{stats.requestCount}</p>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
