import type { User } from '@supabase/supabase-js';

/** The account's email for display: the user's own, else the linked Google identity's. */
export function accountEmail(user: User | null | undefined): string | null {
    if (!user) return null;
    if (user.email) return user.email;
    const email = user.identities?.find((identity) => identity.provider === 'google')?.identity_data?.email;
    return typeof email === 'string' && email ? email : null;
}
