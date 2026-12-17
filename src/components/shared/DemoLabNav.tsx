import { NavLink } from 'react-router-dom'
import { FlaskConical, GitCompare, PlayCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

const DEMO_LAB_TABS = [
  { label: 'Memory Impact Lab', to: '/demo', icon: PlayCircle },
  { label: 'Incident Simulator', to: '/app/simulator', icon: FlaskConical },
  { label: 'Memory Comparison', to: '/app/comparison', icon: GitCompare },
]

export function DemoLabNav() {
  return (
    <div
      role="navigation"
      aria-label="Memory Impact Lab sections"
      className="inline-flex flex-wrap items-center gap-1 rounded-[10px] border border-[#DDE5E0] bg-white p-1"
    >
      {DEMO_LAB_TABS.map((tab) => {
        const Icon = tab.icon
        return (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              cn(
                'inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-xs font-medium transition-colors duration-150',
                isActive
                  ? 'bg-[#E3EFE9] text-[#356859]'
                  : 'text-[#566760] hover:text-[#182824] hover:bg-[#F6F8F7]',
              )
            }
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{tab.label}</span>
          </NavLink>
        )
      })}
    </div>
  )
}
