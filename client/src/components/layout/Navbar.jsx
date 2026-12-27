
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { logout } from '../../features/auth/authSlice';
import { NAV_ITEMS } from '../../utils/leagueData';
import LeagueLogo from '../home/LeagueLogo';
import StatusBadge from '../common/StatusBadge';

function isActive(item, pathname) {
  return pathname === item.to;
}

export default function Navbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const { user } = useSelector((state) => state.auth);
  const connected = useSelector((state) => state.app.socketConnected);

  const onMatchPage = pathname.startsWith('/match/');

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const linkClass = (active) =>
    `relative shrink-0 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors duration-200 sm:text-xs ${
      active
        ? 'text-lime-400'
        : 'text-[#a3a89c] hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-line bg-ink/90 backdrop-blur-xl">
      {/* Main Navbar */}
      <div className="kb-gutter">
        <div className="flex min-h-[68px] items-center justify-between gap-3 sm:min-h-[74px] sm:gap-5">
          {/* Logo */}
          <div className="min-w-0 shrink-0">
            <LeagueLogo />
          </div>

          {/* Desktop Navigation */}
          <nav
            aria-label="Main navigation"
            className="hidden min-w-0 flex-1 items-center justify-center gap-5 xl:gap-8 lg:flex"
          >
            {NAV_ITEMS.map((item) => {
              const active = isActive(item, pathname);

              return (
                <Link
                  key={item.id}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={linkClass(active)}
                >
                  {item.label}

                  {active && (
                    <span
                      className="absolute -bottom-[13px] left-0 h-[2px] w-full bg-lime-400"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              );
            })}

            {user?.role === 'admin' && (
              <Link
                to="/admin"
                aria-current={pathname === '/admin' ? 'page' : undefined}
                className={linkClass(pathname === '/admin')}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin
                </span>
              </Link>
            )}
          </nav>

          {/* Authentication Actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {onMatchPage && (
              <div className="hidden 2xl:block">
                <StatusBadge connected={connected} />
              </div>
            )}

            {user ? (
              <>
                <span className="hidden max-w-[130px] truncate text-xs font-medium text-slate-300 xl:block">
                  {user.name}
                </span>

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Log out"
                  className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[3px] border border-line px-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#a3a89c] transition hover:border-lime-400/50 hover:text-white sm:px-3"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Logout</span>
                </button>

                <Link
                  to="/leaderboard"
                  className="inline-flex min-h-9 items-center justify-center whitespace-nowrap bg-lime-400 px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-ink transition hover:bg-lime-300 sm:px-4 sm:text-xs"
                >
                  My League
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex min-h-9 items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#a3a89c] transition hover:text-white sm:text-xs"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Login</span>
                </Link>

                <Link
                  to="/signup"
                  className="inline-flex min-h-9 items-center justify-center whitespace-nowrap bg-lime-400 px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-ink transition hover:bg-lime-300 sm:px-5 sm:text-xs"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-6 overflow-x-auto border-t border-line/70 px-4 py-3 sm:px-6 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(item, pathname);

          return (
            <Link
              key={item.id}
              to={item.to}
              aria-current={active ? 'page' : undefined}
              className={linkClass(active)}
            >
              {item.label}
            </Link>
          );
        })}

        {user?.role === 'admin' && (
          <Link
            to="/admin"
            aria-current={pathname === '/admin' ? 'page' : undefined}
            className={linkClass(pathname === '/admin')}
          >
            Admin
          </Link>
        )}
      </nav>
    </header>
  );
}
