import Image from "next/image";
import Link from "next/link";
import {
  FiBriefcase,
  FiChevronRight,
  FiExternalLink,
  FiGrid,
  FiKey,
  FiLogOut,
  FiShield,
  FiTrash2,
  FiUsers,
} from "react-icons/fi";
import { siteConfig } from "@/data/siteConfig";

export const ADMIN_VIEWS = [
  { id: "overview", label: "Overview", icon: FiGrid },
  { id: "jobs", label: "Positions", icon: FiBriefcase },
  { id: "applications", label: "Applications", icon: FiUsers },
  { id: "team", label: "Admin Team", icon: FiShield },
  { id: "trash", label: "Trash", icon: FiTrash2 },
];

export default function AdminShell({
  user,
  view,
  badges = {},
  onNavigate,
  onSignOut,
  onPasswordChange,
  children,
}) {
  const current = ADMIN_VIEWS.find((item) => item.id === view);

  return (
    <div
      className="min-h-dvh bg-slate-50 text-slate-900 lg:grid lg:grid-cols-[260px_minmax(0,1fr)]"
      data-lenis-prevent
    >
      {/* Desktop Sidebar */}
      <aside className="hidden border-r border-slate-200 bg-slate-900 text-slate-200 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1">
            <Image
              src="/anondo-universal-services-logo.jpg"
              alt={siteConfig.shortName}
              width={48}
              height={48}
              className="h-full w-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-white">
              {siteConfig.shortName} Portal
            </p>
            <p className="truncate text-xs text-slate-400">Recruitment & HR</p>
          </div>
        </div>

        <div className="px-4 pt-5 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Workspace
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 px-3">
          {ADMIN_VIEWS.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            const badge = badges[id];
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => onNavigate(id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-primary text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                </span>
                {badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      active
                        ? "bg-white text-primary"
                        : "bg-primary/20 text-primary"
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-white/10 p-3">
          <Link
            href="/career-opportunities"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <FiExternalLink className="h-4 w-4" />
            Live Careers Page
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-red-300 transition hover:bg-red-500/15 hover:text-red-200"
          >
            <FiLogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-0.5 lg:hidden">
              <Image
                src="/anondo-universal-services-logo.jpg"
                alt={siteConfig.shortName}
                width={36}
                height={36}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 sm:text-sm">
              <span className="hidden sm:inline">Administration</span>
              <FiChevronRight className="hidden h-3.5 w-3.5 sm:inline" />
              <strong className="font-bold text-slate-900">{current?.label}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-bold text-white">
                {(user.full_name || user.email || "A").slice(0, 1).toUpperCase()}
              </span>
              <div className="hidden text-left sm:block">
                <p className="max-w-44 truncate text-xs font-bold text-slate-800">
                  {user.full_name || user.email}
                </p>
                <p className="max-w-44 truncate text-[11px] capitalize text-slate-500">
                  {user.role} · {user.email}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onPasswordChange}
              title="Change password"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <FiKey className="h-3.5 w-3.5 text-secondary" />
              <span className="hidden md:inline">Password</span>
            </button>
          </div>
        </header>

        {/* Mobile Nav */}
        <nav
          aria-label="Mobile admin navigation"
          className="flex overflow-x-auto border-b border-slate-200 bg-white px-2 py-1 lg:hidden"
        >
          {ADMIN_VIEWS.map(({ id, label, icon: Icon }) => {
            const active = view === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onNavigate(id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
                  active
                    ? "bg-secondary/10 text-secondary"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onSignOut}
            className="ml-auto flex shrink-0 items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-red-600"
          >
            <FiLogOut className="h-3.5 w-3.5" /> Exit
          </button>
        </nav>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
