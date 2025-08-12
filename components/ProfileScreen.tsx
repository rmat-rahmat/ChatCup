import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { mediaService } from '../services/mediaService';
import { socketService } from '../services/socketService';
import { useChatStore } from '../store/chatStore';

export default function ProfileScreen() {
  const router = useRouter();
  const { currentUser, setCurrentUser, clearAllData } = useChatStore();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(currentUser?.name || '');
  const [status, setStatus] = useState(currentUser?.status || '');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  const handleEditProfile = () => {
    setIsEditing(true);
  };

  const handleSaveProfile = () => {
    if (!currentUser) return;

    const updatedUser = {
      ...currentUser,
      name: name.trim(),
      status: status.trim(),
    };

    setCurrentUser(updatedUser);
    socketService.updateStatus(status.trim());
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setName(currentUser?.name || '');
    setStatus(currentUser?.status || '');
    setIsEditing(false);
  };

  const handleChangeAvatar = async () => {
    Alert.alert(
      'Change Avatar',
      'Choose an option',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: () => pickAvatarFromCamera() },
        { text: 'Choose from Library', onPress: () => pickAvatarFromLibrary() },
      ]
    );
  };

  const pickAvatarFromCamera = async () => {
    const asset = await mediaService.pickImageFromCamera();
    if (asset && currentUser) {
      // Upload avatar and update user
      const avatarUrl = await mediaService.uploadMedia(asset);
      if (avatarUrl) {
        setCurrentUser({ ...currentUser, avatar: avatarUrl });
      }
    }
  };

  const pickAvatarFromLibrary = async () => {
    const asset = await mediaService.pickImageFromLibrary();
    if (asset && currentUser) {
      // Upload avatar and update user
      const avatarUrl = await mediaService.uploadMedia(asset);
      if (avatarUrl) {
        setCurrentUser({ ...currentUser, avatar: avatarUrl });
      }
    }
  };

  const handleNotificationToggle = (enabled: boolean) => {
    setNotificationsEnabled(enabled);
    // Save to preferences
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            socketService.disconnect();
            clearAllData();
            router.replace('/login');
          },
        },
      ]
    );
  };

  const SettingItem = ({ 
    icon, 
    title, 
    subtitle, 
    onPress, 
    showArrow = true,
    rightComponent 
  }: {
    icon: string;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    showArrow?: boolean;
    rightComponent?: React.ReactNode;
  }) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} disabled={!onPress}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon as any} size={24} color="#25D366" />
      </View>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {rightComponent || (showArrow && onPress && (
        <Ionicons name="chevron-forward" size={20} color="#666" />
      ))}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity 
          onPress={isEditing ? handleSaveProfile : handleEditProfile}
        >
          <Text style={styles.headerAction}>
            {isEditing ? 'Save' : 'Edit'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Profile Section */}
      <View style={styles.profileSection}>
        <TouchableOpacity 
          style={styles.avatarContainer}
          onPress={handleChangeAvatar}
          disabled={!isEditing}
        >
          {currentUser?.avatar ? (
            <Image source={{ uri: currentUser.avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.defaultAvatar]}>
              <Text style={styles.avatarText}>
                {currentUser?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
          )}
          {isEditing && (
            <View style={styles.editAvatarOverlay}>
              <Ionicons name="camera" size={24} color="#fff" />
            </View>
          )}
        </TouchableOpacity>

        <View style={styles.profileInfo}>
          {isEditing ? (
            <>
              <TextInput
                style={styles.editInput}
                value={name}
                onChangeText={setName}
                placeholder="Name"
                maxLength={50}
              />
              <TextInput
                style={[styles.editInput, styles.statusInput]}
                value={status}
                onChangeText={setStatus}
                placeholder="Status"
                maxLength={100}
                multiline
              />
            </>
          ) : (
            <>
              <Text style={styles.userName}>{currentUser?.name}</Text>
              <Text style={styles.userStatus}>{currentUser?.status}</Text>
              <Text style={styles.userPhone}>{currentUser?.phone}</Text>
            </>
          )}
        </View>

        {isEditing && (
          <TouchableOpacity style={styles.cancelButton} onPress={handleCancelEdit}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Settings */}
      <View style={styles.settingsSection}>
        <Text style={styles.sectionTitle}>Settings</Text>

        <SettingItem
          icon="notifications"
          title="Notifications"
          subtitle="Receive push notifications"
          rightComponent={
            <Switch
              value={notificationsEnabled}
              onValueChange={handleNotificationToggle}
              trackColor={{ false: '#ccc', true: '#25D366' }}
              thumbColor="#fff"
            />
          }
          showArrow={false}
        />

        <SettingItem
          icon="moon"
          title="Dark Mode"
          subtitle="Coming soon"
          onPress={() => Alert.alert('Coming Soon', 'Dark mode will be available in a future update')}
        />

        <SettingItem
          icon="language"
          title="Language"
          subtitle="English"
          onPress={() => Alert.alert('Language', 'Language selection coming soon')}
        />

        <SettingItem
          icon="shield-checkmark"
          title="Privacy"
          subtitle="Control your privacy settings"
          onPress={() => Alert.alert('Privacy', 'Privacy settings coming soon')}
        />

        <SettingItem
          icon="document-text"
          title="Terms & Privacy Policy"
          onPress={() => Alert.alert('Terms', 'Terms and privacy policy coming soon')}
        />
      </View>

      {/* App Info */}
      <View style={styles.settingsSection}>
        <Text style={styles.sectionTitle}>About</Text>

        <SettingItem
          icon="information-circle"
          title="App Version"
          subtitle="1.0.0"
          showArrow={false}
        />

        <SettingItem
          icon="help-circle"
          title="Help & Support"
          onPress={() => Alert.alert('Help', 'Support coming soon')}
        />

        <SettingItem
          icon="bug"
          title="Report a Bug"
          onPress={() => Alert.alert('Bug Report', 'Bug reporting coming soon')}
        />
      </View>

      {/* Danger Zone */}
      <View style={styles.settingsSection}>
        <Text style={styles.sectionTitle}>Account</Text>

        <SettingItem
          icon="log-out"
          title="Logout"
          onPress={handleLogout}
          showArrow={false}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>ChatCup v1.0.0</Text>
        <Text style={styles.footerText}>Made with ❤️</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  },
  headerAction: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  profileSection: {
    backgroundColor: '#fff',
    alignItems: 'center',
    paddingVertical: 32,
    marginBottom: 16,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  defaultAvatar: {
    backgroundColor: '#25D366',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#fff',
    fontSize: 36,
    fontWeight: 'bold',
  },
  editAvatarOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 32,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 8,
  },
  userStatus: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 8,
  },
  userPhone: {
    fontSize: 14,
    color: '#999',
  },
  editInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 12,
    backgroundColor: '#f9f9f9',
  },
  statusInput: {
    height: 80,
    textAlignVertical: 'top',
  },
  cancelButton: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#ff4444',
    fontWeight: '600',
  },
  settingsSection: {
    backgroundColor: '#fff',
    marginBottom: 16,
    paddingVertical: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    paddingHorizontal: 16,
    paddingVertical: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000',
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  footerText: {
    fontSize: 14,
    color: '#999',
    marginBottom: 4,
  },
});
