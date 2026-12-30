import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import type { Player } from '../types';
import { api } from './api';

/** Opens the photo library with a square crop. Returns a small JPEG, or null when nothing was chosen. */
export async function pickPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 });
  const photo = result.assets?.[0];
  if (result.canceled || !photo) return null;

  // Makes the upload quick on mobile data, and turns iPhone HEIC photos into JPEG.
  const image = await ImageManipulator.manipulate(photo.uri).resize(photo.width > photo.height ? { height: 1000 } : { width: 1000 }).renderAsync();
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.85 })).uri;
}

export async function uploadPhoto(playerId: number, uri: string) {
  const form = new FormData();
  // Expo's fetch sends its own File objects; the browser needs a Blob.
  form.append('photo', Platform.OS === 'web' ? await (await fetch(uri)).blob() : (new File(uri) as unknown as Blob), 'photo.jpg');
  return api<Player>('POST', `/children/${playerId}/photo`, form);
}
