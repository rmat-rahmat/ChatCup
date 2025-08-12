import { Audio } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import { Platform } from 'react-native';
import { getEnvironmentConfig } from '../config';

const config = getEnvironmentConfig();

export interface MediaAsset {
  id: string;
  uri: string;
  type: 'image' | 'video' | 'audio';
  fileName?: string;
  fileSize?: number;
  duration?: number;
  width?: number;
  height?: number;
}

class MediaService {
  private audioRecording: Audio.Recording | null = null;
  private isRecording = false;

  async initialize() {
    try {
      // Request permissions
      const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
      const { status: mediaLibraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      const { status: audioStatus } = await Audio.requestPermissionsAsync();

      if (Platform.OS !== 'web') {
        const { status: mediaLibStatus } = await MediaLibrary.requestPermissionsAsync();
        console.log('Media permissions:', { cameraStatus, mediaLibraryStatus, audioStatus, mediaLibStatus });
      }

      // Configure audio mode
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      return {
        camera: cameraStatus === 'granted',
        mediaLibrary: mediaLibraryStatus === 'granted',
        audio: audioStatus === 'granted',
      };
    } catch (error) {
      console.error('Error initializing media service:', error);
      return {
        camera: false,
        mediaLibrary: false,
        audio: false,
      };
    }
  }

  // Image and Video Picking
  async pickImageFromCamera(): Promise<MediaAsset | null> {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        return {
          id: Date.now().toString(),
          uri: asset.uri,
          type: 'image',
          fileName: asset.fileName || `image_${Date.now()}.jpg`,
          fileSize: asset.fileSize,
          width: asset.width,
          height: asset.height,
        };
      }
      return null;
    } catch (error) {
      console.error('Error picking image from camera:', error);
      return null;
    }
  }

  async pickImageFromLibrary(): Promise<MediaAsset | null> {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        return {
          id: Date.now().toString(),
          uri: asset.uri,
          type: 'image',
          fileName: asset.fileName || `image_${Date.now()}.jpg`,
          fileSize: asset.fileSize,
          width: asset.width,
          height: asset.height,
        };
      }
      return null;
    } catch (error) {
      console.error('Error picking image from library:', error);
      return null;
    }
  }

  async pickVideoFromCamera(): Promise<MediaAsset | null> {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        videoMaxDuration: 60, // 60 seconds max
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        return {
          id: Date.now().toString(),
          uri: asset.uri,
          type: 'video',
          fileName: asset.fileName || `video_${Date.now()}.mp4`,
          fileSize: asset.fileSize,
          duration: asset.duration || undefined,
          width: asset.width,
          height: asset.height,
        };
      }
      return null;
    } catch (error) {
      console.error('Error picking video from camera:', error);
      return null;
    }
  }

  async pickVideoFromLibrary(): Promise<MediaAsset | null> {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        return {
          id: Date.now().toString(),
          uri: asset.uri,
          type: 'video',
          fileName: asset.fileName || `video_${Date.now()}.mp4`,
          fileSize: asset.fileSize,
          duration: asset.duration || undefined,
          width: asset.width,
          height: asset.height,
        };
      }
      return null;
    } catch (error) {
      console.error('Error picking video from library:', error);
      return null;
    }
  }

  // Audio Recording
  async startAudioRecording(): Promise<boolean> {
    try {
      if (this.isRecording) {
        console.warn('Already recording');
        return false;
      }

      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        console.error('Audio permission not granted');
        return false;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const recording = new Audio.Recording();
      await recording.prepareToRecordAsync({
        android: {
          extension: '.m4a',
          outputFormat: Audio.AndroidOutputFormat.MPEG_4,
          audioEncoder: Audio.AndroidAudioEncoder.AAC,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
          audioQuality: Audio.IOSAudioQuality.MEDIUM,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
          linearPCMBitDepth: 16,
          linearPCMIsBigEndian: false,
          linearPCMIsFloat: false,
        },
        web: {
          mimeType: 'audio/webm',
          bitsPerSecond: 128000,
        },
      });

      await recording.startAsync();
      this.audioRecording = recording;
      this.isRecording = true;
      return true;
    } catch (error) {
      console.error('Error starting audio recording:', error);
      return false;
    }
  }

  async stopAudioRecording(): Promise<MediaAsset | null> {
    try {
      if (!this.isRecording || !this.audioRecording) {
        console.warn('Not recording');
        return null;
      }

      await this.audioRecording.stopAndUnloadAsync();
      const uri = this.audioRecording.getURI();
      const status = await this.audioRecording.getStatusAsync();
      
      this.isRecording = false;
      this.audioRecording = null;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });

      if (uri) {
        return {
          id: Date.now().toString(),
          uri,
          type: 'audio',
          fileName: `audio_${Date.now()}.m4a`,
          duration: status.durationMillis || 0,
        };
      }
      return null;
    } catch (error) {
      console.error('Error stopping audio recording:', error);
      this.isRecording = false;
      this.audioRecording = null;
      return null;
    }
  }

  async cancelAudioRecording(): Promise<void> {
    try {
      if (this.audioRecording) {
        await this.audioRecording.stopAndUnloadAsync();
        this.audioRecording = null;
      }
      this.isRecording = false;
      
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });
    } catch (error) {
      console.error('Error canceling audio recording:', error);
    }
  }

  isCurrentlyRecording(): boolean {
    return this.isRecording;
  }

  // Media Upload (to your server)
  async uploadMedia(asset: MediaAsset): Promise<string | null> {
    try {
      const formData = new FormData();
      formData.append('file', {
        uri: asset.uri,
        type: `${asset.type}/${asset.fileName?.split('.').pop() || 'jpg'}`,
        name: asset.fileName || `${asset.type}_${Date.now()}`,
      } as any);

      // Upload to your media server
      const response = await fetch(config.MEDIA_UPLOAD_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${config.API_KEY}`,
        },
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.status}`);
      }

      const result = await response.json();
      return result.url || result.mediaUrl; // Adjust based on your API response
    } catch (error) {
      console.error('Error uploading media:', error);
      return null;
    }
  }

  // Utility functions
  formatDuration(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

export const mediaService = new MediaService();
