import { z } from "zod";

export const rentalSignatureSchema = z.object({
  signer_name: z.string().trim().min(1, "Saisissez le nom complet du signataire."),
  code: z.string().regex(/^\d{6}$/, "Saisissez le code à six chiffres."),
  consent: z.boolean().refine(Boolean, "Confirmez votre accord avant de signer."),
});
