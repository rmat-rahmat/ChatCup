import { io, Socket } from 'socket.io-client';
import { getEnvironmentConfig } from '../config';
import { useChatStore } from '../store/chatStore';
import { sendNotification } from './notificationService';

const config = getEnvironmentConfig();

class SocketService {
  private socket: Socket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  
  // Socket server URL from configuration
  private serverUrl = config.SOCKET_SERVER_URL;

  connect(userId: string, token?: string) {
    if (this.socket?.connected) {
      return;
    }

    this.socket = io(this.serverUrl, {
      auth: {
        userId,
        token, // Authentication token from your API
      },
      transports: ['websocket'],
      timeout: config.SOCKET_TIMEOUT,
    });

    this.setupEventListeners();
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  private setupEventListeners() {
    if (!this.socket) return;

    // Connection events
    this.socket.on('connect', () => {
      console.log('Connected to server');
      useChatStore.getState().setConnectionStatus(true);
      this.reconnectAttempts = 0;
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      useChatStore.getState().setConnectionStatus(false);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      this.handleReconnect();
    });

    // Message events
    this.socket.on('message', (data) => {
      const { chatId, message } = data;
      useChatStore.getState().addMessage(chatId, {
        ...message,
        timestamp: new Date(message.timestamp),
      });

      // Send notification if not in active chat
      const { activeChat, currentUser } = useChatStore.getState();
      if (activeChat !== chatId && message.senderId !== currentUser?.id) {
        this.sendMessageNotification(message);
      }
    });

    this.socket.on('messageStatus', (data) => {
      const { chatId, messageId, status } = data;
      useChatStore.getState().updateMessage(chatId, messageId, { status });
    });

    // Typing events
    this.socket.on('typing', (data) => {
      const { chatId, userId, isTyping } = data;
      useChatStore.getState().setTypingStatus(chatId, userId, isTyping);
    });

    // User status events
    this.socket.on('userOnline', (data) => {
      const { userId, isOnline, lastSeen } = data;
      this.updateUserStatus(userId, isOnline, lastSeen);
    });

    // Chat events
    this.socket.on('chatCreated', (chat) => {
      useChatStore.getState().addChat({
        ...chat,
        lastMessageTime: chat.lastMessageTime ? new Date(chat.lastMessageTime) : undefined,
      });
    });

    this.socket.on('chatUpdated', (data) => {
      const { chatId, updates } = data;
      useChatStore.getState().updateChat(chatId, updates);
    });
  }

  // Send message
  sendMessage(chatId: string, message: any) {
    if (this.socket?.connected) {
      this.socket.emit('sendMessage', { chatId, message });
    }
  }

  // Send typing indicator
  sendTyping(chatId: string, isTyping: boolean) {
    if (this.socket?.connected) {
      this.socket.emit('typing', { chatId, isTyping });
    }
  }

  // Mark messages as read
  markAsRead(chatId: string, messageIds: string[]) {
    if (this.socket?.connected) {
      this.socket.emit('markAsRead', { chatId, messageIds });
    }
  }

  // Join chat room
  joinChat(chatId: string) {
    if (this.socket?.connected) {
      this.socket.emit('joinChat', { chatId });
    }
  }

  // Leave chat room
  leaveChat(chatId: string) {
    if (this.socket?.connected) {
      this.socket.emit('leaveChat', { chatId });
    }
  }

  // Create new chat
  createChat(participants: string[], name?: string, isGroup = false) {
    if (this.socket?.connected) {
      this.socket.emit('createChat', { participants, name, isGroup });
    }
  }

  // Update user status
  updateStatus(status: string) {
    if (this.socket?.connected) {
      this.socket.emit('updateStatus', { status });
    }
  }

  private handleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      setTimeout(() => {
        console.log(`Reconnecting... Attempt ${this.reconnectAttempts}`);
        this.socket?.connect();
      }, 1000 * this.reconnectAttempts);
    }
  }

  private updateUserStatus(userId: string, isOnline: boolean, lastSeen?: Date) {
    const { chats, updateChat } = useChatStore.getState();
    
    chats.forEach((chat) => {
      if (chat.participants.includes(userId) && !chat.isGroup) {
        updateChat(chat.id, {
          isOnline,
          lastSeen: lastSeen ? new Date(lastSeen) : undefined,
        });
      }
    });
  }

  private async sendMessageNotification(message: any) {
    const { chats } = useChatStore.getState();
    const chat = chats.find(c => c.participants.includes(message.senderId));
    
    if (chat) {
      await sendNotification({
        title: chat.name || 'New Message',
        body: message.text || 'You have a new message',
        data: { chatId: chat.id, messageId: message.id },
      });
    }
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();
