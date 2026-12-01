/**
 * Стандартизована обгортка будь-якої відповіді API.
 * TData описує корисне навантаження, TMeta - необов'язкові службові дані.
 */
export interface ApiResponse<TData> {
  success: boolean;
  data: TData;
  timestamp: Date;
  meta?: Record<string, unknown>;
}
