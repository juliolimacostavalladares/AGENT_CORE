import { useState, useEffect } from 'react'
import { Plus, Play, Pause, Clock, Trash2, Activity, CheckCircle, XCircle, CalendarClock, CalendarRange, CheckCircle2, AlertCircle } from 'lucide-react'
import { automationApi } from '../services/api'
import { JobCreateModal } from '../components/JobCreateModal'
import { JobEditModal } from '../components/JobEditModal'

interface Job {
  id: string
  name: string
  scriptId: string
  scriptName: string
  schedule: string
  enabled: boolean
  lastRun: string | null
  nextRun: string
  status: 'pending' | 'running' | 'completed' | 'failed'
}

interface Stats {
  totalJobs: number
  activeJobs: number
  runningJobs: number
  completedToday: number
  failedToday: number
}

export default function Schedules() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [scripts, setScripts] = useState<{ id: string; name: string }[]>([])
  const [stats, setStats] = useState<Stats>({
    totalJobs: 0,
    activeJobs: 0,
    runningJobs: 0,
    completedToday: 0,
    failedToday: 0
  })
  const [loadingJobs, setLoadingJobs] = useState(true)
  const [loadingScripts, setLoadingScripts] = useState(true)
  const [loadingStats, setLoadingStats] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editJobId, setEditJobId] = useState<string | null>(null)

  const parseSchedule = (schedule: string) => {
    if (schedule.startsWith('*/')) {
      const mins = schedule.split(' ')[0].replace('*/', '')
      return `Every ${mins} mins`
    }
    if (schedule.startsWith('0 ')) {
      const hour = schedule.split(' ')[1]
      return `Daily at ${hour}:00`
    }
    return schedule
  }

  useEffect(() => {
    fetchAllData()
  }, [])

  const fetchAllData = async () => {
    try {
      setLoadingJobs(true)
      setLoadingScripts(true)
      setLoadingStats(true)

      const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'
      const token = localStorage.getItem('token')
      
      const [jobsData, scriptsRes, statsData] = await Promise.all([
        automationApi.getAll(),
        fetch(`${API_URL}/api/scripts`, { headers: { 'Authorization': `Bearer ${token}` } }),
        automationApi.getStats()
      ])

      const scriptsData = await scriptsRes.json()

      setJobs(jobsData || [])
      setScripts(scriptsData || [])
      setStats(statsData || {
        totalJobs: 0,
        activeJobs: 0,
        runningJobs: 0,
        completedToday: 0,
        failedToday: 0
      })
    } catch (err) {
      console.error('Failed to fetch automation data:', err)
    } finally {
      setLoadingJobs(false)
      setLoadingScripts(false)
      setLoadingStats(false)
    }
  }

  const handleEditJob = (jobId: string) => {
    setEditJobId(jobId)
    setShowEditModal(true)
  }

  const toggleJob = async (id: string) => {
    try {
      await automationApi.toggle(id)
      fetchAllData()
    } catch (err: any) {
      alert(err.message)
    }
  }

  const deleteJob = async (id: string) => {
    if (!confirm('Delete this scheduled task?')) return
    try {
      await automationApi.delete(id)
      fetchAllData()
    } catch (err: any) {
      alert(err.message)
    }
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <CalendarClock className="w-8 h-8 text-[#e67e50]" />
            Agent Schedules
          </h1>
          <p className="text-gray-400 mt-1">Configure automated execution timelines for your AI Agents.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-gradient-to-r from-[#e67e50] to-[#d46d3f] text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 hover:opacity-90 transition-all shadow-lg shadow-[#e67e50]/20"
        >
          <Plus className="w-4 h-4" />
          New Schedule
        </button>
      </div>

      {(loadingJobs || loadingScripts || loadingStats) ? (
        <div className="grid grid-cols-5 gap-4 mb-8">
          {[0, 1, 2, 3, 4].map(i => (
            <div key={i} className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl animate-pulse">
              <div className="w-24 h-4 bg-[#333333] rounded mb-4"></div>
              <div className="w-12 h-8 bg-[#333333] rounded"></div>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Premium Stats */}
          <div className="grid grid-cols-5 gap-4 mb-8">
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
              <div className="flex items-center gap-2 text-gray-400 mb-2">
                <CalendarRange className="w-4 h-4 text-[#e67e50]" />
                <span className="text-xs font-semibold uppercase tracking-wider">Total Schedules</span>
              </div>
              <p className="text-3xl font-bold text-white">{stats.totalJobs}</p>
            </div>
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
              <div className="flex items-center gap-2 text-green-500 mb-2">
                <Activity className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Active</span>
              </div>
              <p className="text-3xl font-bold text-white">{stats.activeJobs}</p>
            </div>
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
              <div className="flex items-center gap-2 text-blue-500 mb-2">
                <Play className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Running Now</span>
              </div>
              <p className="text-3xl font-bold text-white">{stats.runningJobs}</p>
            </div>
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
              <div className="flex items-center gap-2 text-green-500 mb-2">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Completed Today</span>
              </div>
              <p className="text-3xl font-bold text-white">{stats.completedToday}</p>
            </div>
            <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl p-5 shadow-xl">
              <div className="flex items-center gap-2 text-red-500 mb-2">
                <AlertCircle className="w-4 h-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">Failed Today</span>
              </div>
              <p className="text-3xl font-bold text-white">{stats.failedToday}</p>
            </div>
          </div>

          {/* Schedules List */}
          <div className="bg-[#1c1b1b]/80 backdrop-blur-md border border-[#333333] rounded-2xl shadow-xl overflow-hidden">
            <div className="p-5 border-b border-[#333333] bg-[#131313]/50">
              <h2 className="text-lg font-semibold text-white">Scheduled Tasks</h2>
            </div>

            {jobs.length === 0 ? (
              <div className="p-16 text-center text-gray-500 flex flex-col items-center">
                <div className="w-20 h-20 bg-[#252525] rounded-full flex items-center justify-center mb-6 shadow-inner">
                  <CalendarClock className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-medium text-white mb-2">No Schedules Found</h3>
                <p className="max-w-md mb-6">Create your first schedule to run AI Agents automatically on a defined timeline.</p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="text-[#e67e50] font-medium hover:text-[#d46d3f]"
                >
                  Create Schedule
                </button>
              </div>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[#131313]/80 backdrop-blur-md border-b border-[#333333]">
                    <tr>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider pl-6">Schedule Name</th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Agent Task</th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Timeline</th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Last Run</th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Next Run</th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                      <th className="p-4 text-xs font-semibold text-gray-400 uppercase tracking-wider pr-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#333333]/50">
                    {jobs.map((job) => {
                      const script = scripts.find(s => s.id === job.scriptId)
                      return (
                        <tr key={job.id} className="hover:bg-[#252525]/80 transition-colors">
                          <td className="p-4 pl-6">
                            <div className="flex items-center gap-3">
                              <button 
                                onClick={() => toggleJob(job.id)}
                                className={`w-10 h-6 rounded-full transition-colors relative flex-shrink-0 ${job.enabled ? 'bg-[#e67e50]' : 'bg-[#333333]'}`}
                              >
                                <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${job.enabled ? 'left-5' : 'left-1'}`}></div>
                              </button>
                              <span className="text-white font-medium text-sm">{job.name}</span>
                            </div>
                          </td>
                          <td className="p-4 text-sm text-gray-300">
                            <span className="bg-[#333333]/50 px-2.5 py-1 rounded-md text-xs font-mono">{script?.name || 'Unknown Task'}</span>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-1.5 text-gray-400">
                              <Clock className="w-3.5 h-3.5" />
                              <span className="text-sm font-medium">{parseSchedule(job.schedule)}</span>
                            </div>
                          </td>
                          <td className="p-4 text-sm text-gray-500">{job.lastRun || <span className="italic">Never</span>}</td>
                          <td className="p-4 text-sm font-medium text-gray-300">{job.nextRun}</td>
                          <td className="p-4">
                            <span className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                              job.status === 'running' ? 'text-blue-400 bg-blue-500/10 border-blue-500/20' :
                              job.status === 'completed' ? 'text-green-400 bg-green-500/10 border-green-500/20' :
                              job.status === 'failed' ? 'text-red-400 bg-red-500/10 border-red-500/20' :
                              'text-gray-400 bg-gray-500/10 border-gray-500/20'
                            }`}>
                              {job.status}
                            </span>
                          </td>
                          <td className="p-4 pr-6">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEditJob(job.id)}
                                className="p-2 text-gray-400 hover:text-white hover:bg-[#333333] rounded-lg transition-colors"
                                title="Edit Schedule"
                              >
                                <svg className="w-4 h-4" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                                  <path d="m15 5 4 4" />
                                </svg>
                              </button>
                              <button
                                onClick={() => deleteJob(job.id)}
                                className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                                title="Delete Schedule"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modals */}
      <JobCreateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onJobCreated={() => {
          setShowCreateModal(false)
          fetchAllData()
        }}
      />
      <JobEditModal
        isOpen={showEditModal}
        jobId={editJobId}
        onClose={() => {
          setShowEditModal(false)
          setEditJobId(null)
        }}
        onJobUpdated={() => {
          setShowEditModal(false)
          setEditJobId(null)
          fetchAllData()
        }}
      />
    </div>
  )
}
