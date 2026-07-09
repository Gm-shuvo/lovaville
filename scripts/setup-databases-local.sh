#!/bin/bash

# Circle of Friends Plus - Local Development Database Setup
# This script creates PostgreSQL databases for local development

set -e

echo "🗄️ Setting up Circle of Friends Plus Local Development Databases..."
echo ""

# Configuration for local development
DB_USER="cofp_dev"
DB_PASSWORD="dev_password"

# Database names with _dev suffix for local development
DATABASES=("auth_dev" "user_service_dev" "social_service_dev" "notification_dev")

echo "📝 This script will create:"
echo "   • PostgreSQL user: $DB_USER"
echo "   • Password: $DB_PASSWORD"
echo "   • Databases:"
for db in "${DATABASES[@]}"; do
    echo "      - $db"
done
echo ""
echo "⚠️  Make sure PostgreSQL is installed and running on your system."
echo ""
read -p "Continue with database setup? (y/n) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Setup cancelled"
    exit 1
fi

echo ""
echo "1️⃣ Creating PostgreSQL user '$DB_USER'..."

# Detect OS and set appropriate PostgreSQL command
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS - PostgreSQL runs as current user
    PSQL_CMD="psql postgres"
    CREATEDB_CMD="createdb"
    echo "   ℹ️  Detected macOS - using direct psql access"
else
    # Linux - use postgres system user
    PSQL_CMD="sudo -u postgres psql"
    CREATEDB_CMD="sudo -u postgres createdb"
    echo "   ℹ️  Detected Linux - using postgres system user"
fi

# Create user if doesn't exist, or update password if exists
$PSQL_CMD << EOF
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_user WHERE usename = '$DB_USER') THEN
    CREATE USER $DB_USER WITH ENCRYPTED PASSWORD '$DB_PASSWORD';
    ALTER USER $DB_USER CREATEDB;
    RAISE NOTICE '✅ User $DB_USER created';
  ELSE
    ALTER USER $DB_USER WITH ENCRYPTED PASSWORD '$DB_PASSWORD';
    RAISE NOTICE '✅ User $DB_USER already exists, password updated';
  END IF;
END
\$\$;
EOF

echo "✅ User '$DB_USER' configured successfully"
echo ""
echo "2️⃣ Creating databases and setting permissions..."

# Create each database
for db in "${DATABASES[@]}"; do
    echo "   📦 Creating $db..."

    # Create database (ignore error if exists)
    $CREATEDB_CMD -O $DB_USER $db 2>/dev/null && echo "      ✅ Database created" || echo "      ℹ️  Database already exists"

    # Grant comprehensive permissions
    $PSQL_CMD -d $db << EOF > /dev/null 2>&1
GRANT ALL ON SCHEMA public TO $DB_USER;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO $DB_USER;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO $DB_USER;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO $DB_USER;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO $DB_USER;
EOF

    echo "      ✅ Permissions granted"
done

echo ""
echo "3️⃣ Testing database connections..."

connection_success=true
for db in "${DATABASES[@]}"; do
    if PGPASSWORD=$DB_PASSWORD psql -h localhost -U $DB_USER -d $db -c "SELECT 1;" > /dev/null 2>&1; then
        echo "   ✅ $db - Connection successful"
    else
        echo "   ❌ $db - Connection failed"
        connection_success=false
    fi
done

echo ""
if [ "$connection_success" = true ]; then
    echo "🎉 Database setup completed successfully!"
else
    echo "⚠️  Some database connections failed. Please check PostgreSQL configuration."
    exit 1
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📋 Configuration Complete - Use these in your .env files:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "apps/auth-service/.env:"
echo "DATABASE_URL=\"postgresql://$DB_USER:$DB_PASSWORD@localhost:5432/auth_dev\""
echo ""
echo "apps/user-service/.env:"
echo "DATABASE_URL=\"postgresql://$DB_USER:$DB_PASSWORD@localhost:5432/user_service_dev\""
echo ""
echo "apps/social-service/.env:"
echo "DATABASE_URL=\"postgresql://$DB_USER:$DB_PASSWORD@localhost:5432/social_service_dev\""
echo ""
echo "apps/notification-service/.env:"
echo "DATABASE_URL=\"postgresql://$DB_USER:$DB_PASSWORD@localhost:5432/notification_dev\""
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📝 Next steps:"
echo "   1. Copy the DATABASE_URL values above to your service .env files"
echo "   2. Run: pnpm run db:generate:all"
echo "   3. Run: pnpm run db:migrate:all"
echo "   4. Start your services!"
echo ""
