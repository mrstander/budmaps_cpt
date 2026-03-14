
import { getWooCommerceDispensaryBySlug } from './src/lib/actions/woocommerce-actions';
import * as dotenv from 'dotenv';
dotenv.config();

async function test() {
    console.log("Testing WooCommerce slug resolution for 'budmaps'...");
    try {
        const result = await getWooCommerceDispensaryBySlug('budmaps');
        console.log("Result:", JSON.stringify(result, null, 2));
    } catch (error) {
        console.error("Test failed:", error);
    }
}

test();
