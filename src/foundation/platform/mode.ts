/** Giai đoạn hiện tại chạy trên dữ liệu mock; đặt VITE_API_MODE=real để tắt MSW. */
export const isMockMode = import.meta.env.VITE_API_MODE !== 'real';
