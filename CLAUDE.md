# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

```bash
# Start development server with hot reload (nodemon)
npm run dev

# Start server with forced database re-sync (drops all tables and recreates with seed data)
node server.js --force

# Start server with database alter (adds new columns without dropping)
node server.js --alter

# Generate a new module from existing database table
generate-module <ModuleName> <TableName>
# Example: generate-module Product products

# Rollback/delete a generated module
rollback-module <ModuleName>

# Generate a new client token
generate-client-token
```

## Architecture Overview

This is a Node.js/Express backend following a layered REST architecture with Sequelize ORM and MySQL.

### Core Layers

**Controllers** (`app/Controllers/`)
- `RestController` - Base class providing CRUD operations (index, store, show, update, destroy) with lifecycle hooks (beforeIndexLoadModel, afterStoreLoadModel, etc.)
- Controllers extend RestController and define validation rules and hooks
- API controllers are in `Api/` subdirectory, organized by `User/` and `Admin/`
- Resource files in `Resource/` transform database records to JSON responses

**Models** (`app/Models/`)
- `RestModel` - Base class providing database operations with hooks (beforeCreateHook, indexQueryHook, singleQueryHook, etc.)
- Models define: `getFields()`, `showColumns()`, `softdelete()`, query hooks
- Models use singleton pattern via `Model.instance()`

**Database** (`app/Database/`)
- Sequelize model definitions
- `index.js` initializes all models and associations
- Associations defined in `Associations/` subdirectory

### Request Flow

1. Route receives request with middleware (CheckApiToken, ApiAuthentication, AdminApiAuthentication)
2. Controller instantiated, validation runs via `validation(action)` method
3. Controller lifecycle hooks execute (before/after model operations)
4. RestModel performs database operation with its own hooks
5. Resource transformer formats response

### Route Structure

- `/api/user/*` - User-facing API routes (auth: ApiAuthentication)
- `/api/admin/*` - Admin API routes (auth: AdminApiAuthentication)
- `/web/*` - Web controller routes
- `/test/*` - Test routes

### Key Middleware

- `CheckApiToken` - Validates client_id header
- `ApiAuthentication` - JWT token validation for users
- `AdminApiAuthentication` - JWT validation for admin users
- `OTPTokenAuthentication` - OTP-based auth
- `SocketAuthentication` - WebSocket auth

### Real-time Features

Socket.io integration in `socket.js` with:
- Chat room support (single/group)
- User-specific rooms (`user_{id}`)
- Chat room channels (`room_{id}`)
- Listeners in `app/Listeners/`

### Cron Jobs

Defined in `cron.js`:
- Daily at midnight: Check overdue orders
- Daily at 9 AM: Order payment reminders

### Enums and Constants

All enums in `app/config/enum.js`:
- ROLES: ADMIN, USER, PROVIDER, STAFF
- ORDER_STATUS, REFERRAL_STATUS, MEDICATION_PROGRAM_STATUS, etc.

### Module Generator

The `generate-module` command creates a complete module from an existing database table:
- Database model file in `app/Database/`
- Model class in `app/Models/`
- Controller in `app/Controllers/Api/`
- Resource transformer in `app/Controllers/Resource/`
- CRUD routes appended to `app/routes/User.js`
