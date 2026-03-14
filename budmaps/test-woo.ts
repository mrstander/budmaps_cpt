
import 'dotenv/config';

const WOOCOMMERCE_URL = process.env.WOOCOMMERCE_URL;
const WOOCOMMERCE_KEY = process.env.WOOCOMMERCE_KEY;
const WOOCOMMERCE_SECRET = process.env.WOOCOMMERCE_SECRET;

async function testWooCommerce() {
    if (!WOOCOMMERCE_URL || !WOOCOMMERCE_KEY || !WOOCOMMERCE_SECRET) {
        console.error("Missing credentials in .env");
        return;
    }

    const baseUrl = WOOCOMMERCE_URL.endsWith('/') ? WOOCOMMERCE_URL.slice(0, -1) : WOOCOMMERCE_URL;
    const authParams = `consumer_key=${WOOCOMMERCE_KEY}&consumer_secret=${WOOCOMMERCE_SECRET}`;

    console.log(`Testing WooCommerce API at: ${baseUrl}`);

    // 1. Test GET (Read)
    console.log("\n1. Testing GET /orders (Read permission)...");
    try {
        const response = await fetch(`${baseUrl}/wp-json/wc/v3/orders?${authParams}`);
        if (response.ok) {
            console.log("SUCCESS: GET /orders works!");
        } else {
            const err = await response.json();
            console.error(`FAILED: GET /orders - ${response.status} ${response.statusText}`);
            console.error(JSON.stringify(err, null, 2));
        }
    } catch (e: any) {
        console.error("ERROR during GET:", e.message);
    }

    // 2. Test POST (Write)
    console.log("\n2. Testing POST /orders (Write permission) with minimal payload...");
    try {
        const payload = {
            payment_method: 'cod',
            billing: { first_name: 'Test', email: 'test@example.com' },
            line_items: [] // Empty line items might fail validation but should pass auth
        };

        const response = await fetch(`${baseUrl}/wp-json/wc/v3/orders?${authParams}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            console.log("SUCCESS: POST /orders works! (Test order created or accepted auth)");
        } else {
            const err = await response.json();
            console.error(`FAILED: POST /orders - ${response.status} ${response.statusText}`);
            console.error(JSON.stringify(err, null, 2));
        }
    } catch (e: any) {
        console.error("ERROR during POST:", e.message);
    }
}

testWooCommerce();
