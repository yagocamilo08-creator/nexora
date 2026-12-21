// Acesso ao site: bloqueado quando o servidor pede a senha. No computador (servidor local) nunca bloqueia.
import { create } from "zustand";
import { sessionSchema } from "../../shared/schemas";
import { onUnauthorized, post } from "../lib/api";

type SessionState = {
  locked: boolean;
  check: () => Promise<void>;
  login: (password: string) => Promise<void>;
};

export const useSession = create<SessionState>((set) => ({
  locked: false,
  check: async () => {
    // Sem conexão, segue aberto: os cursos já salvos no aparelho não dependem do servidor.
    const data = await fetch("/api/session").then((r) => r.json()).catch(() => null);
    const session = sessionSchema.safeParse(data);
    if (session.success) set({ locked: !session.data.authenticated });
  },
  login: async (password) => {
    await post("/api/session", { password }, sessionSchema);
    set({ locked: false });
  },
}));

onUnauthorized(() => useSession.setState({ locked: true }));
