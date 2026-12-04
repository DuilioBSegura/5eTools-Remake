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

const playerOnlyUser: UserPublic = {
  ...adminUser,
  id: "00000000-0000-0000-0000-000000000002",
  username: "kaelen",
  email: "kaelen@fivetools.dev",
  display_name: "Kaelen",
  can_dm: false,
  is_admin: false,
  default_workspace: "player",
  allowed_workspaces: ["player"],
};

describe("Sprint 3 Visual Shell, 3 Themes & Workspace Switching", () => {
  it("switches dynamically between Admin (green), DM (burgundy + Bestiário) and Player (blue)", async () => {
    let currentUser = { ...adminUser };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url === "/api/v1/auth/me") {
          return { ok: true, status: 200, json: async () => ({ user: currentUser }) };
        }
        if (url === "/api/v1/auth/me/workspace" && init?.method === "PATCH") {
          const body = JSON.parse(String(init.body)) as { workspace: UserPublic["default_workspace"] };
          currentUser = { ...currentUser, default_workspace: body.workspace };
          return { ok: true, status: 200, json: async () => ({ user: currentUser }) };
        }
        return { ok: false, status: 404, json: async () => ({ detail: "Not found" }) };
      }),
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/"]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    );

    // 1. Inicia no modo Admin (verde) com os 3 atalhos do print
    await waitFor(() => {
      expect(screen.getByText("Livros & Fontes")).toBeInTheDocument();
    });
    expect(document.documentElement.dataset.workspace).toBe("admin");
    expect(screen.getByText("Usuários")).toBeInTheDocument();
    expect(screen.getByText("Config")).toBeInTheDocument();

    // 2. Abre o menu do avatar e alterna para Dungeon Master (vinho + Bestiário)
    fireEvent.click(screen.getByLabelText("Perfil e troca de modo"));
    fireEvent.click(screen.getByRole("button", { name: /Dungeon Master/i }));

    await waitFor(() => {
      expect(document.documentElement.dataset.workspace).toBe("dm");
    });
    expect(screen.getByText("Regras")).toBeInTheDocument();
    expect(screen.getByText("Notas")).toBeInTheDocument();
    expect(screen.getByText("Bestiário")).toBeInTheDocument();

    // 3. Alterna para Player (azul)
    fireEvent.click(screen.getByLabelText("Perfil e troca de modo"));
    fireEvent.click(screen.getByRole("button", { name: /^Player$/i }));

    await waitFor(() => {
      expect(document.documentElement.dataset.workspace).toBe("player");
    });
    expect(screen.getByText("Classes")).toBeInTheDocument();
    expect(screen.getByText("Raças")).toBeInTheDocument();
    expect(screen.getByText("Talentos")).toBeInTheDocument();
  });

  it("hides DM and Admin modes from a Player-only account", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === "/api/v1/auth/me") {
          return { ok: true, status: 200, json: async () => ({ user: playerOnlyUser }) };
        }
        return { ok: false, status: 404, json: async () => ({ detail: "Not found" }) };
      }),
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={["/"]}>
          <AppRoutes />
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("Classes")).toBeInTheDocument();
    });
    expect(document.documentElement.dataset.workspace).toBe("player");

    fireEvent.click(screen.getByLabelText("Perfil e troca de modo"));
    expect(screen.queryByRole("button", { name: /Dungeon Master/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Admin$/i })).not.toBeInTheDocument();
  });
});
