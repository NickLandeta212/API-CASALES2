export type UserRole = 'admin_general' | 'admin_conjunto' | 'condomino';

export interface AuthUser {
  id: number;
  nombre: string;
  email: string;
  role: UserRole;
}

declare global {
  interface Window {
    desktopInfo?: {
      apiBaseUrl?: string;
      publicAppUrl?: string;
    };
  }
}
