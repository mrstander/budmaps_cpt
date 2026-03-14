import { query } from './src/lib/db';

async function checkSchema() {
    try {
        console.log("Checking dispensary table schema...");
        const columns = await query<any[]>('SHOW COLUMNS FROM `dispensary`');
        console.log("Columns in dispensary table:");
        console.table(columns);

        console.log("\nChecking user table schema...");
        const userColumns = await query<any[]>('SHOW COLUMNS FROM `user`');
        console.log("Columns in user table:");
        console.table(userColumns);
    } catch (error) {
        console.error("Error checking schema:", error);
    } finally {
        process.exit();
    }
}

checkSchema();
