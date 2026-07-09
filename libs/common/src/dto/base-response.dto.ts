export class BaseResponseDto<T = unknown> {
  success!: boolean;
  data?: T;
  message?: string;
  error?: string;
}
