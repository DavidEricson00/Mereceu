import type { ErrorCode } from '@/constants/error-codes';
import type { SuccessCode } from '@/constants/success-codes';

export interface AdministratorFamilyErrorDetail {
  id: string;
  name: string;
  createdAt?: string;
}

export interface ApiErrorDetails {
  formErrors?: string[];
  fieldErrors?: Record<string, string[]>;
  families?: AdministratorFamilyErrorDetail[];
}

export interface ApiSuccessBody<T> {
  success: true;
  code: SuccessCode;
  message: string;
  data: T;
}

export interface ApiErrorBody {
  success: false;
  code: ErrorCode;
  message: string;
  details: ApiErrorDetails | null;
}

export type ApiBody<T> = ApiSuccessBody<T> | ApiErrorBody;
