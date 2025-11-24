import chalk from 'chalk';
import postgres from './database/postgres.js';
import mongodb from './database/mongodb.js';
import DeviceProfile from './models/DeviceProfile.js';
import MonitorProfile from './models/MonitorProfile.js';

class SystemInitializer {
  constructor() {
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) {
      return true;
    }

    console.log(chalk.blue.bold('\n🚀 Initializing Device Polling Engine...\n'));

    try {
      // Step 1: Initialize PostgreSQL
      await this.initializePostgreSQL();
      
      // Step 2: Initialize MongoDB
      await this.initializeMongoDB();
      
      // Step 3: Create default data if needed
      await this.createDefaultData();
      
      // Step 4: Verify system readiness
      await this.verifySystem();

      this.initialized = true;
      console.log(chalk.green.bold('\n✅ System initialization completed successfully!'));
      return true;

    } catch (error) {
      console.log(chalk.red.bold('\n❌ System initialization failed:'), error.message);
      throw error;
    }
  }

  async initializePostgreSQL() {
    console.log(chalk.blue('📊 Initializing PostgreSQL database...'));
    
    try {
      await postgres.connect();
      
      // Verify tables exist and are accessible
      const tables = await this.checkPostgreSQLTables();
      
      console.log(chalk.green('✅ PostgreSQL initialized successfully'));
      console.log(chalk.gray(`   Tables verified: ${tables.join(', ')}`));
      
    } catch (error) {
      console.log(chalk.red('❌ PostgreSQL initialization failed:'), error.message);
      throw error;
    }
  }

  async checkPostgreSQLTables() {
    const requiredTables = ['device_profiles', 'monitor_profiles'];
    const existingTables = [];
    
    for (const table of requiredTables) {
      try {
        const result = await postgres.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = $1
          )
        `, [table]);
        
        if (result.rows[0].exists) {
          existingTables.push(table);
        }
      } catch (error) {
        console.log(chalk.yellow(`⚠️  Error checking table ${table}:`), error.message);
      }
    }
    
    return existingTables;
  }

  async initializeMongoDB() {
    console.log(chalk.blue('🍃 Initializing MongoDB database...'));
    
    try {
      await mongodb.connect();
      
      // Verify collections exist
      const collections = await this.checkMongoDBCollections();
      
      console.log(chalk.green('✅ MongoDB initialized successfully'));
      console.log(chalk.gray(`   Collections verified: ${collections.join(', ')}`));
      
    } catch (error) {
      console.log(chalk.red('❌ MongoDB initialization failed:'), error.message);
      throw error;
    }
  }

  async checkMongoDBCollections() {
    try {
      const collections = await mongodb.db.listCollections().toArray();
      const collectionNames = collections.map(col => col.name);
      
      const requiredCollections = ['polling_data', 'device_metrics'];
      const existingCollections = collectionNames.filter(name => 
        requiredCollections.includes(name)
      );
      
      return existingCollections;
    } catch (error) {
      console.log(chalk.yellow('⚠️  Error checking MongoDB collections:'), error.message);
      return [];
    }
  }

  async createDefaultData() {
    console.log(chalk.blue('📝 Checking for default data...'));
    
    try {
      // Check if any device profiles exist
      const deviceProfiles = await DeviceProfile.getAll();
      
      if (deviceProfiles.length === 0) {
        console.log(chalk.yellow('ℹ️  No device profiles found. Ready for first setup.'));
      } else {
        console.log(chalk.green(`✅ Found ${deviceProfiles.length} device profile(s)`));
      }

      // Check if any monitor profiles exist
      const monitorProfiles = await MonitorProfile.getAll();
      
      if (monitorProfiles.length === 0) {
        console.log(chalk.yellow('ℹ️  No monitor profiles found. Ready for first setup.'));
      } else {
        console.log(chalk.green(`✅ Found ${monitorProfiles.length} monitor profile(s)`));
      }

    } catch (error) {
      console.log(chalk.yellow('⚠️  Error checking default data:'), error.message);
    }
  }

  async verifySystem() {
    console.log(chalk.blue('🔍 Verifying system readiness...'));
    
    const checks = [
      { name: 'PostgreSQL Connection', check: () => postgres.connected },
      { name: 'MongoDB Connection', check: () => mongodb.connected },
      { name: 'Device Profiles Table', check: async () => {
        try {
          const tables = await this.checkPostgreSQLTables();
          return tables.includes('device_profiles');
        } catch {
          return false;
        }
      }},
      { name: 'Monitor Profiles Table', check: async () => {
        try {
          const tables = await this.checkPostgreSQLTables();
          return tables.includes('monitor_profiles');
        } catch {
          return false;
        }
      }},
      { name: 'Polling Data Collection', check: async () => {
        try {
          const collections = await this.checkMongoDBCollections();
          return collections.includes('polling_data');
        } catch {
          return false;
        }
      }}
    ];

    let allPassed = true;

    for (const check of checks) {
      try {
        const result = await check.check();
        if (result) {
          console.log(chalk.green(`   ✅ ${check.name}`));
        } else {
          console.log(chalk.red(`   ❌ ${check.name}`));
          allPassed = false;
        }
      } catch (error) {
        console.log(chalk.red(`   ❌ ${check.name}: ${error.message}`));
        allPassed = false;
      }
    }

    if (!allPassed) {
      throw new Error('System verification failed. Please check your database configuration.');
    }

    console.log(chalk.green('✅ All system checks passed!'));
  }

  async getSystemStatus() {
    const status = {
      postgres: {
        connected: postgres.connected,
        tables: await this.checkPostgreSQLTables()
      },
      mongodb: {
        connected: mongodb.connected,
        collections: await this.checkMongoDBCollections()
      },
      data: {
        deviceProfiles: (await DeviceProfile.getAll()).length,
        monitorProfiles: (await MonitorProfile.getAll()).length
      }
    };

    return status;
  }

  async disconnect() {
    try {
      await postgres.disconnect();
      await mongodb.disconnect();
      this.initialized = false;
      console.log(chalk.green('✅ Database connections closed'));
    } catch (error) {
      console.log(chalk.yellow('⚠️  Error disconnecting databases:'), error.message);
    }
  }
}

// Create singleton instance
const initializer = new SystemInitializer();

// Auto-initialize when imported (optional)
// initializer.initialize().catch(console.error);

export default initializer;