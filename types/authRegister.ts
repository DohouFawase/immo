import type { z } from "zod";
import type { authRegisterSchema } from "@/schemas/authRegister.schema";

export type AuthRegisterFormValues = z.infer<typeof authRegisterSchema>;
export type AuthRegisterFormInput = z.input<typeof authRegisterSchema>;
