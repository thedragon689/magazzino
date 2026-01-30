process.env.NODE_ENV = "test";
if (!process.env.JWT_SECRET) process.env.JWT_SECRET = "test-secret";
if (!process.env.DATABASE_URL) process.env.DATABASE_URL = "postgresql://localhost:5432/magazzino_test";
