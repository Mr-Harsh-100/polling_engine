import pkg from 'pg';
const { Client } = pkg;
import { postgresConfig } from '../config/database.js';

class PostgreSQL {
  constructor() {
    this.client = new Client(postgresConfig);
    this.connected = false;
  }

  async connect() {
    try {
      await this.client.connect();
      this.connected = true;
      console.log('✅ Connected to PostgreSQL');
      await this.createTables();
    } catch (error) {
      console.error('❌ PostgreSQL connection error:', error.message);
      throw error;
    }
  }

   async createTables() {
    const tables = [
      {
        name: 'device_profiles',
        sql: `
          CREATE TABLE IF NOT EXISTS device_profiles (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            ip_address VARCHAR(45) NOT NULL,
            protocol VARCHAR(20) NOT NULL,
            username VARCHAR(255) NOT NULL,
            password VARCHAR(255) NOT NULL,
            port INTEGER DEFAULT NULL,
            tags JSONB DEFAULT '[]',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE(name, ip_address)
          )
        `
      },
      {
        name: 'monitor_profiles',
        sql: `
          CREATE TABLE IF NOT EXISTS monitor_profiles (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) UNIQUE NOT NULL,
            description TEXT,
            devices JSONB DEFAULT '[]',
            poll_interval INTEGER DEFAULT 60,
            is_active BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          )
        `
      }
    ];

    for (const table of tables) {
      try {
        await this.client.query(table.sql);
        console.log(`✅ Table '${table.name}' created/verified`);
      } catch (error) {
        console.error(`❌ Error creating table '${table.name}':`, error.message);
        throw error;
      }
    }
  }


  async query(text, params) {
    if (!this.connected) await this.connect();
    return await this.client.query(text, params);
  }

  async disconnect() {
    if (this.connected) {
      await this.client.end();
      this.connected = false;
    }
  }
}

export default new PostgreSQL();