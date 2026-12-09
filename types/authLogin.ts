import type { z } from "zod";
import type { authLoginSchema } from "@/schemas/authLogin.schema";

export type AuthLoginFormValues = z.infer<typeof authLoginSchema>;
