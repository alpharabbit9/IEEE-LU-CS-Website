/** `GET /settings/public` (ADR 0010 §6): every public key, null when unset. */
export interface PublicSettings {
  values: Record<string, string | null>;
}

export type NavigationLocation = 'HEADER' | 'FOOTER';

/** One public navigation item; `url` is null only on a top-level heading. */
export interface NavItem {
  id: string;
  label: string;
  url: string | null;
  children: NavItem[];
}

export interface PublicNavigation {
  location: NavigationLocation;
  items: NavItem[];
}

export type SettingKind = 'text' | 'email' | 'https-url';

export interface AdminSetting {
  key: string;
  value: string | null;
  description: string;
  kind: SettingKind;
  maxLength: number;
  isPublic: boolean;
  isRequired: boolean;
  updatedAt: string | null;
}

export interface AdminSettingList {
  items: AdminSetting[];
}

export interface AdminNavItem {
  id: string;
  location: NavigationLocation;
  label: string;
  url: string | null;
  displayOrder: number;
  isVisible: boolean;
  requiredPermission: string | null;
  updatedAt: string;
  children: AdminNavItem[];
}

export interface AdminNavigation {
  location: NavigationLocation;
  items: AdminNavItem[];
}

export type HomeSectionKey =
  | 'CATEGORIES'
  | 'STATISTICS'
  | 'ABOUT'
  | 'PILLARS'
  | 'EVENTS'
  | 'PROJECTS'
  | 'ACHIEVEMENTS'
  | 'POSTS'
  | 'TEAM'
  | 'PARTNERS';

/** `GET /admin/settings/home-sections` */
export interface AdminHomeSections {
  sections: { key: HomeSectionKey; label: string; isVisible: boolean }[];
}
