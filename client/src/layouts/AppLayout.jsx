import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate
} from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardCheck,
  Target,
  Map,
  FolderKanban,
  TrendingUp,
  Briefcase,
  ArrowLeftRight,
  BookOpen,
  BarChart3,
  User,
  LogOut,
  Menu,
  X,
  FileText,
  Bot,
  History,
  Bookmark,
  Compass,
  ChevronDown,
  Layers3,
  Search
} from "lucide-react";

import GlobalSearch from "../components/GlobalSearch";
import NotificationBell from "../components/NotificationBell";
import { useAuth } from "../context/AuthContext.jsx";

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const moreRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAiAssistantPage = location.pathname === "/ai-assistant";

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
    setProfileOpen(false);
    setSearchOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (moreRef.current && !moreRef.current.contains(event.target)) {
        setMoreOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }

    navigate("/login", { replace: true });
  };

  const primaryLinks = [
    { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { label: "Skill Gap", path: "/skill-gap", icon: Target },
    { label: "Roadmap", path: "/career-roadmap", icon: Map },
    { label: "Projects", path: "/projects", icon: FolderKanban },
    { label: "Resume Analysis", path: "/resume-analysis", icon: FileText },
    { label: "AI Assistant", path: "/ai-assistant", icon: Bot }
  ];

  const secondaryLinks = [
    { label: "My Skills", path: "/skills", icon: Layers3 },
    { label: "Assessment", path: "/assessment", icon: ClipboardCheck },
    { label: "Progress", path: "/progress", icon: TrendingUp },
    { label: "Careers", path: "/careers", icon: Briefcase },
    { label: "Compare Roles", path: "/role-comparison", icon: ArrowLeftRight },
    { label: "Resources", path: "/resources", icon: BookOpen },
    { label: "Analytics", path: "/analytics", icon: BarChart3 },
    { label: "Activity", path: "/activity", icon: History },
    { label: "Saved", path: "/saved", icon: Bookmark },
    { label: "Profile", path: "/profile", icon: User }
  ];

  const allLinks = [...primaryLinks, ...secondaryLinks];

  const userInitials = (user?.name || "SP")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  return (
    <div className="min-h-screen bg-transparent text-white">
      {/* ==================================================
          TOP HORIZONTAL NAVIGATION BAR
          ================================================== */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060913]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left: Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex lg:hidden items-center justify-center rounded-xl border border-slate-800 bg-slate-900/80 p-2 text-slate-300 hover:text-white"
            >
              <Menu size={19} />
            </button>

            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-2.5 text-left"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-sm">
                <Compass size={19} />
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-base font-bold tracking-tight text-white">
                  Skill<span className="text-blue-400">Path</span>
                </span>
                <span className="hidden xl:block text-[10px] font-medium text-slate-400">
                  Student Career Planner
                </span>
              </span>
            </button>
          </div>

          {/* Center: Pill Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-1 rounded-full border border-slate-800/90 bg-slate-900/75 px-1.5 py-1"
          >
            {primaryLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  `px-3.5 py-1.5 rounded-full text-xs font-semibold transition whitespace-nowrap ${
                    isActive
                      ? "bg-blue-600/25 text-blue-300 border border-blue-500/35"
                      : "text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}

            {/* More Dropdown for all remaining routes */}
            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  secondaryLinks.some((s) => location.pathname === s.path)
                    ? "bg-blue-600/25 text-blue-300 border border-blue-500/35"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent"
                }`}
              >
                <span>More</span>
                <ChevronDown size={13} />
              </button>

              {moreOpen && (
                <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-slate-800 bg-[#0b101d]/95 p-2 shadow-2xl backdrop-blur-xl z-50">
                  {secondaryLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) =>
                          `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                            isActive
                              ? "bg-blue-600/20 text-blue-300"
                              : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                          }`
                        }
                      >
                        <Icon size={15} />
                        <span>{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Right: Search, Notifications, User Profile / Logout */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Search Popover */}
            <div className="relative" ref={searchRef}>
              <button
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Search careers, skills, projects"
                title="Search"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/75 text-slate-300 transition hover:border-blue-500/40 hover:text-white"
              >
                <Search size={16} />
              </button>

              {searchOpen && (
                <div className="absolute right-0 top-full mt-2 w-[320px] sm:w-[420px] rounded-2xl border border-slate-800 bg-[#0b101d]/95 p-3 shadow-2xl backdrop-blur-xl z-50">
                  <GlobalSearch />
                </div>
              )}
            </div>

            <NotificationBell />

            {/* User Avatar & Account Menu */}
            {user && (
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/80 py-1 pl-1 pr-2.5 transition hover:border-blue-500/40"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-bold text-white">
                    {userInitials}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold text-slate-200 max-w-[110px] truncate">
                    {user.name}
                  </span>
                  <ChevronDown size={13} className="text-slate-400" />
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-slate-800 bg-[#0b101d]/95 p-2 shadow-2xl backdrop-blur-xl z-50">
                    <div className="border-b border-slate-800 px-3 py-2 mb-1.5">
                      <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                      <p className="text-[11px] text-slate-400 capitalize">
                        {user.role || "student"}
                      </p>
                    </div>

                    <NavLink
                      to="/profile"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white"
                    >
                      <User size={15} />
                      <span>Profile &amp; Settings</span>
                    </NavLink>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300"
                    >
                      <LogOut size={15} />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ==================================================
          MOBILE / TABLET DRAWER NAVIGATION
          ================================================== */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <aside className="relative z-10 flex w-72 max-w-[84vw] flex-col border-r border-slate-800 bg-[#080d1a]">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <span className="text-lg font-bold text-white">
                Skill<span className="text-blue-400">Path</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:text-white"
              >
                <X size={19} />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {allLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.path}
                    to={link.path}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                        isActive
                          ? "bg-blue-600/20 text-blue-300 border border-blue-500/30"
                          : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                      }`
                    }
                  >
                    <Icon size={17} />
                    <span>{link.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="border-t border-slate-800 p-3">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/10"
              >
                <LogOut size={17} />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ==================================================
          MAIN ROUTE CONTENT
          ================================================== */}
      <main>
        <Outlet />
      </main>

      {/* Subtle Floating AI Career Assistant Shortcut */}
      {!isAiAssistantPage && (
        <Link
          to="/ai-assistant"
          title="AI Career Assistant — Your Personal AI Career Mentor"
          aria-label="Open AI Career Assistant"
          className="fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-600/90 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-blue-950/50 backdrop-blur-md transition hover:bg-blue-500 hover:scale-[1.03]"
        >
          <Bot size={18} />
          <span className="hidden sm:inline">AI Career Assistant</span>
        </Link>
      )}
    </div>
  );
}
