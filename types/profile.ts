import type { z } from "zod";
import type { profileSchema } from "@/schemas/profile.schema";

export type ProfileFormValues = z.infer<typeof profileSchema>;
