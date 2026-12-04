import type { WorkspaceMode } from "@/types/auth";

export type TileIconKey =
  | "axe"
  | "user"
  | "chest"
  | "spellbook"
  | "feats"
  | "calendar"
  | "sheet"
  | "d20"
  | "rules"
  | "notes"
  | "bestiary"
  | "users"
  | "code"
  | "settings";

export interface HomeTile {
  id: string;
  label: string;
  to: string;
  icon: TileIconKey;
  row: 1 | 2;
  sprint: string;
  description: string;
}

export const WORKSPACE_META: Record<
  WorkspaceMode,
  { label: string; shortLabel: string; themeColor: string }
> = {
  player: {
    label: "Player",
    shortLabel: "Jogador",
    themeColor: "#183088",
  },
  dm: {
    label: "Dungeon Master",
    shortLabel: "Mestre",
    themeColor: "#5c0a0a",
  },
  admin: {
    label: "Admin",
    shortLabel: "Admin",
    themeColor: "#145309",
  },
};

export const WORKSPACE_HOME_TILES: Record<WorkspaceMode, HomeTile[]> = {
  player: [
    {
      id: "classes",
      label: "Classes",
      to: "/compendio/classes",
      icon: "axe",
      row: 1,
      sprint: "Sprint 9",
      description: "43 classes, 367 subclasses e progressão por nível (2014 + 2024).",
    },
    {
      id: "racas",
      label: "Raças",
      to: "/compendio/racas",
      icon: "user",
      row: 1,
      sprint: "Sprint 10",
      description: "177 raças/espécies e 98 sub-raças filtráveis por edição e livro.",
    },
    {
      id: "itens",
      label: "Itens",
      to: "/compendio/itens",
      icon: "chest",
      row: 1,
      sprint: "Sprint 11",
      description: "Equipamentos, itens mágicos, raridades, sintonização e variantes.",
    },
    {
      id: "magias",
      label: "Magias",
      to: "/compendio/magias",
      icon: "spellbook",
      row: 1,
      sprint: "Sprint 8",
      description: "1.038 magias com filtros por círculo, escola, classe, ritual e concentração.",
    },
    {
      id: "talentos",
      label: "Talentos",
      to: "/compendio/talentos",
      icon: "feats",
      row: 1,
      sprint: "Sprint 12",
      description: "317 talentos (2014 e categorias 2024: Origem, Geral, Estilo de Luta, Dádiva Épica).",
    },
    {
      id: "campanhas",
      label: "Campanhas",
      to: "/campanhas",
      icon: "calendar",
      row: 2,
      sprint: "Sprint 16",
      description: "Hub da mesa, elenco, agenda de sessões e fontes permitidas por campanha.",
    },
    {
      id: "fichas",
      label: "Fichas",
      to: "/fichas",
      icon: "sheet",
      row: 2,
      sprint: "Sprint 18",
      description: "Fichas semi-automatizadas conectadas ao compêndio com overrides manuais livres.",
    },
    {
      id: "outros",
      label: "Outros",
      to: "/outros",
      icon: "d20",
      row: 2,
      sprint: "Sprint 15",
      description: "Hub categorizado com Antecedentes, Condições, Ações e módulos futuros.",
    },
  ],
  dm: [
    {
      id: "regras",
      label: "Regras",
      to: "/compendio/regras",
      icon: "rules",
      row: 1,
      sprint: "Sprint 14",
      description: "Referência rápida de 231 regras variantes, 30 condições e 48 ações de combate.",
    },
    {
      id: "notas",
      label: "Notas",
      to: "/notas",
      icon: "notes",
      row: 1,
      sprint: "Sprint 17",
      description: "Caderno privado do Mestre em Markdown com menções ao compêndio e handouts.",
    },
    {
      id: "itens",
      label: "Itens",
      to: "/compendio/itens",
      icon: "chest",
      row: 1,
      sprint: "Sprint 11",
      description: "Catálogo completo de equipamentos, tesouros e itens mágicos.",
    },
    {
      id: "magias",
      label: "Magias",
      to: "/compendio/magias",
      icon: "spellbook",
      row: 1,
      sprint: "Sprint 8",
      description: "Consulta rápida das 1.038 magias com filtros instantâneos e tooltips.",
    },
    {
      id: "bestiario",
      label: "Bestiário",
      to: "/compendio/bestiario",
      icon: "bestiary",
      row: 1,
      sprint: "Sprint 13",
      description: "4.684 monstros e NPCs com statblocks completos (2014 + 2024).",
    },
    {
      id: "campanhas",
      label: "Campanhas",
      to: "/campanhas",
      icon: "calendar",
      row: 2,
      sprint: "Sprint 16",
      description: "Gestão de mesas, agenda de sessões e filtro de livros/edição por campanha.",
    },
    {
      id: "fichas",
      label: "Fichas",
      to: "/fichas",
      icon: "sheet",
      row: 2,
      sprint: "Sprint 18",
      description: "Acompanhamento das fichas da campanha e personagens do Mestre.",
    },
    {
      id: "outros",
      label: "Outros",
      to: "/outros",
      icon: "d20",
      row: 2,
      sprint: "Sprint 15",
      description: "Hub categorizado de recursos extras do Mestre e módulos Pós-MVP.",
    },
  ],
  admin: [
    {
      id: "usuarios",
      label: "Usuários",
      to: "/admin/usuarios",
      icon: "users",
      row: 1,
      sprint: "Sprint 4",
      description: "Contas, permissões (Player / DM / Admin) e links de convite de uso único.",
    },
    {
      id: "livros-fontes",
      label: "Livros & Fontes",
      to: "/admin/fontes",
      icon: "code",
      row: 1,
      sprint: "Sprints 5 e 6",
      description: "Sincronização ETL do 5etools, toggle de livros 2014/2024 e upload de Homebrew JSON.",
    },
    {
      id: "config",
      label: "Config",
      to: "/admin/config",
      icon: "settings",
      row: 1,
      sprint: "Sprint 21",
      description: "Diagnóstico da VPS, status dos volumes de mídia e camada de tradução PT-BR.",
    },
  ],
};
