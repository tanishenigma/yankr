import { z } from "zod";

export const commandSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  editor: z.string().optional(),
  keys: z.string().min(1),
  mode: z.string().min(1),
  scope: z.string().min(1),
  title: z.string().min(1),
  intents: z.array(z.string().min(1)).min(2),
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  popularity: z.number().min(0).max(100),
  related: z.array(z.string()).optional(),
  example: z.string().optional(),
  lesson: z.string().optional(),
});

export const fileSchema = z.array(commandSchema);

/** data/synonyms.yaml: list of groups of equivalent words, e.g. [delete, remove, cut, erase] */
export const synonymsSchema = z.array(z.array(z.string().min(1)).min(2));
