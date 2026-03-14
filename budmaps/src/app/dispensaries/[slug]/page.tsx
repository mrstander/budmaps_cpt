import { notFound } from 'next/navigation';
import HeaderProvider from '@/components/layout/header-provider';
import Footer from '@/components/layout/footer';
import { Dispensary, Product } from '@/lib/types';
import DispensaryDetailClient from './client-page';
import { getUnifiedDispensaryBySlug, getProductsByDispensary } from '@/lib/actions/unified-actions';

export default async function DispensaryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const dispensary = await getUnifiedDispensaryBySlug(slug);
  let products: Product[] = [];

  if (dispensary && dispensary.id) {
    products = await getProductsByDispensary(dispensary.id);
  }

  if (!dispensary) {
    notFound();
  }

  return (
    <div className="flex flex-col min-h-dvh bg-background text-foreground">
      <HeaderProvider />
      <DispensaryDetailClient dispensary={dispensary} products={products} />
      <Footer />
    </div>
  );
}
