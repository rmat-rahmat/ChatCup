# ChatCup - WhatsApp-like Chat Application

A fully-featured chat application built with React Native, Expo, Socket.IO, and Zustand for state management. Features include real-time messaging, media sharing, audio messages, push notifications, and more.

## � Features

- **Real-time messaging** with Socket.IO
- **Media sharing** (images, videos, audio)
- **Push notifications** with Expo Notifications
- **Audio recording** and playback
- **Typing indicators**
- **Message status** (sending, sent, delivered, read)
- **User presence** (online/offline status)
- **Persistent state** with Zustand and AsyncStorage
- **Cross-platform** (iOS, Android, Web)

## 📋 Prerequisites

- Node.js (v14 or later)
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator / Android Emulator or physical device
- Socket.IO server (see backend setup below)

## 🛠️ Installation

1. **Clone the repository:**
   ```bash
   git clone <your-repo-url>
   cd ChatCup
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure your API endpoints:**
   
   Open `config/index.ts` and replace the placeholder values:
   
   ```typescript
   export const CONFIG = {
     // Socket.IO Server Configuration
     SOCKET_SERVER_URL: 'http://your-server.com:3001', // Your Socket.IO server
     
     // Authentication API
     AUTH_API_ENDPOINT: 'https://api.yourapp.com/auth',
     API_KEY: 'your-api-key-here',
     
     // Media Upload API
     MEDIA_UPLOAD_ENDPOINT: 'https://api.yourapp.com/upload',
     
     // Push Notifications
     PUSH_NOTIFICATION_ENDPOINT: 'https://api.yourapp.com/push',
     EXPO_PROJECT_ID: 'your-expo-project-id',
     
     // Contacts API
     CONTACTS_API_ENDPOINT: 'https://api.yourapp.com/contacts',
     // ... other configurations
   };
   ```

4. **Start the development server:**
   ```bash
   npm start
   ```

## 🔧 Configuration Guide

### Required API Endpoints

You need to set up the following backend endpoints:

#### 1. Authentication API
- `POST /auth/verify-phone` - Verify phone number
- `POST /auth/login` - User login

#### 2. Socket.IO Server
Set up a Socket.IO server with the following events:
- `connect` - User connection
- `message` - Send/receive messages
- `typing` - Typing indicators
- `userOnline` - User presence
- `joinChat` / `leaveChat` - Chat room management

#### 3. Media Upload API
- `POST /upload` - Upload images, videos, audio files

#### 4. Push Notifications API
- `POST /push` - Send push notifications to users

#### 5. Contacts API
- `GET /contacts` - Get user's contacts

### Socket.IO Server Example

Here's a basic Socket.IO server structure you can use:

```javascript
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Join chat room
  socket.on('joinChat', ({ chatId }) => {
    socket.join(chatId);
  });

  // Send message
  socket.on('sendMessage', ({ chatId, message }) => {
    // Save message to database
    // Broadcast to room participants
    socket.to(chatId).emit('message', { chatId, message });
  });

  // Typing indicators
  socket.on('typing', ({ chatId, isTyping }) => {
    socket.to(chatId).emit('typing', {
      chatId,
      userId: socket.userId,
      isTyping
    });
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

server.listen(3001, () => {
  console.log('Socket.IO server running on port 3001');
});
```

### Expo Configuration

1. **Create an Expo account** at https://expo.dev
2. **Get your project ID** from the Expo dashboard
3. **Update the project ID** in `config/index.ts`

## 📱 Running the App

### Development
```bash
# Start Expo development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android

# Run on web
npm run web
```

### Production Build
```bash
# Build for production
expo build:android
expo build:ios
```

## 🔐 Security Considerations

1. **API Keys**: Store sensitive API keys in environment variables
2. **Authentication**: Implement proper JWT token authentication
3. **Input Validation**: Validate all user inputs on the server side
4. **Rate Limiting**: Implement rate limiting for API endpoints
5. **File Upload**: Validate file types and sizes for media uploads

## 📊 State Management

The app uses Zustand for state management with the following stores:

- **Chat Store** (`store/chatStore.ts`): Manages chats, messages, and user data
- **Persistent Storage**: Automatically syncs with AsyncStorage

## 🔔 Push Notifications Setup

1. **Configure Expo Notifications** in your Expo app
2. **Set up push notification service** on your backend
3. **Handle notification permissions** in the app
4. **Test notifications** on physical devices (push notifications don't work in simulators)

## 🎨 Customization

### Themes and Colors
Update colors in `config/index.ts`:
```typescript
PRIMARY_COLOR: '#25D366',    // WhatsApp green
SECONDARY_COLOR: '#128C7E',
ACCENT_COLOR: '#DCF8C6',
```

### Features
Enable/disable features in `config/index.ts`:
```typescript
ENABLE_PUSH_NOTIFICATIONS: true,
ENABLE_MEDIA_SHARING: true,
ENABLE_AUDIO_MESSAGES: true,
ENABLE_VIDEO_MESSAGES: true,
```

## 🚨 Troubleshooting

### Common Issues

1. **Socket connection fails**
   - Check if your Socket.IO server is running
   - Verify the server URL in configuration
   - Check network connectivity

2. **Push notifications not working**
   - Ensure you're testing on a physical device
   - Check Expo project ID configuration
   - Verify notification permissions

3. **Media upload fails**
   - Check media upload endpoint
   - Verify file size limits
   - Ensure proper multipart/form-data handling on server

4. **App crashes on startup**
   - Check if all required configurations are set
   - Look for missing dependencies
   - Check console for error messages

### Debug Mode
The app automatically uses development configuration when `__DEV__` is true.

## 📄 License

This project is licensed under the MIT License.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check existing issues for solutions
- Review the configuration guide

## 🎯 Next Steps

After setting up the basic app:

1. **Implement your backend APIs**
2. **Set up a production Socket.IO server**
3. **Configure push notification service**
4. **Add user authentication**
5. **Implement message encryption**
6. **Add group chat functionality**
7. **Implement message search**
8. **Add chat backup/restore**

---

**Note**: This is a complete chat application template. You'll need to implement the backend services and replace the placeholder API endpoints with your actual server URLs and API keys.