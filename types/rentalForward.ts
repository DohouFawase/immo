import type { z } from "zod";
import type { rentalForwardSchema } from "@/schemas/rentalForward.schema";

export type RentalForwardFormValues = z.infer<typeof rentalForwardSchema>;
