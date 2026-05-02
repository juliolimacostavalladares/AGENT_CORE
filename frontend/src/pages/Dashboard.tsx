import { useState, useEffect } from 'react'
import { Loader2, Users, Server, Bot, Clock, Activity, Database, Key, LayoutDashboard } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalAccounts: 0,
    totalProxies: 0,
    totalScripts: 0,
    totalJobs: 0
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      setLoading(true)
      setError(null)
      const token = localStorage.getItem('token')
      
      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

      const [accountsRes, proxiesRes, scriptsRes, automationRes] = await Promise.all([
        fetch(`${API_URL}/api/accounts`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_URL}/api/proxies`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_URL}/api/scripts`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_URL}/api/automation/jobs`, { headers: { 'Authorization': `Bearer ${token}` } })
      ])

      const accounts = await accountsRes.json()
      const proxies = await proxiesRes.json()
      const scripts = await scriptsRes.json()
      const jobs = await automationRes.json()

      setStats({
        totalAccounts: Array.isArray(accounts) ? accounts.length : 0,
        totalProxies: Array.isArray(proxies) ? proxies.length : 0,
        totalScripts: Array.isArray(scripts) ? scripts.length : 0,
        totalJobs: Array.isArray(jobs) ? jobs.length : 0
      })
    } catch (err: any) {
      setError(err.message)
      console.error('Failed to fetch stats:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <LayoutDashboard className="w-8 h-8 text-[#e67e50]" />
          Platform Overview
        </h1>
        <p className="text-gray-400 mt-1">Monitor your autonomous agents and proxy infrastructure in real-time.</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6 backdrop-blur-sm">
          <p className="text-red-400">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="w-8 h-8 text-[#e67e50] animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-6 w-full">
          {/* Main Stats Row */}
          <div className="col-span-12 grid grid-cols-4 gap-6">
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-6 shadow-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Users className="w-16 h-16 text-[#e67e50]" />
              </div>
              <h3 className="text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                <Users className="w-4 h-4 text-[#e67e50]" /> Accounts
              </h3>
              <p className="text-4xl font-bold text-white">{stats.totalAccounts}</p>
            </div>

            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-6 shadow-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Server className="w-16 h-16 text-[#e67e50]" />
              </div>
              <h3 className="text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                <Server className="w-4 h-4 text-[#e67e50]" /> Proxies
              </h3>
              <p className="text-4xl font-bold text-white">{stats.totalProxies}</p>
            </div>

            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-6 shadow-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Bot className="w-16 h-16 text-[#e67e50]" />
              </div>
              <h3 className="text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                <Bot className="w-4 h-4 text-[#e67e50]" /> AI Agents
              </h3>
              <p className="text-4xl font-bold text-white">{stats.totalScripts}</p>
            </div>

            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-6 shadow-xl relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                <Clock className="w-16 h-16 text-[#e67e50]" />
              </div>
              <h3 className="text-sm font-medium text-gray-400 mb-2 flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#e67e50]" /> Schedules
              </h3>
              <p className="text-4xl font-bold text-white">{stats.totalJobs}</p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="col-span-8">
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl h-full flex flex-col">
              <div className="p-5 border-b border-[#333333] bg-[#131313]/50">
                <h2 className="text-lg font-semibold text-white">Quick Actions</h2>
              </div>
              <div className="p-6 flex-1 grid grid-cols-2 gap-4">
                <Link to="/accounts" className="flex flex-col gap-2 p-5 rounded-xl border border-[#333333] bg-[#121212] hover:bg-[#1a1a1a] hover:border-[#e67e50]/50 transition-all group">
                  <div className="w-10 h-10 rounded-lg bg-[#e67e50]/10 flex items-center justify-center mb-2 group-hover:bg-[#e67e50] transition-colors">
                    <Users className="w-5 h-5 text-[#e67e50] group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-semibold text-white">Manage Accounts</h3>
                  <p className="text-xs text-gray-500">Add or review registered accounts.</p>
                </Link>
                <Link to="/proxies" className="flex flex-col gap-2 p-5 rounded-xl border border-[#333333] bg-[#121212] hover:bg-[#1a1a1a] hover:border-[#e67e50]/50 transition-all group">
                  <div className="w-10 h-10 rounded-lg bg-[#e67e50]/10 flex items-center justify-center mb-2 group-hover:bg-[#e67e50] transition-colors">
                    <Server className="w-5 h-5 text-[#e67e50] group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-semibold text-white">Proxy Pools</h3>
                  <p className="text-xs text-gray-500">Configure residential and datacenter proxies.</p>
                </Link>
                <Link to="/scripts" className="flex flex-col gap-2 p-5 rounded-xl border border-[#333333] bg-[#121212] hover:bg-[#1a1a1a] hover:border-[#e67e50]/50 transition-all group">
                  <div className="w-10 h-10 rounded-lg bg-[#e67e50]/10 flex items-center justify-center mb-2 group-hover:bg-[#e67e50] transition-colors">
                    <Bot className="w-5 h-5 text-[#e67e50] group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-semibold text-white">AI Executions</h3>
                  <p className="text-xs text-gray-500">Create new tasks using natural language prompts.</p>
                </Link>
                <Link to="/automation" className="flex flex-col gap-2 p-5 rounded-xl border border-[#333333] bg-[#121212] hover:bg-[#1a1a1a] hover:border-[#e67e50]/50 transition-all group">
                  <div className="w-10 h-10 rounded-lg bg-[#e67e50]/10 flex items-center justify-center mb-2 group-hover:bg-[#e67e50] transition-colors">
                    <Clock className="w-5 h-5 text-[#e67e50] group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-semibold text-white">Schedules</h3>
                  <p className="text-xs text-gray-500">Automate agent runs on a specific timeline.</p>
                </Link>
              </div>
            </div>
          </div>

          {/* System Status */}
          <div className="col-span-4">
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl h-full flex flex-col">
              <div className="p-5 border-b border-[#333333] bg-[#131313]/50">
                <h2 className="text-lg font-semibold text-white">System Status</h2>
              </div>
              <div className="p-6 flex-1 flex flex-col gap-6">
                
                <div className="flex items-center justify-between p-4 rounded-xl bg-[#121212] border border-[#333333]">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                      <Activity className="w-4 h-4 text-blue-500" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-white">Backend API</h4>
                      <p className="text-xs text-gray-500">Core Services</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-medium text-green-400">Operational</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-[#121212] border border-[#333333]">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                      <Database className="w-4 h-4 text-purple-500" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-white">Database</h4>
                      <p className="text-xs text-gray-500">Storage & State</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-medium text-green-400">Operational</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl bg-[#121212] border border-[#333333]">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                      <Key className="w-4 h-4 text-yellow-500" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-white">Authentication</h4>
                      <p className="text-xs text-gray-500">Access Control</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 bg-green-500/10 px-3 py-1 rounded-full border border-green-500/20">
                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs font-medium text-green-400">Active</span>
                  </div>
                </div>

              </div>
            </div>
          </div>
          
        </div>
      )}
    </div>
  )
}
