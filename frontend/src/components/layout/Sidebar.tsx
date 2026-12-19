import React, { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Building2,
  CalendarClock,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../common/BrandMark';
import { Avatar } from '../common/Avatar';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  visible: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { user, isAdminOrHr, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const sections: { heading: string; items: NavItem[] }[] = [
    {
      heading: 'Workspace',
      items: [
        { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, visible: true },
        { label: 'Employees', to: '/employees', icon: Users, visible: isAdminOrHr },
        { label: 'Departments', to: '/departments', icon: Building2, visible: true },
        { label: 'My Profile', to: '/profile', icon: UserCircle, visible: !isAdminOrHr },
      ],
    },
    {
      heading: 'Operations',
      items: [
        { label: 'Attendance', to: '/attendance', icon: CalendarClock, visible: true },
        { label: 'Leave Requests', to: '/leaves', icon: CalendarOff, visible: true },
        { label: 'Payroll', to: '/payroll', icon: CreditCard, visible: true },
      ],
    },
    {
      heading: 'Administration',
      items: [
        { label: 'User & Role Access', to: '/settings/users', icon: ShieldCheck, visible: isAdmin },
        { label: 'My Profile', to: '/profile', icon: UserCircle, visible: isAdminOrHr },
      ],
    },
  ];

  const handleSignOut = () => {
    logout();
    navigate('/login');
  };

  const navContent = (isMobile: boolean) => {
    const isExpanded = !collapsed || isMobile;

    return (
      <div className="flex h-full flex-col bg-midnight text-white select-none">
        {/* Brand header */}
        <div
          className={`flex h-16 items-center border-b border-white/[0.08] ${
            isExpanded ? 'justify-between px-4' : 'justify-center px-2 gap-1'
          }`}
        >
          {isExpanded ? (
            <button
              type="button"
              onClick={() => {
                navigate('/dashboard');
                if (isMobile) onCloseMobile();
              }}
              className="text-left focus:outline-none"
            >
              <BrandMark variant="dark" compact={false} subtitle="PeopleSphere OS" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="focus:outline-none"
              title="PeopleSphere"
            >
              <BrandMark variant="dark" compact subtitle="" />
            </button>
          )}

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          ) : isExpanded ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-white transition-colors"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {!isMobile && !isExpanded && (
          <div className="hidden lg:flex justify-center pt-3">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1] hover:text-white transition-colors"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Navigation sections */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Primary navigation">
          {sections.map((section) => {
            const visibleItems = section.items.filter((i) => i.visible);
            if (visibleItems.length === 0) return null;
            return (
              <div key={section.heading}>
                {isExpanded ? (
                  <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400/75">
                    {section.heading}
                  </p>
                ) : (
                  <div className="mx-3 mb-2 border-t border-white/[0.07]" />
                )}
                <ul className="space-y-1">
                  {visibleItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.to}>
                        <NavLink
                          to={item.to}
                          onClick={isMobile ? onCloseMobile : undefined}
                          title={!isExpanded ? item.label : undefined}
                          className={({ isActive }) =>
                            `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-all duration-150 ${
                              isActive
                                ? 'bg-white/[0.11] text-white shadow-xs ring-1 ring-white/10'
                                : 'text-slate-300/85 hover:bg-white/[0.06] hover:text-white'
                            } ${!isExpanded ? 'justify-center px-2' : ''}`
                          }
                        >
                          {({ isActive }) => (
                            <>
                              {isActive && (
                                <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-teal-bright" />
                              )}
                              <Icon
                                strokeWidth={isActive ? 2 : 1.75}
                                className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                                  isActive
                                    ? 'text-teal-bright'
                                    : 'text-slate-400 group-hover:text-slate-200'
                                }`}
                              />
                              {isExpanded && <span className="truncate">{item.label}</span>}
                            </>
                          )}
                        </NavLink>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* User profile & workspace footer */}
        <div className="border-t border-white/[0.08] p-3">
          {isExpanded ? (
            <div className="flex items-center justify-between gap-2.5 rounded-xl bg-white/[0.05] border border-white/[0.08] p-2.5">
              <button
                type="button"
                onClick={() => {
                  navigate('/profile');
                  if (isMobile) onCloseMobile();
                }}
                className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-lg p-0.5 hover:opacity-90 transition-opacity"
              >
                <Avatar name={user?.fullName || user?.username || 'User'} size="sm" statusDot="online" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-white truncate">
                    {user?.fullName || user?.username}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {user?.role === 'ADMIN'
                      ? 'System Admin'
                      : user?.role === 'HR'
                      ? 'HR Manager'
                      : 'Employee'}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-rose-300 transition-colors shrink-0"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/profile')}
                title={user?.fullName || user?.username || 'My Profile'}
                aria-label="My Profile"
                className="rounded-full hover:opacity-90 transition-opacity"
              >
                <Avatar name={user?.fullName || user?.username || 'User'} size="sm" statusDot="online" />
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.08] hover:text-rose-300 transition-colors"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden lg:block shrink-0 border-r border-midnight transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[72px]' : 'w-[256px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-midnight/65 backdrop-blur-[3px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[272px] max-w-[85vw] h-full shadow-modal">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
};
