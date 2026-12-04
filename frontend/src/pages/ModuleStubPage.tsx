import { ArrowLeft, Layers } from "lucide-react";
import { Link } from "react-router-dom";

interface ModuleStubPageProps {
  title: string;
  sprint: string;
  description: string;
}

export function ModuleStubPage({ title, sprint, description }: ModuleStubPageProps) {
  return (
    <div className="w-full max-w-3xl mx-auto py-6 space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface-card)] hover:bg-[var(--surface-card-hover)] text-sm text-[var(--text-secondary)] border border-[var(--surface-border)] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Voltar para o início
      </Link>

      <div className="rounded-3xl bg-[var(--surface-card)] border border-[var(--surface-border)] p-6 sm:p-8 shadow-xl space-y-4">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-[var(--brand-primary)] text-white flex items-center justify-center">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
              Previsto na {sprint}
            </span>
            <h1 className="text-2xl font-bold text-white">{title}</h1>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          {description}
        </p>
      </div>
    </div>
  );
}
