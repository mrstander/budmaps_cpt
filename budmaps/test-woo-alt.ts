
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

    // Try alternate format: ?rest_route=
    const altGetUrl = `${baseUrl}/index.php?rest_route=/wc/v3/orders&${authParams}`;

    console.log("\n3. Testing GET with ?rest_route= (Alternative format)...");
    try {
        const response = await fetch(altGetUrl);
        if (response.ok) {
            console.log("SUCCESS: GET works with ?rest_route=!");
        } else {
            const err = await response.json();
            console.error(`FAILED: GET alt - ${response.status} ${response.statusText}`);
            console.error(JSON.stringify(err, null, 2));
        }
    } catch (e: any) {
        console.error("ERROR during ALT GET:", e.message);
    }

    // Check if the key is associated with an admin
    console.log("\n4. Checking API Root to see user caps...");
    try {
        const response = await fetch(`${baseUrl}/wp-json/?${authParams}`);
        if (response.ok) {
            const data = await response.json();
            console.log(`SUCCESS: Connected to API Root: ${data.name}`);
            // Check for capabilities or user info if exposed (often not)
        } else {
            const err = await response.json();
            console.error(`FAILED: Root API - ${response.status} ${response.statusText}`);
        }
    } catch (e: any) {
        console.error("ERROR during Root check:", e.message);
    }
}

testWooCommerce();
