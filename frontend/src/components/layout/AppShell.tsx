import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/', label: 'Hjem' },
    { to: '/browse/containers', label: 'Containere' },
    { to: '/browse/categories', label: 'Kategorier' },
    { to: '/log', label: 'Logg vare' },
  ];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Top nav */}
      <header className="bg-blue-700 text-white sticky top-0 z-10 shadow-md">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to="/" className="font-bold text-lg tracking-tight">
            NittedalLager
          </Link>
          <div className="flex items-center gap-3">
            {user?.role === 'admin' && (
              <Link to="/admin/containers" className="text-sm text-blue-200 hover:text-white">
                Admin
              </Link>
            )}
            {user?.picture_url ? (
              <button onClick={handleLogout} title="Logg ut">
                <img
                  src={user.picture_url}
                  alt={user.name}
                  className="w-8 h-8 rounded-full border-2 border-blue-400"
                />
              </button>
            ) : (
              <button
                onClick={handleLogout}
                className="text-sm text-blue-200 hover:text-white"
              >
                Logg ut
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4 pb-20 md:pb-4">
        {children}
      </main>

      {/* Mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-gray-200 z-10">
        <div className="grid grid-cols-4">
          {navLinks.map((link) => {
            const active = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`flex flex-col items-center py-2 text-xs gap-0.5 ${
                  active ? 'text-blue-700 font-semibold' : 'text-gray-500'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
