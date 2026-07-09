-- Create admin account in auth-service database
-- Email: admin@moderering.com
-- Password: Admin123 (hashed)

--@block
INSERT INTO "AuthUser" (
  id,
  email,
  password,
  "isActive",
  "createdAt",
  "updatedAt"
) VALUES (
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'admin@moderering.com',
  '$2b$10$IBcZ/DQXZzM2x1a3FMN4M.k7qR3h2dSdbYGqwPeNAIuiK2nuOmc8i',
  true,
  NOW(),
  NOW()
);
