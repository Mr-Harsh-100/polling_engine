import postgres from '../database/postgres.js';

class MonitorProfile {
  async create(profileData) {
    const { name, description, devices, poll_interval } = profileData;
    
    const query = `
      INSERT INTO monitor_profiles (name, description, devices, poll_interval)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const values = [name, description, JSON.stringify(devices || []), poll_interval || 60];
    
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  async getAll() {
    const query = 'SELECT * FROM monitor_profiles ORDER BY name';
    const result = await postgres.query(query);
    return result.rows;
  }

  async getById(id) {
    const query = 'SELECT * FROM monitor_profiles WHERE id = $1';
    const result = await postgres.query(query, [id]);
    return result.rows[0];
  }

  async getByName(name) {
    const query = 'SELECT * FROM monitor_profiles WHERE name = $1';
    const result = await postgres.query(query, [name]);
    return result.rows[0];
  }

  async update(id, updates) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.keys(updates).forEach(key => {
      if (key === 'devices') {
        fields.push(`devices = $${paramCount}`);
        values.push(JSON.stringify(updates[key]));
      } else {
        fields.push(`${key} = $${paramCount}`);
        values.push(updates[key]);
      }
      paramCount++;
    });

    fields.push(`updated_at = $${paramCount}`);
    values.push(new Date());
    values.push(id);

    const query = `UPDATE monitor_profiles SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`;
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  async delete(id) {
    const query = 'DELETE FROM monitor_profiles WHERE id = $1';
    await postgres.query(query, [id]);
    return true;
  }

  async addDevice(profileId, deviceId) {
    const profile = await this.getById(profileId);
    const devices = profile.devices || [];
    
    if (!devices.includes(deviceId)) {
      devices.push(deviceId);
      await this.update(profileId, { devices });
    }
    
    return true;
  }

  async removeDevice(profileId, deviceId) {
    const profile = await this.getById(profileId);
    const devices = (profile.devices || []).filter(id => id !== deviceId);
    
    await this.update(profileId, { devices });
    return true;
  }
}

export default new MonitorProfile();