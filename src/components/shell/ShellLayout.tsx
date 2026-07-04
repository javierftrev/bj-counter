import { Outlet } from 'react-router-dom'
import { TopBar } from './TopBar'
import { BottomNav } from './BottomNav'

export function ShellLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-bg pb-20 text-text">
      <TopBar />
      <main className="flex-1">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  )
}
