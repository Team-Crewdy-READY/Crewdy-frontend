import { NavLink, Outlet } from 'react-router'
import { LogoutButton } from '@/features/account/LogoutButton'

export function AdminLayout() {
  return (
    <div className="flex min-h-dvh max-md:flex-col">
      <nav aria-label="관리자 메뉴" className="flex shrink-0 flex-col gap-1 border-r border-line bg-white p-4 max-md:flex-row max-md:flex-wrap max-md:border-r-0 max-md:border-b">
        <NavLink
          to="/admin/questions"
          className="flex min-h-touch items-center rounded-lg px-4 aria-[current=page]:bg-selected aria-[current=page]:text-primary-hover"
        >
          문제 목록
        </NavLink>
        <span className="flex min-h-touch items-center px-4 text-disabled-text">파일 등록 (M1)</span>
        <div className="md:mt-auto max-md:ml-auto">
          <LogoutButton />
        </div>
      </nav>
      <main className="flex-1 p-6 max-md:min-w-0 max-md:p-4">
        <Outlet />
      </main>
    </div>
  )
}
