import { z } from "zod";

const optionalRangeValue = z.string().optional().refine((value) => !value || (Number.isFinite(Number(value)) && Number(value) >= 0), "Saisissez un nombre positif.");

export const homeSearchSchema = z.object({
  location: z.string(),
  minPrice: optionalRangeValue,
  maxPrice: optionalRangeValue,
  minArea: optionalRangeValue,
  maxArea: optionalRangeValue,
}).refine((values) => !values.minPrice || !values.maxPrice || Number(values.minPrice) <= Number(values.maxPrice), {
  message: "Le prix minimum doit être inférieur ou égal au prix maximum.",
  path: ["maxPrice"],
}).refine((values) => !values.minArea || !values.maxArea || Number(values.minArea) <= Number(values.maxArea), {
  message: "La superficie minimum doit être inférieure ou égale à la superficie maximum.",
  path: ["maxArea"],
});
