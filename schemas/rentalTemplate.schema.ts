import { z } from "zod";

export const rentalTemplateSchema = z.object({
  name: z.string().trim().min(1, "Saisissez le nom du modèle."),
  document: z.custom<FileList>((value) => typeof FileList !== "undefined" && value instanceof FileList && value.length > 0, "Sélectionnez un PDF."),
});
