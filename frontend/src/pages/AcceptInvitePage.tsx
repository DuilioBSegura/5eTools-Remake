import { type FormEvent, useEffect, useState } from "react";
import { Dices, Loader2, ShieldCheck, XCircle } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError, apiFetch } from "@/lib/api";
import type { InvitePreview } from "@/types/admin";

export function AcceptInvitePage() {
  const { token = "" } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { acceptInvite } = useAuth();

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [checking, setChecking] = useState(true);
  const [invalidReason, setInvalidReason] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setChecking(true);
    setInvalidReason(null);

    apiFetch<InvitePreview>(`/api/v1/auth/invites/${encodeURIComponent(token)}`, {
      skipAuthRetry: true,
    })
      .then((data) => {
        if (active) setPreview(data);
      })
      .catch((err) => {
        if (active) {
          setPreview(null);
          setInvalidReason(
            err instanceof ApiError
              ? err.detail
              : "Este link de convite é inválido, já foi usado ou expirou.",
          );
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);

    try {
      await acceptInvite({
        token,
        display_name: displayName,
        username,
        email,
        password,
      });
      navigate("/", { replace: true });
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.detail : "Não foi possível criar a conta.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#242629] text-slate-100">
      <div className="w-full max-w-md rounded-3xl bg-[#2f3237] border border-white/10 shadow-2xl overflow-hidden">
        <div className="bg-[#183088] px-6 py-6 text-center">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-white mb-2">
            <Dices className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-white">Convite para o 5etools</h1>
        </div>

        <div className="p-6">
          {checking ? (
            <div className="py-8 flex flex-col items-center gap-2 text-sm text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
              Validando convite...
            </div>
          ) : !preview ? (
            <div className="space-y-4 text-center py-4">
              <XCircle className="h-10 w-10 text-rose-400 mx-auto" />
              <p className="text-sm text-rose-200">{invalidReason}</p>
              <Link
                to="/login"
                className="inline-block px-5 py-2.5 rounded-xl bg-[#183088] hover:bg-[#2242b3] text-white text-sm font-semibold transition-colors"
              >
                Ir para o Login
              </Link>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="rounded-xl bg-black/25 border border-white/10 p-3.5 text-xs text-slate-300 flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-white">Convite válido</p>
                  {preview.note && <p className="mt-0.5 text-slate-400">{preview.note}</p>}
                  <p className="mt-1">
                    Modos liberados:{" "}
                    <strong className="text-white">
                      Player
                      {preview.can_dm || preview.is_admin ? " · Dungeon Master" : ""}
                      {preview.is_admin ? " · Admin" : ""}
                    </strong>
                  </p>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-500/15 border border-rose-400/30 px-3.5 py-2.5 text-sm text-rose-200"
                >
                  {submitError}
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="acc-display" className="block text-xs text-slate-300">
                  Nome de exibição
                </label>
                <input
                  id="acc-display"
                  type="text"
                  required
                  minLength={2}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="ex.: Kaelen"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/25 border border-white/10 text-white text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="acc-username" className="block text-xs text-slate-300">
                  Username
                </label>
                <input
                  id="acc-username"
                  type="text"
                  required
                  minLength={3}
                  pattern="[a-zA-Z0-9_.\-]+"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ex.: kaelen_rpg"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/25 border border-white/10 text-white text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="acc-email" className="block text-xs text-slate-300">
                  E-mail
                </label>
                <input
                  id="acc-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/25 border border-white/10 text-white text-sm"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="acc-password" className="block text-xs text-slate-300">
                  Senha (mínimo 8 caracteres)
                </label>
                <input
                  id="acc-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/25 border border-white/10 text-white text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-[#183088] hover:bg-[#2242b3] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Criar conta e entrar
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
