import type { z } from "zod";
import type { homeSearchSchema } from "@/schemas/homeSearch.schema";

export type HomeSearchFormValues = z.infer<typeof homeSearchSchema>;
