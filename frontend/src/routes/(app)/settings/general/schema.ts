import { z } from 'zod';
import { m } from '#lib/paraglide/messages.js';

export const generalSchema = z.object({
	currency: z
		.string()
		.trim()
		.min(1, { error: () => m.required() })
		.max(5, { error: () => m.too_long({ max: 5 }) }),
	default_language: z.enum(['en', 'fr']),
	security_objective_scale: z
		.string()
		.trim()
		.min(1, { error: () => m.required() })
});
