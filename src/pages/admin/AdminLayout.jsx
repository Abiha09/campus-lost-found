import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  ['/admin', 'Summary', true],
  ['/admin/students', 'Students'],
  ['/admin/reports', 'Reports'],
  ['/admin/categories', 'Categories'],
  ['/admin/claims', 'Claims'],
  ['/admin/returned', 'Returned Items'],
]

export default function AdminLayout() {
  return (
    <div>
      <h1 className="mb-3 text-2xl font-bold">Admin Panel</h1>
      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map(([to, label, end]) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `rounded-lg px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-indigo-600 text-white' : 'bg-white text-gray-700 shadow'}`
            }
          >
            {label}
          </NavLink>
        ))}
      </div>
      <Outlet />
    </div>
  )
}
