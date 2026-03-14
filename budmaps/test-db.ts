import mysql from 'mysql2/promise';
import 'dotenv/config';

async function test() {
    console.log('Testing connection to:', process.env.DATABASE_URL);
    try {
        const connection = await mysql.createConnection(process.env.DATABASE_URL!);
        console.log('Connection successful!');
        await connection.end();
    } catch (error: any) {
        console.error('Connection failed!');
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.log('\nTIP: This usually means the password is wrong OR your IP is not whitelisted on the remote server.');
        }
    }
}

test();
