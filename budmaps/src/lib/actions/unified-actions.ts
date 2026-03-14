'use server';

import { query, isDbAvailable } from '@/lib/db';
import { getWooCommerceVendors, getWooCommerceProductsByVendor, getWooCommerceDispensaryBySlug, getWooCommerceProduct } from './woocommerce-actions';
import { Dispensary, ProductWithDispensary, Product } from '@/lib/types';

// Helper to map local DB rows
const mapDispensary = (d: any): Dispensary => ({
    ...d,
    coordinates: typeof d.coordinates === 'string' ? JSON.parse(d.coordinates) : d.coordinates,
    offers: typeof d.offers === 'string' ? JSON.parse(d.offers) : d.offers,
    hours: typeof d.hours === 'string' ? JSON.parse(d.hours) : d.hours,
    categoryIds: typeof d.categoryIds === 'string' ? JSON.parse(d.categoryIds) : d.categoryIds,
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : null,
    updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : null,
    isFeatured: Boolean(d.isFeatured),
    status: d.status || 'enabled',
});

const mapProduct = (p: any, d?: any): ProductWithDispensary => ({
    ...p,
    pricing: typeof p.pricing === 'string' ? JSON.parse(p.pricing) : p.pricing,
    ediblePricing: typeof p.ediblePricing === 'string' ? JSON.parse(p.ediblePricing) : p.ediblePricing,
    sodaPricing: typeof p.sodaPricing === 'string' ? JSON.parse(p.sodaPricing) : p.sodaPricing,
    additionalImageUrls: typeof p.additionalImageUrls === 'string' ? JSON.parse(p.additionalImageUrls) : p.additionalImageUrls,
    createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : null,
    updatedAt: p.updatedAt ? new Date(p.updatedAt).toISOString() : null,
    isFeatured: Boolean(p.isFeatured),
    isHotDeal: Boolean(p.isHotDeal),
    dispensary: d ? mapDispensary(d) : undefined,
} as ProductWithDispensary);

/**
 * Unified fetch for all dispensaries/vendors.
 */
export async function getAllDispensaries(featuredOnly: boolean = false): Promise<Dispensary[]> {
    try {
        const dbActive = await isDbAvailable();
        let localDispensaries: Dispensary[] = [];

        if (dbActive) {
            const sql = featuredOnly
                ? 'SELECT * FROM `dispensary` WHERE isFeatured = 1'
                : 'SELECT * FROM `dispensary`';
            const rows = await query<any[]>(sql);
            localDispensaries = rows.map(mapDispensary);
        }

        // Always fetch from WooCommerce
        const wooVendors = await getWooCommerceVendors();

        // Merge and filter
        const combined = [...localDispensaries, ...wooVendors].filter(d => d.status === 'enabled');

        if (featuredOnly) {
            return combined.filter(d => d.isFeatured || d.id?.startsWith('woo-')).slice(0, 8);
        }

        return combined;
    } catch (error) {
        console.error("Error in getAllDispensaries:", error);
        return [];
    }
}

/**
 * Unified fetch for hot deals/sales.
 */
export async function getUnifiedHotDeals(): Promise<ProductWithDispensary[]> {
    try {
        const dbActive = await isDbAvailable();
        let localDeals: ProductWithDispensary[] = [];

        if (dbActive) {
            const sql = `
          SELECT p.*, d.name as dispensaryName, d.slug as dispensarySlug, d.isFeatured as dIsFeatured, d.imageUrl as dImageUrl, d.city as dCity, d.state as dState, d.suburb as dSuburb
          FROM \`product\` p
          JOIN \`dispensary\` d ON p.dispensaryId = d.id
          WHERE p.isHotDeal = 1
        `;
            const rows = await query<any[]>(sql);
            localDeals = rows.map(r => {
                const { dispensaryName, dispensarySlug, dIsFeatured, dImageUrl, dCity, dState, dSuburb, ...p } = r;
                return mapProduct(p, {
                    id: p.dispensaryId,
                    name: dispensaryName,
                    slug: dispensarySlug,
                    isFeatured: dIsFeatured,
                    imageUrl: dImageUrl,
                    city: dCity,
                    state: dState,
                    suburb: dSuburb
                });
            });
        }

        // For WooCommerce, we can consider items on sale or just featured ones
        // fetching deals from all woo vendors might be slow, so we'll fetch from the first few
        const wooVendors = await getWooCommerceVendors();
        const wooProductsPromises = wooVendors.slice(0, 3).map(v => getWooCommerceProductsByVendor(v.id!));
        const wooProductsGrouped = await Promise.all(wooProductsPromises);
        const wooDeals = wooProductsGrouped.flat().map(p => ({
            ...p,
            isHotDeal: true,
            type: 'Flower', // Default
            imageId: 'p-1',
            dispensary: wooVendors.find(v => v.id === p.dispensaryId)
        } as ProductWithDispensary));

        return [...localDeals, ...wooDeals].filter(p => p.dispensary?.status === 'enabled');
    } catch (error) {
        console.error("Error in getUnifiedHotDeals:", error);
        return [];
    }
}

/**
 * Unified fetch for a single dispensary by slug.
 */
export async function getUnifiedDispensaryBySlug(slug: string): Promise<Dispensary | null> {
    try {
        const dbActive = await isDbAvailable();
        if (dbActive) {
            const rows = await query<any[]>('SELECT * FROM `dispensary` WHERE slug = ?', [slug]);
            if (rows && rows.length > 0) {
                return mapDispensary(rows[0]);
            }
        }

        const dispensary = await getWooCommerceDispensaryBySlug(slug);
        if (dispensary && dispensary.status === 'enabled') {
            return dispensary;
        }
        return null;
    } catch (error) {
        console.error("Error in getUnifiedDispensaryBySlug:", error);
        return null;
    }
}

/**
 * Unified fetch for products by dispensary ID.
 */
export async function getProductsByDispensary(dispensaryId: string): Promise<Product[]> {
    try {
        const dbActive = await isDbAvailable();

        // If it's a WooCommerce ID, fetch from Woo
        if (dispensaryId.startsWith('woo-')) {
            return await getWooCommerceProductsByVendor(dispensaryId);
        }

        // Otherwise try local DB
        if (dbActive) {
            const rows = await query<any[]>('SELECT * FROM `product` WHERE dispensaryId = ?', [dispensaryId]);
            return rows.map(mapProduct);
        }

        return [];
    } catch (error) {
        console.error("Error in getProductsByDispensary:", error);
        return [];
    }
}
/**
 * Unified fetch for a single product.
 */
export async function getUnifiedProduct(dispensaryId: string, productSlug: string): Promise<Product | null> {
    try {
        if (dispensaryId.startsWith('woo-')) {
            const product = await getWooCommerceProduct(dispensaryId, productSlug);
            return product; // Already mapped in woo-actions
        }

        const dbActive = await isDbAvailable();
        if (dbActive) {
            const rows = await query<any[]>('SELECT * FROM `product` WHERE dispensaryId = ? AND (slug = ? OR id = ?)', [dispensaryId, productSlug, productSlug]);
            if (rows && rows.length > 0) {
                return mapProduct(rows[0]);
            }
        }

        return null;
    } catch (error) {
        console.error("Error in getUnifiedProduct:", error);
        return null;
    }
}

/**
 * Unified fetch for related products.
 */
export async function getUnifiedRelatedProducts(dispensaryId: string, currentProductId: string): Promise<Product[]> {
    try {
        if (dispensaryId.startsWith('woo-')) {
            const products = await getWooCommerceProductsByVendor(dispensaryId);
            return products.filter(p => p.id !== currentProductId).slice(0, 4);
        }

        const dbActive = await isDbAvailable();
        if (dbActive) {
            const rows = await query<any[]>('SELECT * FROM `product` WHERE dispensaryId = ? AND id != ? LIMIT 4', [dispensaryId, currentProductId]);
            return rows.map(mapProduct);
        }

        return [];
    } catch (error) {
        console.error("Error in getUnifiedRelatedProducts:", error);
        return [];
    }
}
