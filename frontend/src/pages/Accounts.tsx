import { useState, useEffect } from 'react'
import { Plus, Search, Download, Trash2, Copy, Loader2, Users, Shield, Key, FileText, CheckCircle2, AlertCircle, Clock } from 'lucide-react'
import { accountsApi } from '../services/api'

interface Account {
  id: string
  email: string
  provider: 'google' | 'outlook' | 'yahoo'
  createdAt: string
  lastActivity: string
  proxyId: string | null
  status: 'active' | 'banned' | 'pending'
  cookies: Record<string, string> | null
  tokens: Record<string, string> | null
  notes: string | null
  password: string | null
  firstName: string | null
  lastName: string | null
  recoveryEmail: string | null
}

export default function Accounts() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [selectedAccounts, setSelectedAccounts] = useState<Set<string>>(new Set())
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null)
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [filterProvider, setFilterProvider] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newAccount, setNewAccount] = useState({
    email: '',
    provider: 'google' as const,
    password: '',
    firstName: '',
    lastName: '',
    recoveryEmail: '',
    proxyId: '',
    notes: ''
  })

  useEffect(() => {
    fetchAccounts()
  }, [])

  const fetchAccounts = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await accountsApi.getAll()
      setAccounts(data || [])
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleSelectAccount = (id: string) => {
    const newSelected = new Set(selectedAccounts)
    if (newSelected.has(id)) {
      newSelected.delete(id)
    } else {
      newSelected.add(id)
    }
    setSelectedAccounts(newSelected)
  }

  const toggleSelectAll = () => {
    if (selectedAccounts.size === accounts.length) {
      setSelectedAccounts(new Set())
    } else {
      setSelectedAccounts(new Set(accounts.map(a => a.id)))
    }
  }

  const handleCreateAccount = async () => {
    try {
      await accountsApi.create(newAccount)
      setShowCreateModal(false)
      setNewAccount({
        email: '',
        provider: 'google',
        password: '',
        firstName: '',
        lastName: '',
        recoveryEmail: '',
        proxyId: '',
        notes: ''
      })
      fetchAccounts()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleDeleteSelected = async () => {
    if (!confirm(`Delete ${selectedAccounts.size} selected accounts?`)) return
    try {
      await accountsApi.bulkDelete(Array.from(selectedAccounts))
      setSelectedAccounts(new Set())
      fetchAccounts()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleExport = async () => {
    try {
      const data = await accountsApi.export()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'accounts.json'
      a.click()
      URL.revokeObjectURL(url)
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleDeleteAccount = async (id: string) => {
    if (!confirm('Delete this account identity?')) return
    try {
      await accountsApi.delete(id)
      if (selectedAccount?.id === id) {
        setSelectedAccount(null)
      }
      fetchAccounts()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const [searchTerm, setSearchTerm] = useState('')

  const filteredAccounts = accounts.filter(account => {
    if (filterStatus !== 'all' && account.status !== filterStatus) return false
    if (filterProvider !== 'all' && account.provider !== filterProvider) return false
    if (searchTerm && !account.email.toLowerCase().includes(searchTerm.toLowerCase())) return false
    return true
  })

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Users className="w-8 h-8 text-[#e67e50]" />
            Agent Identities
          </h1>
          <p className="text-gray-400 mt-1">Manage accounts and authentication states for your agents.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="bg-transparent border border-[#333333] text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-[#333333] transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4 text-gray-400" />
            Export Data
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-gradient-to-r from-[#e67e50] to-[#d46d3f] text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-[#e67e50]/20"
          >
            <Plus className="w-4 h-4" />
            New Identity
          </button>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-3 flex-1">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search identities by email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-xl pl-11 pr-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#e67e50] transition-colors"
            />
          </div>
          
          <div className="flex bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-xl p-1">
            {['all', 'active', 'pending', 'banned'].map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                  filterStatus === status 
                    ? 'bg-[#333333] text-white shadow-sm' 
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-xl p-1">
            {['all', 'google', 'outlook', 'yahoo'].map((provider) => (
              <button
                key={provider}
                onClick={() => setFilterProvider(provider)}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${
                  filterProvider === provider 
                    ? 'bg-[#333333] text-white shadow-sm' 
                    : 'text-gray-500 hover:text-gray-300'
                }`}
              >
                {provider}
              </button>
            ))}
          </div>
        </div>

        {selectedAccounts.size > 0 && (
          <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2 animate-in fade-in slide-in-from-right-4">
            <span className="text-sm font-medium text-red-400">{selectedAccounts.size} selected</span>
            <div className="w-px h-4 bg-red-500/20"></div>
            <button
              onClick={handleDeleteSelected}
              className="text-sm text-red-400 hover:text-red-300 font-medium flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Delete All
            </button>
          </div>
        )}
      </div>

      {loading && (
        <div className="flex items-center justify-center flex-1">
          <Loader2 className="w-8 h-8 text-[#e67e50] animate-spin" />
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-4 backdrop-blur-sm">
          <p className="text-red-400 flex items-center gap-2"><AlertCircle className="w-5 h-5"/> {error}</p>
        </div>
      )}

      {!loading && !error && filteredAccounts.length === 0 && (
        <div className="bg-[#1c1b1b]/50 border border-[#333333] border-dashed rounded-2xl p-16 text-center flex-1 flex flex-col items-center justify-center">
          <div className="w-20 h-20 bg-[#252525] rounded-full flex items-center justify-center mb-6 shadow-inner">
            <Shield className="w-10 h-10 text-gray-500" />
          </div>
          <h3 className="text-xl font-medium text-white mb-2">No Identities Found</h3>
          <p className="text-gray-500 mb-6">You haven't added any account identities matching this criteria.</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="text-[#e67e50] font-medium hover:text-[#d46d3f]"
          >
            Create your first identity
          </button>
        </div>
      )}

      {!loading && !error && filteredAccounts.length > 0 && (
        <div className="grid grid-cols-12 gap-6 flex-1 min-h-0">
          {/* Accounts DataGrid */}
          <div className={`${selectedAccount ? 'col-span-8' : 'col-span-12'} transition-all duration-300`}>
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl overflow-hidden h-full flex flex-col">
              <div className="overflow-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#131313]/80 sticky top-0 backdrop-blur-md z-10 border-b border-[#333333]">
                    <tr>
                      <th className="p-4 w-12">
                        <input
                          type="checkbox"
                          checked={selectedAccounts.size === accounts.length && accounts.length > 0}
                          onChange={toggleSelectAll}
                          className="rounded border-[#555] bg-[#121212] text-[#e67e50] focus:ring-0 focus:ring-offset-0"
                        />
                      </th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Identity</th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden lg:table-cell">Created</th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider hidden md:table-cell">Proxy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#333333]/50">
                    {filteredAccounts.map((account) => (
                      <tr
                        key={account.id}
                        onClick={() => setSelectedAccount(account)}
                        className={`cursor-pointer transition-colors hover:bg-[#252525]/80 ${
                          selectedAccount?.id === account.id ? 'bg-[#252525] border-l-2 border-[#e67e50]' : 'border-l-2 border-transparent'
                        }`}
                      >
                        <td className="p-4">
                          <input
                            type="checkbox"
                            checked={selectedAccounts.has(account.id)}
                            onChange={(e) => {
                              e.stopPropagation()
                              toggleSelectAccount(account.id)
                            }}
                            className="rounded border-[#555] bg-[#121212] text-[#e67e50] focus:ring-0 focus:ring-offset-0"
                          />
                        </td>
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm ${
                              account.provider === 'google' ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' : 
                              account.provider === 'outlook' ? 'bg-cyan-500/10 text-cyan-500 border border-cyan-500/20' : 
                              'bg-purple-500/10 text-purple-500 border border-purple-500/20'
                            }`}>
                              {account.provider.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="text-white font-medium text-sm">{account.email}</p>
                              <p className="text-xs text-gray-500 capitalize">{account.provider}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-sm text-gray-400 hidden lg:table-cell">
                          {new Date(account.createdAt).toLocaleDateString()}
                        </td>
                        <td className="p-4">
                          <span className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                            account.status === 'active' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                            account.status === 'banned' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                            'bg-yellow-500/10 text-yellow-400 border-yellow-500/20'
                          }`}>
                            {account.status}
                          </span>
                        </td>
                        <td className="p-4 text-xs font-mono text-gray-500 hidden md:table-cell">
                          {account.proxyId || <span className="text-gray-600 italic">None</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Account Details Panel */}
          {selectedAccount && (
            <div className="col-span-4 animate-in fade-in slide-in-from-right-8">
              <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl overflow-hidden h-full flex flex-col">
                <div className="p-5 border-b border-[#333333] bg-[#131313]/50 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                    <Shield className="w-5 h-5 text-[#e67e50]" />
                    Identity Card
                  </h2>
                  <button
                    onClick={() => handleDeleteAccount(selectedAccount.id)}
                    className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 overflow-auto flex-1 space-y-6">
                  {/* Profile Header */}
                  <div className="flex items-center gap-4 pb-6 border-b border-[#333333]/50">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold text-xl ${
                      selectedAccount.provider === 'google' ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20' : 
                      selectedAccount.provider === 'outlook' ? 'bg-cyan-500/10 text-cyan-500 border border-cyan-500/20' : 
                      'bg-purple-500/10 text-purple-500 border border-purple-500/20'
                    }`}>
                      {selectedAccount.provider.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-white font-bold text-base truncate max-w-[200px]">{selectedAccount.email}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={`w-2 h-2 rounded-full ${
                          selectedAccount.status === 'active' ? 'bg-green-500' :
                          selectedAccount.status === 'banned' ? 'bg-red-500' : 'bg-yellow-500'
                        }`}></span>
                        <span className="text-xs text-gray-400 capitalize">{selectedAccount.status}</span>
                      </div>
                    </div>
                  </div>

                  {/* Auth Data */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                      <Key className="w-3.5 h-3.5" /> Authentication
                    </h4>
                    
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs text-gray-400">Access Token</label>
                        {selectedAccount.tokens?.access_token && (
                          <button onClick={() => navigator.clipboard.writeText(selectedAccount.tokens!.access_token)} className="text-xs text-[#e67e50] hover:text-[#d46d3f] flex items-center gap-1">
                            <Copy className="w-3 h-3" /> Copy
                          </button>
                        )}
                      </div>
                      <div className="bg-[#121212] border border-[#333333] rounded-xl p-3">
                        <code className="text-[11px] text-green-400/80 font-mono break-all line-clamp-3">
                          {selectedAccount.tokens?.access_token || 'Token not captured'}
                        </code>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-gray-400 block mb-1.5">Session Cookies</label>
                      <div className="bg-[#121212] border border-[#333333] rounded-xl p-3">
                        <pre className="text-[11px] text-gray-400 font-mono overflow-auto max-h-32 scrollbar-thin">
                          {selectedAccount.cookies ? JSON.stringify(selectedAccount.cookies, null, 2) : 'No cookies captured'}
                        </pre>
                      </div>
                    </div>
                  </div>

                  {/* Activity & Meta */}
                  <div className="space-y-4 pt-4 border-t border-[#333333]/50">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5" /> Activity
                    </h4>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-[#121212] border border-[#333333] rounded-xl p-3">
                        <span className="text-[10px] text-gray-500 uppercase block mb-1">Created At</span>
                        <span className="text-sm text-gray-300 font-medium">{new Date(selectedAccount.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="bg-[#121212] border border-[#333333] rounded-xl p-3">
                        <span className="text-[10px] text-gray-500 uppercase block mb-1">Last Active</span>
                        <span className="text-sm text-gray-300 font-medium">{selectedAccount.lastActivity || 'Never'}</span>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs text-gray-400 block mb-1.5 flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5" /> Notes
                      </label>
                      <textarea
                        value={selectedAccount.notes || ''}
                        onChange={async (e) => {
                          try {
                            await accountsApi.update(selectedAccount.id, { notes: e.target.value })
                            fetchAccounts()
                          } catch (err) {
                            console.error(err)
                          }
                        }}
                        placeholder="Add private notes about this identity..."
                        className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-3 text-gray-300 text-sm h-24 resize-none focus:outline-none focus:border-[#e67e50] transition-colors"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Account Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-[#1c1b1b] border border-[#333333] rounded-2xl p-8 w-full max-w-lg shadow-2xl">
            <h2 className="text-2xl font-bold text-white mb-6">Create Identity</h2>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Email Address *</label>
                <input
                  type="email"
                  value={newAccount.email}
                  onChange={(e) => setNewAccount({ ...newAccount, email: e.target.value })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                  placeholder="agent@example.com"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Password *</label>
                <input
                  type="password"
                  value={newAccount.password}
                  onChange={(e) => setNewAccount({ ...newAccount, password: e.target.value })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Provider</label>
                <select
                  value={newAccount.provider}
                  onChange={(e) => setNewAccount({ ...newAccount, provider: e.target.value as any })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors appearance-none"
                >
                  <option value="google">Google</option>
                  <option value="outlook">Outlook</option>
                  <option value="yahoo">Yahoo</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-300 block mb-1.5">First Name</label>
                  <input
                    type="text"
                    value={newAccount.firstName}
                    onChange={(e) => setNewAccount({ ...newAccount, firstName: e.target.value })}
                    className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-300 block mb-1.5">Last Name</label>
                  <input
                    type="text"
                    value={newAccount.lastName}
                    onChange={(e) => setNewAccount({ ...newAccount, lastName: e.target.value })}
                    className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Recovery Email</label>
                <input
                  type="email"
                  value={newAccount.recoveryEmail}
                  onChange={(e) => setNewAccount({ ...newAccount, recoveryEmail: e.target.value })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="text-sm font-medium text-gray-300 block mb-1.5">Bind to Proxy ID (Optional)</label>
                <input
                  type="text"
                  value={newAccount.proxyId}
                  onChange={(e) => setNewAccount({ ...newAccount, proxyId: e.target.value })}
                  className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors font-mono text-sm"
                  placeholder="proxy_id_string"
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
                onClick={handleCreateAccount}
                disabled={!newAccount.email || !newAccount.password}
                className="flex-1 bg-[#e67e50] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-[#d35400] disabled:opacity-50 transition-colors shadow-lg shadow-[#e67e50]/20"
              >
                Add Identity
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}