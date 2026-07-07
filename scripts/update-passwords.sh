#!/bin/bash

# Circle of Friends Plus - Update Production Passwords
# Run this script on your EC2 instance to update database and Redis passwords

set -e

echo "🔐 Updating Circle of Friends Plus Production Passwords..."

# Use the generated secure passwords
DB_PASSWORD="Xy5IuRpFnCqkGQ5G78WAPYTHs"
REDIS_PASSWORD="MDYI3eM5h16g2BYwddCB5T06I"

echo "1. Updating PostgreSQL password..."

# Update PostgreSQL user password
sudo -u postgres psql << EOF
ALTER USER cofp_user WITH ENCRYPTED PASSWORD '$DB_PASSWORD';
\q
EOF

echo "✅ PostgreSQL password updated"

echo "2. Updating Redis password..."

# Stop Redis service
sudo systemctl stop redis-server

# Backup current Redis config
sudo cp /etc/redis/redis.conf /etc/redis/redis.conf.backup.$(date +%Y%m%d_%H%M%S)

# Update Redis password
sudo sed -i "s/^requirepass .*/requirepass $REDIS_PASSWORD/" /etc/redis/redis.conf

# If no requirepass line exists, add it
if ! grep -q "^requirepass" /etc/redis/redis.conf; then
    echo "requirepass $REDIS_PASSWORD" | sudo tee -a /etc/redis/redis.conf
fi

# Start Redis service
sudo systemctl start redis-server

echo "✅ Redis password updated"

echo "3. Testing connections..."

# Test PostgreSQL connection
echo "Testing PostgreSQL connection..."
if PGPASSWORD=$DB_PASSWORD psql -h localhost -U cofp_user -d circle_of_friends_prod -c "SELECT 'PostgreSQL connection successful!' as status;" > /dev/null 2>&1; then
    echo "✅ PostgreSQL connection test passed"
else
    echo "❌ PostgreSQL connection test failed"
    exit 1
fi

# Test Redis connection
echo "Testing Redis connection..."
if redis-cli -a $REDIS_PASSWORD ping > /dev/null 2>&1; then
    echo "✅ Redis connection test passed"
else
    echo "❌ Redis connection test failed"
    exit 1
fi

echo ""
echo "🎉 Password update completed successfully!"
echo ""
echo "📝 Updated passwords:"
echo "  PostgreSQL User: cofp_user"
echo "  PostgreSQL Password: $DB_PASSWORD"
echo "  Redis Password: $REDIS_PASSWORD"
echo ""
echo "📋 Connection strings for GitHub secrets:"
echo "  DATABASE_URL=postgresql://cofp_user:$DB_PASSWORD@localhost:5432/circle_of_friends_prod"
echo "  REDIS_URL=redis://:$REDIS_PASSWORD@localhost:6379"
echo "  REDIS_PASSWORD=$REDIS_PASSWORD"
echo ""
echo "✅ You can now proceed with GitHub secrets configuration!"
