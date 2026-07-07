#!/bin/bash

# Circle of Friends Plus - Server Setup Script for Ubuntu 22.04
# Run this script on your EC2 instance as root or with sudo

set -e

echo "🚀 Setting up Circle of Friends Plus Production Server..."

# Update system
apt update && apt upgrade -y

# Install essential packages
apt install -y curl wget git unzip software-properties-common lsb-release

# Install Node.js 22 (LTS)
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
apt install -y nodejs

# Install PNPM
npm install -g pnpm@10.12.4

# Install PM2 for process management
npm install -g pm2

# Install Nginx
apt install -y nginx

# Install PostgreSQL 15
# Detect Ubuntu version for correct repository
UBUNTU_CODENAME=$(lsb_release -cs)
echo "Detected Ubuntu version: $UBUNTU_CODENAME"

# Install PostgreSQL GPG key (new method to avoid apt-key deprecation warning)
wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | gpg --dearmor -o /usr/share/keyrings/postgresql-keyring.gpg

# Add PostgreSQL repository for detected Ubuntu version
echo "deb [signed-by=/usr/share/keyrings/postgresql-keyring.gpg] http://apt.postgresql.org/pub/repos/apt/ $UBUNTU_CODENAME-pgdg main" > /etc/apt/sources.list.d/pgdg.list

# Update package list and install PostgreSQL
apt update

# Try to install PostgreSQL 15, fallback to default version if not available
if apt install -y postgresql-15 postgresql-client-15; then
    echo "✅ PostgreSQL 15 installed successfully"
else
    echo "⚠️  PostgreSQL 15 not available, installing default version"
    apt install -y postgresql postgresql-client
fi

# Install Redis
apt install -y redis-server

# Install Certbot for SSL
apt install -y certbot python3-certbot-nginx

# Create application directory
mkdir -p /var/www/circle-of-friends-plus
chown -R www-data:www-data /var/www/circle-of-friends-plus

# Create deployment user
useradd -m -s /bin/bash deploy
usermod -aG sudo deploy
mkdir -p /home/deploy/.ssh
chown deploy:deploy /home/deploy/.ssh
chmod 700 /home/deploy/.ssh

# Configure PostgreSQL
sudo -u postgres psql << EOF
CREATE DATABASE circle_of_friends_prod;
CREATE USER cofp_user WITH ENCRYPTED PASSWORD 'your_secure_production_password';
GRANT ALL PRIVILEGES ON DATABASE circle_of_friends_prod TO cofp_user;
ALTER USER cofp_user CREATEDB;
\q
EOF

# Configure Redis
sed -i 's/^# requirepass foobared/requirepass your_redis_password/' /etc/redis/redis.conf
systemctl restart redis-server

# Enable services
systemctl enable nginx
systemctl enable postgresql
systemctl enable redis-server

# Start services
systemctl start nginx
systemctl start postgresql
systemctl start redis-server

# Configure firewall (UFW)
ufw allow ssh
ufw allow 'Nginx Full'
ufw --force enable

echo "✅ Server setup completed!"
echo "📝 Next steps:"
echo "1. Configure your domain's DNS to point to this server"
echo "2. Set up GitHub Actions secrets"
echo "3. Deploy your application"
