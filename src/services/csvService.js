import { parse } from 'csv-parse';
import fs from 'fs';
import DeviceProfile from '../models/DeviceProfile.js';

class CSVService {
  async importDevicesFromCSV(filePath) {
    return new Promise((resolve, reject) => {
      const devices = [];
      const errors = [];
      
      fs.createReadStream(filePath)
        .pipe(parse({
          columns: true,
          skip_empty_lines: true,
          trim: true
        }))
        .on('data', (row) => {
          devices.push(row);
        })
        .on('error', (error) => {
          reject(error);
        })
        .on('end', async () => {
          const results = {
            successful: 0,
            failed: 0,
            errors: []
          };

          // Process each device
          for (const device of devices) {
            try {
              // Validate required fields
              if (!device.name || !device.ip_address || !device.protocol || !device.username || !device.password) {
                throw new Error('Missing required fields');
              }

              // Create device profile
              await DeviceProfile.create({
                name: device.name,
                ip: device.ip_address,
                protocol: device.protocol,
                username: device.username,
                password: device.password,
                port: device.port || (device.protocol === 'ssh' ? 22 : 5985),
                tags: device.tags ? device.tags.split(',').map(tag => tag.trim()) : []
              });

              results.successful++;
            } catch (error) {
              results.failed++;
              results.errors.push({
                device: device.name || device.ip_address,
                error: error.message
              });
            }
          }

          resolve(results);
        });
    });
  }

  generateCSVTemplate() {
    const headers = ['name', 'ip_address', 'protocol', 'username', 'password', 'port', 'tags'];
    const example = ['Server1', '192.168.1.100', 'ssh', 'root', 'password123', '22', 'linux,production'];
    
    return [headers.join(','), example.join(',')].join('\n');
  }
}

export default new CSVService();