export interface AuthUser {
  id: string;
  email?: string;
  role?: string;
  approved?: boolean;
  user_metadata?: {
    full_name?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}
