#!/bin/bash

# Circle of Friends Plus - Setup Multiple Databases
# Run this script on your EC2 instance to create separate databases for each service

set -e

echo "🗄️ Setting up Circle of Friends Plus Multiple Databases..."

# Use the generated secure passwords
DB_PASSWORD="Xy5IuRpFnCqkGQ5G78WAPYTHs"

echo "1. Creating separate databases for each service..."

# Configure PostgreSQL - Create separate databases for each service
sudo -u postgres psql << EOF
-- Update user password first
ALTER USER cofp_user WITH ENCRYPTED PASSWORD '$DB_PASSWORD';
ALTER USER cofp_user CREATEDB;
\q
EOF

# Create databases one by one (PostgreSQL doesn't support IF NOT EXISTS for CREATE DATABASE)
echo "Creating auth database..."
sudo -u postgres createdb -O cofp_user auth || echo "Database auth might already exist"

echo "Creating user_service database..."
sudo -u postgres createdb -O cofp_user user_service || echo "Database user_service might already exist"

echo "Creating social_service database..."
sudo -u postgres createdb -O cofp_user social_service || echo "Database social_service might already exist"

echo "Creating notification database..."
sudo -u postgres createdb -O cofp_user notification || echo "Database notification might already exist"

# Grant schema permissions to each database
echo "Setting up permissions for each database..."

# Auth database permissions
sudo -u postgres psql -d auth << EOF
GRANT ALL ON SCHEMA public TO cofp_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO cofp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO cofp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO cofp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO cofp_user;
\q
EOF

# User service database permissions
sudo -u postgres psql -d user_service << EOF
GRANT ALL ON SCHEMA public TO cofp_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO cofp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO cofp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO cofp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO cofp_user;
\q
EOF

# Social service database permissions
sudo -u postgres psql -d social_service << EOF
GRANT ALL ON SCHEMA public TO cofp_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO cofp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO cofp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO cofp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO cofp_user;
\q
EOF

# Notification database permissions
sudo -u postgres psql -d notification << EOF
GRANT ALL ON SCHEMA public TO cofp_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO cofp_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO cofp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO cofp_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO cofp_user;
\q
EOF

echo "✅ Multiple databases created successfully"

echo "2. Testing database connections..."

# Test connections to each database
databases=("auth" "user_service" "social_service" "notification")

for db in "${databases[@]}"; do
    echo "Testing connection to $db database..."
    if PGPASSWORD=$DB_PASSWORD psql -h localhost -U cofp_user -d $db -c "SELECT '$db database connection successful!' as status;" > /dev/null 2>&1; then
        echo "✅ $db database connection test passed"
    else
        echo "❌ $db database connection test failed"
        exit 1
    fi
done

echo ""
echo "🎉 Multiple database setup completed successfully!"
echo ""
echo "📝 Created databases:"
echo "  - auth (for auth-service)"
echo "  - user_service (for user-service)"
echo "  - social_service (for social-service)"
echo "  - notification (for notification-service)"
echo ""
echo "📋 Connection strings for GitHub secrets:"
echo "  AUTH_DATABASE_URL=postgresql://cofp_user:$DB_PASSWORD@localhost:5432/auth"
echo "  USER_DATABASE_URL=postgresql://cofp_user:$DB_PASSWORD@localhost:5432/user_service"
echo "  SOCIAL_DATABASE_URL=postgresql://cofp_user:$DB_PASSWORD@localhost:5432/social_service"
echo "  NOTIFICATION_DATABASE_URL=postgresql://cofp_user:$DB_PASSWORD@localhost:5432/notification"
echo ""
echo "✅ You can now proceed with GitHub secrets configuration!"
