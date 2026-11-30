import { z } from "zod";

/* T18: ao menos uma categoria; o banco repete a validação em times_categorias_validas. */
export const schemaTime = z.object({
  nome: z.string().trim().min(1, "Informe o nome do time").max(60, "Nome muito longo"),
  imagem_path: z.string().optional().transform((v) => v || null),
  categorias: z
    .array(z.enum(["criancas", "jovens"]))
    .min(1, "Escolha ao menos uma categoria")
    .refine((v) => new Set(v).size === v.length, "Categoria repetida"),
});

export type DadosTime = z.infer<typeof schemaTime>;
