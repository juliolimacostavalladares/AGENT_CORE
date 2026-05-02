import { Outlet, Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Server,
  Users,
  Bot,
  Clock,
  Settings,
  Box
} from 'lucide-react'

const menuItems = [
  { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/proxies', icon: Server, label: 'Proxy Pools' },
  { path: '/accounts', icon: Users, label: 'Accounts' },
  { path: '/scripts', icon: Bot, label: 'Executions' },
  { path: '/automation', icon: Clock, label: 'Schedules' },
]

export default function App() {
  const location = useLocation()

  return (
    <div className="flex h-screen bg-[#131313]">
      {/* Sidebar */}
      <aside className="w-64 bg-[#131313] border-r border-[#333333] flex flex-col">
        {/* Logo */}
        <div className="p-5 border-b border-[#333333] bg-[#1c1b1b]/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#e67e50] to-[#d46d3f] flex items-center justify-center shadow-lg shadow-[#e67e50]/20">
              <Box className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-white tracking-wide">AGENT_CORE</h1>
              <p className="text-xs text-[#e67e50] font-medium tracking-wider uppercase">v2.0.0</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon
              const isActive = location.pathname === item.path
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                        ? 'bg-gradient-to-r from-[#e67e50]/15 to-transparent text-white shadow-sm'
                        : 'text-gray-400 hover:text-white hover:bg-[#1c1b1b]'
                      }`}
                  >
                    <Icon className={`w-5 h-5 ${isActive ? 'text-[#e67e50]' : ''}`} />
                    <span className="text-sm font-medium">{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Settings */}
        <div className="p-4 border-t border-[#333333] bg-[#1c1b1b]/30">
          <Link
            to="/settings"
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-gray-400 hover:text-white hover:bg-[#1c1b1b] transition-all duration-200"
          >
            <Settings className="w-5 h-5" />
            <span className="text-sm font-medium">Settings</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
