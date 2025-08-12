import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useChatStore } from '../store/chatStore';

export default function Index() {
  const router = useRouter();
  const { currentUser } = useChatStore();

  useEffect(() => {
    // Check if user is logged in
    if (currentUser) {
      router.replace('/(tabs)');
    } else {
      router.replace('/login');
    }
  }, [currentUser]);

  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color="#25D366" />
    </View>
  );
}
