import type { z } from "zod";
import type { rentalContractSchema } from "@/schemas/rentalContract.schema";

export type RentalContractFormValues = z.infer<typeof rentalContractSchema>;
