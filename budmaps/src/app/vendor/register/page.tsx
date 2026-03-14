'use client';

import { Suspense } from 'react';
import VendorRegisterForm from '../../../components/vendor/VendorRegisterForm';

export const dynamic = 'force-dynamic';

export default function VendorRegisterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading...</div>}>
      <VendorRegisterForm />
    </Suspense>
  );
}
