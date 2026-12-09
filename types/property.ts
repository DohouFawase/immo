import type { z } from "zod";
import type { propertySchema } from "@/schemas/property.schema";

export type PropertyFormValues = z.infer<typeof propertySchema>;
