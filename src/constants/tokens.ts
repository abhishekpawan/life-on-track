/**
 * Shared Design Tokens
 *
 * Core spacing, sizing, and layout tokens across the app.
 */

// Screen layout tokens
export const SCREEN_PADDING_HORIZONTAL = 16;

// Small round buttons (the avatar, a + button) need a deeper press dip than cards for the spring to be visible.
export const ROUND_BUTTON_PRESSED_SCALE = 0.9;

// Shared card depth / elevation (light mode)
export const CARD_SHADOW = {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
} as const;

// A destructive action (Sign out, delete): the one colour besides black, white and the status green.
export const DANGER_COLOR = '#ef4444';
