import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { getEnvironmentConfig } from '../config';
import { socketService } from '../services/socketService';
import { useChatStore, User } from '../store/chatStore';

const config = getEnvironmentConfig();

// Mock contacts - replace with your actual contacts API
const mockContacts: User[] = [
  {
    id: '2',
    name: 'John Doe',
    phone: '+1234567890',
    status: 'Available',
    isOnline: true,
  },
  {
    id: '3',
    name: 'Jane Smith',
    phone: '+1234567891',
    status: 'Busy',
    isOnline: false,
    lastSeen: new Date(Date.now() - 3600000), // 1 hour ago
  },
  {
    id: '4',
    name: 'Mike Johnson',
    phone: '+1234567892',
    status: 'At work',
    isOnline: true,
  },
  {
    id: '5',
    name: 'Sarah Wilson',
    phone: '+1234567893',
    status: 'Sleeping',
    isOnline: false,
    lastSeen: new Date(Date.now() - 7200000), // 2 hours ago
  },
];

interface ContactItemProps {
  contact: User;
  onPress: (contact: User) => void;
}

const ContactItem: React.FC<ContactItemProps> = ({ contact, onPress }) => {
  return (
    <TouchableOpacity style={styles.contactItem} onPress={() => onPress(contact)}>
      <View style={styles.avatarContainer}>
        {contact.avatar ? (
          <Image source={{ uri: contact.avatar }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.defaultAvatar]}>
            <Text style={styles.avatarText}>
              {contact.name.charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
        {contact.isOnline && <View style={styles.onlineIndicator} />}
      </View>

      <View style={styles.contactInfo}>
        <View style={styles.contactHeader}>
          <Text style={styles.contactName} numberOfLines={1}>
            {contact.name}
          </Text>
          {contact.isOnline && (
            <Text style={styles.onlineText}>Online</Text>
          )}
        </View>
        <Text style={styles.contactStatus} numberOfLines={1}>
          {contact.status}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default function NewChatScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [contacts, setContacts] = useState<User[]>([]);
  const [filteredContacts, setFilteredContacts] = useState<User[]>([]);
  const [showGroupOptions, setShowGroupOptions] = useState(false);

  const { currentUser, addChat } = useChatStore();

  useEffect(() => {
    // Load contacts
    loadContacts();
  }, []);

  useEffect(() => {
    // Filter contacts based on search query
    if (searchQuery.trim()) {
      const filtered = contacts.filter(contact =>
        contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        contact.phone.includes(searchQuery)
      );
      setFilteredContacts(filtered);
    } else {
      setFilteredContacts(contacts);
    }
  }, [searchQuery, contacts]);

  const loadContacts = async () => {
    try {
      // Load contacts from your API
      const response = await fetch(config.CONTACTS_API_ENDPOINT, {
        headers: {
          'Authorization': `Bearer ${config.API_KEY}`,
        },
      });
      
      if (response.ok) {
        const contactsData = await response.json();
        setContacts(contactsData);
      } else {
        // Fallback to mock data if API fails
        setContacts(mockContacts);
      }
    } catch (error) {
      console.error('Error loading contacts:', error);
      // Use mock data for demo
      setContacts(mockContacts);
    }
  };

  const handleContactPress = (contact: User) => {
    // Check if chat already exists
    const existingChat = useChatStore.getState().chats.find(chat =>
      chat.participants.includes(contact.id) && !chat.isGroup
    );

    if (existingChat) {
      router.push({ pathname: '/chat', params: { chatId: existingChat.id } });
    } else {
      createNewChat([contact.id], contact.name);
    }
  };

  const createNewChat = (participants: string[], name?: string) => {
    if (!currentUser) return;

    const chatId = Date.now().toString();
    const allParticipants = [currentUser.id, ...participants];

    const newChat = {
      id: chatId,
      participants: allParticipants,
      name: name || participants.map(id => 
        contacts.find(c => c.id === id)?.name || 'Unknown'
      ).join(', '),
      isGroup: participants.length > 1,
      unreadCount: 0,
    };

    // Add to local store
    addChat(newChat);

    // Create via socket
    socketService.createChat(allParticipants, newChat.name, newChat.isGroup);

    // Navigate to chat
    router.push({ pathname: '/chat', params: { chatId } });
  };

  const handleCreateGroup = () => {
    Alert.alert(
      'Create Group',
      'Group creation feature coming soon!',
      [{ text: 'OK' }]
    );
  };

  const handleInviteFriend = () => {
    Alert.alert(
      'Invite Friend',
      'Enter phone number or share invitation link.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Share Link', onPress: () => console.log('Share invitation link') },
      ]
    );
  };

  const renderContactItem = ({ item }: { item: User }) => (
    <ContactItem contact={item} onPress={handleContactPress} />
  );

  const renderHeader = () => (
    <View style={styles.headerOptions}>
      <TouchableOpacity style={styles.option} onPress={handleCreateGroup}>
        <View style={styles.optionIcon}>
          <Ionicons name="people" size={24} color="#25D366" />
        </View>
        <View style={styles.optionText}>
          <Text style={styles.optionTitle}>New Group</Text>
          <Text style={styles.optionSubtitle}>Create a group chat</Text>
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.option} onPress={handleInviteFriend}>
        <View style={styles.optionIcon}>
          <Ionicons name="person-add" size={24} color="#25D366" />
        </View>
        <View style={styles.optionText}>
          <Text style={styles.optionTitle}>Invite Friend</Text>
          <Text style={styles.optionSubtitle}>Share app with friends</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.contactsHeader}>
        <Text style={styles.contactsTitle}>Contacts</Text>
        <Text style={styles.contactsCount}>
          {filteredContacts.length} contact{filteredContacts.length !== 1 ? 's' : ''}
        </Text>
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="person-outline" size={64} color="#ccc" />
      <Text style={styles.emptyStateText}>
        {searchQuery ? 'No contacts found' : 'No contacts available'}
      </Text>
      <Text style={styles.emptyStateSubtext}>
        {searchQuery 
          ? 'Try searching with a different name or phone number'
          : 'Invite friends to start chatting'
        }
      </Text>
      {!searchQuery && (
        <TouchableOpacity style={styles.inviteButton} onPress={handleInviteFriend}>
          <Text style={styles.inviteButtonText}>Invite Friends</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Chat</Text>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search contacts..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          autoCapitalize="none"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close" size={20} color="#666" />
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      <FlatList
        data={filteredContacts}
        renderItem={renderContactItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={!searchQuery ? renderHeader : null}
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={
          filteredContacts.length === 0 ? styles.emptyContainer : undefined
        }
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
    alignItems: 'center',
    backgroundColor: '#25D366',
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 48,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 25,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#000',
  },
  headerOptions: {
    paddingBottom: 16,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  optionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  optionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  contactsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    marginTop: 8,
  },
  contactsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
  },
  contactsCount: {
    fontSize: 14,
    color: '#666',
  },
  contactItem: {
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
    width: 45,
    height: 45,
    borderRadius: 22.5,
  },
  defaultAvatar: {
    backgroundColor: '#25D366',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 16,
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
  contactInfo: {
    flex: 1,
  },
  contactHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000',
    flex: 1,
  },
  onlineText: {
    fontSize: 12,
    color: '#25D366',
    fontWeight: '500',
  },
  contactStatus: {
    fontSize: 14,
    color: '#666',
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
    paddingVertical: 64,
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
    marginBottom: 24,
  },
  inviteButton: {
    backgroundColor: '#25D366',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  inviteButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
