import type { z } from "zod";
import type { leadSchema } from "@/schemas/lead.schema";

export type LeadFormValues = z.infer<typeof leadSchema>;
