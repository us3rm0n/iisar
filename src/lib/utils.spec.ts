import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
	it('keeps the text color next to a custom font size', () => {
		expect(cn('text-primary', 'text-lead')).toBe('text-primary text-lead');
		expect(cn('text-body text-foreground')).toBe('text-body text-foreground');
	});

	it('still replaces a font size with a later one and a color with a later color', () => {
		expect(cn('text-sm', 'text-lead')).toBe('text-lead');
		expect(cn('text-lead', 'text-body')).toBe('text-body');
		expect(cn('text-primary', 'text-foreground')).toBe('text-foreground');
	});
});
