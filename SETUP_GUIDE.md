# LifeSaver Backend Setup Guide

Complete setup guide for the LifeSaver backend server (Express.js + MongoDB).

## Project Structure

```
LifeSaver_backend/
├── src/
│   ├── config/
│   │   └── database.ts           # MongoDB connection configuration
│   ├── controllers/
│   │   ├── auth.controller.ts    # Authentication logic
│   │   ├── user.controller.ts    # User management
│   │   ├── donation.controller.ts # Donation management
│   │   ├── request.controller.ts # Blood request management
│   │   └── notification.controller.ts # Notifications
│   ├── middleware/
│   │   ├── auth.middleware.ts    # JWT authentication middleware
│   │   └── error.middleware.ts   # Error handling
│   ├── models/
│   │   ├── user.model.ts         # User schema
│   │   ├── donation.model.ts     # Donation schema
│   │   ├── request.model.ts      # Blood request schema
│   │   └── notification.model.ts # Notification schema
│   ├── routes/
│   │   ├── auth.routes.ts        # Auth routes
│   │   ├── user.routes.ts        # User routes
│   │   ├── donation.routes.ts    # Donation routes
│   │   ├── request.routes.ts     # Request routes
│   │   └── notification.routes.ts # Notification routes
│   ├── types/
│   │   └── index.ts              # TypeScript types
│   └── utils/
│       ├── email.utils.ts        # Email sending utilities
│       ├── jwt.utils.ts          # JWT generation/verification
│       └── validation.utils.ts   # Input validation
├── .env                          # Environment variables
├── .env.example                  # Example env file
├── .gitignore
├── index.ts                      # Server entry point
├── package.json
├── tsconfig.json
└── README.md
```

## Installation

### 1. Install Dependencies

```bash
cd LifeSaver_backend
npm install
```

### 2. Install Required Packages

If not already installed:

```bash
npm install express cors dotenv mongoose bcryptjs jsonwebtoken
npm install --save-dev typescript @types/node @types/express ts-node
```

### 3. Setup TypeScript Compilation

Ensure `tsconfig.json` exists with proper configuration:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
```

## Configuration

### Environment Variables

Create `.env` file in the root of `LifeSaver_backend/`:

```env
# Server
PORT=3000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/donor-connect
DB_NAME=donor-connect

# JWT
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_12345
JWT_EXPIRE=7d

# Email (Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_specific_password
FROM_EMAIL=noreply@donorconnect.com
FROM_NAME=DonorConnect

# Cors
CORS_ORIGIN=*

# Debug
DEBUG=false
```

### Database Setup

#### Local MongoDB

```bash
# macOS (with Homebrew)
brew install mongodb-community
brew services start mongodb-community

# Linux (Ubuntu/Debian)
sudo apt-get install -y mongodb
sudo systemctl start mongodb

# Windows
# Download and install from https://www.mongodb.com/try/download/community
```

Verify MongoDB is running:

```bash
mongo --version
# Connect to MongoDB
mongo
```

#### MongoDB Atlas (Cloud)

1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a cluster
4. Get connection string
5. Update `MONGODB_URI` in `.env`:

```env
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/donor-connect?retryWrites=true&w=majority
```

### Email Configuration (Gmail)

1. Enable 2-Factor Authentication on Gmail
2. Generate App Password:
   - Go to https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer"
   - Copy the generated password
3. Update in `.env`:

```env
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_specific_password
```

## Running the Server

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm run build
npm start
```

### Scripts

Available npm scripts (in `package.json`):

```json
{
  "scripts": {
    "start": "node dist/index.js",
    "dev": "ts-node src/index.ts",
    "build": "tsc",
    "lint": "eslint src/**/*.ts",
    "test": "jest"
  }
}
```

## API Routes

### Authentication Routes

- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile (auth required)

### User Routes

- `PUT /api/users/profile` - Update user profile
- `GET /api/users/nearby-donors` - Get nearby donors (geolocation)
- `PATCH /api/users/availability` - Update availability
- `GET /api/users/stats` - Get user statistics

### Donation Routes

- `POST /api/donations` - Schedule donation
- `GET /api/donations/history` - Get donation history
- `PATCH /api/donations/:id/complete` - Complete donation
- `PATCH /api/donations/:id/cancel` - Cancel donation

### Blood Request Routes

- `POST /api/requests` - Create blood request
- `GET /api/requests` - Get all requests
- `GET /api/requests/nearby` - Get nearby requests
- `PATCH /api/requests/:id/respond` - Respond to request
- `PATCH /api/requests/:id/fulfill` - Fulfill request

### Notification Routes

- `GET /api/notifications` - Get notifications
- `GET /api/notifications/unread-count` - Get unread count
- `PATCH /api/notifications/:id/read` - Mark as read
- `PATCH /api/notifications/read-all` - Mark all as read
- `GET /api/notifications/preferences` - Get preferences
- `PATCH /api/notifications/preferences` - Update preferences
- `PATCH /api/notifications/subscribe-push` - Subscribe to push
- `PATCH /api/notifications/unsubscribe-push` - Unsubscribe from push

## Database Models

### User Model

```typescript
{
  email: String (unique, required),
  password: String (required, hashed),
  firstName: String (required),
  lastName: String (required),
  phoneNumber: String (required),
  bloodType: String (enum: A+, A-, B+, etc.),
  dateOfBirth: Date (required),
  gender: String (enum: male, female, other),
  address: {
    street: String,
    city: String (required),
    state: String (required),
    zipCode: String,
    country: String (required)
  },
  location: {
    type: "Point",
    coordinates: [longitude, latitude]
  },
  isDonor: Boolean (default: true),
  isRecipient: Boolean (default: false),
  lastDonationDate: Date,
  totalDonations: Number (default: 0),
  medicalHistory: {
    conditions: [String],
    medications: [String],
    allergies: [String]
  },
  emergencyContact: {
    name: String,
    relationship: String,
    phoneNumber: String
  },
  isVerified: Boolean (default: false),
  isAvailable: Boolean (default: true),
  notificationPreferences: {
    email: Boolean (default: true),
    push: Boolean (default: true),
    sms: Boolean (default: false)
  },
  expoPushToken: String,
  role: String (enum: user, admin, default: user),
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

### Donation Model

```typescript
{
  donor: ObjectId (ref: User),
  recipient: ObjectId (ref: User),
  bloodType: String,
  donationDate: Date,
  location: {
    name: String,
    address: String,
    city: String,
    state: String
  },
  status: String (enum: scheduled, completed, cancelled),
  units: Number,
  notes: String,
  certificateIssued: Boolean (default: false),
  createdAt: Date,
  updatedAt: Date
}
```

### Blood Request Model

```typescript
{
  requester: ObjectId (ref: User),
  bloodType: String,
  unitsNeeded: Number,
  unitsReceived: Number (default: 0),
  urgency: String (enum: low, medium, high, critical),
  reason: String,
  location: {
    name: String,
    address: String,
    city: String,
    state: String,
    coordinates: [longitude, latitude]
  },
  status: String (enum: pending, fulfilled, cancelled),
  donors: [ObjectId] (ref: User),
  neededBy: Date,
  notes: String,
  recipient: {
    name: String,
    age: Number,
    medicalCondition: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

### Notification Model

```typescript
{
  recipient: ObjectId (ref: User),
  title: String,
  message: String,
  type: String (enum: request, donation, reminder, system, response),
  relatedId: ObjectId,
  relatedModel: String (enum: BloodRequest, Donation),
  data: Object,
  isRead: Boolean (default: false),
  readAt: Date,
  createdAt: Date,
  updatedAt: Date
}
```

## Middleware

### Authentication Middleware

```typescript
// Usage
router.get("/profile", authenticate, getProfile);

// Verifies JWT token and attaches user to request
```

### Error Handling Middleware

```typescript
// Global error handler middleware
app.use(errorHandler);

// Catches and formats all errors
```

## Utilities

### JWT Utils

- `generateToken()` - Create JWT token
- `verifyToken()` - Verify JWT token

### Validation Utils

- `validateEmail()` - Email validation
- `validatePhoneNumber()` - Phone validation
- `validateAge()` - Age check (18-65 years)

### Email Utils

- `sendWelcomeEmail()` - Send welcome email
- `sendPasswordReset()` - Send reset email
- `sendNotificationEmail()` - Send notification email

## Error Handling

All errors are handled through the `AppError` class:

```typescript
throw new AppError("Error message", statusCode);
```

Standard status codes:

- 400 - Bad Request
- 401 - Unauthorized
- 403 - Forbidden
- 404 - Not Found
- 409 - Conflict (email exists)
- 500 - Server Error

## Testing

### Manual Testing with cURL

**Register User:**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "securePassword123",
    "firstName": "John",
    "lastName": "Doe",
    "phoneNumber": "+1234567890",
    "bloodType": "O+",
    "dateOfBirth": "1990-01-01",
    "gender": "male",
    "address": {"city": "NYC", "state": "NY", "country": "USA"},
    "location": {"type": "Point", "coordinates": [-74.0060, 40.7128]}
  }'
```

**Login:**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "securePassword123"
  }'
```

**Get Profile (replace TOKEN with actual token):**

```bash
curl -X GET http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer TOKEN"
```

### Testing with Postman

1. Import API endpoints into Postman
2. Set up environment variables (BASE_URL, TOKEN)
3. Test each endpoint
4. Collection file: `postman_collection.json` (optional)

## Production Deployment

### Build for Production

```bash
npm run build
```

### Deploy to Heroku

```bash
# Install Heroku CLI
heroku login
heroku create lifesaver-api
git push heroku main
```

### Environment Variables on Production

Set production environment variables on your hosting platform:

```bash
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=your_production_secret
heroku config:set MONGODB_URI=your_atlas_uri
```

## Monitoring & Logging

Add Winston logger for production:

```bash
npm install winston
```

## Security Checklist

- ✅ Password hashing with bcrypt
- ✅ JWT authentication
- ✅ CORS configuration
- ✅ Input validation
- ✅ Environment variables (no hardcoded secrets)
- ✅ Error handling (no stack trace leaks)
- ⚠️ Rate limiting (to add)
- ⚠️ API key authentication (optional)
- ⚠️ HTTPS only in production

## Troubleshooting

### Common Issues

**Port already in use**

```bash
# Kill process on port 3000 (macOS/Linux)
lsof -ti:3000 | xargs kill -9

# Or change port in .env
PORT=3001
```

**MongoDB connection error**

- Check MongoDB is running
- Verify connection string
- For Atlas, whitelist your IP

**JWT errors**

- Ensure JWT_SECRET is set
- Check token format: `Bearer TOKEN`
- Verify token hasn't expired

**Email not sending**

- Enable Gmail app password
- Check SMTP settings
- Verify less secure apps setting

## Resources

- [Express.js Docs](https://expressjs.com/)
- [MongoDB Docs](https://docs.mongodb.com/)
- [Mongoose Docs](https://mongoosejs.com/)
- [JWT.io](https://jwt.io/)

---

**Last Updated:** January 21, 2026
