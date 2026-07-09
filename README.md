# Development Guide

### System Architecture Overview

Circle of Friends Plus consists of:

#### Backend Microservices:

- **API Gateway** (Port 3003) - Main entry point, routes requests to
  microservices
- **Auth Service** (Port 3002) - Authentication, JWT tokens, sessions
  management
- **User Service** (Port 3004) - User profiles and data management
- **Social Service** (Port 3006) - Friend relationships, follows,
  social features
- **Socket Service** (Port 3007) - Real-time WebSocket connections
- **Notification Service** (Port 3008) - User notifications
- **Upload Service** (Port 3005) - File uploads to AWS S3

#### Frontend:

- **Next.js App** (Port 3000) - React-based frontend with App Router

#### Shared Libraries:

- **@app/common** - Shared DTOs, interfaces, utilities
- **@app/microservices** - Microservice configuration patterns

---

## 📋 Step-by-Step Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd circle-of-friends-plus-back
```

### 2. Install Dependencies

```bash
# (backend + frontend)
pnpm install
```

This command installs dependencies for:

- Root workspace
- All backend microservices
- Shared libraries
- Frontend application

### 3. Set Up PostgreSQL Databases

Each service with Prisma requires its own PostgreSQL database:

#### Option A: Automated Script (Recommended for macOS/Linux)

For a streamlined setup, use the provided script that automates
database creation:

```bash
# Make the script executable (first time only)
chmod +x scripts/setup-databases-local.sh

# Run the setup script
./scripts/setup-databases-local.sh
```

**What the script does:**

- Creates a PostgreSQL user `cofp_dev` with password `dev_password`
- Creates all 4 development databases: `auth_dev`, `user_service_dev`,
  `social_service_dev`, `notification_dev`
- Sets up proper permissions for each database
- Tests all database connections
- Outputs ready-to-use `DATABASE_URL` values for your `.env` files

**After running the script**, copy the `DATABASE_URL` values from the
output to your service `.env` files.

**Example output:**

```
apps/auth-service/.env:
DATABASE_URL="postgresql://cofp_dev:dev_password@localhost:5432/auth_dev"

apps/user-service/.env:
DATABASE_URL="postgresql://cofp_dev:dev_password@localhost:5432/user_service_dev"
```

**Requirements:**

- **macOS**: PostgreSQL installed (via Homebrew or other)
- **Linux**: PostgreSQL installed with sudo access to `postgres`
  system user
- **Windows**: Use WSL, or choose Options A/B instead

The script automatically detects your OS and uses the appropriate
commands.

**To customize the password:** Edit `scripts/setup-databases-local.sh`
and change the `DB_PASSWORD` variable before running.

#### Option B: Local PostgreSQL Installation

1. **Create databases:**

```bash
psql -U postgres

CREATE DATABASE auth_dev;
CREATE DATABASE user_service_dev;
CREATE DATABASE social_service_dev;
CREATE DATABASE notification_dev;

# Create a user (optional, or use postgres user)
CREATE USER cofp_dev WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE auth_dev TO cofp_dev;
GRANT ALL PRIVILEGES ON DATABASE user_service_dev TO cofp_dev;
GRANT ALL PRIVILEGES ON DATABASE social_service_dev TO cofp_dev;
GRANT ALL PRIVILEGES ON DATABASE notification_dev TO cofp_dev;

\q
```

#### Option C: Docker PostgreSQL (Quick Start)

```bash
docker run -d \
  --name cofp-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=postgres \
  -p 5433:5432 \
  postgres:15-alpine

docker exec -it cofp-postgres psql -U postgres -c "CREATE DATABASE auth_dev;"
docker exec -it cofp-postgres psql -U postgres -c "CREATE DATABASE user_service_dev;"
docker exec -it cofp-postgres psql -U postgres -c "CREATE DATABASE social_service_dev;"
docker exec -it cofp-postgres psql -U postgres -c "CREATE DATABASE notification_dev;"
```

### 4. Set Up Redis

Redis is required for the Socket Service to manage real-time
connections.

#### Option A: Local Redis Installation

```bash
brew install redis
brew services start redis

# Ubuntu/Debian
sudo apt-get install redis-server
sudo systemctl start redis

# Verify Redis is running
redis-cli ping
# Should return: PONG
```

#### Option B: Docker Redis

```bash
docker run -d \
  --name cofp-redis \
  -p 6379:6379 \
  redis:7-alpine
```

### 5. Configure Environment Variables

Each service requires its own environment configuration. Create `.env`
files for each service:

#### Quick Setup: Automated Script (Recommended)

For the fastest setup, use our automated environment file generator:

```bash
# Run the environment generator script
./scripts/generate-env-files.sh
```

**What the script does:**

- ✅ Auto-generates **secure 64-character JWT secrets** using OpenSSL
- ✅ Creates all 8 `.env` files with proper configuration
- ✅ Detects your database setup method (postgres vs cofp_dev user)
- ✅ Prompts for AWS credentials (optional, can use placeholders)
- ✅ Prompts for OpenAI API key (optional)
- ✅ Ensures JWT secrets are consistent across services
- ✅ Checks for existing files before overwriting
- ✅ Provides clear next steps after completion

**Interactive prompts include:**

- Database setup method (manual or automated script)
- AWS S3 credentials (for upload service)
- OpenAI API key (for social service AI features)
- Redis configuration

**After running the script**, you're ready to proceed with Prisma
generation and migrations!

---

#### Manual Setup: Individual .env Files

If you prefer to create `.env` files manually, follow the detailed
configuration below:

#### 5.1 Auth Service Environment

Create `apps/auth-service/.env`:

```env
NODE_ENV=development
PORT=3002
AUTH_SERVICE_PORT=3002

# Database - PostgreSQL connection string
# Option A/B (manual setup): Use postgres user
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/auth_dev"
# Option C (automated script): Use cofp_dev user (uncomment if you used the script)
# DATABASE_URL="postgresql://cofp_dev:dev_password@localhost:5432/auth_dev"

# JWT Configuration (must be at least 32 characters)
JWT_SECRET="your-super-secret-jwt-key-at-least-32-chars-long-change-this"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-at-least-32-chars-long-change-this"
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN=7d

# Bcrypt Configuration
BCRYPT_SALT_ROUNDS=12

# Microservice Connections
USER_SERVICE_HOST=localhost
USER_SERVICE_PORT=3004
```

**Important:**

- `JWT_SECRET` and `JWT_REFRESH_SECRET` must be **at least 32
  characters** long
- Use strong, random secrets in production
- Database port is 5433 (if using Docker) or 5432 (if using local
  PostgreSQL)

#### 5.2 User Service Environment

Create `apps/user-service/.env`:

```env
NODE_ENV=development
PORT=3004
USER_SERVICE_PORT=3004

# Database
# Option A/B: postgres user, port 5433 for Docker (or 5432 for local)
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/user_service_dev"
# Option C: cofp_dev user (uncomment if you used the automated script)
# DATABASE_URL="postgresql://cofp_dev:dev_password@localhost:5432/user_service_dev"

# Stripe Configuration (shared for both payments and identity verification)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET_IDENTITY=whsec_your_stripe_identity_webhook_secret_here

# Frontend URL (for verification return redirect)
FRONTEND_URL=http://localhost:3000
```

**Stripe Configuration Notes:**
- `STRIPE_SECRET_KEY`: Your Stripe secret key (same for payments and identity)
- `STRIPE_WEBHOOK_SECRET_IDENTITY`: Webhook signing secret for Stripe Identity events
  - Get this from Stripe Dashboard → Developers → Webhooks → Add endpoint
  - Endpoint URL: `https://yourdomain.com/webhooks/stripe/identity`
  - Events to listen to: `identity.verification_session.verified`, `identity.verification_session.requires_input`, `identity.verification_session.canceled`
- `FRONTEND_URL`: Your frontend URL for verification result redirects

#### 5.3 Social Service Environment

Create `apps/social-service/.env`:

```env
NODE_ENV=development
PORT=3006
SOCIAL_SERVICE_PORT=3006

# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/social_service_dev"
# Option C: Use cofp_dev user if you used the automated script
# DATABASE_URL="postgresql://cofp_dev:dev_password@localhost:5432/social_service_dev"

# Microservice Connections
USER_SERVICE_HOST=localhost
USER_SERVICE_PORT=3004

# OpenAI API Key (optional, for AI features)
OPENAI_API_KEY=your-openai-api-key-here
```

#### 5.4 Socket Service Environment

Create `apps/socket-service/.env`:

```env
NODE_ENV=development
PORT=3007
SOCKET_SERVICE_PORT=3007

# WebSocket Configuration
SOCKET_URL=ws://localhost:3007
FRONTEND_URL=http://localhost:3000

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# JWT Configuration (must match Auth Service)
JWT_SECRET="your-super-secret-jwt-key-at-least-32-chars-long-change-this"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-at-least-32-chars-long-change-this"
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN=7d

# Microservice Connections
AUTH_SERVICE_HOST=localhost
AUTH_SERVICE_PORT=3002
USER_SERVICE_HOST=localhost
USER_SERVICE_PORT=3004
SOCIAL_SERVICE_HOST=localhost
SOCIAL_SERVICE_PORT=3006
```

#### 5.5 Notification Service Environment

Create `apps/notification-service/.env`:

```env
NODE_ENV=development
PORT=3008
NOTIFICATION_SERVICE_PORT=3008

# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/notification_dev"
# Option C: Use cofp_dev user if you used the automated script
# DATABASE_URL="postgresql://cofp_dev:dev_password@localhost:5432/notification_dev"
```

#### 5.6 Upload Service Environment

Create `apps/upload-service/.env`:

```env
NODE_ENV=development
PORT=3005
UPLOAD_SERVICE_PORT=3005

# AWS S3 Configuration
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-aws-access-key-id
AWS_SECRET_ACCESS_KEY=your-aws-secret-access-key
AWS_S3_BUCKET_NAME=your-s3-bucket-name
AWS_S3_SIGNED_URL_EXPIRATION=3600

# CloudFront CDN (optional)
CLOUDFRONT_DOMAIN=your-cloudfront-domain.cloudfront.net
```

**Note:** For development without AWS, you can use mock values, but
file upload features will not work.

#### 5.7 API Gateway Environment

Create `apps/api-gateway/.env`:

```env
NODE_ENV=development
PORT=3003
API_GATEWAY_PORT=3003

# JWT Configuration (must match Auth Service)
JWT_SECRET="your-super-secret-jwt-key-at-least-32-chars-long-change-this"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-at-least-32-chars-long-change-this"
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
```

#### 5.8 Frontend Environment

Create `front/.env`:

```env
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
```

### 6. Generate Prisma Clients

Each service with a database needs its Prisma client generated:

```bash
# Generate all Prisma clients
pnpm run db:generate:all

# Or generate individually:
pnpm run db:generate:auth
pnpm run db:generate:user
pnpm run db:generate:social
pnpm run db:generate:notification
```

This command generates TypeScript types and the Prisma client for each
service based on the schema.

### 7. Run Database Migrations

Apply database migrations to create tables:

```bash
# Run all migrations
pnpm run db:migrate:all

# Or migrate individually:
pnpm run db:migrate:auth
pnpm run db:migrate:user
pnpm run db:migrate:social
pnpm run db:migrate:notification
```

**Important:** Run migrations only after:

1. PostgreSQL databases are created
2. `DATABASE_URL` environment variables are set
3. Prisma clients are generated

### 8. Build Shared Libraries

Before starting services, build the shared libraries:

```bash
# Build common library (DTOs, interfaces)
pnpm run build:common

# Build microservices library (patterns, configs)
pnpm run build:microservices
```

**Note:** Shared libraries must be built first as all services depend
on them.

---

## 🏃 Running the Application

### Option 1: Start All Services (Recommended)

Use VS Code tasks to start all services in separate terminals:

1. **Open Command Palette:** `Cmd+Shift+P` (Mac) or `Ctrl+Shift+P`
   (Windows/Linux)
2. **Type:** "Tasks: Run Task"
3. **Select:** "Start All Services (Separate Terminals)"

This will open 8 separate terminal tabs, one for each service and the
frontend.

**Alternatively, use the command line:**

```bash
pnpm run start:all
```

This uses `concurrently` to run all services in a single terminal with
colored output.

### Option 2: Start Services Individually

#### Using VS Code Tasks

1. Open Command Palette: `Cmd+Shift+P` / `Ctrl+Shift+P`
2. Select "Tasks: Run Task"
3. Choose from:
   - **API Gateway (Dedicated Terminal)**
   - **Auth Service (Dedicated Terminal)**
   - **User Service (Dedicated Terminal)**
   - **Social Service (Dedicated Terminal)**
   - **Socket Service (Dedicated Terminal)**
   - **Notification Service (Dedicated Terminal)**
   - **Upload Service (Dedicated Terminal)**
   - **Frontend (Dedicated Terminal)**

#### Using Command Line

```bash
# Start each service in a separate terminal window/tab:

# Terminal 1 - Auth Service
pnpm run start:auth

# Terminal 2 - User Service
pnpm run start:user

# Terminal 3 - Social Service
pnpm run start:social

# Terminal 4 - Socket Service
pnpm run start:socket

# Terminal 5 - Notification Service
pnpm run start:notification

# Terminal 6 - Upload Service
pnpm run start:upload

# Terminal 7 - API Gateway (start this after other services)
pnpm run start:api

# Terminal 8 - Frontend
pnpm run start:frontend
```

### Service Startup Order

For optimal startup, follow this order:

1. **Database-dependent services first:**
   - Auth Service (Port 3002)
   - User Service (Port 3004)
   - Social Service (Port 3006)
   - Notification Service (Port 3008)

2. **Then start:**
   - Socket Service (Port 3007) - depends on Redis + User Service
   - Upload Service (Port 3005)

3. **API Gateway last:**
   - API Gateway (Port 3003) - connects to all services

4. **Finally:**
   - Frontend (Port 3000)

### Verify Services are Running

Check that all services are running:

```bash
curl http://localhost:3003/health

open http://localhost:3000
```

You should see output indicating all services are healthy.

---

## 🛠️ VS Code Configuration

### Recommended Extensions

The project includes recommended extensions
(`.vscode/extensions.json`):

1. Open VS Code in the project root
2. A popup will appear: "Do you want to install the recommended
   extensions?"
3. Click **"Install All"**

Key extensions:

- **ESLint** - Code quality
- **Prettier** - Code formatting
- **Prisma** - Database schema support
- **TypeScript** - Enhanced TypeScript support

### Available VS Code Tasks

Access tasks via `Cmd+Shift+P` → "Tasks: Run Task":

#### Build Tasks

- **Build All** - Build entire monorepo
- **Build API Gateway** - Build API Gateway only
- **Build Auth Service** - Build Auth Service only
- **Build User Service** - Build User Service only

#### Development Tasks

- **All Services** - Start all services with concurrently
- **Start All Services (Separate Terminals)** - Start in dedicated
  terminals (recommended)
- Individual service tasks (8 separate tasks)

#### Utility Tasks

- **Install Dependencies** - Run `pnpm install`
- **Clean & Install** - Remove node_modules and reinstall

---

## 📦 Available NPM Scripts

### Building

```bash
# Build all backend services
pnpm run build

# Build individual services
pnpm run build:auth
pnpm run build:user
pnpm run build:social
pnpm run build:socket
pnpm run build:notification
pnpm run build:upload
pnpm run build:api

# Build shared libraries
pnpm run build:common
pnpm run build:microservices

# Build frontend
pnpm run build:frontend

# Build everything
pnpm run build:all
```

### Development

```bash
# Start all services
pnpm run start:all

# Start individual services
pnpm run start:auth        # Auth Service (3002)
pnpm run start:user        # User Service (3004)
pnpm run start:social      # Social Service (3006)
pnpm run start:socket      # Socket Service (3007)
pnpm run start:notification # Notification Service (3008)
pnpm run start:upload      # Upload Service (3005)
pnpm run start:api         # API Gateway (3003)
pnpm run start:frontend    # Frontend (3000)
```

### Database Management

```bash
# Generate Prisma clients
pnpm run db:generate:all
pnpm run db:generate:auth
pnpm run db:generate:user
pnpm run db:generate:social
pnpm run db:generate:notification

# Run migrations
pnpm run db:migrate:all
pnpm run db:migrate:auth
pnpm run db:migrate:user
pnpm run db:migrate:social
pnpm run db:migrate:notification

# Reset databases (⚠️ DANGER: Deletes all data)
pnpm run db:reset:all
pnpm run db:reset:auth
pnpm run db:reset:user
pnpm run db:reset:social
```

### Code Quality

```bash
# Formatting
pnpm run format           # Format all files
pnpm run format:fix       # Same as format

# Linting
pnpm run lint:check      # Check without fixing
pnpm run lint:fix
```

---

## 🎯 Development Workflow

```bash
git checkout main
git pull origin main
git checkout -b feat/your-feature-name   # or fix/your-fix-name

# ...make changes, then...
pnpm run lint:check
pnpm run format:check
pnpm run build:all

git commit -m "feat: your feature description"
git push -u origin feat/your-feature-name
```

We use conventional commits:

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting)
- `refactor:` - Code refactoring
- `perf:` - Performance improvements
- `test:` - Adding tests
- `build:` - Build system or dependency changes
- `ci:` - CI configuration changes
- `revert:` - Reverting a previous commit
- `chore:` - Other changes that don't modify src or test files

Open a PR into `staging` **and** a PR into `main`. Merge `staging` first,
validate the change there, then merge `main`.

Never rebase a branch that's already merged into `staging` or `main` — treat
that history as immutable and start a new branch for follow-up work instead.

---

## 📋 Code Standards

### Import Organization

- Use absolute imports with `@app/common` and `@app/microservices`
- Imports are automatically sorted by ESLint
- Group imports: external → internal → relative

Example:

```typescript
// External imports
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Internal shared library imports
import { IAuthConfig, LoginDto } from '@app/common';

// Relative imports
import { AuthService } from './auth.service';
```

### Type Safety

- **Always use strict TypeScript types**
- **Avoid `any`** - use `unknown` instead
- Use **nullish coalescing** (`??`) over logical OR (`||`)
- Define interfaces for all DTOs and responses
- Use Zod for runtime validation in frontend

Example:

```typescript
// ❌ Bad
function processData(data: any) {
  return data || 'default';
}

// ✅ Good
function processData(data: unknown): string {
  if (typeof data === 'string') {
    return data ?? 'default';
  }
  return 'default';
}
```

### NestJS Best Practices

- Use **dependency injection** with decorators
- Implement proper **error handling** with custom exceptions
- Use **DTOs** with `class-validator` for validation
- Follow **module-based architecture**
- Use **guards** for authorization
- Use **interceptors** for response transformation
- Use **filters** for exception handling

Example:

```typescript
@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async findUser(id: string): Promise<UserDto> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return plainToClass(UserDto, user);
  }
}
```

---

## 🔧 Configuration Files

### TypeScript Configuration

- `tsconfig.json` - Root TypeScript config
- `apps/*/tsconfig.json` - Service-specific configs
- `apps/*/tsconfig.build.json` - Build configs

Path mappings are configured for shared libraries:

```json
{
  "compilerOptions": {
    "paths": {
      "@app/common": ["libs/common/src"],
      "@app/microservices": ["libs/microservices/src"]
    }
  }
}
```

### Clean Installation

If you encounter persistent issues:

```bash
# Remove all dependencies
pnpm run clean:install

# Rebuild shared libraries
pnpm run build:common
pnpm run build:microservices

# Regenerate Prisma clients
pnpm run db:generate:all

# Run migrations
pnpm run db:migrate:all
```

### Reset Everything

Nuclear option to start fresh:

```bash
# Stop all services
pkill -9 node

# Remove all dependencies
rm -rf node_modules
rm -rf apps/*/node_modules
rm -rf front/node_modules
rm -rf libs/*/node_modules

# Remove build artifacts
rm -rf dist
rm -rf apps/*/.next
rm -rf front/.next

# Reinstall
pnpm install

# Rebuild
pnpm run build:common
pnpm run build:microservices

# Reset databases (⚠️ DELETES ALL DATA)
pnpm run db:reset:all
```
