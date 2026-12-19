import type { Locale } from '../platform/preferences';

/** Namespace `shell`. Composition root gọi `addModuleResources('shell', shellLocales)`. */
export const shellLocales: Record<Locale, Record<string, unknown>> = {
  vi: {
    tabError: {
      title: 'Không hiển thị được trang này.',
      description:
        'Các tab khác vẫn dùng được. Hãy thử lại; nếu lỗi vẫn còn, gửi mã tham chiếu cho quản trị viên.',
      retry: 'Thử lại',
      reference: 'Mã tham chiếu',
    },
    skip: 'Bỏ qua điều hướng',
    forbidden: {
      crumb: 'Không có quyền',
      title: 'Bạn không có quyền truy cập trang này.',
      description: 'Hãy liên hệ quản trị viên nếu bạn cần quyền này.',
      back: 'Về trang chủ',
    },
    user: { account: 'Tài khoản', signOut: 'Đăng xuất' },
    guard: {
      title: 'Bạn có thay đổi chưa lưu',
      body: '"{{name}}" có thay đổi chưa lưu. Bạn muốn làm gì?',
      continue: 'Tiếp tục chỉnh sửa',
      discard: 'Bỏ thay đổi',
      save: 'Lưu và đóng',
      pendingTitle: 'Chưa thể đóng',
      pendingBody:
        '"{{name}}" đang gửi dữ liệu hoặc chưa rõ kết quả. Hãy kiểm tra kết quả trước khi đóng.',
      ok: 'Đã hiểu',
    },
    workspace: {
      label: 'Tab đang mở',
      close: 'Đóng tab {{name}}',
      full: {
        title: 'Đã mở tối đa {{max}} tab',
        description: 'Hãy đóng một tab để mở "{{name}}".',
        close: 'Đóng',
        cancel: 'Hủy',
      },
    },
    pageSuffix: 'EAF',
    nav: {
      label: 'Điều hướng chính',
      collapse: 'Thu gọn thanh điều hướng',
      expand: 'Mở rộng thanh điều hướng',
      open: 'Mở menu điều hướng',
      close: 'Đóng menu điều hướng',
      mobileTitle: 'Menu điều hướng',
      groups: {
        workspace: 'Không gian làm việc',
        business: 'Nghiệp vụ',
        administration: 'Quản trị',
      },
    },
    header: {
      language: 'Ngôn ngữ',
      theme: 'Giao diện: {{current}}. Chuyển sang {{next}}',
      breadcrumb: 'Đường dẫn trang',
    },
    theme: { light: 'Sáng', dark: 'Tối', system: 'Theo hệ thống' },
    notFound: {
      crumb: 'Không tìm thấy',
      title: 'Không tìm thấy trang.',
      description: 'Đường dẫn không đúng hoặc trang đã bị gỡ. Hãy chọn mục trong menu bên trái.',
      back: 'Về trang đầu',
    },
  },
  ja: {
    tabError: {
      title: 'このページを表示できません。',
      description:
        '他のタブは引き続き使えます。再度お試しください。解決しない場合は参照コードを管理者に連絡してください。',
      retry: '再試行',
      reference: '参照コード',
    },
    skip: 'ナビゲーションをスキップ',
    forbidden: {
      crumb: '権限なし',
      title: 'このページへのアクセス権限がありません。',
      description: '権限が必要な場合は管理者にお問い合わせください。',
      back: 'ホームへ戻る',
    },
    user: { account: 'アカウント', signOut: 'ログアウト' },
    guard: {
      title: '未保存の変更があります',
      body: '「{{name}}」に未保存の変更があります。どうしますか？',
      continue: '編集を続ける',
      discard: '変更を破棄',
      save: '保存して閉じる',
      pendingTitle: 'まだ閉じられません',
      pendingBody:
        '「{{name}}」は送信中、または結果が未確定です。結果を確認してから閉じてください。',
      ok: '了解',
    },
    workspace: {
      label: '開いているタブ',
      close: 'タブ「{{name}}」を閉じる',
      full: {
        title: 'タブは最大 {{max}} 件までです',
        description: '「{{name}}」を開くには、いずれかのタブを閉じてください。',
        close: '閉じる',
        cancel: 'キャンセル',
      },
    },
    pageSuffix: 'EAF',
    nav: {
      label: 'メインナビゲーション',
      collapse: 'ナビゲーションを折りたたみます',
      expand: 'ナビゲーションを展開します',
      open: 'メニューを開きます',
      close: 'メニューを閉じます',
      mobileTitle: 'ナビゲーションメニュー',
      groups: { workspace: 'ワークスペース', business: '業務', administration: '管理' },
    },
    header: {
      language: '言語',
      theme: 'テーマ：{{current}}。{{next}}に切り替えます',
      breadcrumb: 'パンくずリスト',
    },
    theme: { light: 'ライト', dark: 'ダーク', system: 'システム設定' },
    notFound: {
      crumb: '見つかりません',
      title: 'ページが見つかりません。',
      description: 'URLが正しくないか、ページが削除されました。左のメニューから選択してください。',
      back: 'トップへ戻ります',
    },
  },
  en: {
    tabError: {
      title: "Couldn't show this page.",
      description:
        'Other tabs still work. Try again; if it keeps failing, send the reference code to an administrator.',
      retry: 'Try again',
      reference: 'Reference',
    },
    skip: 'Skip navigation',
    forbidden: {
      crumb: 'No access',
      title: "You don't have access to this page.",
      description: 'Contact an administrator if you need this permission.',
      back: 'Back to home',
    },
    user: { account: 'Account', signOut: 'Sign out' },
    guard: {
      title: 'You have unsaved changes',
      body: '"{{name}}" has unsaved changes. What do you want to do?',
      continue: 'Keep editing',
      discard: 'Discard changes',
      save: 'Save and close',
      pendingTitle: 'Cannot close yet',
      pendingBody:
        '"{{name}}" is sending data or its outcome is unknown. Check the result before closing.',
      ok: 'OK',
    },
    workspace: {
      label: 'Open tabs',
      close: 'Close tab {{name}}',
      full: {
        title: 'Up to {{max}} tabs are open',
        description: 'Close a tab to open "{{name}}".',
        close: 'Close',
        cancel: 'Cancel',
      },
    },
    pageSuffix: 'EAF',
    nav: {
      label: 'Main navigation',
      collapse: 'Collapse sidebar',
      expand: 'Expand sidebar',
      open: 'Open navigation menu',
      close: 'Close navigation menu',
      mobileTitle: 'Navigation menu',
      groups: { workspace: 'Workspace', business: 'Business', administration: 'Administration' },
    },
    header: {
      language: 'Language',
      theme: 'Theme: {{current}}. Switch to {{next}}',
      breadcrumb: 'Breadcrumb',
    },
    theme: { light: 'Light', dark: 'Dark', system: 'System' },
    notFound: {
      crumb: 'Not found',
      title: 'Page not found.',
      description: 'The link is wrong or the page was removed. Pick an item from the menu.',
      back: 'Go to start page',
    },
  },
};
