import { MongoClient } from 'mongodb';
import { mongodbConfig } from '../config/database.js';

class MongoDB {
  constructor() {
    this.client = null;
    this.db = null;
    this.connected = false;
  }

  async connect() {
    try {
      this.client = new MongoClient(mongodbConfig.url);
      await this.client.connect();
      this.db = this.client.db(mongodbConfig.database);
      this.connected = true;
      console.log('✅ Connected to MongoDB');
      await this.createCollections();
    } catch (error) {
      console.error('❌ MongoDB connection error:', error.message);
      throw error;
    }
  }

  async createCollections() {
    try {
      // Create collections with indexes
      await this.db.collection('polling_data').createIndex({ device_id: 1, timestamp: -1 });
      await this.db.collection('polling_data').createIndex({ timestamp: 1 }, { expireAfterSeconds: 2592000 }); // 30 days TTL
      await this.db.collection('device_metrics').createIndex({ device_ip: 1, metric_type: 1 });
      console.log('✅ MongoDB collections and indexes created');
    } catch (error) {
      console.error('❌ Collection creation error:', error.message);
    }
  }

  async insertPollingData(deviceId, data) {
    if (!this.connected) await this.connect();
    
    const document = {
      device_id: deviceId,
      device_ip: data.ip,
      protocol: data.protocol,
      timestamp: new Date(),
      system_info: data.systemInfo,
      cpu_usage: data.cpuUsage,
      memory_usage: data.memoryUsage,
      disk_usage: data.diskUsage,
      network_info: data.networkInfo,
      raw_data: data.rawData
    };

    return await this.db.collection('polling_data').insertOne(document);
  }

  async getDeviceHistory(deviceId, limit = 100) {
    if (!this.connected) await this.connect();
    
    return await this.db.collection('polling_data')
      .find({ device_id: deviceId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();
  }

  async disconnect() {
    if (this.connected && this.client) {
      await this.client.close();
      this.connected = false;
    }
  }
}

export default new MongoDB();