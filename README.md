# LifeSaver Backend API

Backend API for the LifeSaver blood donation mobile application.

## Features

- **User Authentication**: Register, login with JWT tokens
- **User Management**: Profile management, availability status, donor search
- **Blood Donations**: Schedule, track, and complete donations
- **Blood Requests**: Create urgent requests, notify nearby donors
- **Notifications**: Real-time notifications via email and push
- **Geospatial Queries**: Find nearby donors and requests
- **Blood Type Compatibility**: Automatic matching of compatible donors

## Tech Stack

- **Runtime**: Bun
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs
- **Email**: Nodemailer
- **Validation**: Validator.js

## Setup

### Prerequisites

- [Bun](https://bun.sh) installed
- MongoDB instance (local or MongoDB Atlas)

### Installation

1. Install dependencies:
```bash
bun install
```

2. Create `.env` file:
```bash
cp .env.example .env
```

3. Update `.env` with your configuration:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/lifesaver
JWT_SECRET=your_secure_secret_key
EMAIL_HOST=smtp.gmail.com
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_password
```

### Running the Server

**Development mode:**
```bash
bun run dev
```

**Production mode:**
```bash
bun start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/profile` - Get current user profile

### Users
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/nearby-donors` - Find nearby donors
- `PATCH /api/users/availability` - Update availability status
- `GET /api/users/stats` - Get user donation statistics

### Donations
- `POST /api/donations` - Schedule a donation
- `GET /api/donations/history` - Get donation history
- `PATCH /api/donations/:id/complete` - Mark donation as complete
- `PATCH /api/donations/:id/cancel` - Cancel donation

### Blood Requests
- `POST /api/requests` - Create blood request
- `GET /api/requests` - Get all requests
- `GET /api/requests/nearby` - Get nearby requests
- `POST /api/requests/:id/respond` - Respond to request
- `PATCH /api/requests/:id/fulfill` - Mark request as fulfilled

### Notifications
- `GET /api/notifications` - Get user notifications
- `PATCH /api/notifications/:id/read` - Mark notification as read
- `PATCH /api/notifications/read-all` - Mark all as read
- `PUT /api/notifications/preferences` - Update notification preferences

## Project Structure

```
LifeSaver_backend/
├── src/
│   ├── config/
│   │   └── database.ts          # MongoDB connection
│   ├── controllers/
│   │   ├── auth.controller.ts   # Authentication logic
│   │   ├── user.controller.ts   # User management
│   │   ├── donation.controller.ts
│   │   ├── request.controller.ts
│   │   └── notification.controller.ts
│   ├── models/
│   │   ├── user.model.ts        # User schema
│   │   ├── donation.model.ts
│   │   ├── request.model.ts
│   │   └── notification.model.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── user.routes.ts
│   │   ├── donation.routes.ts
│   │   ├── request.routes.ts
│   │   └── notification.routes.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts   # JWT authentication
│   │   └── error.middleware.ts  # Error handling
│   ├── utils/
│   │   ├── jwt.utils.ts         # JWT helpers
│   │   ├── email.utils.ts       # Email service
│   │   └── validation.utils.ts  # Validation helpers
│   └── types/
│       └── index.ts             # TypeScript types
├── index.ts                      # Server entry point
├── .env.example
├── package.json
└── tsconfig.json
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| PORT | Server port | No (default: 3000) |
| MONGODB_URI | MongoDB connection string | Yes |
| JWT_SECRET | JWT signing secret | Yes |
| JWT_EXPIRE | JWT expiration time | No (default: 7d) |
| EMAIL_HOST | SMTP host | Yes |
| EMAIL_PORT | SMTP port | No (default: 587) |
| EMAIL_USER | SMTP username | Yes |
| EMAIL_PASSWORD | SMTP password | Yes |
| EMAIL_FROM | Sender email address | Yes |

## Blood Type Compatibility

The system automatically handles blood type compatibility:

- **O-**: Universal donor (can donate to all)
- **AB+**: Universal recipient (can receive from all)
- Each blood type has specific compatible donors

## Database Indexes

Optimized with indexes for:
- Geospatial queries (2dsphere)
- Blood type and availability
- Request status and urgency
- User notifications

## Security Features

- Password hashing with bcryptjs
- JWT token authentication
- Protected routes with middleware
- Role-based access control
- Input validation

## License

Private - LifeSaver Application
