import { Link } from "react-router-dom";
import { TileIcon } from "@/components/layout/TileIcon";
import { useAuth } from "@/contexts/AuthContext";
import { WORKSPACE_HOME_TILES } from "@/lib/navigation";

export function WorkspaceHomePage() {
  const { workspace } = useAuth();
  const tiles = WORKSPACE_HOME_TILES[workspace];

  const row1 = tiles.filter((t) => t.row === 1);
  const row2 = tiles.filter((t) => t.row === 2);

  return (
    <div className="flex-1 flex flex-col items-center justify-center py-6 md:py-10">
      <div className="w-full max-w-4xl space-y-8 md:space-y-10">
        {/* Linha 1: 5 tiles (Player / DM com Bestiário) | 3 tiles (Admin) */}
        <section
          aria-label="Atalhos principais"
          className="flex flex-wrap items-start justify-center gap-5 sm:gap-7"
        >
          {row1.map((tile) => (
            <Link
              key={tile.id}
              to={tile.to}
              className="group flex flex-col items-center w-28 sm:w-32 focus:outline-none"
            >
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[1.5rem] bg-[var(--tile-bg)] group-hover:bg-[var(--tile-bg-hover)] text-[var(--tile-icon)] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:-translate-y-1 group-focus-visible:ring-4 ring-[var(--brand-accent)] transition-all duration-150">
                <TileIcon name={tile.icon} className="h-12 w-12 sm:h-14 sm:w-14" />
              </div>
              <span className="mt-2.5 text-center font-bold text-sm sm:text-base tracking-tight text-white group-hover:text-[var(--brand-accent)] transition-colors">
                {tile.label}
              </span>
            </Link>
          ))}
        </section>

        {/* Linha 2: Campanhas, Fichas, Outros (Player e DM) */}
        {row2.length > 0 && (
          <section
            aria-label="Mesa e extras"
            className="flex flex-wrap items-start justify-center gap-5 sm:gap-9"
          >
            {row2.map((tile) => (
              <Link
                key={tile.id}
                to={tile.to}
                className="group flex flex-col items-center w-28 sm:w-32 focus:outline-none"
              >
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-[1.5rem] bg-[var(--tile-bg)] group-hover:bg-[var(--tile-bg-hover)] text-[var(--tile-icon)] flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:-translate-y-1 group-focus-visible:ring-4 ring-[var(--brand-accent)] transition-all duration-150">
                  <TileIcon name={tile.icon} className="h-12 w-12 sm:h-14 sm:w-14" />
                </div>
                <span className="mt-2.5 text-center font-bold text-sm sm:text-base tracking-tight text-white group-hover:text-[var(--brand-accent)] transition-colors">
                  {tile.label}
                </span>
              </Link>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
