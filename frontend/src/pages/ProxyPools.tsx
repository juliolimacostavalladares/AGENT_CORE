import { useState, useEffect } from 'react'
import { Plus, Trash2, Clock, Activity, Server, Loader2, Globe, ShieldCheck, CheckCircle2, AlertCircle, Play, Settings } from 'lucide-react'
import { proxiesApi } from '../services/api'

interface Proxy {
  id: string
  host: string
  port: number
  location: string
  provider: string
  latency: number
  status: 'active' | 'testing' | 'failed'
  usageCount: number
}

export default function ProxyPools() {
  const [proxies, setProxies] = useState<Proxy[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingProxy, setEditingProxy] = useState<Proxy | null>(null)
  const [poolConfig, setPoolConfig] = useState({
    rotationInterval: 300000,
    maxConcurrent: 10,
    retryAttempts: 3,
    enabled: true
  })

  const [newProxy, setNewProxy] = useState({
    host: '',
    port: 8080,
    location: '',
    provider: '',
  })

  useEffect(() => {
    fetchProxies()
  }, [])

  const fetchProxies = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await proxiesApi.getAll()
      setProxies(data || [])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const stats = {
    total: proxies.length,
    active: proxies.filter(p => p.status === 'active').length,
    testing: proxies.filter(p => p.status === 'testing').length,
    failed: proxies.filter(p => p.status === 'failed').length,
    avgLatency: proxies.length > 0
      ? Math.round(proxies.reduce((acc, p) => acc + p.latency, 0) / proxies.length)
      : 0
  }

  const handleCreateProxy = async () => {
    try {
      await proxiesApi.create(newProxy)
      setShowCreateModal(false)
      setNewProxy({ host: '', port: 8080, location: '', provider: '' })
      fetchProxies()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleEditProxy = async () => {
    if (!editingProxy) return
    try {
      await proxiesApi.update(editingProxy.id, editingProxy)
      setShowEditModal(false)
      setEditingProxy(null)
      fetchProxies()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleDeleteProxy = async (id: string) => {
    if (!confirm('Delete this proxy connection?')) return
    try {
      await proxiesApi.delete(id)
      fetchProxies()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleTestProxy = async (id: string) => {
    try {
      const response = await proxiesApi.test(id)
      if (!response.success && response.error) {
        console.error('Proxy test failed:', response.error)
        alert(`Ping failed: ${response.error}`)
      }
      fetchProxies()
    } catch (err: any) {
      console.error(err)
      alert(err.message)
    }
  }

  const handleTestAll = async () => {
    for (const proxy of proxies) {
      try {
        await proxiesApi.test(proxy.id)
      } catch (err) {
        console.error(`Failed to test proxy ${proxy.id}:`, err)
      }
    }
    fetchProxies()
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Globe className="w-8 h-8 text-[#e67e50]" />
            Proxy Pools
          </h1>
          <p className="text-gray-400 mt-1">Manage network interfaces and IP rotation for your agents.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleTestAll}
            className="bg-transparent border border-[#333333] text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-[#333333] transition-colors flex items-center gap-2"
          >
            <Activity className="w-4 h-4 text-gray-400" />
            Ping All
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-gradient-to-r from-[#e67e50] to-[#d46d3f] text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-[#e67e50]/20"
          >
            <Plus className="w-4 h-4" />
            Add Node
          </button>
        </div>
      </div>

      {/* Modern Stats Cards */}
      <div className="grid grid-cols-5 gap-4 mb-8">
        <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-2 text-gray-400 mb-2">
            <Server className="w-4 h-4 text-[#e67e50]" />
            <span className="text-xs font-semibold uppercase tracking-wider">Total Nodes</span>
          </div>
          <p className="text-3xl font-bold text-white">{stats.total}</p>
        </div>
        <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-2 text-green-500 mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Active</span>
          </div>
          <p className="text-3xl font-bold text-white">{stats.active}</p>
        </div>
        <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-2 text-yellow-500 mb-2">
            <Clock className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Testing</span>
          </div>
          <p className="text-3xl font-bold text-white">{stats.testing}</p>
        </div>
        <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-2 text-red-500 mb-2">
            <AlertCircle className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Failed</span>
          </div>
          <p className="text-3xl font-bold text-white">{stats.failed}</p>
        </div>
        <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-2 text-blue-500 mb-2">
            <Activity className="w-4 h-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Avg Latency</span>
          </div>
          <p className="text-3xl font-bold text-white">{stats.avgLatency}ms</p>
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 text-[#e67e50] animate-spin" />
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6 backdrop-blur-sm">
          <p className="text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5" /> {error}</p>
        </div>
      )}

      {!loading && !error && (
        <div className="grid grid-cols-12 gap-6">
          {/* Proxy Grid */}
          <div className="col-span-8">
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl overflow-hidden h-full">
              <div className="p-5 border-b border-[#333333] bg-[#131313]/50">
                <h2 className="text-lg font-semibold text-white">Network Nodes</h2>
              </div>

              {proxies.length === 0 ? (
                <div className="text-center py-16 text-gray-500 flex flex-col items-center">
                  <Globe className="w-12 h-12 mb-4 opacity-20" />
                  <p>No proxy nodes configured</p>
                  <button onClick={() => setShowCreateModal(true)} className="mt-4 text-[#e67e50] hover:text-[#d46d3f] font-medium">
                    Add your first node
                  </button>
                </div>
              ) : (
                <div className="p-6 grid grid-cols-2 gap-4 max-h-[600px] overflow-auto">
                  {proxies.map((proxy) => (
                    <div key={proxy.id} className="bg-[#121212] border border-[#333333] rounded-xl p-5 hover:border-[#555] transition-colors relative group">
                      <div className="absolute top-4 right-4 text-2xl opacity-80">{proxy.location || '🏳️'}</div>
                      <div className="mb-4">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`w-2 h-2 rounded-full ${proxy.status === 'active' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' :
                              proxy.status === 'testing' ? 'bg-yellow-500' : 'bg-red-500'
                            }`}></span>
                          <span className="text-sm font-semibold text-white">{proxy.provider}</span>
                        </div>
                        <p className="text-gray-400 font-mono text-xs">{proxy.host}:{proxy.port}</p>
                      </div>

                      <div className="flex items-center justify-between mb-5">
                        <div className="flex flex-col">
                          <span className="text-[10px] text-gray-500 uppercase">Status</span>
                          <span className={`text-xs font-medium capitalize ${proxy.status === 'active' ? 'text-green-400' :
                              proxy.status === 'testing' ? 'text-yellow-400' : 'text-red-400'
                            }`}>{proxy.status}</span>
                        </div>
                        <div className="flex flex-col text-right">
                          <span className="text-[10px] text-gray-500 uppercase">Ping</span>
                          <span className="text-xs font-medium text-white">{proxy.latency}ms</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-4 border-t border-[#333333]/50">
                        <button onClick={() => handleTestProxy(proxy.id)} className="flex-1 bg-[#1c1b1b] text-xs text-white py-2 rounded-lg hover:bg-[#333] transition-colors flex items-center justify-center gap-1">
                          <Activity className="w-3 h-3 text-blue-400" /> Ping
                        </button>
                        <button onClick={() => { setEditingProxy(proxy); setShowEditModal(true) }} className="flex-1 bg-[#1c1b1b] text-xs text-white py-2 rounded-lg hover:bg-[#333] transition-colors">
                          Edit
                        </button>
                        <button onClick={() => handleDeleteProxy(proxy.id)} className="px-3 bg-[#1c1b1b] text-xs text-red-400 py-2 rounded-lg hover:bg-red-500/20 transition-colors">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Pool Configuration */}
          <div className="col-span-4">
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl overflow-hidden h-full flex flex-col">
              <div className="p-5 border-b border-[#333333] bg-[#131313]/50 flex items-center gap-2">
                <Settings className="w-5 h-5 text-gray-400" />
                <h2 className="text-lg font-semibold text-white">Pool Settings</h2>
              </div>
              <div className="p-6 flex-1 flex flex-col gap-5">
                <div>
                  <label className="text-xs font-medium text-gray-400 block mb-2 uppercase tracking-wider">Rotation Interval</label>
                  <select
                    value={poolConfig.rotationInterval}
                    onChange={(e) => setPoolConfig({ ...poolConfig, rotationInterval: Number(e.target.value) })}
                    className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#e67e50] transition-colors"
                  >
                    <option value={60000}>1 minute</option>
                    <option value={300000}>5 minutes</option>
                    <option value={600000}>10 minutes</option>
                    <option value={1800000}>30 minutes</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-400 block mb-2 uppercase tracking-wider">Max Concurrent</label>
                  <input
                    type="number"
                    value={poolConfig.maxConcurrent}
                    onChange={(e) => setPoolConfig({ ...poolConfig, maxConcurrent: Number(e.target.value) })}
                    className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#e67e50] transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-400 block mb-2 uppercase tracking-wider">Retry Attempts</label>
                  <input
                    type="number"
                    value={poolConfig.retryAttempts}
                    onChange={(e) => setPoolConfig({ ...poolConfig, retryAttempts: Number(e.target.value) })}
                    className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#e67e50] transition-colors"
                  />
                </div>

                <div className="mt-auto pt-6 border-t border-[#333333]/50">
                  <div className="flex items-center justify-between bg-[#121212] p-4 rounded-xl border border-[#333333]">
                    <div>
                      <span className="text-sm font-medium text-white block">Enable Pool</span>
                      <span className="text-xs text-gray-500">Auto-rotate proxies for agents</span>
                    </div>
                    <button
                      onClick={() => setPoolConfig({ ...poolConfig, enabled: !poolConfig.enabled })}
                      className={`w-12 h-6 rounded-full transition-colors relative ${poolConfig.enabled ? 'bg-[#e67e50]' : 'bg-[#333333]'}`}
                    >
                      <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${poolConfig.enabled ? 'left-7' : 'left-1'}`}></div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Proxy Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#1c1b1b] border border-[#333333] rounded-2xl p-8 w-full max-w-md shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-6">Add Network Node</h2>

            <div className="space-y-4">
              <div className="flex gap-2 pb-2">
                <button
                  onClick={() => setNewProxy({ ...newProxy, host: '127.0.0.1', port: 9050, provider: 'Tor' })}
                  className="bg-[#2a2a2a] hover:bg-[#333333] border border-[#444] text-xs font-medium text-white px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                >
                  <Globe className="w-3 h-3 text-[#e67e50]" /> Use Local Tor
                </button>
                <button
                  onClick={() => setNewProxy({ ...newProxy, host: '', port: 8080, provider: '' })}
                  className="bg-[#2a2a2a] hover:bg-[#333333] border border-[#444] text-xs font-medium text-gray-300 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Custom Proxy
                </button>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Host IP / Domain *</label>
                <input
                  type="text"
                  value={newProxy.host}
                  onChange={(e) => setNewProxy({ ...newProxy, host: e.target.value })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                  placeholder="192.168.1.100"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Port *</label>
                <input
                  type="number"
                  value={newProxy.port}
                  onChange={(e) => setNewProxy({ ...newProxy, port: Number(e.target.value) })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                  placeholder="8080"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-300 block mb-1.5">Location (Flag)</label>
                  <input
                    type="text"
                    value={newProxy.location}
                    onChange={(e) => setNewProxy({ ...newProxy, location: e.target.value })}
                    className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                    placeholder="🇺🇸"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-300 block mb-1.5">Provider</label>
                  <input
                    type="text"
                    value={newProxy.provider}
                    onChange={(e) => setNewProxy({ ...newProxy, provider: e.target.value })}
                    className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                    placeholder="BrightData"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 bg-transparent border border-[#333333] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#333333] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateProxy}
                disabled={!newProxy.host || !newProxy.port}
                className="flex-1 bg-[#e67e50] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-[#d35400] disabled:opacity-50 transition-colors shadow-lg shadow-[#e67e50]/20"
              >
                Add Node
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Proxy Modal */}
      {showEditModal && editingProxy && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#1c1b1b] border border-[#333333] rounded-2xl p-8 w-full max-w-md shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-6">Edit Node</h2>

            <div className="space-y-4">
              <div className="flex gap-2 pb-2">
                <button
                  onClick={() => setEditingProxy({ ...editingProxy, host: '127.0.0.1', port: 9050, provider: 'Tor' })}
                  className="bg-[#2a2a2a] hover:bg-[#333333] border border-[#444] text-xs font-medium text-white px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                >
                  <Globe className="w-3 h-3 text-[#e67e50]" /> Use Local Tor
                </button>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Host IP / Domain *</label>
                <input
                  type="text"
                  value={editingProxy.host}
                  onChange={(e) => setEditingProxy({ ...editingProxy, host: e.target.value })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Port *</label>
                <input
                  type="number"
                  value={editingProxy.port}
                  onChange={(e) => setEditingProxy({ ...editingProxy, port: Number(e.target.value) })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-300 block mb-1.5">Location</label>
                  <input
                    type="text"
                    value={editingProxy.location}
                    onChange={(e) => setEditingProxy({ ...editingProxy, location: e.target.value })}
                    className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-300 block mb-1.5">Provider</label>
                  <input
                    type="text"
                    value={editingProxy.provider}
                    onChange={(e) => setEditingProxy({ ...editingProxy, provider: e.target.value })}
                    className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => { setShowEditModal(false); setEditingProxy(null) }}
                className="flex-1 bg-transparent border border-[#333333] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#333333] transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleEditProxy}
                className="flex-1 bg-[#e67e50] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-[#d35400] transition-colors shadow-lg shadow-[#e67e50]/20"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}