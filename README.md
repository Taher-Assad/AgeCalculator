# Age Calculator REST API (Secured)

A Node.js Express API that calculates a user's age in days and stores the record in MongoDB.

## Features
- **Full CRUD**: Create, Read, Update, and Delete users.
- **Security**: 
  - Helmet (Secure Headers)
  - CORS Enabled
  - Rate Limiting (100 req / 15 mins)
  - Input Validation & Sanitization
  - API Key Protection

## Prerequisites
- Node.js installed.
- MongoDB running locally.

## Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure Environment**:
   Check `.env` for your `MONGODB_URI` and `API_KEY`.
   ```env
   PORT=3000
   MONGODB_URI=mongodb://localhost:27017/ageCalculatorDB
   API_KEY=my_secure_api_key_123
   ```

3. **Start the server**:
   ```bash
   npm start
   ```

## API Usage

**Important:** All requests must include the header `x-api-key`.

### Create User
- **Endpoint**: `POST /api/users`
- **Headers**: `x-api-key: my_secure_api_key_123`
- **Body**: `{ "name": "John Doe", "dob": "15.05.90" }`

### Get All Users
- **Endpoint**: `GET /api/users`
- **Headers**: `x-api-key: my_secure_api_key_123`

### Update User
- **Endpoint**: `PUT /api/users/:id`
- **Headers**: `x-api-key: my_secure_api_key_123`
- **Body**: `{ "name": "John Updated", "dob": "10.10.95" }` (All fields optional)

### Delete User
- **Endpoint**: `DELETE /api/users/:id`
- **Headers**: `x-api-key: my_secure_api_key_123`

---

## Testing with PowerShell
```powershell
$headers = @{ "x-api-key" = "my_secure_api_key_123" }
Invoke-RestMethod -Method Get -Uri "http://localhost:3000/api/users" -Headers $headers
```
