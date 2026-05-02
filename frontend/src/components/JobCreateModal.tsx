import { useState, useEffect } from 'react'
import { X, CalendarClock } from 'lucide-react'
import { automationApi, scriptsApi } from '../services/api'

interface JobCreateModalProps {
  isOpen: boolean
  onClose: () => void
  onJobCreated: () => void
}

interface FormData {
  name: string
  scriptId: string
  schedule: string
  enabled: boolean
}

export const JobCreateModal = ({
  isOpen,
  onClose,
  onJobCreated
}: JobCreateModalProps) => {
  const [formData, setFormData] = useState<FormData>({
    name: '',
    scriptId: '',
    schedule: '*/5 * * * *',
    enabled: true
  })
  const [scripts, setScripts] = useState<Array<{id: string; name: string}>>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fetchingScripts, setFetchingScripts] = useState(true)

  useEffect(() => {
    if (isOpen) {
      fetchScriptsData()
    }
  }, [isOpen])

  const fetchScriptsData = async () => {
    try {
      setFetchingScripts(true)
      const data = await scriptsApi.getAll()
      setScripts(data || [])
    } catch (err: any) {
      setError('Failed to load scripts')
    } finally {
      setFetchingScripts(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      await automationApi.create(formData)
      onJobCreated()
      onClose()
      setFormData({
        name: '',
        scriptId: '',
        schedule: '*/5 * * * *',
        enabled: true
      })
    } catch (err: any) {
      setError(err.message || 'Failed to create schedule')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-[#1c1b1b] border border-[#333333] rounded-2xl p-8 w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <CalendarClock className="w-6 h-6 text-[#e67e50]" />
            Create Schedule
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-1.5 hover:bg-[#333333] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="text-xs font-medium text-gray-300 block mb-1.5 uppercase tracking-wider">Schedule Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors"
              placeholder="e.g. Daily Warmup"
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-300 block mb-1.5 uppercase tracking-wider">Agent Task *</label>
            <select
              value={formData.scriptId}
              onChange={(e) => setFormData({ ...formData, scriptId: e.target.value })}
              className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors appearance-none"
              disabled={fetchingScripts}
            >
              <option value="">Select a task to run</option>
              {fetchingScripts ? (
                <option value="">Loading...</option>
              ) : scripts.length === 0 ? (
                <option value="">No tasks available</option>
              ) : (
                scripts.map(script => (
                  <option key={script.id} value={script.id}>
                    {script.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-300 block mb-1.5 uppercase tracking-wider">Timeline (Cron)</label>
              <input
                type="text"
                value={formData.schedule}
                onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
                className="w-full bg-[#121212] border border-[#333333] rounded-xl px-4 py-2.5 text-white focus:border-[#e67e50] focus:outline-none transition-colors font-mono"
                placeholder="*/5 * * * *"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-gray-300 block mb-1.5 uppercase tracking-wider">Status</label>
              <div className="flex items-center h-[42px]">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, enabled: !formData.enabled })}
                  className={`w-12 h-6 rounded-full transition-colors relative ${formData.enabled ? 'bg-[#e67e50]' : 'bg-[#333333]'}`}
                >
                  <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${formData.enabled ? 'left-7' : 'left-1'}`}></div>
                </button>
                <span className="ml-3 text-xs text-gray-400">
                  {formData.enabled ? 'Enabled' : 'Disabled'}
                </span>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-gray-500 font-mono">
            Examples: */5 * * * * (every 5m), 0 9 * * * (daily 9AM)
          </p>

          <div className="flex gap-4 mt-8 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-transparent border border-[#333333] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#333333] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !formData.name || !formData.scriptId}
              className="flex-1 bg-gradient-to-r from-[#e67e50] to-[#d46d3f] text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-[#e67e50]/20 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}