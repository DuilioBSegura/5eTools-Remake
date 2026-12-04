import { useEffect, useState } from "react";
import {
  Bell,
  Check,
  LogOut,
  Menu,
  Shield,
  Sparkles,
  Swords,
  UserCircle2,
  X,
} from "lucide-react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { TileIcon } from "@/components/layout/TileIcon";
import { useAuth } from "@/contexts/AuthContext";
import { WORKSPACE_HOME_TILES, WORKSPACE_META } from "@/lib/navigation";
import type { WorkspaceMode } from "@/types/auth";

const WORKSPACE_ICON: Record<WorkspaceMode, typeof Swords> = {
  player: Swords,
  dm: Sparkles,
  admin: Shield,
};

export function AppShell() {
  const { user, workspace, switchWorkspace, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [profileAnchor, setProfileAnchor] = useState<"desktop" | "mobile" | null>(null);
  const [bellOpen, setBellOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setDrawerOpen(false);
    setProfileAnchor(null);
    setBellOpen(false);
  }, [location.pathname]);

  const handleWorkspaceSelect = async (mode: WorkspaceMode) => {
    setProfileAnchor(null);
    await switchWorkspace(mode);
    navigate("/");
  };

  const handleLogout = async () => {
    setProfileAnchor(null);
    await logout();
    navigate("/login", { replace: true });
  };

  const navTiles = WORKSPACE_HOME_TILES[workspace];

  const renderProfileMenu = () => {
    if (!user) return null;
    return (
      <>
        <div className="px-2.5 pb-2.5 mb-2 border-b border-white/10">
          <p className="font-semibold text-sm text-white truncate">{user.display_name}</p>
          <p className="text-xs text-[var(--text-muted)] truncate">@{user.username}</p>
        </div>

        <p className="px-2.5 pb-1.5 text-[11px] uppercase tracking-wider text-[var(--text-muted)] font-semibold">
          Modo da Plataforma
        </p>
        <div className="space-y-1">
          {user.allowed_workspaces.map((mode) => {
            const Icon = WORKSPACE_ICON[mode];
            const active = workspace === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => void handleWorkspaceSelect(mode)}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm transition-colors ${
                  active
                    ? "bg-white/15 text-white font-semibold"
                    : "text-[var(--text-secondary)] hover:bg-white/10"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full ring-2 ring-white/25"
                    style={{ backgroundColor: WORKSPACE_META[mode].themeColor }}
                  />
                  <Icon className="h-4 w-4" />
                  {WORKSPACE_META[mode].label}
                </span>
                {active && <Check className="h-4 w-4 text-[var(--brand-accent)]" />}
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-sm text-rose-300 hover:bg-rose-500/15 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sair da conta
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--surface-bg)] text-[var(--text-primary)] transition-colors duration-200">
      {/* Backdrop transparente para fechar popovers ao clicar fora */}
      {(profileAnchor !== null || bellOpen) && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => {
            setProfileAnchor(null);
            setBellOpen(false);
          }}
        />
      )}

      {/* ===================================================================
          DESKTOP LEFT RAIL (fiel à barra vertical colorida dos 3 protótipos)
         =================================================================== */}
      <aside className="hidden md:flex md:flex-col md:justify-between md:items-center w-16 shrink-0 bg-[var(--brand-primary)] py-4 shadow-xl z-30 transition-colors duration-200">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Abrir menu de navegação"
          className="p-2.5 rounded-xl text-white/95 hover:bg-white/15 transition-colors"
        >
          <Menu className="h-7 w-7" strokeWidth={2.3} />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileAnchor((prev) => (prev === "desktop" ? null : "desktop"));
              setBellOpen(false);
            }}
            aria-label="Perfil e troca de modo"
            className="p-1.5 rounded-full text-white hover:bg-white/15 transition-colors"
          >
            <UserCircle2 className="h-10 w-10" strokeWidth={1.8} />
          </button>

          {profileAnchor === "desktop" && (
            <div className="absolute left-16 bottom-0 ml-2 w-64 rounded-2xl bg-[var(--surface-card)] border border-[var(--surface-border)] shadow-2xl p-3 z-40">
              {renderProfileMenu()}
            </div>
          )}
        </div>
      </aside>

      {/* ===================================================================
          ÁREA PRINCIPAL (Mobile Topbar + Desktop Header Pill + Conteúdo)
         =================================================================== */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between px-4 md:px-8 py-3 md:py-4 bg-[var(--brand-primary)] md:bg-transparent shadow-md md:shadow-none transition-colors duration-200">
          {/* Esquerda: hambúrguer no mobile / badge de modo discreto no desktop */}
          <div className="flex items-center gap-2 w-24 md:w-40">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Abrir menu"
              className="md:hidden p-2 -ml-2 rounded-xl text-white hover:bg-white/15"
            >
              <Menu className="h-6 w-6" />
            </button>
            <span className="hidden md:inline-flex items-center gap-2 text-xs font-medium px-3 py-1 rounded-full bg-black/25 text-[var(--text-secondary)] border border-white/10">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: WORKSPACE_META[workspace].themeColor }}
              />
              {WORKSPACE_META[workspace].label}
            </span>
          </div>

          {/* Centro: Pílula "5etools" fiel aos 3 prints */}
          <Link
            to="/"
            className="px-9 md:px-14 py-1.5 rounded-xl bg-black/20 md:bg-[var(--brand-primary)] hover:md:bg-[var(--brand-primary-hover)] text-white font-bold text-lg md:text-xl tracking-wide shadow-md transition-colors"
          >
            5etools
          </Link>

          {/* Direita: Sininho visual inicial + Avatar no mobile */}
          <div className="flex items-center justify-end gap-1.5 w-24 md:w-40 relative">
            <button
              type="button"
              onClick={() => {
                setBellOpen((v) => !v);
                setProfileAnchor(null);
              }}
              aria-label="Notificações"
              className="relative p-2 rounded-xl text-white/90 hover:bg-white/15 transition-colors"
            >
              <Bell className="h-6 w-6 md:h-7 md:w-7" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => {
                setProfileAnchor((prev) => (prev === "mobile" ? null : "mobile"));
                setBellOpen(false);
              }}
              aria-label="Conta e troca de modo"
              className="md:hidden p-1.5 rounded-full text-white hover:bg-white/15"
            >
              <UserCircle2 className="h-7 w-7" />
            </button>

            {bellOpen && (
              <div className="absolute right-0 top-12 w-72 sm:w-80 rounded-2xl bg-[var(--surface-card)] border border-[var(--surface-border)] shadow-2xl p-4 z-40">
                <p className="font-semibold text-sm text-white">Notificações</p>
                <p className="mt-2 text-xs text-[var(--text-muted)] leading-relaxed">
                  Nenhuma notificação no momento. O centro de notificações em tempo real via
                  WebSockets será ativado na <strong className="text-white">Sprint 19</strong>.
                </p>
              </div>
            )}

            {profileAnchor === "mobile" && (
              <div className="md:hidden absolute right-0 top-12 w-64 rounded-2xl bg-[var(--surface-card)] border border-[var(--surface-border)] shadow-2xl p-3 z-40">
                {renderProfileMenu()}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 flex flex-col px-4 sm:px-8 pb-10">
          <Outlet />
        </main>
      </div>

      {/* ===================================================================
          DRAWER LATERAL (Menu Hambúrguer em Desktop e Mobile)
         =================================================================== */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <nav
            aria-label="Navegação principal"
            className="relative w-72 max-w-[85vw] bg-[var(--surface-card)] h-full shadow-2xl flex flex-col z-10 border-r border-white/10"
          >
            <div className="flex items-center justify-between px-5 py-4 bg-[var(--brand-primary)] transition-colors duration-200">
              <div>
                <p className="font-bold text-lg text-white">5etools</p>
                <p className="text-xs text-white/80">Modo {WORKSPACE_META[workspace].label}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
                className="p-1.5 rounded-lg text-white hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              <Link
                to="/"
                className={`flex items-center px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  location.pathname === "/"
                    ? "bg-[var(--brand-soft)] text-white border border-[var(--brand-border)]"
                    : "text-[var(--text-secondary)] hover:bg-white/5"
                }`}
              >
                Início ({WORKSPACE_META[workspace].label})
              </Link>

              <div className="my-2 border-t border-white/10" />

              {navTiles.map((tile) => {
                const active = location.pathname === tile.to;
                return (
                  <Link
                    key={tile.id}
                    to={tile.to}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                      active
                        ? "bg-[var(--brand-soft)] text-white font-semibold border border-[var(--brand-border)]"
                        : "text-[var(--text-secondary)] hover:bg-white/5"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <TileIcon name={tile.icon} className="h-4 w-4" />
                      {tile.label}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/25 text-[var(--text-muted)]">
                      {tile.sprint}
                    </span>
                  </Link>
                );
              })}
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
