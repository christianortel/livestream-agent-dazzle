import { create } from "zustand";

interface UiState {
  isCommandPaletteOpen: boolean;
  isSidebarOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  setSidebarOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isCommandPaletteOpen: false,
  isSidebarOpen: false,
  setCommandPaletteOpen: (open) => set({ isCommandPaletteOpen: open }),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
}));
