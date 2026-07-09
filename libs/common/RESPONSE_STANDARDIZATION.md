# 📋 Response Standardization System

## 🎯 Overview

This document explains the standardized response system implemented
for all microservices in the Circle of Friends Plus backend. This
system ensures **consistent, type-safe responses** across all
services.

## 🏗️ Architecture

### BaseResponseDto Structure

All responses follow this standardized format:

```typescript
export class BaseResponseDto<T = unknown> {
  success: boolean; // Indicates if operation was successful
  data?: T; // The actual response data (generic type)
  message?: string; // Human-readable success message
  error?: string; // Error message (only present when success = false)
}
```

### Example Responses

**✅ Success Response:**

```json
{
  "success": true,
  "data": {
    "id": "123",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe"
  },
  "message": "Operation completed successfully"
}
```

**❌ Error Response:**

```json
{
  "success": false,
  "data": null,
  "message": "An error occurred while processing your request",
  "error": "User not found"
}
```

## 🔧 Implementation Components

### 1. Response Interceptor (`ResponseInterceptor`)

**Location:** `libs/common/src/interceptors/response.interceptor.ts`

**Purpose:** Automatically wraps all successful responses in
`BaseResponseDto` format.

**How it works:**

- Intercepts all outgoing responses
- Checks if response is already in `BaseResponseDto` format
- If not, wraps the data automatically
- Adds default success message

### 2. Microservice Exception Filter (`MicroserviceExceptionFilter`)

**Location:**
`libs/common/src/filters/microservice-exception.filter.ts`

**Purpose:** Catches all exceptions and formats them using
`BaseResponseDto`.

**Features:**

- Handles `HttpException`, `RpcException`, and generic `Error` types
- Logs errors for debugging
- Returns consistent error format
- Preserves HTTP status codes

### 3. Type Definitions (`service-response.types.ts`)

**Location:** `libs/common/src/types/service-response.types.ts`

**Purpose:** Provides strict TypeScript types for responses.

**Key Types:**

```typescript
// Basic response types
type ServiceResponse<T> = BaseResponseDto<T>;
type ServiceError = BaseResponseDto<null>;

// Specific operation types
type CreateResponse<T> = ServiceResponse<T>;
type UpdateResponse<T> = ServiceResponse<T>;
type DeleteResponse = ServiceResponse<{ message: string }>;
type FindResponse<T> = ServiceResponse<T>;
type ListResponse<T> = ServiceResponse<T[]>;

// Type guards
function isSuccessResponse<T>(
  response: MicroserviceResponse<T>,
): boolean;
function isErrorResponse<T>(
  response: MicroserviceResponse<T>,
): boolean;
```

## 🚀 Usage in Services

### Applied in User Service

The user service has been configured with:

1. **Global Response Interceptor** - in `main.ts`
2. **Global Exception Filter** - in `main.ts`
3. **Validation Pipe** - for DTO validation

### Controller Implementation

**Before** (Manual try-catch):

```typescript
@MessagePattern(USER_PATTERNS.USER_FIND_BY_ID)
async findById(@Payload() id: string): Promise<UserResponseDto> {
  try {
    return await this.usersService.findById(id);
  } catch (error) {
    throw new BadRequestException(error);
  }
}
```

**After** (Clean & Standardized):

```typescript
@MessagePattern(USER_PATTERNS.USER_FIND_BY_ID)
async findById(@Payload() id: string): Promise<UserResponseDto> {
  return await this.usersService.findById(id);
}
```

**What happens behind the scenes:**

1. Service method executes
2. If successful → `ResponseInterceptor` wraps in `BaseResponseDto`
3. If error occurs → `MicroserviceExceptionFilter` catches and formats

## 🔍 Type Safety Benefits

### Before Implementation:

- Inconsistent response formats
- Manual error handling
- No type safety for responses
- Difficult to predict response structure

### After Implementation:

- ✅ **Guaranteed consistent format**
- ✅ **Automatic error handling**
- ✅ **Full TypeScript support**
- ✅ **Predictable response structure**
- ✅ **Type guards for response checking**

## 🛠️ Adding to New Services

To apply this system to a new microservice:

### 1. Update `main.ts`:

```typescript
import {
  ResponseInterceptor,
  MicroserviceExceptionFilter,
} from '@app/common';

async function bootstrap() {
  const app = await NestFactory.createMicroservice(/* ... */);

  // Apply global interceptor and filter
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new MicroserviceExceptionFilter());

  await app.listen();
}
```

### 2. Update Controllers:

- Remove try-catch blocks
- Let exceptions bubble up
- Return data directly from services

### 3. Use Type Definitions:

```typescript
import { ServiceResponse, FindResponse } from '@app/common';

// In service methods
async findUser(id: string): Promise<UserResponseDto> {
  // Service logic here
  return userData;
}

// When calling from other services
const response: FindResponse<UserResponseDto> = await this.userService.send(/*...*/);
if (isSuccessResponse(response)) {
  const userData = response.data; // Fully typed
}
```

## 🧪 Testing Response Format

You can test the standardized responses by:

1. **Starting the user service:**

   ```bash
   npm run start:user
   ```

2. **Calling from API Gateway or another service:** All responses will
   automatically follow the `BaseResponseDto` format.

## 🔗 Integration with API Gateway

When the API Gateway calls microservices, it receives responses in
this format:

```typescript
// API Gateway receiving standardized response
const userResponse = await this.userService.send(
  USER_PATTERNS.USER_FIND_BY_ID,
  userId,
);

// Response structure is guaranteed:
// {
//   success: boolean,
//   data: UserResponseDto | null,
//   message?: string,
//   error?: string
// }
```

## 📝 Next Steps

1. **Apply to Auth Service** - Implement the same system
2. **Update API Gateway** - Handle standardized responses
3. **Add Response Caching** - Cache successful responses
4. **Implement Rate Limiting** - Add to the interceptor chain
5. **Add Metrics** - Track success/error rates

---

## 🎉 Benefits Achieved

✅ **Consistency** - All responses follow the same format ✅ **Type
Safety** - Full TypeScript support ✅ **Error Handling** - Automatic
and standardized ✅ **Maintainability** - Clean controller code ✅
**Debugging** - Structured error logging ✅ **Scalability** - Easy to
apply to new services
