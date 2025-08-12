import { Ionicons } from '@expo/vector-icons';
import { format, isToday, isYesterday } from 'date-fns';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import {
    Alert,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { notificationService } from '../services/notificationService';
import { socketService } from '../services/socketService';
import { useChatStore } from '../store/chatStore';

interface ChatListItemProps {
  chat: any;
  onPress: (chatId: string) => void;
  onLongPress: (chatId: string) => void;
}

const ChatListItem: React.FC<ChatListItemProps> = ({ chat, onPress, onLongPress }) => {
  const formatMessageTime = (timestamp: Date) => {
    const date = new Date(timestamp);
    if (isToday(date)) {
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      return 'Yesterday';
    } else {
      return format(date, 'dd/MM/yyyy');
    }
  };

  const getLastMessageText = () => {
    if (!chat.lastMessage) return 'No messages yet';
    
    const { text, type, senderId } = chat.lastMessage;
    const isCurrentUser = senderId === useChatStore.getState().currentUser?.id;
    const prefix = isCurrentUser ? 'You: ' : '';
    
    switch (type) {
      case 'image':
        return `${prefix}📷 Image`;
      case 'video':
        return `${prefix}🎥 Video`;
      case 'audio':
        return `${prefix}🎵 Audio`;
      default:
        return `${prefix}${text}`;
    }
  };

  const getStatusIcon = () => {
    if (!chat.lastMessage || chat.lastMessage.senderId !== useChatStore.getState().currentUser?.id) {
      return null;
    }

    const { status } = chat.lastMessage;
    switch (status) {
      case 'sending':
        return <Ionicons name="time-outline" size={14} color="#999" />;
      case 'sent':
        return <Ionicons name="checkmark" size={14} color="#999" />;
      case 'delivered':
        return <Ionicons name="checkmark-done" size={14} color="#999" />;
      case 'read':
        return <Ionicons name="checkmark-done" size={14} color="#25D366" />;
      default:
        return null;
    }
  };

  return (
    <TouchableOpacity
      style={styles.chatItem}
      onPress={() => onPress(chat.id)}
      onLongPress={() => onLongPress(chat.id)}
    >
      <View style={styles.avatarContainer}>
        {chat.avatar ? (
          <Image source={{ uri: chat.avatar }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.defaultAvatar]}>
            <Text style={styles.avatarText}>
              {chat.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        {!chat.isGroup && chat.isOnline && (
          <View style={styles.onlineIndicator} />
        )}
      </View>

      <View style={styles.chatInfo}>
        <View style={styles.chatHeader}>
          <Text style={styles.chatName} numberOfLines={1}>
            {chat.name}
          </Text>
          {chat.lastMessageTime && (
            <Text style={styles.messageTime}>
              {formatMessageTime(chat.lastMessageTime)}
            </Text>
          )}
        </View>

        <View style={styles.lastMessageContainer}>
          <Text
            style={[
              styles.lastMessage,
              chat.unreadCount > 0 && styles.unreadMessage,
            ]}
            numberOfLines={1}
          >
            {getLastMessageText()}
          </Text>
          <View style={styles.messageStatus}>
            {getStatusIcon()}
            {chat.unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadCount}>
                  {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default function ChatListScreen() {
  const router = useRouter();
  const { chats, currentUser, isConnected } = useChatStore();

  useEffect(() => {
    // Initialize services
    const initializeServices = async () => {
      if (currentUser) {
        // Initialize notifications
        await notificationService.initialize();
        
        // Connect to socket
        socketService.connect(currentUser.id);
      }
    };

    initializeServices();

    return () => {
      socketService.disconnect();
    };
  }, [currentUser]);

  const handleChatPress = (chatId: string) => {
    router.push({ pathname: '/chat', params: { chatId } });
  };

  const handleChatLongPress = (chatId: string) => {
    Alert.alert(
      'Chat Options',
      'What would you like to do?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Chat',
          style: 'destructive',
          onPress: () => handleDeleteChat(chatId),
        },
      ]
    );
  };

  const handleDeleteChat = (chatId: string) => {
    useChatStore.getState().removeChat(chatId);
  };

  const handleNewChat = () => {
    router.push('/new-chat');
  };

  const renderChatItem = ({ item }: { item: any }) => (
    <ChatListItem
      chat={item}
      onPress={handleChatPress}
      onLongPress={handleChatLongPress}
    />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="chatbubbles-outline" size={64} color="#ccc" />
      <Text style={styles.emptyStateText}>No chats yet</Text>
      <Text style={styles.emptyStateSubtext}>
        Tap the + button to start a new conversation
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>ChatCup</Text>
        <View style={styles.headerActions}>
          <View style={[styles.connectionStatus, { backgroundColor: isConnected ? '#25D366' : '#ccc' }]} />
          <TouchableOpacity onPress={handleNewChat} style={styles.newChatButton}>
            <Ionicons name="add" size={24} color="#25D366" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={chats}
        renderItem={renderChatItem}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={chats.length === 0 ? styles.emptyContainer : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#25D366',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  connectionStatus: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  newChatButton: {
    padding: 8,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  defaultAvatar: {
    backgroundColor: '#25D366',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#25D366',
    borderWidth: 2,
    borderColor: '#fff',
  },
  chatInfo: {
    flex: 1,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  messageTime: {
    fontSize: 12,
    color: '#999',
  },
  lastMessageContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  unreadMessage: {
    fontWeight: '600',
    color: '#000',
  },
  messageStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unreadBadge: {
    backgroundColor: '#25D366',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  unreadCount: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    lineHeight: 20,
  },
});
