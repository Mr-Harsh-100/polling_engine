export const postgresConfig = {
  host: process.env.PG_HOST || 'localhost',
  port: process.env.PG_PORT || 5432,
  database: process.env.PG_DATABASE || 'device_polling',
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASSWORD || 'password'
};

export const mongodbConfig = {
  url: process.env.MONGO_URL || 'mongodb://localhost:27017',
  database: process.env.MONGO_DATABASE || 'device_polling_data'
};