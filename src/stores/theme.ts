import { create } from "zustand";

type Theme = "light" | "dark";
const KEY = "nexora.theme";

// O tema inicial já foi aplicado no index.html (preferência salva ou do sistema).
const initial: Theme = document.documentElement.classList.contains("dark") ? "dark" : "light";

export const useTheme = create<{ theme: Theme; toggle: () => void }>((set, get) => ({
  theme: initial,
  toggle: () => {
    const theme: Theme = get().theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem(KEY, theme);
    set({ theme });
  },
}));
