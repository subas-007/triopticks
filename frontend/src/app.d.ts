import type { CurrentUser, Theme } from '#lib/types.ts';

declare global {
	namespace App {
		interface Locals {
			user: CurrentUser | null;
			token: string | null;
			theme: Theme;
		}
		interface Error {
			message: string;
		}
	}
}

export {};
