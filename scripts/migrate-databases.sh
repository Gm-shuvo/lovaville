#!/bin/bash

# Circle of Friends Plus - Database Migration Script
# Run this script on the server to apply all pending migrations for the
# currently active release.

set -euo pipefail

echo "🔄 Starting database migrations..."

# Configuration
APP_DIR="/var/www/circle-of-friends-plus"
SERVICES=("auth-service" "user-service" "social-service" "notification-service")

# Function to log with timestamp
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1"
}

# Navigate to app directory
cd $APP_DIR

# Run migrations for each service
for service in "${SERVICES[@]}"; do
    log "Running migrations for $service..."

    cd "apps/$service"

    # Check if schema exists
    if [ -f "prisma/schema.prisma" ]; then
        # Run migration deploy for production using globally installed Prisma
        if prisma migrate deploy --schema=prisma/schema.prisma; then
            log "✅ Successfully ran migrations for $service"
        else
            log "❌ Failed to run migrations for $service"
            exit 1
        fi
        # Skipping Prisma client generation in production. Clients are built during CI and shipped.
    else
        log "⚠️ No Prisma schema found for $service, skipping..."
    fi

    cd "$APP_DIR"
done

log "✅ All database migrations completed successfully"
