import type { z } from "zod";
import type { rentalTemplateSchema } from "@/schemas/rentalTemplate.schema";

export type RentalTemplateFormValues = z.infer<typeof rentalTemplateSchema>;
