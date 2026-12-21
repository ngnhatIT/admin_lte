// Namespace `common`: chuỗi dùng chung (§2.2.2, UX-12). Đăng ký ở composition root: addModuleResources('common', commonLocales).
// {{object}} là tên đối tượng đã dịch (vd "người dùng"); {{name}} là tên bản ghi; {{id}} là mã tham chiếu.
const vi = {
  action: {
    save: 'Lưu',
    cancel: 'Hủy',
    close: 'Đóng',
    keepEditing: 'Tiếp tục sửa',
    discard: 'Bỏ thay đổi',
    saveAndClose: 'Lưu và đóng',
    search: 'Tìm kiếm',
    retry: 'Thử lại',
    copyRef: 'Sao chép mã tham chiếu',
  },
  status: { loading: 'Đang tải' },
  toast: { region: 'Thông báo ngắn' },
  form: { required: '* Bắt buộc' },
  delete: {
    title: 'Xóa {{object}} "{{name}}"?',
    description: 'Thao tác này không thể hoàn tác.',
    confirm: 'Xóa {{object}}',
  },
  dirty: { message: 'Bạn có thay đổi chưa lưu.' },
  empty: { data: 'Chưa có {{object}} nào.', noResults: 'Không có kết quả phù hợp với bộ lọc.' },
  error: {
    system: 'Không thể lưu do lỗi hệ thống. Vui lòng thử lại sau. Mã tham chiếu: {{id}}',
    unknownOutcome: 'Chưa xác định được kết quả lưu. Hãy kiểm tra lại trước khi thao tác tiếp.',
    forbidden: 'Bạn không có quyền truy cập trang này.',
  },
};

const ja: typeof vi = {
  action: {
    save: '保存',
    cancel: 'キャンセル',
    close: '閉じる',
    keepEditing: '編集を続ける',
    discard: '変更を破棄',
    saveAndClose: '保存して閉じる',
    search: '検索',
    retry: '再試行',
    copyRef: '参照コードをコピー',
  },
  status: { loading: '読み込み中' },
  toast: { region: 'お知らせ' },
  form: { required: '* 必須' },
  delete: {
    title: '{{object}}「{{name}}」を削除しますか？',
    description: 'この操作は元に戻せません。',
    confirm: '削除する',
  },
  dirty: { message: '保存されていない変更があります。' },
  empty: { data: '{{object}}はまだありません。', noResults: '条件に一致する結果はありません。' },
  error: {
    system:
      'システムエラーのため保存できませんでした。しばらくしてから再度お試しください。参照コード: {{id}}',
    unknownOutcome: '保存結果を確認できませんでした。続行する前に確認してください。',
    forbidden: 'このページへのアクセス権限がありません。',
  },
};

const en: typeof vi = {
  action: {
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    keepEditing: 'Keep editing',
    discard: 'Discard',
    saveAndClose: 'Save and close',
    search: 'Search',
    retry: 'Retry',
    copyRef: 'Copy reference',
  },
  status: { loading: 'Loading' },
  toast: { region: 'Notifications' },
  form: { required: '* Required' },
  delete: {
    title: 'Delete {{object}} "{{name}}"?',
    description: "This action can't be undone.",
    confirm: 'Delete {{object}}',
  },
  dirty: { message: 'You have unsaved changes.' },
  empty: { data: 'No {{object}} yet.', noResults: 'No results match your filters.' },
  error: {
    system: "Couldn't save due to a system error. Please try again later. Reference: {{id}}",
    unknownOutcome: "We couldn't confirm whether this was saved. Check before continuing.",
    forbidden: "You don't have access to this page.",
  },
};

export const commonLocales = { vi, ja, en };
