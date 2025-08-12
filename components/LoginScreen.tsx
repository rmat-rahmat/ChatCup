import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { getEnvironmentConfig } from '../config';
import { notificationService } from '../services/notificationService';
import { useChatStore } from '../store/chatStore';

const config = getEnvironmentConfig();

export default function LoginScreen() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: phone, 2: name

  const { setCurrentUser } = useChatStore();

  useEffect(() => {
    // Initialize notification service
    notificationService.initialize();
  }, []);

  const validatePhone = (phoneNumber: string) => {
    // Basic phone validation - adjust regex based on your requirements
    const phoneRegex = /^[+]?[1-9]\d{1,14}$/;
    return phoneRegex.test(phoneNumber.replace(/\s/g, ''));
  };

  const handlePhoneSubmit = async () => {
    if (!phone.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return;
    }

    if (!validatePhone(phone.trim())) {
      Alert.alert('Error', 'Please enter a valid phone number');
      return;
    }

    setIsLoading(true);

    try {
      // Phone verification API call
      const response = await fetch(`${config.AUTH_API_ENDPOINT}/verify-phone`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.API_KEY}`,
        },
        body: JSON.stringify({
          phone: phone.trim(),
        }),
      });

      const result = await response.json();

      if (response.ok) {
        // Phone verified, proceed to name step
        setStep(2);
      } else {
        Alert.alert('Error', result.message || 'Phone verification failed');
      }
    } catch (error) {
      console.error('Phone verification error:', error);
      // For demo purposes, proceed to next step
      setStep(2);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter your name');
      return;
    }

    setIsLoading(true);

    try {
      // Login API call
      const response = await fetch(`${config.AUTH_API_ENDPOINT}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.API_KEY}`,
        },
        body: JSON.stringify({
          phone: phone.trim(),
          name: name.trim(),
        }),
      });

      const result = await response.json();

      if (response.ok) {
        // Create user object
        const user = {
          id: result.userId || Date.now().toString(),
          name: name.trim(),
          phone: phone.trim(),
          status: 'Available',
          isOnline: true,
        };

        // Save user to store
        setCurrentUser(user);

        // Navigate to main app
        router.replace('/(tabs)');
      } else {
        Alert.alert('Error', result.message || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      
      // For demo purposes, create a demo user
      const demoUser = {
        id: Date.now().toString(),
        name: name.trim(),
        phone: phone.trim(),
        status: 'Available',
        isOnline: true,
      };

      setCurrentUser(demoUser);
      
      router.replace('/(tabs)');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
    }
  };

  const formatPhoneNumber = (text: string) => {
    // Remove all non-digit characters except +
    const cleaned = text.replace(/[^\d+]/g, '');
    setPhone(cleaned);
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        {/* Logo/Header */}
        <View style={styles.header}>
          <View style={styles.logo}>
            <Ionicons name="chatbubbles" size={80} color="#25D366" />
          </View>
          <Text style={styles.title}>ChatCup</Text>
          <Text style={styles.subtitle}>
            {step === 1 
              ? 'Enter your phone number to get started'
              : 'What should we call you?'
            }
          </Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          {step === 1 ? (
            <>
              <View style={styles.inputContainer}>
                <Ionicons name="call" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Phone number (e.g., +1234567890)"
                  value={phone}
                  onChangeText={formatPhoneNumber}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                  maxLength={20}
                />
              </View>

              <TouchableOpacity
                style={[styles.button, (!phone.trim() || isLoading) && styles.buttonDisabled]}
                onPress={handlePhoneSubmit}
                disabled={!phone.trim() || isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.buttonText}>Continue</Text>
                )}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity style={styles.backButton} onPress={handleBack}>
                <Ionicons name="arrow-back" size={24} color="#25D366" />
              </TouchableOpacity>

              <View style={styles.inputContainer}>
                <Ionicons name="person" size={20} color="#666" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Your name"
                  value={name}
                  onChangeText={setName}
                  autoCapitalize="words"
                  maxLength={50}
                  autoFocus
                />
              </View>

              <TouchableOpacity
                style={[styles.button, (!name.trim() || isLoading) && styles.buttonDisabled]}
                onPress={handleLogin}
                disabled={!name.trim() || isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.buttonText}>Get Started</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            By continuing, you agree to our Terms of Service and Privacy Policy
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#25D366',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    marginBottom: 48,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 24,
    padding: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 24,
    backgroundColor: '#f9f9f9',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#000',
  },
  button: {
    backgroundColor: '#25D366',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#25D366',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    backgroundColor: '#ccc',
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    lineHeight: 18,
  },
});
