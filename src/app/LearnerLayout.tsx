import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { Icon } from '@/shared/ui/Icon'

const menu = [
  { to: '/', label: '홈' },
  { to: '/reviews', label: '오답 복습' },
  { to: '/words', label: '어휘' },
  { to: '/progress', label: '내 학습 현황' },
]

/** 휴대폰 화면. 안에 보일 것을 넣지 않으면 경로의 화면을 보인다. 메뉴는 menu를 켠 화면에만 있고, 그 안에서도 SolvingFrame이 있으면 숨는다. */
export function LearnerLayout({ showMenu = false, children = <Outlet /> }: { showMenu?: boolean; children?: ReactNode }) {
  return (
    <div className="group flex min-h-dvh flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-learner items-center gap-2 px-4 py-3 font-bold">
          <span className="rounded-lg bg-primary p-2 text-white">
            <Icon name="book" />
          </span>
          <span>
            Crewdy <span className="text-primary">TOEIC</span>
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-learner flex-1 px-4 py-6">
        {children}
      </main>
      {showMenu && (
        <nav aria-label="학습자 메뉴" className="sticky bottom-0 border-t border-line bg-white group-has-[[data-solving]]:hidden">
          <div className="mx-auto flex max-w-learner">
            {menu.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end
                className="flex min-h-touch flex-1 items-center justify-center py-2 text-small aria-[current=page]:bg-selected aria-[current=page]:text-primary-hover"
              >
                {label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
