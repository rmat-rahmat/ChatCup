// Configuration file for ChatCup app
// Replace all the placeholder values with your actual API endpoints and keys

export const CONFIG = {
  // Socket.IO Server Configuration
  SOCKET_SERVER_URL: 'YOUR_SOCKET_SERVER_URL', // e.g., 'http://localhost:3001' or 'https://yourserver.com'
  
  // Authentication API
  AUTH_API_ENDPOINT: 'YOUR_AUTH_API_ENDPOINT', // e.g., 'https://api.yourapp.com/auth'
  API_KEY: 'YOUR_API_KEY', // Your authentication API key
  
  // Media Upload API
  MEDIA_UPLOAD_ENDPOINT: 'YOUR_MEDIA_UPLOAD_ENDPOINT', // e.g., 'https://api.yourapp.com/upload'
  
  // Push Notifications
  PUSH_NOTIFICATION_ENDPOINT: 'YOUR_PUSH_NOTIFICATION_ENDPOINT', // e.g., 'https://api.yourapp.com/push'
  EXPO_PROJECT_ID: 'YOUR_EXPO_PROJECT_ID', // Your Expo project ID for push notifications
  
  // Contacts API
  CONTACTS_API_ENDPOINT: 'YOUR_CONTACTS_API_ENDPOINT', // e.g., 'https://api.yourapp.com/contacts'
  
  // App Configuration
  APP_NAME: 'ChatCup',
  APP_VERSION: '1.0.0',
  
  // Feature Flags
  ENABLE_PUSH_NOTIFICATIONS: true,
  ENABLE_MEDIA_SHARING: true,
  ENABLE_AUDIO_MESSAGES: true,
  ENABLE_VIDEO_MESSAGES: true,
  
  // API Timeouts (in milliseconds)
  DEFAULT_TIMEOUT: 30000,
  SOCKET_TIMEOUT: 20000,
  
  // File Upload Limits
  MAX_IMAGE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_VIDEO_SIZE: 50 * 1024 * 1024, // 50MB
  MAX_AUDIO_SIZE: 10 * 1024 * 1024, // 10MB
  
  // Message Limits
  MAX_MESSAGE_LENGTH: 1000,
  MAX_GROUP_SIZE: 256,
  
  // UI Configuration
  PRIMARY_COLOR: '#25D366',
  SECONDARY_COLOR: '#128C7E',
  ACCENT_COLOR: '#DCF8C6',
  ERROR_COLOR: '#FF6B6B',
  WARNING_COLOR: '#FFD93D',
  SUCCESS_COLOR: '#6BCF7F',
};

// Environment-specific configurations
export const getEnvironmentConfig = () => {
  const isDevelopment = __DEV__;
  
  if (isDevelopment) {
    return {
      ...CONFIG,
      // Development overrides
      SOCKET_SERVER_URL: 'http://localhost:3001',
      AUTH_API_ENDPOINT: 'http://localhost:3000/auth',
      MEDIA_UPLOAD_ENDPOINT: 'http://localhost:3000/upload',
      PUSH_NOTIFICATION_ENDPOINT: 'http://localhost:3000/push',
      CONTACTS_API_ENDPOINT: 'http://localhost:3000/contacts',
    };
  }
  
  return CONFIG;
};

// Helper function to validate configuration
export const validateConfig = () => {
  const config = getEnvironmentConfig();
  const requiredFields = [
    'SOCKET_SERVER_URL',
    'AUTH_API_ENDPOINT',
    'API_KEY',
    'EXPO_PROJECT_ID',
  ];
  
  const missingFields = requiredFields.filter(field => {
    const value = config[field as keyof typeof config];
    return !value || (typeof value === 'string' && value.startsWith('YOUR_'));
  });
  
  if (missingFields.length > 0) {
    console.warn(
      `⚠️  ChatCup Configuration Warning:\n` +
      `The following configuration fields need to be updated:\n` +
      missingFields.map(field => `  - ${field}`).join('\n') +
      `\n\nPlease update these values in config/index.ts`
    );
    return false;
  }
  
  return true;
};

export default CONFIG;
