# Hi ra bondam! - Backend

Backend API for the Hi ra bondam! chat application built with Node.js, Express, MongoDB, and Socket.io.

## 🚀 Deployment on Vercel

### Prerequisites
- Vercel CLI installed: `npm i -g vercel`
- MongoDB Atlas account (cloud database)
- Cloudinary account (for image uploads)

### Environment Variables
Create a `.env` file based on `.env.example`:

```bash
# Database
MONGODB_URI=your_mongodb_atlas_connection_string

# JWT Secret (generate a strong random string)
JWT_SECRET=your_super_secret_jwt_key_here

# Cloudinary Configuration
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Server Configuration
NODE_ENV=production
PORT=5001

# CORS Origin (your frontend URL)
CORS_ORIGIN=https://your-frontend-app.vercel.app
```

### Deploy to Vercel

1. **Initialize Vercel project:**
   ```bash
   cd backend
   vercel
   ```

2. **Set environment variables in Vercel:**
   ```bash
   vercel env add MONGODB_URI
   vercel env add JWT_SECRET
   vercel env add CLOUDINARY_CLOUD_NAME
   vercel env add CLOUDINARY_API_KEY
   vercel env add CLOUDINARY_API_SECRET
   vercel env add CORS_ORIGIN
   vercel env add NODE_ENV
   ```

3. **Deploy:**
   ```bash
   vercel --prod
   ```

### Features
- 🔐 JWT Authentication
- 💬 Real-time messaging with Socket.io
- 📸 Image upload with Cloudinary
- ✅ Message delivery and read receipts
- 🗑️ Message deletion
- 👤 User account management

### API Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/check` - Check authentication
- `PUT /api/auth/update-profile` - Update user profile
- `DELETE /api/auth/delete-account` - Delete user account
- `GET /api/messages/users` - Get users for sidebar
- `GET /api/messages/:id` - Get messages with specific user
- `POST /api/messages/send/:id` - Send message to user
- `PATCH /api/messages/read/:id` - Mark messages as read
- `DELETE /api/messages/delete/:id` - Delete single message
- `DELETE /api/messages/delete-multiple` - Delete multiple messages
- `DELETE /api/messages/delete-chat/:id` - Delete entire chat

### Socket Events
- `newMessage` - New message received
- `messageDelivered` - Message delivery confirmation
- `messagesRead` - Messages read confirmation
- `messageDeleted` - Single message deleted
- `multipleMessagesDeleted` - Multiple messages deleted
- `wholeChatDeleted` - Entire chat deleted
