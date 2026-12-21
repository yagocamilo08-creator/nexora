// Função da Vercel: a mesma API do servidor local, mas exigindo a senha do site.
import { createApp } from "../server/app.js";
import { createAuth } from "../server/auth.js";

export default createApp(createAuth(process.env.NEXORA_PASSWORD));
