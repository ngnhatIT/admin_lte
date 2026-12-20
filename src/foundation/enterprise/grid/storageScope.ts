// P2 (WS-11): preference và chế độ xem đã lưu thuộc từng người dùng, không dùng chung cả trình duyệt.
let scope = '';

/** Composition root gọi một lần khi biết người dùng; chưa gọi thì dùng khóa không có scope. */
export function setGridStorageScope(userId: string) {
  scope = userId;
}

export const gridStorageKey = (gridId: string, suffix = '') =>
  `eaf.grid.${scope ? `${scope}.` : ''}${gridId}${suffix}`;
