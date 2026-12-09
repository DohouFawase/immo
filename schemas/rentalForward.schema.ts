import { z } from "zod";

export const rentalForwardSchema = z.object({
  tenant_email: z.string().trim().email("Saisissez l’adresse e-mail du locataire."),
});
