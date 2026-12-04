import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { WORKSPACE_META } from "@/lib/navigation";
import type { AcceptInvitePayload } from "@/types/admin";
import type { AuthResponse, UserPublic, WorkspaceMode } from "@/types/auth";

function applyWorkspaceTheme(mode: WorkspaceMode): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.workspace = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", WORKSPACE_META[mode].themeColor);
  }
}

function resolveInitialWorkspace(user: UserPublic): WorkspaceMode {
  return user.allowed_workspaces.includes(user.default_workspace)
    ? user.default_workspace
    : "player";
}

interface AuthContextValue {
  user: UserPublic | null;
  workspace: WorkspaceMode;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  acceptInvite: (payload: AcceptInvitePayload) => Promise<void>;
  logout: () => Promise<void>;
  switchWorkspace: (next: WorkspaceMode) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceMode>("player");
  const [isLoading, setIsLoading] = useState(true);

  const applyUserSession = useCallback((nextUser: UserPublic | null) => {
    setUser(nextUser);
    const nextWorkspace = nextUser ? resolveInitialWorkspace(nextUser) : "player";
    setWorkspace(nextWorkspace);
    applyWorkspaceTheme(nextWorkspace);
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch<AuthResponse>("/api/v1/auth/me")
      .then((res) => {
        if (active) applyUserSession(res.user);
      })
      .catch(() => {
        if (active) applyUserSession(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyUserSession]);

  const login = useCallback(
    async (identifier: string, password: string) => {
      const res = await apiFetch<AuthResponse>("/api/v1/auth/login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      applyUserSession(res.user);
    },
    [applyUserSession],
  );

  const acceptInvite = useCallback(
    async (payload: AcceptInvitePayload) => {
      const res = await apiFetch<AuthResponse>("/api/v1/auth/accept-invite", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      applyUserSession(res.user);
    },
    [applyUserSession],
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch("/api/v1/auth/logout", { method: "POST" });
    } catch {
      // limpa sessão local mesmo em falha de rede
    }
    applyUserSession(null);
  }, [applyUserSession]);

  const switchWorkspace = useCallback(
    async (next: WorkspaceMode) => {
      if (!user || !user.allowed_workspaces.includes(next)) {
        return;
      }
      setWorkspace(next);
      applyWorkspaceTheme(next);

      try {
        const res = await apiFetch<AuthResponse>("/api/v1/auth/me/workspace", {
          method: "PATCH",
          body: JSON.stringify({ workspace: next }),
        });
        setUser(res.user);
      } catch {
        // mantém tema local se a rede oscilar
      }
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{ user, workspace, isLoading, login, acceptInvite, logout, switchWorkspace }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }
  return ctx;
}
