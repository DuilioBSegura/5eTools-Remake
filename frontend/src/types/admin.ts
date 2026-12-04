export interface InvitePreview {
  valid: boolean;
  can_dm: boolean;
  is_admin: boolean;
  note: string | null;
  expires_at: string;
}

export interface InvitePublic {
  id: string;
  note: string | null;
  can_dm: boolean;
  is_admin: boolean;
  expires_at: string;
  used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface InviteCreatedResponse {
  invite: InvitePublic;
  raw_token: string;
  invite_url: string;
}

export interface AcceptInvitePayload {
  token: string;
  username: string;
  email: string;
  display_name: string;
  password: string;
}
