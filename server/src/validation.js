import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(1).max(80),
  password: z.string().min(8).max(200),
}).strict();

export const zoneUpdateSchema = z.object({
  size_s: z.number().int().min(1).max(10).optional(),
  density_d: z.number().int().min(1).max(10).optional(),
  expectedVersion: z.number().int().positive(),
}).strict().refine((value) => value.size_s !== undefined || value.density_d !== undefined, {
  message: 'At least one zone field is required',
});

export const rosterSchema = z.object({
  days: z.number().int().min(1).max(30).default(30),
}).strict();

export const incidentSchema = z.object({
  zoneId: z.string().trim().min(1).max(40),
  absencePercent: z.number().min(1).max(90).default(10),
}).strict();

export const validate = (schema) => (request, response, next) => {
  const result = schema.safeParse(request.body);
  if (!result.success) return response.status(400).json({ error: 'Validation failed', details: result.error.flatten() });
  request.validatedBody = result.data;
  return next();
};
