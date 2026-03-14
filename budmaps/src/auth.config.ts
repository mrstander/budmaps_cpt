import type { NextAuthConfig } from 'next-auth';

export const authConfig = {
    pages: {
        signIn: '/login',
    },
    callbacks: {
        authorized({ auth, request: { nextUrl } }) {
            const isLoggedIn = !!auth?.user;
            const isOnDashboard = nextUrl.pathname.startsWith('/admin') || nextUrl.pathname.startsWith('/vendor/dashboard') || nextUrl.pathname.startsWith('/driver/dashboard');
            if (isOnDashboard) {
                if (isLoggedIn) return true;
                return false; // Redirect unauthenticated users to login page
            }
            return true;
        },
        session({ session, token }) {
            if (token.sub && session.user) {
                session.user.id = token.sub;
                session.user.role = token.role as 'user' | 'vendor' | 'admin' | 'driver';
                session.user.address = token.address as string | undefined;
                session.user.city = token.city as string | undefined;
                session.user.state = token.state as string | undefined;
                session.user.zipCode = token.zipCode as string | undefined;
                // @ts-ignore
                if (token.wpToken) session.user.wpToken = token.wpToken as string;
            }
            return session;
        },
        jwt({ token, user }) {
            if (user) {
                token.role = user.role;
                token.address = user.address;
                token.city = user.city;
                token.state = user.state;
                token.zipCode = user.zipCode;
                // @ts-ignore
                if (user.wpToken) token.wpToken = user.wpToken;
            }
            return token;
        }
    },
    providers: [], // Add providers with an empty array for now
} satisfies NextAuthConfig;
