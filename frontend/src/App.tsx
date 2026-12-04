import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { AcceptInvitePage } from "@/pages/AcceptInvitePage";
import { AdminUsersPage } from "@/pages/AdminUsersPage";
import { LoginPage } from "@/pages/LoginPage";
import { ModuleStubPage } from "@/pages/ModuleStubPage";
import { WorkspaceHomePage } from "@/pages/WorkspaceHomePage";

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface-bg)] text-white">
        <Loader2 className="h-7 w-7 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function RequireDm({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user || (!user.can_dm && !user.is_admin)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user?.is_admin) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/convite/:token" element={<AcceptInvitePage />} />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<WorkspaceHomePage />} />

        {/* Compêndio (Sprints 8 a 15) */}
        <Route
          path="/compendio/magias"
          element={
            <ModuleStubPage
              title="Magias"
              sprint="Sprint 8"
              description="Consulta Master-Detail das 1.038 magias com filtros em PT-BR (círculo, escola, classe, ritual, concentração e edição 2014/2024)."
            />
          }
        />
        <Route
          path="/compendio/classes"
          element={
            <ModuleStubPage
              title="Classes & Subclasses"
              sprint="Sprint 9"
              description="43 classes e 367 subclasses com progressão por nível (1–20) e alternância interativa de subclasse."
            />
          }
        />
        <Route
          path="/compendio/racas"
          element={
            <ModuleStubPage
              title="Raças & Espécies"
              sprint="Sprint 10"
              description="177 raças/espécies e 98 sub-raças (2014 e 2024) com filtros rápidos e detalhes completos."
            />
          }
        />
        <Route
          path="/compendio/itens"
          element={
            <ModuleStubPage
              title="Itens & Equipamentos"
              sprint="Sprint 11"
              description="2.607 itens, 230 itens base e 230 variantes mágicas filtráveis por raridade, sintonização e tipo."
            />
          }
        />
        <Route
          path="/compendio/talentos"
          element={
            <ModuleStubPage
              title="Talentos"
              sprint="Sprint 12"
              description="317 talentos (2014 e categorias 2024: Origem, Geral, Estilo de Luta e Dádiva Épica)."
            />
          }
        />
        <Route
          path="/compendio/bestiario"
          element={
            <RequireDm>
              <ModuleStubPage
                title="Bestiário"
                sprint="Sprint 13"
                description="4.684 monstros e NPCs com statblocks completos (2014 + 2024) e filtros por ND, tipo e tamanho."
              />
            </RequireDm>
          }
        />
        <Route
          path="/compendio/regras"
          element={
            <RequireDm>
              <ModuleStubPage
                title="Regras Rápidas"
                sprint="Sprint 14"
                description="Referência rápida de 231 regras variantes, 30 condições e 48 ações de combate."
              />
            </RequireDm>
          }
        />
        <Route
          path="/outros"
          element={
            <ModuleStubPage
              title="Outros"
              sprint="Sprint 15"
              description="Hub categorizado com consulta de Antecedentes e acesso organizado aos demais módulos do 5etools."
            />
          }
        />

        {/* Mesa (Sprints 16 a 18) */}
        <Route
          path="/campanhas"
          element={
            <ModuleStubPage
              title="Campanhas"
              sprint="Sprint 16"
              description="Hub de campanhas com elenco, agenda de sessões e restrição de fontes/edição por mesa."
            />
          }
        />
        <Route
          path="/notas"
          element={
            <RequireDm>
              <ModuleStubPage
                title="Notas do Mestre"
                sprint="Sprint 17"
                description="Editor Markdown privado do Mestre por campanha com menções ao compêndio e envio de handouts."
              />
            </RequireDm>
          }
        />
        <Route
          path="/fichas"
          element={
            <ModuleStubPage
              title="Fichas de Personagem"
              sprint="Sprint 18"
              description="Fichas semi-automatizadas conectadas ao compêndio com overrides manuais livres."
            />
          }
        />

        {/* Admin (Sprints 4, 5, 6 e 21) */}
        <Route
          path="/admin/usuarios"
          element={
            <RequireAdmin>
              <AdminUsersPage />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/fontes"
          element={
            <RequireAdmin>
              <ModuleStubPage
                title="Livros & Fontes"
                sprint="Sprints 5 e 6"
                description="Motor ETL de sincronização do 5etools v2.41.4, toggle de livros oficiais e importação de Homebrew JSON."
              />
            </RequireAdmin>
          }
        />
        <Route
          path="/admin/config"
          element={
            <RequireAdmin>
              <ModuleStubPage
                title="Configurações"
                sprint="Sprint 21"
                description="Diagnóstico do servidor/volumes de mídia e camada de traduções PT-BR."
              />
            </RequireAdmin>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
