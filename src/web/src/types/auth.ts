export interface AuthUser {
  id: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    role?: string;
    approved?: boolean;
  };
  [key: string]: unknown;
}
