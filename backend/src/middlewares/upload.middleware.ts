import multer from 'multer';

import { ERROR_CODES } from '@/constants/error-codes.js';
import { HTTP_STATUS } from '@/constants/http-status.js';
import { AppError } from '@/errors/app-error.js';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter(_req, file, callback) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      callback(
        new AppError(
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODES.INVALID_INPUT,
          'Formato de imagem inválido. Use JPEG, PNG ou WebP.',
        ),
      );
      return;
    }

    callback(null, true);
  },
});
