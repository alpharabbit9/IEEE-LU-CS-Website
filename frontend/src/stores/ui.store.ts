import { create } from 'zustand';

interface UiState {
  /** Whether the dashboard's mobile drawer is open. */
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

/**
 * UI state only, never API data (TechStack.md §37). A module singleton is safe here because
 * nothing writes to it during a server render: it changes only in browser event handlers, so every
 * server render reads the initial value (ADR 0007 §2).
 */
export const useUiStore = create<UiState>()((set) => ({
  sidebarOpen: false,
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
}));
