import {
  LayoutDashboard,
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  Tags,
  BarChart3,
  Settings,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const menuItems = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Despesas', path: '/despesas', icon: ArrowDownCircle },
  { label: 'Entradas', path: '/entradas', icon: ArrowUpCircle },
  { label: 'Contas', path: '/contas', icon: Wallet },
  { label: 'Categorias', path: '/categorias', icon: Tags },
  { label: 'Relatórios', path: '/relatorios', icon: BarChart3 },
  { label: 'Configurações', path: '/configuracoes', icon: Settings },
]

type SidebarProps = {
  onNavigate?: () => void
}

export function Sidebar({ onNavigate }: SidebarProps) {
  return (
    <aside className="flex min-h-screen h-full w-64 shrink-0 flex-col bg-slate-950 p-5 text-white">
      <div className="mb-10">
        <h1 className="text-x font-bold">
          <span className="text-purple-400">WEV Controle</span> Financeiro
        </h1>

        <p className="mt-1 text-xs text-slate-400">
          Gestão financeira pessoal
        </p>
      </div>

      <nav className="flex-1 space-y-2">
        {menuItems.map(({ label, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition-colors ${
                isActive
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Icon size={19} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-800 pt-5 text-xs text-slate-500">
        Controle Financeiro Local
      </div>
    </aside>
  )
}
