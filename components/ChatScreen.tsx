import { Ionicons } from '@expo/vector-icons';
import { format, isToday, isYesterday } from 'date-fns';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    FlatList,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { MediaAsset, mediaService } from '../services/mediaService';
import { socketService } from '../services/socketService';
import { Message, useChatStore } from '../store/chatStore';

interface MessageItemProps {
  message: Message;
  isCurrentUser: boolean;
  onLongPress: (message: Message) => void;
}

const MessageItem: React.FC<MessageItemProps> = ({ message, isCurrentUser, onLongPress }) => {
  const formatMessageTime = (timestamp: Date) => {
    const date = new Date(timestamp);
    if (isToday(date)) {
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      return 'Yesterday HH:mm';
    } else {
      return format(date, 'dd/MM/yyyy HH:mm');
    }
  };

  const getStatusIcon = () => {
    if (!isCurrentUser) return null;

    switch (message.status) {
      case 'sending':
        return <Ionicons name="time-outline" size={12} color="#999" style={styles.statusIcon} />;
      case 'sent':
        return <Ionicons name="checkmark" size={12} color="#999" style={styles.statusIcon} />;
      case 'delivered':
        return <Ionicons name="checkmark-done" size={12} color="#999" style={styles.statusIcon} />;
      case 'read':
        return <Ionicons name="checkmark-done" size={12} color="#25D366" style={styles.statusIcon} />;
      default:
        return null;
    }
  };

  const renderMessageContent = () => {
    switch (message.type) {
      case 'image':
        return (
          <View>
            {message.mediaUrl && (
              <Image source={{ uri: message.mediaUrl }} style={styles.messageImage} />
            )}
            {message.text && <Text style={styles.messageText}>{message.text}</Text>}
          </View>
        );
      case 'video':
        return (
          <View>
            {message.mediaUrl && (
              <View style={styles.videoContainer}>
                <Image source={{ uri: message.mediaUrl }} style={styles.messageImage} />
                <View style={styles.videoOverlay}>
                  <Ionicons name="play" size={32} color="#fff" />
                </View>
              </View>
            )}
            {message.text && <Text style={styles.messageText}>{message.text}</Text>}
          </View>
        );
      case 'audio':
        return (
          <View style={styles.audioContainer}>
            <Ionicons name="mic" size={20} color={isCurrentUser ? '#fff' : '#25D366'} />
            <Text style={[styles.messageText, { marginLeft: 8 }]}>
              Audio message
            </Text>
          </View>
        );
      default:
        return <Text style={styles.messageText}>{message.text}</Text>;
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.messageContainer,
        isCurrentUser ? styles.currentUserMessage : styles.otherUserMessage,
      ]}
      onLongPress={() => onLongPress(message)}
    >
      <View style={styles.messageContent}>
        {renderMessageContent()}
        <View style={styles.messageFooter}>
          <Text style={styles.messageTime}>
            {formatMessageTime(message.timestamp)}
          </Text>
          {getStatusIcon()}
        </View>
      </View>
    </TouchableOpacity>
  );
};

interface MediaPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onPickMedia: (asset: MediaAsset) => void;
}

const MediaPickerModal: React.FC<MediaPickerModalProps> = ({ visible, onClose, onPickMedia }) => {
  const handlePickImage = async (fromCamera: boolean) => {
    const asset = fromCamera 
      ? await mediaService.pickImageFromCamera()
      : await mediaService.pickImageFromLibrary();
    
    if (asset) {
      onPickMedia(asset);
    }
    onClose();
  };

  const handlePickVideo = async (fromCamera: boolean) => {
    const asset = fromCamera
      ? await mediaService.pickVideoFromCamera()
      : await mediaService.pickVideoFromLibrary();
    
    if (asset) {
      onPickMedia(asset);
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <Text style={styles.modalTitle}>Select Media</Text>
          
          <TouchableOpacity style={styles.modalOption} onPress={() => handlePickImage(true)}>
            <Ionicons name="camera" size={24} color="#25D366" />
            <Text style={styles.modalOptionText}>Take Photo</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.modalOption} onPress={() => handlePickImage(false)}>
            <Ionicons name="image" size={24} color="#25D366" />
            <Text style={styles.modalOptionText}>Choose Photo</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.modalOption} onPress={() => handlePickVideo(true)}>
            <Ionicons name="videocam" size={24} color="#25D366" />
            <Text style={styles.modalOptionText}>Record Video</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.modalOption} onPress={() => handlePickVideo(false)}>
            <Ionicons name="film" size={24} color="#25D366" />
            <Text style={styles.modalOptionText}>Choose Video</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.modalCancelButton} onPress={onClose}>
            <Text style={styles.modalCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default function ChatScreen() {
  const router = useRouter();
  const { chatId } = useLocalSearchParams();
  const chatIdString = Array.isArray(chatId) ? chatId[0] : chatId;
  const [messageText, setMessageText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [mediaPickerVisible, setMediaPickerVisible] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { currentUser, chats, messages, addMessage, updateMessage, markMessagesAsRead, setActiveChat } = useChatStore();
  
  const chat = chats.find(c => c.id === chatIdString);
  const chatMessages = messages[chatIdString || ''] || [];

  useEffect(() => {
    if (!chatIdString) return;
    
    setActiveChat(chatIdString);
    markMessagesAsRead(chatIdString);
    socketService.joinChat(chatIdString);

    return () => {
      setActiveChat(null);
      socketService.leaveChat(chatIdString);
    };
  }, [chatIdString]);

  useEffect(() => {
    // Auto-scroll to bottom when new messages arrive
    if (chatMessages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [chatMessages.length]);

  const sendMessage = async (text?: string, mediaAsset?: MediaAsset) => {
    if (!currentUser || (!text?.trim() && !mediaAsset) || !chatIdString) return;

    const messageId = Date.now().toString();
    let mediaUrl = '';

    // Upload media if present
    if (mediaAsset) {
      mediaUrl = await mediaService.uploadMedia(mediaAsset) || '';
    }

    const newMessage: Message = {
      id: messageId,
      text: text || '',
      senderId: currentUser.id,
      receiverId: chat?.participants.find(p => p !== currentUser.id) || '',
      timestamp: new Date(),
      type: mediaAsset ? mediaAsset.type : 'text',
      status: 'sending',
      mediaUrl,
    };

    // Add to local store
    addMessage(chatIdString, newMessage);

    // Send via socket
    socketService.sendMessage(chatIdString, newMessage);

    // Clear input
    setMessageText('');
  };

  const handleSendPress = () => {
    sendMessage(messageText);
  };

  const handleTextChange = (text: string) => {
    setMessageText(text);

    if (!chatIdString) return;

    // Handle typing indicator
    if (!isTyping && text.length > 0) {
      setIsTyping(true);
      socketService.sendTyping(chatIdString, true);
    }

    // Clear previous timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socketService.sendTyping(chatIdString, false);
    }, 1000);
  };

  const handleMessageLongPress = (message: Message) => {
    Alert.alert(
      'Message Options',
      'What would you like to do?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => handleDeleteMessage(message.id),
        },
      ]
    );
  };

  const handleDeleteMessage = (messageId: string) => {
    // Implementation depends on your requirements
    console.log('Delete message:', messageId);
  };

  const handleMediaPick = (asset: MediaAsset) => {
    sendMessage('', asset);
  };

  const handleAudioRecord = async () => {
    if (isRecording) {
      // Stop recording
      const audioAsset = await mediaService.stopAudioRecording();
      setIsRecording(false);
      
      if (audioAsset) {
        sendMessage('', audioAsset);
      }
    } else {
      // Start recording
      const started = await mediaService.startAudioRecording();
      setIsRecording(started);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => (
    <MessageItem
      message={item}
      isCurrentUser={item.senderId === currentUser?.id}
      onLongPress={handleMessageLongPress}
    />
  );

  const renderTypingIndicator = () => {
    if (!chatIdString) return null;
    
    const typingUsers = useChatStore.getState().typingUsers[chatIdString] || [];
    const otherUsersTyping = typingUsers.filter((userId: string) => userId !== currentUser?.id);
    
    if (otherUsersTyping.length === 0) return null;

    return (
      <View style={styles.typingIndicator}>
        <Text style={styles.typingText}>
          {otherUsersTyping.length === 1 ? 'Someone is typing...' : 'Multiple people are typing...'}
        </Text>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          {chat?.avatar ? (
            <Image source={{ uri: chat.avatar }} style={styles.headerAvatar} />
          ) : (
            <View style={[styles.headerAvatar, styles.defaultAvatar]}>
              <Text style={styles.avatarText}>
                {chat?.name?.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <View>
            <Text style={styles.headerTitle}>{chat?.name}</Text>
            {!chat?.isGroup && (
              <Text style={styles.headerSubtitle}>
                {chat?.isOnline ? 'Online' : chat?.lastSeen ? `Last seen ${format(chat.lastSeen, 'HH:mm')}` : 'Offline'}
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={chatMessages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={renderTypingIndicator}
      />

      {/* Input */}
      <View style={styles.inputContainer}>
        <TouchableOpacity 
          style={styles.attachButton}
          onPress={() => setMediaPickerVisible(true)}
        >
          <Ionicons name="attach" size={24} color="#666" />
        </TouchableOpacity>

        <TextInput
          style={styles.textInput}
          value={messageText}
          onChangeText={handleTextChange}
          placeholder="Type a message..."
          multiline
          maxLength={1000}
        />

        {messageText.trim() ? (
          <TouchableOpacity style={styles.sendButton} onPress={handleSendPress}>
            <Ionicons name="send" size={20} color="#fff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={[styles.sendButton, isRecording && styles.recordingButton]}
            onPress={handleAudioRecord}
            onLongPress={handleAudioRecord}
          >
            <Ionicons 
              name={isRecording ? "stop" : "mic"} 
              size={20} 
              color="#fff" 
            />
          </TouchableOpacity>
        )}
      </View>

      <MediaPickerModal
        visible={mediaPickerVisible}
        onClose={() => setMediaPickerVisible(false)}
        onPickMedia={handleMediaPick}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#e5ddd5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#25D366',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 48,
  },
  headerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 16,
    flex: 1,
  },
  headerAvatar: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    marginRight: 12,
  },
  defaultAvatar: {
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#25D366',
    fontSize: 14,
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.8,
  },
  messagesList: {
    flex: 1,
  },
  messagesContainer: {
    padding: 16,
  },
  messageContainer: {
    marginVertical: 2,
    maxWidth: '80%',
  },
  currentUserMessage: {
    alignSelf: 'flex-end',
  },
  otherUserMessage: {
    alignSelf: 'flex-start',
  },
  messageContent: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
    elevation: 1,
  },
  messageText: {
    fontSize: 16,
    color: '#000',
  },
  messageImage: {
    width: 200,
    height: 200,
    borderRadius: 8,
    marginBottom: 4,
  },
  videoContainer: {
    position: 'relative',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 8,
  },
  audioContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
  },
  messageTime: {
    fontSize: 11,
    color: '#999',
    marginRight: 4,
  },
  statusIcon: {
    marginLeft: 2,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    paddingBottom: 24,
  },
  attachButton: {
    padding: 8,
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    maxHeight: 100,
    fontSize: 16,
  },
  sendButton: {
    backgroundColor: '#25D366',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  recordingButton: {
    backgroundColor: '#ff4444',
  },
  typingIndicator: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  typingText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalOptionText: {
    fontSize: 16,
    marginLeft: 16,
    color: '#000',
  },
  modalCancelButton: {
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  modalCancelText: {
    fontSize: 16,
    color: '#ff4444',
    fontWeight: '600',
  },
});
