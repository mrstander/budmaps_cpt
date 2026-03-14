import mysql from 'mysql2/promise';
import type { Pool } from 'mysql2/promise';

let pool: Pool | null = null;

/**
 * Get or create the database connection pool.
 * Uses lazy initialization to prevent pool creation during build time.
 */
export function getPool(): Pool {
    if (!pool) {
        if (!process.env.DATABASE_URL) {
            throw new Error('DATABASE_URL environment variable is not defined');
        }
        pool = mysql.createPool(process.env.DATABASE_URL);
    }
    return pool;
}

export async function query<T>(sql: string, params?: any[]): Promise<T> {
    try {
        const connection = getPool();
        const [results] = await connection.execute(sql, params);
        return results as T;
    } catch (error) {
        // If there's an access denied or connection error, log it and return empty
        console.error('Database query failed. Falling back to empty result.', error);
        return [] as any as T;
    }
}

/**
 * Check if the database is currently reachable.
 */
export async function isDbAvailable(): Promise<boolean> {
    try {
        const connection = getPool();
        await connection.query('SELECT 1');
        return true;
    } catch (error) {
        return false;
    }
}

export default getPool;
