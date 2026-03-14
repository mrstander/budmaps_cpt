
import 'dotenv/config';

const WOOCOMMERCE_URL = process.env.WOOCOMMERCE_URL;
const WOOCOMMERCE_KEY = process.env.WOOCOMMERCE_KEY;
const WOOCOMMERCE_SECRET = process.env.WOOCOMMERCE_SECRET;

async function testProducts() {
    if (!WOOCOMMERCE_URL || !WOOCOMMERCE_KEY || !WOOCOMMERCE_SECRET) return;

    const baseUrl = WOOCOMMERCE_URL.endsWith('/') ? WOOCOMMERCE_URL.slice(0, -1) : WOOCOMMERCE_URL;
    const authParams = `consumer_key=${WOOCOMMERCE_KEY}&consumer_secret=${WOOCOMMERCE_SECRET}`;

    console.log("\n5. Testing GET /products...");
    try {
        const response = await fetch(`${baseUrl}/wp-json/wc/v3/products?${authParams}`);
        if (response.ok) {
            console.log("SUCCESS: GET /products works!");
        } else {
            const err = await response.json();
            console.error(`FAILED: GET /products - ${response.status} ${response.statusText}`);
            console.error(JSON.stringify(err, null, 2));
        }
    } catch (e: any) {
        console.error("ERROR during Products check:", e.message);
    }
}

testProducts();
