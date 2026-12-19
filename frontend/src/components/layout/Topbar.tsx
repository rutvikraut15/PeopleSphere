import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  Building2,
  CalendarClock,
  CalendarOff,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserCircle,
  UserPlus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { employeeService, notificationService } from '../../services/hrmsService';
import type { Employee, NotificationItem, NotificationType } from '../../types';
import { formatRelativeTime } from '../../utils/formatters';
import { Avatar } from '../common/Avatar';
import { Badge } from '../common/Badge';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

interface BreadcrumbSegment {
  label: string;
  to?: string;
}

function getBreadcrumbs(pathname: string): BreadcrumbSegment[] {
  if (pathname.startsWith('/employees/')) {
    return [
      { label: 'Workspace', to: '/dashboard' },
      { label: 'Employees', to: '/employees' },
      { label: 'Employee Profile' },
    ];
  }
  if (pathname.startsWith('/employees')) {
    return [{ label: 'Workspace', to: '/dashboard' }, { label: 'Employee Directory' }];
  }
  if (pathname.startsWith('/departments/')) {
    return [
      { label: 'Workspace', to: '/dashboard' },
      { label: 'Departments', to: '/departments' },
      { label: 'Department Details' },
    ];
  }
  if (pathname.startsWith('/departments')) {
    return [{ label: 'Workspace', to: '/dashboard' }, { label: 'Departments' }];
  }
  if (pathname.startsWith('/attendance')) {
    return [{ label: 'Operations', to: '/dashboard' }, { label: 'Attendance' }];
  }
  if (pathname.startsWith('/leaves')) {
    return [{ label: 'Operations', to: '/dashboard' }, { label: 'Leave Requests' }];
  }
  if (pathname.startsWith('/payroll')) {
    return [{ label: 'Operations', to: '/dashboard' }, { label: 'Payroll & Payslips' }];
  }
  if (pathname.startsWith('/settings/users')) {
    return [{ label: 'Administration', to: '/dashboard' }, { label: 'User & Role Access' }];
  }
  if (pathname.startsWith('/profile')) {
    return [{ label: 'Account', to: '/dashboard' }, { label: 'My Profile' }];
  }
  return [{ label: 'Workspace', to: '/dashboard' }, { label: 'Overview' }];
}

const NOTIF_ICON: Record<NotificationType, React.ReactNode> = {
  EMPLOYEE_CREATED: <UserPlus className="h-3.5 w-3.5 text-indigo" />,
  LEAVE_REQUESTED: <CalendarOff className="h-3.5 w-3.5 text-status-warning" />,
  LEAVE_APPROVED: <CalendarOff className="h-3.5 w-3.5 text-status-success" />,
  LEAVE_REJECTED: <CalendarOff className="h-3.5 w-3.5 text-status-danger" />,
  PAYROLL_GENERATED: <CreditCard className="h-3.5 w-3.5 text-teal-600" />,
  SYSTEM: <Bell className="h-3.5 w-3.5 text-ink-muted" />,
};

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const { user, isAdminOrHr, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Employee[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const breadcrumbs = useMemo(() => getBreadcrumbs(location.pathname), [location.pathname]);

  const quickNavItems = useMemo(
    () =>
      [
        { label: 'Overview Dashboard', to: '/dashboard', icon: LayoutDashboard, visible: true },
        { label: 'Employee Directory', to: '/employees', icon: Users, visible: isAdminOrHr },
        { label: 'Departments', to: '/departments', icon: Building2, visible: true },
        { label: 'Attendance & Timecard', to: '/attendance', icon: CalendarClock, visible: true },
        { label: 'Leave Requests', to: '/leaves', icon: CalendarOff, visible: true },
        { label: 'Payroll & Payslips', to: '/payroll', icon: CreditCard, visible: true },
        { label: 'User & Role Access', to: '/settings/users', icon: ShieldCheck, visible: isAdmin },
        { label: 'My Profile', to: '/profile', icon: UserCircle, visible: true },
      ].filter((item) => item.visible),
    [isAdminOrHr, isAdmin]
  );

  const filteredQuickNav = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return [];
    return quickNavItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [quickNavItems, searchTerm]);

  const loadNotifications = async () => {
    try {
      const [items, count] = await Promise.all([
        notificationService.getAll(12),
        notificationService.getUnreadCount(),
      ]);
      setNotifications(items);
      setUnreadCount(count);
    } catch {
      // Silently ignore background notification polling failure
    }
  };

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    };
    const handleKeyShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKeyShortcut);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKeyShortcut);
    };
  }, []);

  useEffect(() => {
    if (!isAdminOrHr || searchTerm.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const handle = setTimeout(async () => {
      try {
        const res = await employeeService.search({ query: searchTerm.trim(), page: 0, size: 5 });
        setSearchResults(res.content);
        setSearchOpen(true);
      } catch {
        setSearchResults([]);
      }
    }, 200);
    return () => clearTimeout(handle);
  }, [searchTerm, isAdminOrHr]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    setSearchOpen(false);
    if (isAdminOrHr) {
      navigate(`/employees?query=${encodeURIComponent(searchTerm.trim())}`);
    } else if (filteredQuickNav.length > 0) {
      navigate(filteredQuickNav[0].to);
      setSearchTerm('');
    }
  };

  const handleMarkAsRead = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        await notificationService.markAsRead(item.notificationId);
        setNotifications((prev) =>
          prev.map((n) => (n.notificationId === item.notificationId ? { ...n, read: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore error
      }
    }
    if (item.link) {
      setNotifOpen(false);
      navigate(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore error
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const showSearchDropdown = searchOpen && searchTerm.trim().length >= 2;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-white/90 backdrop-blur-md px-4 sm:px-6 lg:px-8">
      {/* Left: Mobile trigger + Breadcrumbs */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink-secondary hover:bg-surface-muted transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav aria-label="Breadcrumb" className="hidden md:flex items-center gap-1.5 text-xs min-w-0">
          <span className="font-display font-semibold text-ink-muted">PeopleSphere</span>
          {breadcrumbs.map((seg, idx) => (
            <React.Fragment key={seg.label}>
              <ChevronRight className="h-3.5 w-3.5 text-ink-subtle shrink-0" />
              {seg.to && idx < breadcrumbs.length - 1 ? (
                <Link
                  to={seg.to}
                  className="text-ink-muted hover:text-ink transition-colors truncate"
                >
                  {seg.label}
                </Link>
              ) : (
                <span className="font-semibold text-ink truncate">{seg.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      </div>

      {/* Center / Right: Global Search + Notifications + Profile */}
      <div className="flex items-center gap-2.5 flex-1 md:flex-initial justify-end">
        {/* Global Search */}
        <div ref={searchRef} className="relative w-full max-w-xs sm:w-72 lg:w-80">
          <form onSubmit={handleSearchSubmit}>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              placeholder={isAdminOrHr ? 'Search people...' : 'Jump to...'}
              className="w-full h-9 rounded-lg border border-line bg-surface-muted/80 pl-8 pr-3 sm:pr-12 text-xs text-ink placeholder:text-ink-subtle transition-all focus:border-indigo focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-indigo/15"
            />
            <kbd className="pointer-events-none hidden sm:inline-flex items-center gap-0.5 rounded border border-line bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-ink-muted absolute right-2 top-1/2 -translate-y-1/2">
              ⌘K
            </kbd>
          </form>

          {showSearchDropdown && (
            <div className="fixed sm:absolute left-4 right-4 sm:left-0 sm:right-0 top-[60px] sm:top-auto sm:mt-2 rounded-xl border border-line bg-white shadow-popover overflow-hidden z-40 animate-slide-down">
              {searchResults.length > 0 && (
                <div>
                  <div className="border-b border-line bg-surface-muted px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    Employees
                  </div>
                  <ul className="divide-y divide-line/70">
                    {searchResults.map((emp) => (
                      <li key={emp.employeeId}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchOpen(false);
                            setSearchTerm('');
                            navigate(`/employees/${emp.employeeId}`);
                          }}
                          className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-indigo-50/40 transition-colors"
                        >
                          <Avatar name={emp.fullName} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-ink truncate">{emp.fullName}</p>
                            <p className="text-[11px] text-ink-muted truncate">
                              {emp.designation} · {emp.departmentName}
                            </p>
                          </div>
                          <span className="text-[11px] font-mono text-ink-muted">{emp.employeeCode}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {filteredQuickNav.length > 0 && (
                <div className={searchResults.length > 0 ? 'border-t border-line' : ''}>
                  <div className="border-b border-line bg-surface-muted px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-muted">
                    Quick Navigation
                  </div>
                  <ul className="p-1.5 space-y-0.5">
                    {filteredQuickNav.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.to}>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchOpen(false);
                              setSearchTerm('');
                              navigate(item.to);
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors"
                          >
                            <span className="flex items-center gap-2">
                              <Icon className="h-3.5 w-3.5 text-indigo" />
                              {item.label}
                            </span>
                            <ArrowRight className="h-3 w-3 text-ink-subtle" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              {searchResults.length === 0 && filteredQuickNav.length === 0 && (
                <div className="px-4 py-6 text-center text-xs text-ink-muted">
                  No matching people or pages for &ldquo;{searchTerm.trim()}&rdquo;.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              if (next) loadNotifications();
            }}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink-secondary shadow-xs hover:bg-surface-muted hover:text-ink transition-colors"
            aria-label="Open notifications"
            aria-expanded={notifOpen}
            aria-haspopup="menu"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="fixed sm:absolute right-4 sm:right-0 left-4 sm:left-auto top-[60px] sm:top-auto sm:mt-2 sm:w-96 rounded-xl border border-line bg-white shadow-popover overflow-hidden z-40 animate-slide-down">
              <div className="flex items-center justify-between border-b border-line bg-surface-muted/70 px-4 py-3">
                <div>
                  <h4 className="font-display text-sm font-bold text-ink">Notifications</h4>
                  <p className="text-[11px] text-ink-muted">
                    {unreadCount > 0 ? `${unreadCount} unread update(s)` : 'All caught up'}
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-indigo hover:bg-indigo-50 transition-colors"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-line/70">
                {notifications.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <Bell className="h-6 w-6 text-ink-subtle mx-auto mb-2" />
                    <p className="text-xs font-medium text-ink-secondary">No notifications yet</p>
                    <p className="mt-0.5 text-[11px] text-ink-muted">
                      HR activity and approval updates will appear here.
                    </p>
                  </div>
                ) : (
                  notifications.map((item) => (
                    <button
                      key={item.notificationId}
                      type="button"
                      onClick={() => handleMarkAsRead(item)}
                      className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted ${
                        !item.read ? 'bg-indigo-50/35' : ''
                      }`}
                    >
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-muted border border-line">
                        {NOTIF_ICON[item.type] || NOTIF_ICON.SYSTEM}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-ink truncate">{item.title}</p>
                          <span className="text-[11px] text-ink-muted shrink-0">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                          {item.message}
                        </p>
                      </div>
                      {!item.read && (
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-teal-600" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 rounded-lg border border-line bg-white py-1 pl-1.5 pr-2.5 shadow-xs hover:bg-surface-muted hover:border-line-strong transition-all"
            aria-label="Open account menu"
            aria-expanded={profileOpen}
            aria-haspopup="menu"
          >
            <Avatar name={user?.fullName || user?.username || 'User'} size="sm" statusDot="online" />
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-ink leading-tight">
                {user?.fullName || user?.username}
              </p>
              <p className="text-[10px] font-medium text-ink-muted leading-tight">{user?.role}</p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl border border-line bg-white shadow-popover overflow-hidden z-40 animate-slide-down">
              <div className="border-b border-line bg-surface-muted/70 px-4 py-3">
                <p className="font-display text-sm font-bold text-ink truncate">{user?.fullName}</p>
                <p className="text-xs text-ink-muted truncate">{user?.email}</p>
                <div className="mt-2">
                  <Badge value={user?.role || 'EMPLOYEE'} />
                </div>
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/profile');
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors"
                >
                  <UserCircle className="h-4 w-4 text-ink-muted" />
                  My Profile
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings/users');
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-muted hover:text-ink transition-colors"
                  >
                    <ShieldCheck className="h-4 w-4 text-ink-muted" />
                    User &amp; Role Access
                  </button>
                )}
                <div className="my-1 border-t border-line" />
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-status-danger hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
