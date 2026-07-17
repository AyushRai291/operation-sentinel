import 'dotenv/config';

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required`);
  return value;
};

export const loadConfig = () => {
  const jwtSecret = required('JWT_SECRET');
  if (jwtSecret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters');
  return {
    port: Number(process.env.PORT || 5000),
    databaseUrl: required('DATABASE_URL'),
    databaseSsl: process.env.DATABASE_SSL === 'true',
    jwtSecret,
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  };
};
