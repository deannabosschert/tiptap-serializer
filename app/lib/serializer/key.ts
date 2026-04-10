/**
 * genereert een korte identifier voor PT `_key` velden
 */
export const makeKey = (): string => Math.random().toString(36).slice(2, 14)
