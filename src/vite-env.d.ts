/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 'real' tắt MSW. Mặc định chạy mock (giai đoạn UI trên dữ liệu giả). */
  readonly VITE_API_MODE?: 'mock' | 'real';
  readonly VITE_API_BASE?: string;
}
