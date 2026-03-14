import { notFound } from 'next/navigation';
import { Dispensary, Product } from '@/lib/types';
import HeaderProvider from '@/components/layout/header-provider';
import Footer from '@/components/layout/footer';
import ProductDetailClient from './client-page';
import { getUnifiedDispensaryBySlug, getUnifiedProduct, getUnifiedRelatedProducts } from '@/lib/actions/unified-actions';

export default async function ProductPage({ params }: { params: Promise<{ slug: string, productSlug: string }> }) {
  const { slug, productSlug } = await params;
  const dispensary = await getUnifiedDispensaryBySlug(slug);

  if (!dispensary || !dispensary.id) {
    notFound();
  }

  const product = await getUnifiedProduct(dispensary.id, productSlug);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getUnifiedRelatedProducts(dispensary.id, product.id);

  return (
    <div className="flex flex-col min-h-dvh bg-background text-foreground">
      <HeaderProvider />
      <ProductDetailClient product={product} dispensary={dispensary} relatedProducts={relatedProducts} />
      <Footer />
    </div>
  );
}
