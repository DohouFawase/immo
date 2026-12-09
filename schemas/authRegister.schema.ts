import { z } from "zod";

const fileNameFromSelection = (value: unknown) => {
  if (typeof FileList !== "undefined" && value instanceof FileList) {
    return value.item(0)?.name ?? "";
  }

  if (typeof File !== "undefined" && value instanceof File) {
    return value.name;
  }

  return value;
};

export const authRegisterSchema = z.object({
  first: z.string().trim().min(1, "Saisissez votre prénom."),
  last: z.string().trim().min(1, "Saisissez votre nom."),
  email: z.string().trim().email("Saisissez une adresse e-mail valide."),
  phone: z.string().trim().min(1, "Saisissez votre téléphone."),
  role: z.string().min(1, "Choisissez un profil."),
  id: z.string().trim().min(1, "Saisissez votre numéro de pièce."),
  idDoc: z.preprocess(
    fileNameFromSelection,
    z.string().trim().min(1, "Ajoutez le nom du justificatif d’identité."),
  ),
  city: z.string(),
  district: z.string(),
  parcel: z.string(),
  propertyDoc: z.preprocess(fileNameFromSelection, z.string()),
  password: z.string().min(8, "Le mot de passe doit contenir au moins 8 caractères."),
  confirm: z.string().min(1, "Confirmez votre mot de passe."),
  consent: z.boolean().refine(Boolean, "Acceptez la vérification pour continuer."),
}).refine((values) => values.password === values.confirm, {
  message: "Les mots de passe ne correspondent pas.",
  path: ["confirm"],
});
