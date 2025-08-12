import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface Message {
  id: string;
  text: string;
  senderId: string;
  receiverId: string;
  timestamp: Date;
  type: 'text' | 'image' | 'audio' | 'video';
  status: 'sending' | 'sent' | 'delivered' | 'read';
  mediaUrl?: string;
  replyTo?: string;
}

export interface Chat {
  id: string;
  participants: string[];
  lastMessage?: Message;
  lastMessageTime?: Date;
  unreadCount: number;
  name: string;
  avatar?: string;
  isGroup: boolean;
  isOnline?: boolean;
  lastSeen?: Date;
}

export interface User {
  id: string;
  name: string;
  phone: string;
  avatar?: string;
  status: string;
  isOnline: boolean;
  lastSeen?: Date;
}

interface ChatState {
  currentUser: User | null;
  chats: Chat[];
  messages: Record<string, Message[]>;
  activeChat: string | null;
  isConnected: boolean;
  typingUsers: Record<string, string[]>;
  
  // Actions
  setCurrentUser: (user: User) => void;
  addChat: (chat: Chat) => void;
  updateChat: (chatId: string, updates: Partial<Chat>) => void;
  removeChat: (chatId: string) => void;
  
  addMessage: (chatId: string, message: Message) => void;
  updateMessage: (chatId: string, messageId: string, updates: Partial<Message>) => void;
  deleteMessage: (chatId: string, messageId: string) => void;
  markMessagesAsRead: (chatId: string) => void;
  
  setActiveChat: (chatId: string | null) => void;
  setConnectionStatus: (isConnected: boolean) => void;
  setTypingStatus: (chatId: string, userId: string, isTyping: boolean) => void;
  
  clearAllData: () => void;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      chats: [],
      messages: {},
      activeChat: null,
      isConnected: false,
      typingUsers: {},

      setCurrentUser: (user) => set({ currentUser: user }),

      addChat: (chat) =>
        set((state) => ({
          chats: [chat, ...state.chats.filter((c) => c.id !== chat.id)],
        })),

      updateChat: (chatId, updates) =>
        set((state) => ({
          chats: state.chats.map((chat) =>
            chat.id === chatId ? { ...chat, ...updates } : chat
          ),
        })),

      removeChat: (chatId) =>
        set((state) => ({
          chats: state.chats.filter((chat) => chat.id !== chatId),
          messages: Object.fromEntries(
            Object.entries(state.messages).filter(([id]) => id !== chatId)
          ),
        })),

      addMessage: (chatId, message) =>
        set((state) => {
          const chatMessages = state.messages[chatId] || [];
          const newMessages = {
            ...state.messages,
            [chatId]: [...chatMessages, message].sort(
              (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
            ),
          };

          // Update chat's last message
          const updatedChats = state.chats.map((chat) =>
            chat.id === chatId
              ? {
                  ...chat,
                  lastMessage: message,
                  lastMessageTime: message.timestamp,
                  unreadCount:
                    message.senderId !== state.currentUser?.id
                      ? chat.unreadCount + 1
                      : chat.unreadCount,
                }
              : chat
          );

          return {
            messages: newMessages,
            chats: updatedChats.sort(
              (a, b) =>
                new Date(b.lastMessageTime || 0).getTime() -
                new Date(a.lastMessageTime || 0).getTime()
            ),
          };
        }),

      updateMessage: (chatId, messageId, updates) =>
        set((state) => ({
          messages: {
            ...state.messages,
            [chatId]: (state.messages[chatId] || []).map((msg) =>
              msg.id === messageId ? { ...msg, ...updates } : msg
            ),
          },
        })),

      deleteMessage: (chatId, messageId) =>
        set((state) => ({
          messages: {
            ...state.messages,
            [chatId]: (state.messages[chatId] || []).filter(
              (msg) => msg.id !== messageId
            ),
          },
        })),

      markMessagesAsRead: (chatId) =>
        set((state) => {
          const updatedMessages = {
            ...state.messages,
            [chatId]: (state.messages[chatId] || []).map((msg) =>
              msg.senderId !== state.currentUser?.id && msg.status !== 'read'
                ? { ...msg, status: 'read' as const }
                : msg
            ),
          };

          const updatedChats = state.chats.map((chat) =>
            chat.id === chatId ? { ...chat, unreadCount: 0 } : chat
          );

          return {
            messages: updatedMessages,
            chats: updatedChats,
          };
        }),

      setActiveChat: (chatId) => set({ activeChat: chatId }),

      setConnectionStatus: (isConnected) => set({ isConnected }),

      setTypingStatus: (chatId, userId, isTyping) =>
        set((state) => {
          const currentTyping = state.typingUsers[chatId] || [];
          const newTyping = isTyping
            ? [...currentTyping.filter((id) => id !== userId), userId]
            : currentTyping.filter((id) => id !== userId);

          return {
            typingUsers: {
              ...state.typingUsers,
              [chatId]: newTyping,
            },
          };
        }),

      clearAllData: () =>
        set({
          currentUser: null,
          chats: [],
          messages: {},
          activeChat: null,
          isConnected: false,
          typingUsers: {},
        }),
    }),
    {
      name: 'chat-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        currentUser: state.currentUser,
        chats: state.chats,
        messages: state.messages,
      }),
    }
  )
);
