import { type FormEvent, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Link2,
  Loader2,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError, apiFetch } from "@/lib/api";
import type { InviteCreatedResponse, InvitePublic } from "@/types/admin";
import type { UserPublic } from "@/types/auth";

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
}

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<UserPublic[]>([]);
  const [invites, setInvites] = useState<InvitePublic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estado do formulário de convite
  const [note, setNote] = useState("");
  const [inviteCanDm, setInviteCanDm] = useState(false);
  const [inviteIsAdmin, setInviteIsAdmin] = useState(false);
  const [expiresHours, setExpiresHours] = useState(48);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [latestInvite, setLatestInvite] = useState<InviteCreatedResponse | null>(null);
  const [copied, setCopied] = useState(false);

  // Estado do formulário rápido de criação direta de usuário
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newCanDm, setNewCanDm] = useState(false);
  const [newIsAdmin, setNewIsAdmin] = useState(false);
  const [creatingUser, setCreatingUser] = useState(false);

  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersData, invitesData] = await Promise.all([
        apiFetch<UserPublic[]>("/api/v1/admin/users"),
        apiFetch<InvitePublic[]>("/api/v1/admin/invites"),
      ]);
      setUsers(usersData);
      setInvites(invitesData);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Erro ao carregar usuários e convites.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleGenerateInvite = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingInvite(true);
    setError(null);
    try {
      const created = await apiFetch<InviteCreatedResponse>("/api/v1/admin/invites", {
        method: "POST",
        body: JSON.stringify({
          note: note.trim() || null,
          can_dm: inviteCanDm || inviteIsAdmin,
          is_admin: inviteIsAdmin,
          expires_in_hours: expiresHours,
        }),
      });
      setLatestInvite(created);
      setInvites((prev) => [created.invite, ...prev]);
      setNote("");
      setCopied(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Falha ao gerar convite.");
    } finally {
      setCreatingInvite(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!latestInvite) return;
    await copyText(latestInvite.invite_url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  };

  const handleRevokeInvite = async (inviteId: string) => {
    setError(null);
    try {
      await apiFetch(`/api/v1/admin/invites/${inviteId}`, { method: "DELETE" });
      setInvites((prev) =>
        prev.map((inv) =>
          inv.id === inviteId ? { ...inv, revoked_at: new Date().toISOString() } : inv,
        ),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Falha ao revogar convite.");
    }
  };

  const handleUpdateUser = async (
    targetId: string,
    patch: Partial<Pick<UserPublic, "can_dm" | "is_admin" | "is_active">>,
  ) => {
    setBusyUserId(targetId);
    setError(null);
    try {
      const updated = await apiFetch<UserPublic>(`/api/v1/admin/users/${targetId}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      setUsers((prev) => prev.map((u) => (u.id === targetId ? updated : u)));
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Falha ao atualizar permissões.");
    } finally {
      setBusyUserId(null);
    }
  };

  const handleCreateDirectUser = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingUser(true);
    setError(null);
    try {
      const created = await apiFetch<UserPublic>("/api/v1/admin/users", {
        method: "POST",
        body: JSON.stringify({
          display_name: newDisplayName,
          username: newUsername,
          email: newEmail,
          password: newPassword,
          can_dm: newCanDm || newIsAdmin,
          is_admin: newIsAdmin,
        }),
      });
      setUsers((prev) => [created, ...prev]);
      setNewDisplayName("");
      setNewUsername("");
      setNewEmail("");
      setNewPassword("");
      setNewCanDm(false);
      setNewIsAdmin(false);
      setShowCreateUser(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Falha ao criar conta.");
    } finally {
      setCreatingUser(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] text-sm text-[var(--text-secondary)] border border-[var(--surface-border)]"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white">Usuários & Convites</h1>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Gere links de convite de uso único e controle quem acessa os modos DM e Admin.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-rose-500/15 border border-rose-400/30 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {/* 1. Gerador de Link de Convite */}
      <section className="rounded-2xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-[var(--brand-accent)]" />
          <h2 className="font-semibold text-base text-white">Gerar Link de Convite</h2>
        </div>

        <form
          onSubmit={(e) => void handleGenerateInvite(e)}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <div className="md:col-span-5 space-y-1">
            <label htmlFor="invite-note" className="text-xs text-[var(--text-secondary)]">
              Identificação (opcional)
            </label>
            <input
              id="invite-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ex.: Convite para o João (Mesa sexta)"
              className="w-full px-3 py-2 rounded-xl bg-black/25 border border-white/10 text-sm text-white placeholder:text-[var(--text-muted)]"
            />
          </div>

          <div className="md:col-span-2 space-y-1">
            <label htmlFor="invite-hours" className="text-xs text-[var(--text-secondary)]">
              Validade (h)
            </label>
            <input
              id="invite-hours"
              type="number"
              min={1}
              max={720}
              value={expiresHours}
              onChange={(e) => setExpiresHours(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-black/25 border border-white/10 text-sm text-white"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-4 py-2">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={inviteCanDm || inviteIsAdmin}
                disabled={inviteIsAdmin}
                onChange={(e) => setInviteCanDm(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              Modo DM
            </label>
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={inviteIsAdmin}
                onChange={(e) => setInviteIsAdmin(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              Admin
            </label>
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={creatingInvite}
              className="w-full py-2 px-3 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] disabled:opacity-60 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-1.5"
            >
              {creatingInvite && <Loader2 className="h-4 w-4 animate-spin" />}
              Gerar Link
            </button>
          </div>
        </form>

        {latestInvite && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5" /> Link de convite de uso único (copie agora):
              </p>
              <code className="block text-xs text-white break-all mt-1">
                {latestInvite.invite_url}
              </code>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Copiado!" : "Copiar Link"}
            </button>
          </div>
        )}
      </section>

      {/* 2. Contas Cadastradas */}
      <section className="rounded-2xl bg-[var(--surface-card)] border border-[var(--surface-border)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[var(--brand-accent)]" />
            <h2 className="font-semibold text-base text-white">Contas Cadastradas</h2>
            <span className="text-xs text-[var(--text-muted)]">({users.length})</span>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateUser((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors"
          >
            {showCreateUser ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            {showCreateUser ? "Fechar" : "Criar usuário direto"}
          </button>
        </div>

        {showCreateUser && (
          <form
            onSubmit={(e) => void handleCreateDirectUser(e)}
            className="p-5 bg-black/20 border-b border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <input
              type="text"
              required
              minLength={2}
              placeholder="Nome de exibição"
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              className="px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-sm text-white"
            />
            <input
              type="text"
              required
              minLength={3}
              pattern="[a-zA-Z0-9_.\-]+"
              placeholder="username"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              className="px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-sm text-white"
            />
            <input
              type="email"
              required
              placeholder="email@exemplo.com"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-sm text-white"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Senha (mín. 8 chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-sm text-white"
            />
            <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-5">
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={newCanDm || newIsAdmin}
                    disabled={newIsAdmin}
                    onChange={(e) => setNewCanDm(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  Modo DM
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={newIsAdmin}
                    onChange={(e) => setNewIsAdmin(e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  Admin
                </label>
              </div>
              <button
                type="submit"
                disabled={creatingUser}
                className="px-4 py-2 rounded-xl bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white text-xs font-semibold"
              >
                {creatingUser ? "Salvando..." : "Salvar Conta"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="p-8 flex items-center justify-center text-sm text-[var(--text-muted)] gap-2">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando contas...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-black/20 text-xs uppercase text-[var(--text-muted)]">
                <tr>
                  <th className="px-5 py-3">Usuário</th>
                  <th className="px-4 py-3">E-mail</th>
                  <th className="px-4 py-3 text-center">DM</th>
                  <th className="px-4 py-3 text-center">Admin</th>
                  <th className="px-4 py-3 text-center">Ativo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {users.map((u) => {
                  const isSelf = currentUser?.id === u.id;
                  const busy = busyUserId === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3">
                        <p className="font-medium text-white">
                          {u.display_name}
                          {isSelf && (
                            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-[var(--brand-accent)]">
                              você
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">@{u.username}</p>
                      </td>
                      <td className="px-4 py-3 text-xs sm:text-sm text-[var(--text-secondary)]">
                        {u.email}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Permissão DM para ${u.username}`}
                          checked={u.can_dm}
                          disabled={u.is_admin || busy}
                          onChange={(e) =>
                            void handleUpdateUser(u.id, { can_dm: e.target.checked })
                          }
                          className="h-4 w-4 accent-emerald-500"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Permissão Admin para ${u.username}`}
                          checked={u.is_admin}
                          disabled={isSelf || busy}
                          onChange={(e) =>
                            void handleUpdateUser(u.id, { is_admin: e.target.checked })
                          }
                          className="h-4 w-4 accent-emerald-500"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Conta ativa para ${u.username}`}
                          checked={u.is_active}
                          disabled={isSelf || busy}
                          onChange={(e) =>
                            void handleUpdateUser(u.id, { is_active: e.target.checked })
                          }
                          className="h-4 w-4 accent-emerald-500"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 3. Convites Recentes */}
      <section className="rounded-2xl bg-[var(--surface-card)] border border-[var(--surface-border)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-semibold text-base text-white">Convites Recentes</h2>
          <span className="text-xs text-[var(--text-muted)]">{invites.length} registro(s)</span>
        </div>

        <div className="divide-y divide-white/5">
          {invites.length > 0 ? (
            invites.map((inv) => {
              const status = inv.used_at
                ? { label: "Utilizado", cls: "bg-sky-500/15 text-sky-300" }
                : inv.revoked_at
                  ? { label: "Revogado", cls: "bg-rose-500/15 text-rose-300" }
                  : new Date(inv.expires_at) <= new Date()
                    ? { label: "Expirado", cls: "bg-amber-500/15 text-amber-300" }
                    : { label: "Ativo", cls: "bg-emerald-500/15 text-emerald-300" };

              return (
                <div
                  key={inv.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-white truncate">
                        {inv.note || "Convite sem observação"}
                      </p>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${status.cls}`}>
                        {status.label}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Modos: Player{inv.can_dm ? " · DM" : ""}
                      {inv.is_admin ? " · Admin" : ""} · Expira em{" "}
                      {new Date(inv.expires_at).toLocaleString("pt-BR")}
                    </p>
                  </div>

                  {status.label === "Ativo" && (
                    <button
                      type="button"
                      onClick={() => void handleRevokeInvite(inv.id)}
                      title="Revogar convite"
                      aria-label="Revogar convite"
                      className="shrink-0 p-2 rounded-xl text-rose-300 hover:bg-rose-500/15 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <p className="px-5 py-6 text-xs text-[var(--text-muted)]">
              Nenhum convite criado ainda.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
