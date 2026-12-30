import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import type { AssessmentFile } from '../types';
import { api } from './api';

/** A file on the phone that is ready to be sent. */
export type Picked = { uri: string; name: string; size: number | null };

const LIMIT = 50 * 1024 * 1024;

export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

function fits(file: Picked) {
  if (file.size && file.size > LIMIT) throw new Error(`This file has ${fileSize(file.size)}. The limit is 50 MB.`);
  return file;
}

export async function pickMedia(): Promise<Picked | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.8, videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium });
  const file = result.assets?.[0];
  if (result.canceled || !file) return null;
  const isVideo = file.type === 'video';
  return fits({ uri: file.uri, name: file.fileName ?? (isVideo ? 'video.mp4' : 'photo.jpg'), size: file.fileSize ?? null });
}

export async function pickDocument(): Promise<Picked | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/*', 'video/*'] });
  const file = result.assets?.[0];
  return result.canceled || !file ? null : fits({ uri: file.uri, name: file.name, size: file.size ?? null });
}

export async function uploadFile(bookingId: number, file: Picked) {
  const form = new FormData();
  // Expo's fetch sends its own File objects; the browser needs a Blob.
  form.append('file', Platform.OS === 'web' ? await (await fetch(file.uri)).blob() : (new File(file.uri) as unknown as Blob), file.name);
  return api<AssessmentFile>('POST', `/coach/bookings/${bookingId}/files`, form);
}
