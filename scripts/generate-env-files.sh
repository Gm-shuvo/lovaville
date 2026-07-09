#!/bin/bash

# Circle of Friends Plus - Environment Files Generator
# This script generates all necessary .env files for local development

set -e

echo "🔐 Circle of Friends Plus - Environment Files Generator"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to generate random secret
generate_secret() {
    openssl rand -base64 48 | tr -d "=+/" | cut -c1-64
}

# Function to check if file exists
check_file_exists() {
    if [ -f "$1" ]; then
        echo -e "${YELLOW}⚠️  File $1 already exists${NC}"
        read -p "   Overwrite? (y/n) " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            echo -e "${BLUE}   ℹ️  Skipped $1${NC}"
            return 1
        fi
    fi
    return 0
}

# Function to create directory if it doesn't exist
ensure_dir() {
    mkdir -p "$(dirname "$1")"
}

echo "📋 This script will generate .env files for:"
echo "   • Auth Service"
echo "   • User Service"
echo "   • Social Service"
echo "   • Socket Service"
echo "   • Notification Service"
echo "   • Upload Service"
echo "   • API Gateway"
echo "   • Frontend (Next.js)"
echo ""

# Ask for database setup method
echo "❓ Which database setup method did you use?"
echo "   1) Manual setup with postgres user (port 5433 for Docker, 5432 for local)"
echo "   2) Automated script with cofp_dev user (port 5432)"
echo ""
read -p "Enter choice (1 or 2) [default: 2]: " DB_CHOICE
DB_CHOICE=${DB_CHOICE:-2}

if [ "$DB_CHOICE" = "1" ]; then
    echo ""
    read -p "Enter PostgreSQL port [default: 5433 for Docker, 5432 for local]: " DB_PORT
    DB_PORT=${DB_PORT:-5433}
    DB_USER="postgres"
    DB_PASSWORD="postgres"
    echo -e "${BLUE}   ℹ️  Using postgres user on port $DB_PORT${NC}"
else
    DB_PORT="5432"
    DB_USER="cofp_dev"
    DB_PASSWORD="dev_password"
    echo -e "${BLUE}   ℹ️  Using cofp_dev user on port $DB_PORT${NC}"
fi

echo ""
echo "🔑 Generating secure JWT secrets..."
JWT_SECRET=$(generate_secret)
JWT_REFRESH_SECRET=$(generate_secret)
echo -e "${GREEN}   ✅ Generated 64-character random secrets${NC}"

echo ""
echo "🌐 AWS Configuration (for Upload Service)"
echo "   If you don't have AWS credentials yet, press Enter to use placeholder values"
read -p "AWS Access Key ID [default: your-aws-access-key-id]: " AWS_ACCESS_KEY_ID
AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID:-"your-aws-access-key-id"}
read -p "AWS Secret Access Key [default: your-aws-secret-access-key]: " AWS_SECRET_ACCESS_KEY
AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY:-"your-aws-secret-access-key"}
read -p "AWS S3 Bucket Name [default: your-s3-bucket-name]: " AWS_S3_BUCKET_NAME
AWS_S3_BUCKET_NAME=${AWS_S3_BUCKET_NAME:-"your-s3-bucket-name"}
read -p "AWS Region [default: us-east-1]: " AWS_REGION
AWS_REGION=${AWS_REGION:-"us-east-1"}
read -p "CloudFront Domain (optional): " CLOUDFRONT_DOMAIN
CLOUDFRONT_DOMAIN=${CLOUDFRONT_DOMAIN:-""}

echo ""
echo "🤖 OpenAI Configuration (optional - for Social Service AI features)"
read -p "OpenAI API Key (press Enter to skip): " OPENAI_API_KEY
OPENAI_API_KEY=${OPENAI_API_KEY:-""}

echo ""
echo "📝 Redis Configuration (for Socket Service)"
read -p "Redis Host [default: localhost]: " REDIS_HOST
REDIS_HOST=${REDIS_HOST:-"localhost"}
read -p "Redis Port [default: 6379]: " REDIS_PORT
REDIS_PORT=${REDIS_PORT:-"6379"}
read -p "Redis Password (press Enter if none): " REDIS_PASSWORD
REDIS_PASSWORD=${REDIS_PASSWORD:-""}

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🚀 Creating environment files..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Counter for created files
CREATED=0
SKIPPED=0

# 1. Auth Service
AUTH_SERVICE_ENV="apps/auth-service/.env"
if check_file_exists "$AUTH_SERVICE_ENV"; then
    ensure_dir "$AUTH_SERVICE_ENV"
    cat > "$AUTH_SERVICE_ENV" << EOF
NODE_ENV=development
PORT=3002
AUTH_SERVICE_PORT=3002

# Database - PostgreSQL connection string
DATABASE_URL="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/auth_dev"

# JWT Configuration (auto-generated 64-character secrets)
JWT_SECRET="${JWT_SECRET}"
JWT_REFRESH_SECRET="${JWT_REFRESH_SECRET}"
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN=7d

# Bcrypt Configuration
BCRYPT_SALT_ROUNDS=12

# Microservice Connections
USER_SERVICE_HOST=localhost
USER_SERVICE_PORT=3004
EOF
    echo -e "${GREEN}✅ Created: $AUTH_SERVICE_ENV${NC}"
    ((CREATED++))
else
    ((SKIPPED++))
fi

# 2. User Service
USER_SERVICE_ENV="apps/user-service/.env"
if check_file_exists "$USER_SERVICE_ENV"; then
    ensure_dir "$USER_SERVICE_ENV"
    cat > "$USER_SERVICE_ENV" << EOF
NODE_ENV=development
PORT=3004
USER_SERVICE_PORT=3004

# Database
DATABASE_URL="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/user_service_dev"
EOF
    echo -e "${GREEN}✅ Created: $USER_SERVICE_ENV${NC}"
    ((CREATED++))
else
    ((SKIPPED++))
fi

# 3. Social Service
SOCIAL_SERVICE_ENV="apps/social-service/.env"
if check_file_exists "$SOCIAL_SERVICE_ENV"; then
    ensure_dir "$SOCIAL_SERVICE_ENV"
    cat > "$SOCIAL_SERVICE_ENV" << EOF
NODE_ENV=development
PORT=3006
SOCIAL_SERVICE_PORT=3006

# Database
DATABASE_URL="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/social_service_dev"

# Microservice Connections
USER_SERVICE_HOST=localhost
USER_SERVICE_PORT=3004
EOF

    # Add OpenAI key if provided
    if [ -n "$OPENAI_API_KEY" ]; then
        echo "" >> "$SOCIAL_SERVICE_ENV"
        echo "# OpenAI API Key (for AI features)" >> "$SOCIAL_SERVICE_ENV"
        echo "OPENAI_API_KEY=\"${OPENAI_API_KEY}\"" >> "$SOCIAL_SERVICE_ENV"
    fi

    echo -e "${GREEN}✅ Created: $SOCIAL_SERVICE_ENV${NC}"
    ((CREATED++))
else
    ((SKIPPED++))
fi

# 4. Socket Service
SOCKET_SERVICE_ENV="apps/socket-service/.env"
if check_file_exists "$SOCKET_SERVICE_ENV"; then
    ensure_dir "$SOCKET_SERVICE_ENV"
    cat > "$SOCKET_SERVICE_ENV" << EOF
NODE_ENV=development
PORT=3007
SOCKET_SERVICE_PORT=3007

# WebSocket Configuration
SOCKET_URL=ws://localhost:3007
FRONTEND_URL=http://localhost:3000

# Redis Configuration
REDIS_HOST=${REDIS_HOST}
REDIS_PORT=${REDIS_PORT}
REDIS_PASSWORD=${REDIS_PASSWORD}

# JWT Configuration (must match Auth Service)
JWT_SECRET="${JWT_SECRET}"
JWT_REFRESH_SECRET="${JWT_REFRESH_SECRET}"
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN=7d

# Microservice Connections
AUTH_SERVICE_HOST=localhost
AUTH_SERVICE_PORT=3002
USER_SERVICE_HOST=localhost
USER_SERVICE_PORT=3004
SOCIAL_SERVICE_HOST=localhost
SOCIAL_SERVICE_PORT=3006
EOF
    echo -e "${GREEN}✅ Created: $SOCKET_SERVICE_ENV${NC}"
    ((CREATED++))
else
    ((SKIPPED++))
fi

# 5. Notification Service
NOTIFICATION_SERVICE_ENV="apps/notification-service/.env"
if check_file_exists "$NOTIFICATION_SERVICE_ENV"; then
    ensure_dir "$NOTIFICATION_SERVICE_ENV"
    cat > "$NOTIFICATION_SERVICE_ENV" << EOF
NODE_ENV=development
PORT=3008
NOTIFICATION_SERVICE_PORT=3008

# Database
DATABASE_URL="postgresql://${DB_USER}:${DB_PASSWORD}@localhost:${DB_PORT}/notification_dev"
EOF
    echo -e "${GREEN}✅ Created: $NOTIFICATION_SERVICE_ENV${NC}"
    ((CREATED++))
else
    ((SKIPPED++))
fi

# 6. Upload Service
UPLOAD_SERVICE_ENV="apps/upload-service/.env"
if check_file_exists "$UPLOAD_SERVICE_ENV"; then
    ensure_dir "$UPLOAD_SERVICE_ENV"
    cat > "$UPLOAD_SERVICE_ENV" << EOF
NODE_ENV=development
PORT=3005
UPLOAD_SERVICE_PORT=3005

# AWS S3 Configuration
AWS_REGION=${AWS_REGION}
AWS_ACCESS_KEY_ID=${AWS_ACCESS_KEY_ID}
AWS_SECRET_ACCESS_KEY=${AWS_SECRET_ACCESS_KEY}
AWS_S3_BUCKET_NAME=${AWS_S3_BUCKET_NAME}
AWS_S3_SIGNED_URL_EXPIRATION=3600
EOF

    # Add CloudFront domain if provided
    if [ -n "$CLOUDFRONT_DOMAIN" ]; then
        echo "" >> "$UPLOAD_SERVICE_ENV"
        echo "# CloudFront CDN (optional)" >> "$UPLOAD_SERVICE_ENV"
        echo "CLOUDFRONT_DOMAIN=${CLOUDFRONT_DOMAIN}" >> "$UPLOAD_SERVICE_ENV"
    fi

    echo -e "${GREEN}✅ Created: $UPLOAD_SERVICE_ENV${NC}"
    ((CREATED++))
else
    ((SKIPPED++))
fi

# 7. API Gateway
API_GATEWAY_ENV="apps/api-gateway/.env"
if check_file_exists "$API_GATEWAY_ENV"; then
    ensure_dir "$API_GATEWAY_ENV"
    cat > "$API_GATEWAY_ENV" << EOF
NODE_ENV=development
PORT=3003
API_GATEWAY_PORT=3003

# JWT Configuration (must match Auth Service)
JWT_SECRET="${JWT_SECRET}"
JWT_REFRESH_SECRET="${JWT_REFRESH_SECRET}"
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN=7d

# Microservice Connections
AUTH_SERVICE_HOST=localhost
AUTH_SERVICE_PORT=3002
USER_SERVICE_HOST=localhost
USER_SERVICE_PORT=3004
SOCIAL_SERVICE_HOST=localhost
SOCIAL_SERVICE_PORT=3006
SOCKET_SERVICE_HOST=localhost
SOCKET_SERVICE_PORT=3007
NOTIFICATION_SERVICE_HOST=localhost
NOTIFICATION_SERVICE_PORT=3008
UPLOAD_SERVICE_HOST=localhost
UPLOAD_SERVICE_PORT=3005

# CORS Configuration
FRONTEND_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3000

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Logging
LOG_LEVEL=info
SERVICE_NAME=api-gateway
SERVICE_VERSION=1.0.0

# Health Check
HEALTH_CHECK_TIMEOUT=5000
EOF
    echo -e "${GREEN}✅ Created: $API_GATEWAY_ENV${NC}"
    ((CREATED++))
else
    ((SKIPPED++))
fi

# 8. Frontend
FRONTEND_ENV="front/.env"
if check_file_exists "$FRONTEND_ENV"; then
    ensure_dir "$FRONTEND_ENV"
    cat > "$FRONTEND_ENV" << EOF
NODE_ENV=development
PORT=3000

# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3003
NEXT_PUBLIC_SOCKET_URL=http://localhost:3007

# App Configuration
NEXT_PUBLIC_APP_NAME="Circle of Friends Plus"
NEXT_PUBLIC_APP_VERSION=1.0.0

# Next.js Configuration
NEXT_TELEMETRY_DISABLED=1

# Feature Flags
# Paywall/subscription gating. Off by default for local development.
NEXT_PUBLIC_PAYWALL_ENABLED=false
EOF
    echo -e "${GREEN}✅ Created: $FRONTEND_ENV${NC}"
    ((CREATED++))
else
    ((SKIPPED++))
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎉 Environment files generation complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo -e "${GREEN}📊 Summary:${NC}"
echo -e "   ${GREEN}✅ Created: $CREATED files${NC}"
if [ $SKIPPED -gt 0 ]; then
    echo -e "   ${YELLOW}⏭️  Skipped: $SKIPPED files (already existed)${NC}"
fi
echo ""

# Display important information
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔑 Important Information"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Database Configuration:"
echo "   User: ${DB_USER}"
echo "   Port: ${DB_PORT}"
echo "   Databases: auth_dev, user_service_dev, social_service_dev, notification_dev"
echo ""
echo "JWT Secrets:"
echo "   ✅ Auto-generated secure 64-character secrets"
echo "   ⚠️  These are shared across Auth Service, API Gateway, and Socket Service"
echo ""
echo "AWS Configuration:"
if [ "$AWS_ACCESS_KEY_ID" = "your-aws-access-key-id" ]; then
    echo -e "   ${YELLOW}⚠️  Using placeholder values - Update apps/upload-service/.env with real AWS credentials${NC}"
else
    echo "   ✅ AWS credentials configured"
fi
echo ""

if [ -n "$OPENAI_API_KEY" ]; then
    echo "OpenAI:"
    echo "   ✅ API key configured for Social Service"
    echo ""
fi

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📝 Next Steps:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "1. Review generated .env files and adjust if needed"
echo "2. If using AWS S3, update apps/upload-service/.env with real credentials"
echo "3. Run: pnpm run db:generate:all"
echo "4. Run: pnpm run db:migrate:all"
echo "5. Build shared libraries: pnpm run build:common && pnpm run build:microservices"
echo "6. Start services: pnpm run start:all"
echo ""
echo "🔐 Security Note:"
echo "   The .env files are gitignored. Never commit them to version control!"
echo ""
