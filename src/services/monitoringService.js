import MonitorProfile from '../models/MonitorProfile.js';
import DeviceProfile from '../models/DeviceProfile.js';
import { pollDevice } from '../poller.js';
import mongodb from '../database/mongodb.js';

class MonitoringService {
  constructor() {
    this.activeMonitors = new Map();
  }

  async startMonitorProfile(profileId) {
    const profile = await MonitorProfile.getById(profileId);
    
    if (!profile) {
      throw new Error('Monitor profile not found');
    }

    if (!profile.is_active) {
      throw new Error('Monitor profile is not active');
    }

    // Stop existing monitor if running
    if (this.activeMonitors.has(profileId)) {
      this.stopMonitorProfile(profileId);
    }

    const intervalId = setInterval(async () => {
      await this.executeMonitorCycle(profile);
    }, profile.poll_interval * 1000);

    this.activeMonitors.set(profileId, intervalId);
    
    console.log(`🚀 Started monitoring profile: ${profile.name}`);
    return true;
  }

  async stopMonitorProfile(profileId) {
    const intervalId = this.activeMonitors.get(profileId);
    
    if (intervalId) {
      clearInterval(intervalId);
      this.activeMonitors.delete(profileId);
      console.log(`🛑 Stopped monitoring profile: ${profileId}`);
    }
    
    return true;
  }

  async executeMonitorCycle(profile) {
    const devices = profile.devices || [];
    
    console.log(`🔍 Executing monitor cycle for: ${profile.name} (${devices.length} devices)`);
    
    for (const deviceId of devices) {
      try {
        const device = await DeviceProfile.getById(deviceId);
        
        if (!device) {
          console.log(`❌ Device not found: ${deviceId}`);
          continue;
        }

        // Poll device and store results
        const pollResult = await pollDevice({
          ip: device.ip_address,
          protocol: device.protocol,
          username: device.username,
          password: device.password,
          port: device.port
        });

        // Store in MongoDB
        if (pollResult) {
          await mongodb.insertPollingData(deviceId, {
            ip: device.ip_address,
            protocol: device.protocol,
            systemInfo: pollResult.systemInfo,
            cpuUsage: pollResult.cpuUsage,
            memoryUsage: pollResult.memoryUsage,
            diskUsage: pollResult.diskUsage,
            networkInfo: pollResult.networkInfo,
            rawData: pollResult.rawData
          });
        }

      } catch (error) {
        console.log(`❌ Error polling device ${deviceId}:`, error.message);
      }
    }
  }

  getActiveMonitors() {
    return Array.from(this.activeMonitors.keys());
  }

  stopAllMonitors() {
    for (const [profileId, intervalId] of this.activeMonitors) {
      clearInterval(intervalId);
    }
    this.activeMonitors.clear();
    console.log('🛑 All monitors stopped');
  }
}

export default new MonitoringService();