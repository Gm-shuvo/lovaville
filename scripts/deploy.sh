#!/bin/bash

# Circle of Friends Plus - Post-deployment Script
# This script handles final deployment steps after build artifacts are extracted

set -euo pipefail

echo "🚀 Starting Circle of Friends Plus post-deployment setup..."

# Configuration
APP_DIR="/var/www/circle-of-friends-plus"

# Function to log with timestamp
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1"
}

log "Starting post-deployment process"

# Navigate to app directory
cd "$APP_DIR"

# Verify build artifacts exist
log "Verifying build artifacts..."
if [ ! -d "dist/apps" ]; then
    log "❌ Backend build artifacts not found!"
    exit 1
fi

if [ ! -d "front/.next" ]; then
    log "❌ Frontend build artifacts not found!"
    exit 1
fi

log "✅ Build artifacts verified"

# Skip Prisma operations - clients are already generated during build
log "Skipping Prisma operations - using pre-built clients"
log "Note: Database migrations should be run separately if needed"

# Verify environment files exist before starting services
log "Verifying environment files..."
services=("auth-service" "user-service" "social-service" "socket-service" "notification-service" "upload-service" "api-gateway")
for service in "${services[@]}"; do
    env_file="$APP_DIR/apps/$service/.env"
    if [ -f "$env_file" ]; then
        log "✅ $service environment file found"

        # Fix permissions to ensure PM2 can read the file
        sudo chown $USER:$USER "$env_file"
        sudo chmod 644 "$env_file"

        # Check for critical variables without exposing values
        if grep -q "DATABASE_URL\|JWT_SECRET\|AWS_S3_BUCKET_NAME" "$env_file" 2>/dev/null; then
            log "  ✅ Critical environment variables present"
        else
            log "  ⚠️ Some environment variables may be missing"
        fi

        # Test that the environment file can be read
        if [ -r "$env_file" ]; then
            log "  ✅ Environment file is readable"
        else
            log "  ❌ Environment file is not readable by current user"
            exit 1
        fi
    else
        log "❌ $service environment file missing: $env_file"
        exit 1
    fi
done

# Verify frontend environment file
if [ -f "$APP_DIR/front/.env" ]; then
    log "✅ Frontend environment file found"
else
    log "❌ Frontend environment file missing"
    exit 1
fi

# Export environment variables for all services to ensure they're available
log "Exporting environment variables for all services..."
for service in auth-service user-service upload-service; do
    if [ -f "$APP_DIR/apps/$service/.env" ]; then
        log "Exporting $service environment variables..."
        set -a; source "$APP_DIR/apps/$service/.env"; set +a
    fi
done

# Stop existing PM2 processes (gracefully)
log "Stopping existing processes..."
pm2 stop ecosystem.config.js --env production || true
pm2 delete ecosystem.config.js || true

# Wait a moment for processes to fully stop
sleep 5

# Start services with PM2 in specific order (dependencies first)
log "Starting services with PM2 in dependency order..."

# Start database-dependent services first
pm2 start ecosystem.config.js --only auth-service --env production
pm2 start ecosystem.config.js --only user-service --env production
pm2 start ecosystem.config.js --only social-service --env production
pm2 start ecosystem.config.js --only notification-service --env production

# Wait for core services to initialize
sleep 10

# Start services that depend on other services
pm2 start ecosystem.config.js --only upload-service --env production
pm2 start ecosystem.config.js --only socket-service --env production

# Wait for backend services to stabilize
sleep 10

# Start API gateway (depends on all backend services)
pm2 start ecosystem.config.js --only api-gateway --env production

# Wait for API gateway to initialize
sleep 5

# Finally start frontend (standalone build)
log "Starting frontend with standalone build..."

# Set proper permissions for frontend directory
sudo chown -R $USER:$USER "$APP_DIR/front"
sudo chmod -R 755 "$APP_DIR/front"

# Verify standalone build exists
if [ -f "$APP_DIR/front/.next/standalone/front/server.js" ]; then
    log "✅ Standalone server.js found at correct path"
else
    log "❌ Standalone server.js not found at expected path"
    log "🔍 Checking standalone directory structure..."
    ls -la "$APP_DIR/front/.next/standalone/" || true
    ls -la "$APP_DIR/front/.next/standalone/front/" || true
    exit 1
fi

cd "$APP_DIR"
pm2 start ecosystem.config.js --only frontend --env production

pm2 save

log "PM2 processes status:"
pm2 list

# Health check
log "Performing health checks..."
sleep 15

# Check each service status individually
log "Checking individual service status..."
services=("auth-service" "user-service" "social-service" "socket-service" "notification-service" "upload-service" "api-gateway" "frontend")
failed_services=()

for service in "${services[@]}"; do
    # Get service status using pm2 jlist for more reliable parsing
    if pm2 jlist | jq -r ".[] | select(.name==\"$service\") | .pm2_env.status" | grep -q "online"; then
        log "✅ $service is running"
    elif pm2 jlist | jq -r ".[] | select(.name==\"$service\") | .pm2_env.status" | grep -q -E "launching|starting"; then
        log "⏳ $service is starting up... waiting 10 more seconds"
        sleep 10
        # Check again after waiting
        if pm2 jlist | jq -r ".[] | select(.name==\"$service\") | .pm2_env.status" | grep -q "online"; then
            log "✅ $service is now running"
        else
            log "❌ $service failed to start after waiting"
            failed_services+=("$service")
            # Show recent error logs for failed service
            echo "Recent errors for $service:"
            pm2 logs "$service" --lines 15 --nostream || true
        fi
    else
        # Fallback to simple grep if jq is not available
        status=$(pm2 list | grep "$service" | awk '{print $9}' | head -1 | tr -d '│')
        if [[ "$status" == "online" ]]; then
            log "✅ $service is running"
        elif [[ "$status" =~ ^(waiting|launching|starting) ]]; then
            log "⏳ $service is starting up... waiting 10 more seconds"
            sleep 10
            status=$(pm2 list | grep "$service" | awk '{print $9}' | head -1 | tr -d '│')
            if [[ "$status" == "online" ]]; then
                log "✅ $service is now running"
            else
                log "❌ $service failed to start after waiting (status: $status)"
                failed_services+=("$service")
                echo "Recent errors for $service:"
                pm2 logs "$service" --lines 15 --nostream || true
            fi
        else
            log "❌ $service failed to start (status: $status)"
            failed_services+=("$service")
            echo "Recent errors for $service:"
            pm2 logs "$service" --lines 15 --nostream || true
        fi
    fi
done

# Check if any services failed
if [ ${#failed_services[@]} -eq 0 ]; then
    log "✅ Deployment successful - All services are running"
else
    log "❌ Deployment failed - The following services are not running: ${failed_services[*]}"
    log "🔍 Check PM2 logs for more details: pm2 logs <service-name>"
    exit 1
fi

log "✅ Post-deployment setup completed successfully"
