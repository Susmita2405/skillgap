import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate
} from "react-router-dom";

import {
  History,
  Bookmark
} from "lucide-react"; 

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
  Bot
} from "lucide-react";

import { useState } from "react";

import GlobalSearch from "../components/GlobalSearch";
import NotificationBell from "../components/NotificationBell";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext.jsx";

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] =
    useState(false);

  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAiAssistantPage = location.pathname === "/ai-assistant";

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error("Logout error:", error);
    }

    navigate("/login", { replace: true });
  };

  const links = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard
    },

    {
  label: "Activity",
  path: "/activity",
  icon: History
},

{
  label: "Saved",
  path: "/saved",
  icon: Bookmark
},
    {
      label: "Assessment",
      path: "/assessment",
      icon: ClipboardCheck
    },
    {
      label: "Skill Gap",
      path: "/skill-gap",
      icon: Target
    },

    {
  label: "Resume Analysis",
  path: "/resume-analysis",
  icon: FileText
},
    {
      label: "AI Career Assistant",
      path: "/ai-assistant",
      icon: Bot
    },
    {
      label: "Roadmap",
      path: "/roadmap",
      icon: Map
    },
    {
      label: "Projects",
      path: "/projects",
      icon: FolderKanban
    },
    {
      label: "Progress",
      path: "/progress",
      icon: TrendingUp
    },
    {
      label: "Careers",
      path: "/careers",
      icon: Briefcase
    },
    {
      label: "Compare Roles",
      path: "/role-comparison",
      icon: ArrowLeftRight
    },
    {
      label: "Resources",
      path: "/resources",
      icon: BookOpen
    },
    {
      label: "Analytics",
      path: "/analytics",
      icon: BarChart3
    },
    {
      label: "Profile",
      path: "/profile",
      icon: User
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white">

      {mobileOpen && (
        <div
          onClick={() =>
            setMobileOpen(false)
          }
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed left-0 top-0 bottom-0 z-50 w-72 bg-slate-900 border-r border-slate-800 transform transition-transform lg:translate-x-0 ${
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >

        <div className="h-20 flex items-center justify-between px-6 border-b border-slate-800">

          <button
            onClick={() =>
              navigate("/dashboard")
            }
            className="text-xl font-bold"
          >
            Skill<span className="text-blue-400">Path</span>
          </button>

          <button
            onClick={() =>
              setMobileOpen(false)
            }
            className="lg:hidden"
          >
            <X />
          </button>

        </div>

        <nav className="p-4 space-y-1 overflow-y-auto h-[calc(100%-140px)]">

          {links.map((link) => {
            const Icon = link.icon;

            return (
              <NavLink
                key={link.path}
                to={link.path}
                onClick={() =>
                  setMobileOpen(false)
                }
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl transition ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                {link.label}
              </NavLink>
            );
          })}

        </nav>

        <button
          onClick={handleLogout}
          className="absolute bottom-5 left-4 right-4 flex items-center gap-3 px-4 py-3 rounded-xl text-red-400 hover:bg-red-500/10"
        >
          <LogOut size={19} />
          Logout
        </button>

      </aside>

      <div className="lg:ml-72">

        <header className="h-20 border-b border-slate-800 bg-slate-950/90 backdrop-blur sticky top-0 z-30">

          <div className="h-full px-4 md:px-6 flex items-center gap-4">

            <button
              onClick={() =>
                setMobileOpen(true)
              }
              className="lg:hidden p-2"
            >
              <Menu />
            </button>

            <GlobalSearch />

            <div className="ml-auto flex items-center gap-3">
              <Link
                to="/ai-assistant"
                title="Open AI Career Assistant"
                className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  isAiAssistantPage
                    ? "bg-blue-600 text-white border-blue-500"
                    : "bg-blue-600/15 text-blue-300 border-blue-500/30 hover:bg-blue-600/25 hover:text-white"
                }`}
              >
                <Bot size={15} />
                <span>AI Assistant</span>
              </Link>
              <ThemeToggle />
              <NotificationBell />

              {user && (
                <div className="flex items-center gap-2 pl-3 border-l border-slate-800">
                  <div className="hidden sm:flex flex-col text-right">
                    <span className="text-xs font-semibold text-slate-200 leading-tight">
                      {user.name}
                    </span>
                    <span className="text-[10px] text-slate-400 capitalize">
                      {user.role || "student"}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    title="Sign Out"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-red-500/20 transition cursor-pointer"
                  >
                    <LogOut size={14} />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                </div>
              )}
            </div>

          </div>

        </header>

        <main>
          <Outlet />
        </main>

      </div>

      {!isAiAssistantPage && (
        <Link
          to="/ai-assistant"
          title="AI Career Assistant — Your Personal AI Career Mentor"
          aria-label="Open AI Career Assistant"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 ring-1 ring-blue-400/40 transition hover:bg-blue-500 hover:scale-105"
        >
          <Bot size={20} />
          <span className="hidden sm:inline">AI Career Assistant</span>
        </Link>
      )}

    </div>
  );
}