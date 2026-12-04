export type WorkspaceMode = "player" | "dm" | "admin";

export interface UserPublic {
  id: string;
  username: string;
  email: string;
  display_name: string;
  avatar_path: string | null;
  can_dm: boolean;
  is_admin: boolean;
  default_workspace: WorkspaceMode;
  allowed_workspaces: WorkspaceMode[];
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  user: UserPublic;
}
