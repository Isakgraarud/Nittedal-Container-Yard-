import { NavLink, Outlet } from 'react-router-dom';

export function AdminLayout() {
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm px-3 py-1.5 rounded-lg font-medium transition-colors ${
      isActive ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-gray-100'
    }`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-1 flex-wrap">
        <NavLink to="/admin/containers" className={linkClass}>Containere</NavLink>
        <NavLink to="/admin/categories" className={linkClass}>Kategorier</NavLink>
        <NavLink to="/admin/users" className={linkClass}>Brukere</NavLink>
      </div>
      <Outlet />
    </div>
  );
}
