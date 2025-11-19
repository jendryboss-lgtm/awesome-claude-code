# Women's Fitness Admin Panel

A comprehensive administrative interface for managing a women's fitness website platform.

## Features

### User Management
- View, edit, and manage user accounts
- Track user fitness goals, progress, and membership status
- Handle user roles (members, trainers, admins)
- GDPR compliance support

### Content Management
- Create, edit, and delete workout programs
- Manage fitness articles and blog posts
- Upload and organize exercise videos and images
- Manage nutrition plans and meal suggestions

### Class & Schedule Management
- Create and manage fitness classes (yoga, pilates, strength training, etc.)
- Schedule management with calendar integration
- Instructor assignment and availability tracking
- Class booking management

### E-commerce Features
- Manage membership plans and pricing
- Handle merchandise/equipment sales
- Process payments and subscription management
- Generate sales reports and analytics

### Analytics Dashboard
- User engagement metrics
- Popular workouts and classes
- Revenue tracking
- Member retention statistics

## Tech Stack

### Backend
- Node.js with Express
- PostgreSQL database
- JWT authentication
- Multer for file uploads
- bcryptjs for password hashing

### Frontend
- React 18
- React Router v6
- Chart.js for analytics visualization
- Axios for API calls
- CSS3 with responsive design

## Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   cd fitness-admin-panel
   ```

2. **Setup Backend**
   ```bash
   cd backend
   cp .env.example .env
   # Edit .env with your database credentials
   npm install
   npm run db:init  # Initialize database tables
   npm run dev
   ```

3. **Setup Frontend**
   ```bash
   cd frontend
   npm install
   npm start
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

### Default Login
- Email: admin@fitnesshub.com
- Password: admin123

## Project Structure

```
fitness-admin-panel/
├── backend/
│   ├── src/
│   │   ├── config/         # Database configuration
│   │   ├── middleware/     # Auth & upload middleware
│   │   ├── routes/         # API routes
│   │   └── server.js       # Express server
│   ├── uploads/            # File uploads directory
│   └── package.json
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── context/        # React context (Auth)
│   │   ├── pages/          # Page components
│   │   ├── services/       # API service
│   │   └── styles/         # CSS styles
│   └── package.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/password` - Change password

### Users
- `GET /api/users` - List users (paginated)
- `GET /api/users/:id` - Get user details
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Workouts
- `GET /api/workouts` - List workout programs
- `POST /api/workouts` - Create workout
- `PUT /api/workouts/:id` - Update workout
- `DELETE /api/workouts/:id` - Delete workout

### Classes
- `GET /api/classes` - List fitness classes
- `GET /api/classes/schedules` - Get class schedules
- `POST /api/classes/schedules` - Create schedule
- `GET /api/classes/trainers` - List trainers

### Products & Orders
- `GET /api/products` - List products
- `GET /api/orders` - List orders
- `PATCH /api/orders/:id/status` - Update order status

### Analytics
- `GET /api/analytics/dashboard` - Dashboard stats
- `GET /api/analytics/revenue` - Revenue data
- `GET /api/analytics/retention` - Member retention
- `GET /api/analytics/class-attendance` - Class attendance

### Media
- `POST /api/media/upload` - Upload file
- `GET /api/media` - List media files
- `DELETE /api/media/:id` - Delete file

## Security Features

- JWT-based authentication
- Role-based access control (RBAC)
- Password hashing with bcrypt
- Protected API routes
- GDPR consent tracking

## Responsive Design

The admin panel is fully responsive and works on:
- Desktop (1200px+)
- Tablet (768px - 1199px)
- Mobile (< 768px)

## License

MIT
