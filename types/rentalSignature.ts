import type { z } from "zod";
import type { rentalSignatureSchema } from "@/schemas/rentalSignature.schema";

export type RentalSignatureFormValues = z.infer<typeof rentalSignatureSchema>;
