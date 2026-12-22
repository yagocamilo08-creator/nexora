// Contratos compartilhados entre o navegador e o servidor.
// Tudo que vem da IA ou do YouTube é validado aqui antes de entrar na plataforma.
import { z } from "zod";

export const levelSchema = z.enum(["iniciante", "intermediario", "avancado"]);
export type Level = z.infer<typeof levelSchema>;

const text = (max: number) => z.string().trim().min(1).max(max);

// ---------- Fontes enviadas pelo usuário (Tela 1.2) ----------
export const sourceSchema = z.object({
  id: z.string(),
  kind: z.enum(["file", "site", "text"]),
  title: text(200),
  content: z.string().max(60_000),
  createdAt: z.string(),
});
export type Source = z.infer<typeof sourceSchema>;

// ---------- IA: estrutura do curso ----------
export const outlineRequestSchema = z.object({
  subject: text(300),
  level: levelSchema,
  // ausente = modo automático (IA decide a quantidade de aulas)
  targetLessons: z.number().int().min(1).max(40).optional(),
  sources: z.array(sourceSchema.pick({ kind: true, title: true, content: true })).max(10).default([]),
});
export type OutlineRequest = z.infer<typeof outlineRequestSchema>;

export const outlineSchema = z.object({
  title: text(160),
  description: text(800),
  analysis: z.object({
    complexity: z.enum(["baixa", "media", "alta"]),
    prerequisites: z.array(text(200)).max(10),
    rationale: text(800),
  }),
  modules: z
    .array(
      z.object({
        title: text(160),
        description: z.string().max(600),
        lessons: z
          .array(z.object({ title: text(160), description: z.string().max(600) }))
          .min(1)
          .max(20),
      }),
    )
    .min(1)
    .max(12),
});
export type Outline = z.infer<typeof outlineSchema>;

// ---------- IA: conteúdo de uma aula (pílulas) ----------
export const lessonRequestSchema = z.object({
  courseTitle: text(160),
  level: levelSchema,
  lessonTitle: text(160),
  lessonDescription: z.string().max(600),
  outlineTitles: z.array(z.string().max(160)).max(200),
  sources: outlineRequestSchema.shape.sources,
});
export type LessonRequest = z.infer<typeof lessonRequestSchema>;

export const lessonContentSchema = z.object({
  pills: z
    .array(
      z.object({
        title: text(160),
        content: text(6000),
        examples: z.array(z.string().max(3000)).max(5),
        summary: z.string().max(600),
      }),
    )
    .min(1)
    .max(12),
  videoQuery: text(200),
});
export type LessonContent = z.infer<typeof lessonContentSchema>;

// ---------- IA: exercícios ----------
export const exercisesRequestSchema = z.object({
  lessonTitle: text(160),
  level: levelSchema,
  pillsText: z.string().max(40_000),
});

export const exercisesSchema = z.object({
  exercises: z
    .array(
      z
        .object({
          question: text(1000),
          options: z.array(text(400)).min(2).max(6),
          correctIndex: z.number().int().min(0),
          explanation: text(1500),
        })
        .refine((e) => e.correctIndex < e.options.length, "correctIndex fora das opções"),
    )
    .min(1)
    .max(10),
});
export type ExercisesResult = z.infer<typeof exercisesSchema>;

// ---------- YouTube ----------
export const youtubeSearchRequestSchema = z.object({
  query: text(200),
  count: z.number().int().min(1).max(4),
  excludeIds: z.array(z.string().max(20)).max(20).default([]),
  // vídeos já salvos cuja disponibilidade deve ser verificada
  checkIds: z.array(z.string().max(20)).max(4).default([]),
});
export type YoutubeSearchRequest = z.infer<typeof youtubeSearchRequestSchema>;

export const youtubeVideoSchema = z.object({
  youtubeId: z.string().min(1).max(20),
  title: z.string().max(300),
  channel: z.string().max(200),
});
export type YoutubeVideo = z.infer<typeof youtubeVideoSchema>;

export const youtubeSearchResponseSchema = z.object({
  videos: z.array(youtubeVideoSchema),
  unavailableIds: z.array(z.string()),
});
export type YoutubeSearchResponse = z.infer<typeof youtubeSearchResponseSchema>;

// ---------- IA: assistente NEXORA AI (painel lateral) ----------
/** Aula aberta quando a dúvida surgiu; sem ela, é a conversa geral da tela inicial. */
const lessonContextSchema = z.object({
  courseTitle: text(160),
  level: levelSchema,
  lessonTitle: text(160),
  pillTitle: text(160),
  pillText: z.string().max(8000),
});
export type LessonContext = z.infer<typeof lessonContextSchema>;

export const assistantRequestSchema = z.object({
  lesson: lessonContextSchema.optional(),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: text(4000) }))
    .min(1)
    .max(20),
});
export type AssistantRequest = z.infer<typeof assistantRequestSchema>;
export type AssistantMessage = AssistantRequest["messages"][number];

export const assistantReplySchema = z.object({ reply: text(8000) });

// ---------- Acesso ao site ----------
export const loginRequestSchema = z.object({ password: z.string().min(1).max(200) });
export const sessionSchema = z.object({ authenticated: z.boolean() });
