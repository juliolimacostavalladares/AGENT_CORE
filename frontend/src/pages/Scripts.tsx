import { useState, useEffect } from 'react'
import { Plus, Play, Edit, Clock, Trash2, CheckCircle, XCircle, Bot, Sparkles, Terminal, Cpu, Save, Globe, Network, Square } from 'lucide-react'
import { scriptsApi, proxiesApi } from '../services/api'

interface Script {
  id: string
  name: string
  description: string
  language: 'prompt' | 'python'
  code: string
  lastRun: string | null
  executionCount: number
  enabled: boolean
}

interface Log {
  timestamp: string
  status: 'success' | 'failed'
  duration: string
  output: string
}

interface Proxy {
  id: string
  host: string
  port: number
  username?: string
  password?: string
  location: string
  provider: string
  status: 'active' | 'testing' | 'failed'
}

export default function Executions() {
  const [scripts, setScripts] = useState<Script[]>([])
  const [proxies, setProxies] = useState<Proxy[]>([])
  const [selectedScript, setSelectedScript] = useState<Script | null>(null)
  const [logs, setLogs] = useState<Log[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [logFilter, setLogFilter] = useState<string>('all')
  const [liveLogs, setLiveLogs] = useState<any[]>([])
  const [isExecuting, setIsExecuting] = useState(false)
  const [currentExecutionId, setCurrentExecutionId] = useState<string | null>(null)

  // UX improved run config
  const [runConfig, setRunConfig] = useState({ proxyId: 'direct', headless: true })

  const [newScript, setNewScript] = useState<{
    name: string;
    description: string;
    language: 'prompt' | 'python';
    code: string;
  }>({
    name: '',
    description: '',
    language: 'prompt',
    code: ''
  })
  const [editedPrompt, setEditedPrompt] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (selectedScript) {
      setEditedPrompt(selectedScript.code)
    }
  }, [selectedScript])

  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)
      const [scriptsData, proxiesData] = await Promise.all([
        scriptsApi.getAll(),
        proxiesApi.getAll()
      ])
      setScripts(scriptsData || [])
      setProxies(proxiesData || [])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fetchLogs = async (scriptId: string) => {
    try {
      const data = await scriptsApi.getLogs(scriptId)
      setLogs(data || [])
    } catch (err: any) {
      console.error('Failed to fetch logs:', err)
    }
  }

  const handleCreateScript = async () => {
    try {
      await scriptsApi.create({ ...newScript, language: 'javascript' })
      setShowCreateModal(false)
      setNewScript({ name: '', description: '', language: 'prompt', code: '' })
      fetchData()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleRunScript = async () => {
    if (!selectedScript) return
    try {
      setIsExecuting(true)
      setLiveLogs([])

      let proxyUrl = ''
      if (runConfig.proxyId !== 'direct') {
        const proxy = proxies.find(p => p.id === runConfig.proxyId)
        if (proxy) {
          const isTor = proxy.provider.toLowerCase().includes('tor') || proxy.host === '127.0.0.1' && proxy.port === 9050
          const protocol = isTor ? 'socks5' : 'http'

          if (proxy.username && proxy.password) {
            proxyUrl = `${protocol}://${proxy.username}:${proxy.password}@${proxy.host}:${proxy.port}`
          } else {
            proxyUrl = `${protocol}://${proxy.host}:${proxy.port}`
          }
        }
      }

      const response = await scriptsApi.runWithProxy(selectedScript.id, {
        proxyUrl,
        headless: runConfig.headless
      })
      const executionId = response.executionId
      setCurrentExecutionId(executionId)

      const eventSource = scriptsApi.openRunStream(selectedScript.id, executionId)

      eventSource.addEventListener('log', (e) => {
        const data = JSON.parse(e.data)
        setLiveLogs(prev => [...prev, data])
      })

      eventSource.addEventListener('done', (e) => {
        setIsExecuting(false)
        setCurrentExecutionId(null)
        eventSource.close()
        fetchLogs(selectedScript.id)
        fetchData()
      })

      eventSource.addEventListener('error', (e) => {
        setIsExecuting(false)
        setCurrentExecutionId(null)
        eventSource.close()
      })

    } catch (err: any) {
      alert(err.message)
      setIsExecuting(false)
      setCurrentExecutionId(null)
    }
  }

  const handleStopScript = async () => {
    if (!selectedScript || !currentExecutionId) return
    try {
      await scriptsApi.stopRun(selectedScript.id, currentExecutionId)
      setIsExecuting(false)
      setCurrentExecutionId(null)
      setLiveLogs(prev => [...prev, { ts: new Date().toISOString(), level: 'warn', msg: '⚠️ Execution stopped by user.' }])
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleDeleteScript = async (id: string) => {
    if (!confirm('Delete this AI Execution Task?')) return
    try {
      await scriptsApi.delete(id)
      if (selectedScript?.id === id) {
        setSelectedScript(null)
      }
      fetchData()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const filteredLogs = logs.filter(log => {
    if (logFilter === 'all') return true
    return log.status === logFilter
  })

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Cpu className="w-8 h-8 text-[#e67e50]" />
            Agent Executions
          </h1>
          <p className="text-gray-400 mt-1">Configure and monitor your AI-driven browser executions.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-[#e67e50] text-white px-5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2 hover:bg-[#d46d3f] transition-all shadow-lg shadow-[#e67e50]/20"
        >
          <Plus className="w-4 h-4" />
          New Execution
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6 backdrop-blur-sm">
          <p className="text-red-400 flex items-center gap-2">
            <XCircle className="w-5 h-5" />
            {error}
          </p>
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center p-12">
          <div className="w-8 h-8 border-2 border-[#e67e50] border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && scripts.length === 0 ? (
        <div className="bg-[#1c1b1b]/50 border border-[#333333] border-dashed rounded-2xl p-16 text-center text-gray-500 flex flex-col items-center justify-center h-[500px]">
          <div className="w-20 h-20 bg-[#252525] rounded-full flex items-center justify-center mb-6 shadow-inner">
            <Bot className="w-10 h-10 text-gray-400" />
          </div>
          <h3 className="text-xl font-medium text-white mb-2">No Executions Configured</h3>
          <p className="max-w-md mb-6">Create your first task to start automating browser flows with AI.</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-gradient-to-r from-[#e67e50] to-[#d46d3f] text-white px-6 py-3 rounded-xl text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-[#e67e50]/20"
          >
            Create your first task
          </button>
        </div>
      ) : !loading && (
        <div className="grid grid-cols-12 gap-6">
          {/* Sidebar: Agents List */}
          <div className="col-span-4 flex flex-col gap-4">
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl overflow-hidden shadow-xl">
              <div className="p-5 border-b border-[#333333] flex justify-between items-center bg-[#131313]/50">
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Bot className="w-5 h-5 text-gray-400" />
                  Your Tasks
                </h2>
                <span className="text-xs bg-[#333333] text-gray-300 px-2 py-1 rounded-full">{scripts.length} Total</span>
              </div>
              <div className="divide-y divide-[#333333]/50 max-h-[700px] overflow-auto">
                {
                  scripts.map((script) => (
                    <div
                      key={script.id}
                      onClick={() => {
                        setSelectedScript(script)
                        fetchLogs(script.id)
                      }}
                      className={`p-5 cursor-pointer transition-all duration-200 ${selectedScript?.id === script.id
                          ? 'bg-gradient-to-r from-[#e67e50]/10 to-transparent border-l-2 border-[#e67e50]'
                          : 'hover:bg-[#252525] border-l-2 border-transparent'
                        }`}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Sparkles className={`w-4 h-4 ${script.language === 'python' ? 'text-blue-400' : 'text-[#e67e50]'}`} />
                          <span className="text-white font-medium text-base">{script.name}</span>
                        </div>
                        <span className={`w-2 h-2 rounded-full ${script.enabled ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-gray-500'}`}></span>
                      </div>
                      <p className="text-sm text-gray-400 mb-4 line-clamp-2 leading-relaxed">{script.description}</p>

                      <div className="flex items-center justify-between mt-auto">
                        <div className="flex items-center gap-3">
                          <span className={`text-xs px-2.5 py-1 rounded-md font-medium ${script.language === 'python' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' : 'bg-[#e67e50]/10 text-[#e67e50] border border-[#e67e50]/20'
                            }`}>
                            AI Agent
                          </span>
                        </div>
                        <span className="text-xs text-gray-500 font-medium">{script.executionCount} runs</span>
                      </div>
                    </div>
                  ))
                }
              </div>
            </div>
          </div>

          {/* Main Area: Editor & Terminal */}
          <div className="col-span-8 flex flex-col gap-6">
            {selectedScript ? (
              <>
                {/* Agent Configuration & Prompt Area */}
                <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl overflow-hidden flex flex-col">
                  {/* Header */}
                  <div className="flex items-center justify-between p-5 border-b border-[#333333] bg-[#131313]/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#e67e50]/10 flex items-center justify-center border border-[#e67e50]/20">
                        <Bot className="w-5 h-5 text-[#e67e50]" />
                      </div>
                      <div>
                        <h2 className="text-white font-bold text-lg leading-tight">{selectedScript.name}</h2>
                        <span className="text-xs text-gray-400">Execution Configuration</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleDeleteScript(selectedScript.id)}
                        className="p-2 text-gray-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                        title="Delete Execution Task"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Prompt Editor */}
                  <div className="p-6">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-300 mb-3">
                      <Terminal className="w-4 h-4 text-gray-500" />
                      Execution Instructions (Prompt)
                    </label>
                    <textarea
                      value={editedPrompt}
                      onChange={(e) => setEditedPrompt(e.target.value)}
                      className="w-full bg-[#121212] border border-[#333333] rounded-xl p-4 text-gray-200 font-sans text-sm md:text-base leading-relaxed focus:outline-none focus:border-[#e67e50]/50 focus:ring-1 focus:ring-[#e67e50]/50 transition-all resize-y min-h-[140px]"
                      placeholder="E.g., Go to amazon.com, search for wireless headphones, and extract the names and prices of the first 3 results..."
                    />

                    {/* Execution Controls */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between mt-6 pt-6 border-t border-[#333333]/50 gap-4">

                      {/* Advanced UX Proxy Selector */}
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex flex-col gap-2 w-full max-w-xs">
                          <label className="text-xs text-gray-400 font-medium flex items-center gap-1">
                            <Network className="w-3 h-3" /> Network Interface (Proxy)
                          </label>
                          <div className="relative">
                            <select
                              value={runConfig.proxyId}
                              onChange={(e) => setRunConfig({ ...runConfig, proxyId: e.target.value })}
                              className="w-full appearance-none bg-[#121212] border border-[#333333] rounded-lg pl-10 pr-8 py-2.5 text-white text-sm focus:outline-none focus:border-[#e67e50] transition-colors"
                            >
                              <option value="direct">Direct Connection (Local IP)</option>
                              {proxies.map(proxy => (
                                <option key={proxy.id} value={proxy.id}>
                                  {proxy.location} — {proxy.host}:{proxy.port} ({proxy.provider})
                                </option>
                              ))}
                            </select>
                            <Globe className="w-4 h-4 text-gray-500 absolute left-3 top-3" />
                            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                              <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" /></svg>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <label className="text-xs text-gray-400 font-medium">Visibility</label>
                          <label className="flex items-center justify-center gap-2 text-sm text-gray-300 bg-[#121212] border border-[#333333] px-4 py-2.5 rounded-lg cursor-pointer hover:border-gray-500 transition-colors w-full sm:w-auto h-[42px]">
                            <input
                              type="checkbox"
                              checked={runConfig.headless}
                              onChange={(e) => setRunConfig({ ...runConfig, headless: e.target.checked })}
                              className="rounded border-[#555] bg-[#121212] text-[#e67e50] focus:ring-0 focus:ring-offset-0 w-4 h-4"
                            />
                            Headless
                          </label>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 mt-2 md:mt-0">
                        <button className="text-gray-400 hover:text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-[#333333] transition-colors flex items-center gap-2">
                          <Save className="w-4 h-4" />
                          Save Task
                        </button>
                        {isExecuting ? (
                          <button
                            onClick={handleStopScript}
                            className="bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 px-6 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all min-w-[140px]"
                          >
                            <Square className="w-4 h-4 fill-current" />
                            Stop
                          </button>
                        ) : (
                          <button
                            onClick={handleRunScript}
                            disabled={isExecuting}
                            className="bg-gradient-to-r from-[#e67e50] to-[#d46d3f] text-white px-6 py-2.5 rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-[#e67e50]/20 disabled:opacity-50 disabled:cursor-not-allowed min-w-[140px]"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            Execute
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Terminal */}
                <div className={`bg-[#0a0a0a] border border-[#333333] rounded-2xl shadow-xl overflow-hidden flex flex-col transition-all duration-500 ${isExecuting || liveLogs.length > 0 ? 'h-80 opacity-100' : 'h-0 opacity-0 border-transparent shadow-none mt-0'}`}>
                  <div className="flex items-center justify-between px-4 py-3 border-b border-[#333333] bg-[#131313]">
                    <h2 className="text-gray-300 font-mono text-sm flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-[#e67e50]" />
                      Live Execution Logs
                      {isExecuting && (
                        <span className="flex items-center gap-2 ml-2 text-xs font-sans bg-green-500/10 text-green-400 px-2 py-0.5 rounded-md border border-green-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                          Active
                        </span>
                      )}
                    </h2>
                  </div>
                  <div className="flex-1 p-4 font-mono text-sm overflow-auto flex flex-col gap-2 scroll-smooth">
                    {liveLogs.map((log, idx) => {
                      let colorClass = 'text-gray-400'
                      let icon = 'ℹ️'

                      if (log.level === 'error') { colorClass = 'text-red-400'; icon = '❌' }
                      else if (log.level === 'warn') { colorClass = 'text-yellow-400'; icon = '⚠️' }
                      else if (log.level === 'success') { colorClass = 'text-green-400'; icon = '✅' }
                      else if (log.level === 'system') { colorClass = 'text-blue-400'; icon = '⚙️' }
                      else if (log.level === 'network') { colorClass = 'text-purple-400'; icon = '🌐' }
                      else if (log.level === 'browser') { colorClass = 'text-gray-300'; icon = '🤖' }

                      return (
                        <div key={idx} className={`flex gap-3 ${colorClass} leading-relaxed hover:bg-[#ffffff05] px-2 py-1 rounded transition-colors`}>
                          <span className="text-gray-600 shrink-0 select-none">[{log.ts.split('T')[1].slice(0, 8)}]</span>
                          <span className="shrink-0 select-none">{icon}</span>
                          <span className="break-all font-medium">{log.msg}</span>
                        </div>
                      )
                    })}
                    {isExecuting && (
                      <div className="flex gap-3 text-gray-500 px-2 py-1">
                        <span className="animate-pulse">...</span>
                      </div>
                    )}
                  </div>
                </div>

              </>
            ) : (
              <div className="bg-[#1c1b1b]/50 border border-[#333333] border-dashed rounded-2xl p-16 text-center text-gray-500 flex flex-col items-center justify-center h-[500px]">
                <div className="w-20 h-20 bg-[#252525] rounded-full flex items-center justify-center mb-6 shadow-inner">
                  <Bot className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-medium text-white mb-2">No Task Selected</h3>
                <p className="max-w-md">Select an execution task from the sidebar to view its configuration, edit instructions, and run it across your proxy pools.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Agent Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#1c1b1b] border border-[#333333] rounded-2xl p-8 w-full max-w-lg shadow-2xl">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-[#e67e50]/10 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-[#e67e50]" />
              </div>
              <h2 className="text-2xl font-bold text-white">New Execution Task</h2>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Task Name</label>
                <input
                  type="text"
                  value={newScript.name}
                  onChange={(e) => setNewScript({ ...newScript, name: e.target.value })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#e67e50]/50 transition-colors"
                  placeholder="E.g., Daily Price Checker"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Description (Optional)</label>
                <input
                  type="text"
                  value={newScript.description}
                  onChange={(e) => setNewScript({ ...newScript, description: e.target.value })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-[#e67e50]/50 transition-colors"
                  placeholder="What does this execution do?"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Instructions (Prompt)</label>
                <textarea
                  value={newScript.code}
                  onChange={(e) => setNewScript({ ...newScript, code: e.target.value })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-3 text-white h-32 font-sans focus:outline-none focus:border-[#e67e50]/50 transition-colors resize-y"
                  placeholder="Describe the steps the agent should take in natural language..."
                />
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
                onClick={handleCreateScript}
                disabled={!newScript.name || !newScript.code}
                className="flex-1 bg-[#e67e50] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-[#d35400] transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#e67e50]/20"
              >
                Create Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
