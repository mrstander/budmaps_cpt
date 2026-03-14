'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { authenticate } from '@/lib/actions/auth-actions';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, MapPin } from 'lucide-react';
// import { useToast } from '@/hooks/use-toast';

export const dynamic = 'force-dynamic';

// Zod schema for login form
const loginSchema = z.object({
  email: z.string().email({ message: 'Please enter a valid email address.' }),
  password: z.string().min(1, { message: 'Password is required.' }),
});

// Type for form values
type LoginFormValues = z.infer<typeof loginSchema>;

export default function VendorLoginPage() {
  const router = useRouter();
  // const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setError(null);
    setLoading(true);

    const formData = new FormData();
    formData.append('email', values.email);
    formData.append('password', values.password);
    formData.append('isVendor', 'true');

    try {
      // Assuming authenticate returns { status: 'success' | 'error', message?: string }
      const result = await authenticate(undefined, formData);

      if (result.status === 'success') {
        // toast && toast({ title: 'Login Successful!', description: 'Redirecting...' });
        router.push('/vendor/dashboard');
      } else {
        // Show server-provided error message or generic
        setError(result.message || 'Login failed. Please check your credentials.');
        // toast && toast({ title: 'Login Failed', description: result.message || 'Login failed', variant: 'destructive' });
      }
    } catch (err: any) {
      setError(err?.message || 'An unexpected error occurred.');
      // toast && toast({ title: 'Error', description: err?.message || 'An unexpected error occurred', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/20 p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <Link href="/" className="flex items-center space-x-2">
            <MapPin className="h-8 w-8 text-primary" />
            <span className="font-bold text-2xl">budmaps</span>
          </Link>
        </div>

        {/* Card */}
        <Card>
          <CardHeader>
            <CardTitle>Vendor Login</CardTitle>
            <CardDescription>
              Enter your credentials to access your vendor dashboard.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {/* Error Alert */}
            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Login Failed</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Form */}
            <Form {...form}>
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="vendor@example.com"
                        {...field}
                        autoFocus
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="••••••••" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button
                type="button"
                className="w-full mt-2"
                onClick={form.handleSubmit(onSubmit)}
                disabled={loading}
                aria-busy={loading}
              >
                {loading ? 'Logging in...' : 'Log In as Vendor'}
              </Button>
            </Form>
          </CardContent>

          <CardFooter className="flex flex-col items-center space-y-2">
            <div className="text-sm text-muted-foreground">
              Not a vendor?{' '}
              <Link href="/login">
                <span className="underline cursor-pointer">Login as a user</span>
              </Link>
            </div>
            <div className="mt-2 text-sm text-muted-foreground">
              Are you a driver?{' '}
              <Link href="/driver/login">
                <span className="underline cursor-pointer">Login as a driver</span>
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
