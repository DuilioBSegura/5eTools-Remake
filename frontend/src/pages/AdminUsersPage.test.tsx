import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AppRoutes } from "@/App";
import { AuthProvider } from "@/contexts/AuthContext";
import type { UserPublic } from "@/types/auth";

const adminUser: UserPublic = {
  id: "00000000-0000-0000-0000-000000000001",
  username: "admin",
  email: "admin@fivetools.dev",
  display_name: "Administrador",
  avatar_path: null,
  can_dm: true,
  is_admin: true,
  default_workspace: "admin",
  allowed_workspaces: ["player", "dm", "admin"],
  is_active: true,
  created_at: new Date().toISOString(),
};

const playerUser: UserPublic = {
  id: "00000000-0000-0000-0000-000000000002",
  username: "kaelen",
  email: "kaelen@example.com",
  display_name: "Kaelen",
  avatar_path: null,
  can_dm: false,
  is_admin: false,
  default_workspace: "player",
  allowed_workspaces: ["player"],
  is_active: true,
  created_at: new Date().toISOString(),
};

describe("Sprint 4 Admin Users & Public Invite Onboarding", () => {
  it("generates an invite link and promotes a player to DM in /admin/usuarios", async () => {
    let usersState = [adminUser, playerUser];

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === "/api/v1/auth/me") {
          return { ok: true, status: 200, json: async () => ({ user: adminUser }) };
        }
        if (url === "/api/v1/admin/users" && (!init?.method || init.method === "GET")) {
          return { ok: true, status: 200, json: async () => usersState };
        }
        if (url === "/api/v1/admin/invites" && (!init?.method || init.method === "GET")) {
          return { ok: true, status: 200, json: async () => [] };
        }
        if (url === "/api/v1/admin/invites" && init?.method === "POST") {
          return {
            ok: true,
            status: 201,
            json: async () => ({
              invite: {
                id: "inv-1",
                note: "Mesa sexta",
                can_dm: false,
                is_admin: false,
                expires_at: new Date(Date.now() + 86_400_000).toISOString(),
                used_at: null,
                revoked_at: null,
                created_at: new Date().toISOString(),
              },
              raw_token: "token_super_seguro_123456",
              invite_url: "http://localhost:8080/convite/token_super_seguro_123456",
            }),
          };
        }
        if (url === `/api/v1/admin/users/${playerUser.id}` && init?.method === "PATCH") {
          const updated = {
            ...playerUser,
            can_dm: true,
            allowed_workspaces: ["player", "dm"] as UserPublic["allowed_workspaces"],
          };
          usersState = [adminUser, updated];
          return { ok: true, status: 200, json: async () => updated };
        }
        return { ok: false, status: 404, json: async () => ({ detail: "Not found" }) };
      }),
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/admin/usuarios"]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Kaelen")).toBeInTheDocument();
    });

    // Gera link de convite
    fireEvent.change(screen.getByLabelText(/Identificação/i), {
      target: { value: "Mesa sexta" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Gerar Link/i }));

    await waitFor(() => {
      expect(
        screen.getByText("http://localhost:8080/convite/token_super_seguro_123456"),
      ).toBeInTheDocument();
    });

    // Promove Kaelen para DM
    const dmCheckbox = screen.getByLabelText("Permissão DM para kaelen") as HTMLInputElement;
    expect(dmCheckbox.checked).toBe(false);
    fireEvent.click(dmCheckbox);

    await waitFor(() => {
      expect((screen.getByLabelText("Permissão DM para kaelen") as HTMLInputElement).checked).toBe(
        true,
      );
    });
  });

  it("allows guest to accept a valid invite at /convite/:token and redirects to Player home", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === "/api/v1/auth/me" || url === "/api/v1/auth/refresh") {
          return { ok: false, status: 401, json: async () => ({ detail: "Unauthorized" }) };
        }
        if (url === "/api/v1/auth/invites/valid_token_123456") {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              valid: true,
              can_dm: false,
              is_admin: false,
              note: "Bem-vindo à campanha",
              expires_at: new Date(Date.now() + 86_400_000).toISOString(),
            }),
          };
        }
        if (url === "/api/v1/auth/accept-invite" && init?.method === "POST") {
          return { ok: true, status: 201, json: async () => ({ user: playerUser }) };
        }
        return { ok: false, status: 404, json: async () => ({ detail: "Not found" }) };
      }),
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/convite/valid_token_123456"]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Convite válido/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Nome de exibição/i), { target: { value: "Kaelen" } });
    fireEvent.change(screen.getByLabelText(/Username/i), { target: { value: "kaelen" } });
    fireEvent.change(screen.getByLabelText(/E-mail/i), { target: { value: "kaelen@example.com" } });
    fireEvent.change(screen.getByLabelText(/Senha/i), { target: { value: "PlayerPassword123!" } });
    fireEvent.click(screen.getByRole("button", { name: /Criar conta e entrar/i }));

    await waitFor(() => {
      expect(screen.getByText("Classes")).toBeInTheDocument();
    });
    expect(document.documentElement.dataset.workspace).toBe("player");
  });
});
