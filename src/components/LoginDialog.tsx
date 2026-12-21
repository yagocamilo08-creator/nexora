// Pede a senha do site. Fica por cima da tela atual, para não perder o que estava aberto se o acesso expirar.
import { useEffect, useRef, useState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { errorMessage } from "../lib/api";
import { useSession } from "../stores/session";
import { LogoMark } from "./layout/Sidebar";

export function LoginDialog() {
  const { locked, check, login } = useSession();
  const ref = useRef<HTMLDialogElement>(null);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    const d = ref.current!;
    if (locked && !d.open) d.showModal();
    if (!locked && d.open) d.close();
  }, [locked]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="login-title"
      onCancel={(e) => e.preventDefault()}
      // O navegador pode fechar no segundo Esc mesmo assim; reabre enquanto estiver bloqueado.
      onClose={() => useSession.getState().locked && ref.current?.showModal()}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-bg p-4 text-inherit"
    >
      <div className="grid min-h-full place-items-center">
        <form
          className="card w-full max-w-sm p-6 text-center"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              await login(password);
              setPassword("");
            } catch (err) {
              setError(errorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="mx-auto w-fit"><LogoMark /></div>
          <h1 id="login-title" className="mt-3 text-xl font-bold">Entrar na NEXORA</h1>
          <p className="muted mt-1 text-sm">A senha é pedida uma vez em cada aparelho.</p>
          <input type="text" name="username" autoComplete="username" value="nexora" readOnly hidden />
          <input
            className="input mt-5"
            type="password"
            name="password"
            autoComplete="current-password"
            placeholder="Senha"
            aria-label="Senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoFocus
          />
          {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
          <button className="btn btn-primary mt-4 w-full" disabled={!password || busy}>
            {busy ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />} Entrar
          </button>
        </form>
      </div>
    </dialog>
  );
}
