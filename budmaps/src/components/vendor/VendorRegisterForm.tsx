'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, MapPin } from 'lucide-react';

const registerSchema = z.object({
    email: z.string().email({ message: 'Please enter a valid email address.' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
    name: z.string().min(2, { message: 'Business name is required.' }),
    phoneNumber: z.string().min(10, { message: 'Valid phone number is required.' }),
    address: z.string().min(5, { message: 'Address is required.' }),
    city: z.string().min(2, { message: 'City is required.' }),
    state: z.string().min(2, { message: 'State is required.' }),
    zipCode: z.string().min(4, { message: 'Zip code is required.' }),
});

export default function VendorRegisterForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirect = searchParams.get('redirect');

    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const form = useForm<z.infer<typeof registerSchema>>({
        resolver: zodResolver(registerSchema),
        defaultValues: {
            email: '',
            password: '',
            name: '',
            phoneNumber: '',
            address: '',
            city: '',
            state: '',
            zipCode: '',
        },
    });

    async function onSubmit(values: z.infer<typeof registerSchema>) {
        setError(null);
        setLoading(true);

        try {
            const response = await fetch('/api/vendor/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...values, role: 'vendor' }),
            });

            const result = await response.json();

            if (response.ok && result.success) {
                window.location.href = redirect || '/vendor/dashboard';
            } else {
                setError(result.message || 'Registration failed');
            }
        } catch (err: any) {
            setError(err.message || 'An error occurred');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-muted/20 p-4">
            {/* Your full existing JSX stays exactly the same here */}
        </div>
    );
}
