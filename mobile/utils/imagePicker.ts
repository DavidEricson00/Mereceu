
import * as ImagePicker from 'expo-image-picker';
import { File as ExpoFile } from 'expo-file-system';
import { Platform } from 'react-native';

import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE,
  type ImageMimeType,
  type UploadImage,
} from '@/types/upload';

function inferMimeType(
  asset: ImagePicker.ImagePickerAsset,
): string | undefined {
  if (asset.mimeType) {
    return asset.mimeType.toLowerCase();
  }

  const filename = (
    asset.fileName ?? asset.uri
  ).split('?')[0].toLowerCase();

  if (
    filename.endsWith('.jpg') ||
    filename.endsWith('.jpeg')
  ) {
    return 'image/jpeg';
  }

  if (filename.endsWith('.png')) {
    return 'image/png';
  }

  if (filename.endsWith('.webp')) {
    return 'image/webp';
  }

  return undefined;
}

function isAllowedMimeType(
  value: string | undefined,
): value is ImageMimeType {
  return ALLOWED_IMAGE_MIME_TYPES.some(
    (mimeType) => mimeType === value,
  );
}

async function normalizeImage(
  asset: ImagePicker.ImagePickerAsset,
): Promise<UploadImage> {
  const mimeType = inferMimeType(asset);

  if (!isAllowedMimeType(mimeType)) {
    throw new Error(
      'Formato inválido. Utilize JPEG, PNG ou WebP.',
    );
  }

  let size = asset.file?.size ?? asset.fileSize;

  if (size === undefined && Platform.OS !== 'web') {
    const file = new ExpoFile(asset.uri);
    size = file.size;
  }

  if (
    size === undefined ||
    !Number.isFinite(size) ||
    size <= 0
  ) {
    throw new Error(
      'Não foi possível verificar o tamanho da imagem.',
    );
  }

  if (size > MAX_IMAGE_SIZE) {
    throw new Error(
      'A imagem deve possuir no máximo 5 MB.',
    );
  }

  const extension =
    mimeType === 'image/jpeg'
      ? 'jpg'
      : mimeType === 'image/png'
        ? 'png'
        : 'webp';

  return {
    uri: asset.uri,
    name: `image-${Date.now()}.${extension}`,
    type: mimeType,
    size,
    file: asset.file,
  };
}

export async function pickUploadImage():
  Promise<UploadImage | null> {
  if (Platform.OS !== 'web') {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      throw new Error(
        'Permita o acesso às imagens para continuar.',
      );
    }
  }

  const result =
    await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: false,
      allowsEditing: false,
      quality: 1,
    });

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  return normalizeImage(result.assets[0]);
}

export async function captureUploadImage():
  Promise<UploadImage | null> {
  if (Platform.OS !== 'web') {
    const permission =
      await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      throw new Error(
        'Permita o acesso à câmera para tirar uma foto.',
      );
    }
  }

  const result =
    await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 1,
    });

  if (result.canceled || !result.assets[0]) {
    return null;
  }

  return normalizeImage(result.assets[0]);
}