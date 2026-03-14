'use server';

import { Dispensary } from '@/lib/types';

const WOOCOMMERCE_URL = process.env.WOOCOMMERCE_URL;
const WOOCOMMERCE_KEY = process.env.WOOCOMMERCE_KEY;
const WOOCOMMERCE_SECRET = process.env.WOOCOMMERCE_SECRET;

/**
 * Fetches vendors from WooCommerce.
 * This implementation assumes common multi-vendor plugins like Dokan or WCFM
 * which usually provide a /wp-json/dokan/v1/stores or /wp-json/wcfmmp/v1/store-vendors endpoint.
 * Fallback to standard WP Users with 'seller' role if no plugin-specific endpoint is used.
 */
/**
 * Fetches vendors from WooCommerce.
 */
export async function getWooCommerceVendors(): Promise<Dispensary[]> {
    if (!WOOCOMMERCE_URL || !WOOCOMMERCE_KEY || !WOOCOMMERCE_SECRET) {
        console.warn("WooCommerce credentials missing. Skipping WooCommerce vendor fetch.");
        return [];
    }

    try {
        const baseUrl = WOOCOMMERCE_URL.endsWith('/') ? WOOCOMMERCE_URL.slice(0, -1) : WOOCOMMERCE_URL;
        const authParams = `consumer_key=${WOOCOMMERCE_KEY}&consumer_secret=${WOOCOMMERCE_SECRET}`;

        // Try Dokan first
        let response = await fetch(`${baseUrl}/wp-json/dokan/v1/stores?${authParams}`, {
            next: { revalidate: 3600 }
        });

        if (!response.ok) {
            // Fallback to standard WP Users
            response = await fetch(`${baseUrl}/wp-json/wp/v2/users?roles=seller,vendor&${authParams}`);
        }

        if (!response.ok) {
            throw new Error(`Failed to fetch WooCommerce vendors: ${response.statusText}`);
        }

        const data = await response.json();

        return data.map((item: any) => {
            if (item.store_name || item.id) {
                const rawHours = item.store_open_close?.working_day;
                const mappedHours = rawHours ? Object.entries(rawHours).map(([day, times]: [string, any]) => ({
                    day: (day.charAt(0).toUpperCase() + day.slice(1)) as any,
                    open: times.opening_time || '09:00 AM',
                    close: times.closing_time || '06:00 PM',
                    isOpen: times.status === 'open'
                })) : [];

                return {
                    id: `woo-${item.id}`,
                    name: item.store_name || `Vendor ${item.id}`,
                    slug: item.shop_url ? item.shop_url.split('/').filter(Boolean).pop() : `woo-${item.id}`,
                    address: item.address?.street_1 || '',
                    city: item.address?.city || '',
                    state: item.address?.state || '',
                    zipCode: item.address?.zip || '',
                    phone: item.phone || '',
                    imageUrl: item.gravatar || '',
                    bannerUrl: item.banner || '',
                    description: item.store_description || '',
                    social: item.social || {},
                    rating: parseFloat(item.rating?.rating || '4.5'),
                    reviews: parseInt(item.rating?.count || '0'),
                    type: 'Vendor',
                    hours: mappedHours,
                    coordinates: { top: "0", left: "0" },
                    status: item.enabled === true || item.enabled === 'yes' ? 'enabled' : 'disabled'
                };
            }

            return {
                id: `woo-${item.id}`,
                name: item.name || item.slug,
                slug: item.slug,
                imageUrl: item.avatar_urls?.['96'] || '',
                type: 'Vendor',
                coordinates: { top: "0", left: "0" },
                status: 'enabled'
            };
        });
    } catch (error) {
        console.error("Error in getWooCommerceVendors:", error);
        return [];
    }
}

/**
 * Fetches a single dispensary/vendor by its slug from WooCommerce/Dokan.
 */
export async function getWooCommerceDispensaryBySlug(slug: string): Promise<Dispensary | null> {
    if (!WOOCOMMERCE_URL || !WOOCOMMERCE_KEY || !WOOCOMMERCE_SECRET) return null;

    try {
        const baseUrl = WOOCOMMERCE_URL.endsWith('/') ? WOOCOMMERCE_URL.slice(0, -1) : WOOCOMMERCE_URL;
        const authParams = `consumer_key=${WOOCOMMERCE_KEY}&consumer_secret=${WOOCOMMERCE_SECRET}`;

        const response = await fetch(`${baseUrl}/wp-json/dokan/v1/stores?${authParams}`);

        if (!response.ok) return null;
        const stores = await response.json();
        const cleanSlug = slug.startsWith('woo-') ? slug.replace('woo-', '') : slug;
        const store = stores.find((s: any) => {
            const storeSlug = s.shop_url ? s.shop_url.split('/').filter(Boolean).pop() : null;
            return storeSlug === slug || s.id.toString() === cleanSlug || s.id.toString() === slug;
        });

        if (!store) return null;

        const rawHours = store.store_open_close?.working_day;
        const mappedHours = rawHours ? Object.entries(rawHours).map(([day, times]: [string, any]) => ({
            day: (day.charAt(0).toUpperCase() + day.slice(1)) as any,
            open: times.opening_time || '09:00 AM',
            close: times.closing_time || '06:00 PM',
            isOpen: times.status === 'open'
        })) : [];

        return {
            id: `woo-${store.id}`,
            name: store.store_name || `Vendor ${store.id}`,
            slug: slug,
            address: store.address?.street_1 || '',
            city: store.address?.city || '',
            state: store.address?.state || '',
            zipCode: store.address?.zip || '',
            phone: store.phone || '',
            imageUrl: store.gravatar || '',
            bannerUrl: store.banner || '',
            description: store.store_description || '',
            social: store.social || {},
            rating: parseFloat(store.rating?.rating || '4.5'),
            reviews: parseInt(store.rating?.count || '0'),
            type: 'Vendor',
            hours: mappedHours,
        };
    } catch (error) {
        console.error("Error fetching Woo dispensary by slug:", error);
        return null;
    }
}

/**
 * Fetches products for a specific WooCommerce vendor.
 */
export async function getWooCommerceProductsByVendor(vendorId: string): Promise<any[]> {
    if (!WOOCOMMERCE_URL || !WOOCOMMERCE_KEY || !WOOCOMMERCE_SECRET) return [];

    const cleanVendorId = vendorId.startsWith('woo-') ? vendorId.replace('woo-', '') : vendorId;

    try {
        const baseUrl = WOOCOMMERCE_URL.endsWith('/') ? WOOCOMMERCE_URL.slice(0, -1) : WOOCOMMERCE_URL;
        const authParams = `consumer_key=${WOOCOMMERCE_KEY}&consumer_secret=${WOOCOMMERCE_SECRET}`;

        const response = await fetch(`${baseUrl}/wp-json/dokan/v1/stores/${cleanVendorId}/products?per_page=100&${authParams}`);

        if (!response.ok) {
            console.error(`Dokan API Error: ${response.status} ${response.statusText}`);
            return [];
        }
        const products = await response.json();

        return products.map((p: any) => {
            const categories = p.categories?.map((c: any) => c.name) || [];
            let mappedType: 'Flower' | 'Edible' | 'Vape' | 'Concentrate' | 'Pre-roll' | 'Soda' = 'Flower';

            if (categories.some((c: string) => c.toLowerCase().includes('edible'))) mappedType = 'Edible';
            else if (categories.some((c: string) => c.toLowerCase().includes('vape'))) mappedType = 'Vape';
            else if (categories.some((c: string) => c.toLowerCase().includes('concentrate'))) mappedType = 'Concentrate';
            else if (categories.some((c: string) => c.toLowerCase().includes('pre-roll'))) mappedType = 'Pre-roll';
            else if (categories.some((c: string) => c.toLowerCase().includes('soda'))) mappedType = 'Soda';

            return {
                id: `woo-p-${p.id}`,
                dispensaryId: vendorId,
                name: p.name || p.post_title || 'Unnamed Product',
                slug: p.slug || p.post_name || `product-${p.id}`,
                description: (p.description || p.post_content || '').replace(/<[^>]*>?/gm, ''),
                type: mappedType,
                imageId: mappedType === 'Edible' ? 'category-edible' : 'category-flower',
                price: parseFloat(p.price || p.regular_price || p.sale_price || '0'),
                imageUrl: p.images?.[0]?.src || p.featured_image || '',
                stock: typeof p.stock_quantity === 'number' ? p.stock_quantity : (p.stock_status === 'instock' ? 99 : 0),
                createdAt: p.date_created || p.post_date,
                updatedAt: p.date_modified || p.post_modified,
            };
        });
    } catch (error) {
        console.error("Error fetching Woo products for vendor:", error);
        return [];
    }
}

/**
 * Fetches a single WooCommerce product by its slug or ID within a vendor's context.
 */
export async function getWooCommerceProduct(vendorId: string, productSlug: string): Promise<any | null> {
    if (!WOOCOMMERCE_URL || !WOOCOMMERCE_KEY || !WOOCOMMERCE_SECRET) return null;

    const products = await getWooCommerceProductsByVendor(vendorId);
    const cleanId = productSlug.startsWith('woo-p-') ? productSlug.replace('woo-p-', '') : productSlug;

    return products.find(p => p.slug === productSlug || p.id === productSlug || p.id === `woo-p-${cleanId}`) || null;
}

/**
 * Creates an order in WooCommerce.
 */
export async function createWooCommerceOrder(orderData: {
    customerName: string;
    customerEmail: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    items: any[];
}) {
    if (!WOOCOMMERCE_URL || !WOOCOMMERCE_KEY || !WOOCOMMERCE_SECRET) return null;

    try {
        const baseUrl = WOOCOMMERCE_URL.endsWith('/') ? WOOCOMMERCE_URL.slice(0, -1) : WOOCOMMERCE_URL;
        const authParams = `consumer_key=${WOOCOMMERCE_KEY}&consumer_secret=${WOOCOMMERCE_SECRET}`;

        const line_items = orderData.items.map(item => {
            const productId = item.productId.startsWith('woo-p-') ? item.productId.replace('woo-p-', '') : item.productId;
            return {
                product_id: parseInt(productId),
                quantity: item.quantity
            };
        });

        const payload = {
            payment_method: 'cod',
            payment_method_title: 'Cash on Delivery',
            set_paid: false,
            billing: {
                first_name: orderData.customerName.split(' ')[0] || '',
                last_name: orderData.customerName.split(' ').slice(1).join(' ') || '',
                address_1: orderData.address,
                city: orderData.city,
                state: orderData.state,
                postcode: orderData.zipCode,
                country: 'ZA',
                email: orderData.customerEmail,
            },
            shipping: {
                first_name: orderData.customerName.split(' ')[0] || '',
                last_name: orderData.customerName.split(' ').slice(1).join(' ') || '',
                address_1: orderData.address,
                city: orderData.city,
                state: orderData.state,
                postcode: orderData.zipCode,
                country: 'ZA',
            },
            line_items
        };

        const response = await fetch(`${baseUrl}/wp-json/wc/v3/orders?${authParams}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const error = await response.json();
            console.error("WooCommerce Order Creation Error:", error);
            throw new Error(`WooCommerce Error: ${error.message || response.statusText}`);
        }

        const result = await response.json();
        console.log(`WooCommerce Order Created: ${result.id}`);
        return result.id;
    } catch (error) {
        console.error("Error in createWooCommerceOrder:", error);
        throw error;
    }
}
