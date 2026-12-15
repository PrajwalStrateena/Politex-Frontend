import { NavLink, useNavigate } from 'react-router'
import { cn } from '@/lib/utils'
import { MASTER_GROUPS, masters } from '../configs'

/** Left list of masters (a select on small screens) */
export function MasterListNav({ activeKey }: { activeKey: string }) {
  const navigate = useNavigate()

  return (
    <>
      <label className="flex flex-col gap-1 text-xs lg:hidden">
        <span className="font-medium text-muted-foreground">Master</span>
        <select
          value={activeKey}
          onChange={(e) => void navigate(`/masters/${e.target.value}`)}
          className="h-9 rounded-md border bg-card px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          {MASTER_GROUPS.map((group) => (
            <optgroup key={group} label={group}>
              {masters
                .filter((m) => m.group === group)
                .map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.title}
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </label>

      <nav aria-label="Masters" className="hidden lg:sticky lg:top-16 lg:block lg:self-start">
        {MASTER_GROUPS.map((group) => (
          <div key={group} className="mb-3">
            <p className="mb-1 px-2 text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
              {group}
            </p>
            <ul className="flex flex-col gap-0.5">
              {masters
                .filter((m) => m.group === group)
                .map((m) => (
                  <li key={m.key}>
                    <NavLink
                      to={`/masters/${m.key}`}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors',
                          isActive
                            ? 'bg-sidebar-active font-semibold text-sidebar-active-foreground shadow-[inset_3px_0_0_var(--color-accent)]'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                        )
                      }
                    >
                      <m.icon className="size-4 shrink-0" aria-hidden />
                      <span className="truncate">{m.title}</span>
                    </NavLink>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </nav>
    </>
  )
}
