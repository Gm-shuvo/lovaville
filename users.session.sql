-- Delete existing profiles (if needed)
-- DELETE FROM "Profile" WHERE "1" = '1';

-- Create admin user in user-service database
-- This should match the AuthUser ID from auth-service

--@block
INSERT INTO "users" (
  id,
  email,
  "firstName",
  "lastName",
  "isActive",
  "createdAt",
  "updatedAt",
  roles,
  "dateOfBirth",
  "emailVerified",
  gender,
  "isBlocked",
  "middleName",
  "phoneNumber",
  "phoneNumberVerified",
  pronouns,
  status,
  slug
) VALUES (
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', -- Same ID as AuthUser
  'admin@moderering.com',
  'Admin',
  'User',
  true,
  NOW(),
  NOW(),
  '{"ADMIN"}', -- PostgreSQL array notation for UserRole[]
  '1990-01-01', -- Admin date of birth
  true, -- Email verified
  'Other',
  false, -- Not blocked
  NULL, -- No middle name
  NULL, -- No phone number
  false, -- Phone not verified
  NULL, -- No pronouns specified
  'ACTIVE', -- Active status
  'admin-user' -- Unique slug
);

-- Create admin profile
INSERT INTO "profiles" (
  id,
  "userId",
  "profilePictureUrl",
  bio,
  "createdAt",
  "updatedAt",
  "coverPictureUrl",
  "lastActiveAt",
  location,
  "profileViews",
  "profileVisibility",
  searchable,
  "showAge",
  "showLocation",
  "allowMessagesFrom",
  "showOnlineStatus"
) VALUES (
  'b1eebc99-9c0b-4ef8-bb6d-6bb9bd380a22',
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', -- Links to admin user
  NULL, -- No profile picture
  'System Administrator - Managing user registrations and platform operations.',
  NOW(),
  NOW(),
  NULL, -- No cover picture
  NOW(), -- Last active now
  'Platform Administration',
  0, -- No profile views
  'PRIVATE', -- Private profile
  false, -- Not searchable
  false, -- Don't show age
  false, -- Don't show location
  'NONE', -- No messages allowed
  false -- Don't show online status
);
