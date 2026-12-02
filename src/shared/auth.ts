import type { Role } from './roles';

/** What the API returns about a user. Never includes the password hash. */
export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

/** What a valid token tells the backend about the caller. */
export interface AuthUser {
  id: number;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}
