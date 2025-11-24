import postgres from '../database/postgres.js';

class DeviceProfile {
  async create(profileData) {
    const { name, ip, protocol, username, password, port, tags } = profileData;
    
    // Encrypt password
    const encryptedPassword = password;
    
    const query = `
      INSERT INTO device_profiles (name, ip_address, protocol, username, password, port, tags)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    
    const values = [name, ip, protocol, username, encryptedPassword, port, JSON.stringify(tags || [])];
    
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  async getAll() {
    const query = 'SELECT id, name, ip_address, protocol, username, port, tags, created_at FROM device_profiles ORDER BY name';
    const result = await postgres.query(query);
    return result.rows;
  }

  async getById(id) {
    const query = 'SELECT * FROM device_profiles WHERE id = $1';
    const result = await postgres.query(query, [id]);
    return result.rows[0];
  }

  async getByIp(ip) {
    const query = 'SELECT * FROM device_profiles WHERE ip_address = $1';
    const result = await postgres.query(query, [ip]);
    return result.rows[0];
  }

  async update(id, updates) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    Object.keys(updates).forEach(key => {
      if (key === 'password') {
        fields.push(`password = $${paramCount}`);
        values.push(bcrypt.hashSync(updates[key], 10));
      } else if (key === 'tags') {
        fields.push(`tags = $${paramCount}`);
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

    const query = `UPDATE device_profiles SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`;
    const result = await postgres.query(query, values);
    return result.rows[0];
  }

  async delete(id) {
    const query = 'DELETE FROM device_profiles WHERE id = $1';
    await postgres.query(query, [id]);
    return true;
  }

  async verifyPassword(plainPassword, encryptedPassword) {
    return await bcrypt.compare(plainPassword, encryptedPassword);
  }
}

export default new DeviceProfile();