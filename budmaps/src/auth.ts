import NextAuth from 'next-auth';
import { authConfig } from './auth.config';
import Credentials from 'next-auth/providers/credentials';
import { z } from 'zod';
import { query } from '@/lib/db';
import bcrypt from 'bcryptjs';

async function getUser(email: string) {
    try {
        const users = await query<any[]>('SELECT * FROM `user` WHERE email = ?', [email]);
        return users[0] || null;
    } catch (error) {
        console.error('Failed to fetch user:', error);
        throw new Error('Failed to fetch user.');
    }
}

export const { auth, signIn, signOut, handlers } = NextAuth({
    ...authConfig,
    session: { strategy: "jwt" },
    providers: [
        Credentials({
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
                isVendor: { label: "isVendor", type: "text", optional: true }
            },
            async authorize(credentials) {
                const parsedCredentials = z
                    .object({ email: z.string().email(), password: z.string().min(1), isVendor: z.string().optional() })
                    .safeParse(credentials);

                if (parsedCredentials.success) {
                    const { email, password, isVendor } = parsedCredentials.data;

                    if (isVendor === 'true') {
                        // WordPress Vendor Auth via JWT
                        const WOOCOMMERCE_URL = process.env.WOOCOMMERCE_URL;
                        if (!WOOCOMMERCE_URL) {
                            console.error("WOOCOMMERCE_URL not set");
                            return null;
                        }

                        const baseUrl = WOOCOMMERCE_URL.endsWith('/') ? WOOCOMMERCE_URL.slice(0, -1) : WOOCOMMERCE_URL;

                        console.log("Vendor login attempt via WP JWT:", email);
                        try {
                            const jwtResponse = await fetch(`${baseUrl}/wp-json/jwt-auth/v1/token`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ username: email, password })
                            });

                            if (!jwtResponse.ok) {
                                console.error('WP JWT Auth failed', jwtResponse.status);
                                return null;
                            }

                            const jwtData = await jwtResponse.json();
                            const wpToken = jwtData.token;

                            // Fetch user details to get vendor ID
                            const meResponse = await fetch(`${baseUrl}/wp-json/wp/v2/users/me`, {
                                headers: {
                                    'Authorization': `Bearer ${wpToken}`
                                }
                            });

                            if (!meResponse.ok) {
                                console.error('WP Me fetch failed', meResponse.status);
                                return null;
                            }

                            const meData = await meResponse.json();

                            // Check if they have vendor capabilities (either seller or vendor role)
                            const isSeller = meData.roles?.includes('seller') || meData.roles?.includes('vendor') || meData.roles?.includes('administrator');

                            if (!isSeller) {
                                console.error('User is not a vendor');
                                return null;
                            }

                            return {
                                id: `woo-${meData.id}`,
                                email: meData.email || email,
                                name: meData.name || meData.slug,
                                role: 'vendor',
                                wpToken: wpToken
                            } as any;

                        } catch (error) {
                            console.error('WP Vendor Auth Error:', error);
                            return null;
                        }
                    }

                    // Standard User Auth
                    const user = await getUser(email);
                    if (!user) return null;

                    if (user.password) {
                        const passwordsMatch = await bcrypt.compare(password, user.password);
                        if (passwordsMatch) return user as any;
                    }
                }

                console.log('Invalid credentials');
                return null;
            },
        }),
    ],
});
