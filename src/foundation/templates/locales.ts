import type { Locale } from '../platform/preferences';

/** Namespace `auth`: trang đăng nhập và màn lỗi khởi động. JA cần người bản ngữ duyệt (D-07). */
export const authLocales: Record<Locale, Record<string, unknown>> = {
  vi: {
    brand: 'Enterprise Admin Foundation',
    login: {
      title: 'Đăng nhập',
      email: 'Email',
      password: 'Mật khẩu',
      submit: 'Đăng nhập',
      submitting: 'Đang đăng nhập',
      emailRequired: 'Vui lòng nhập email.',
      passwordRequired: 'Vui lòng nhập mật khẩu.',
      invalid: 'Email hoặc mật khẩu không đúng.',
      system: 'Không thể đăng nhập do lỗi hệ thống. Vui lòng thử lại sau.',
      reference: 'Mã tham chiếu',
    },
    reauth: {
      title: 'Phiên đăng nhập đã hết hạn',
      description: 'Nhập lại mật khẩu cho {{email}} để tiếp tục. Thay đổi chưa lưu vẫn được giữ.',
      submit: 'Đăng nhập lại',
      signOut: 'Đăng xuất (bỏ thay đổi chưa lưu)',
    },
    terminated: 'Bạn đã đăng xuất ở một cửa sổ khác. Đăng nhập lại để tiếp tục.',
    boot: {
      title: 'Không thể khởi động ứng dụng',
      description: 'Không kết nối được tới hệ thống. Hãy kiểm tra mạng rồi thử lại.',
      configTitle: 'Không thể khởi động ứng dụng',
      configDescription: 'Cấu hình module không hợp lệ. Vui lòng liên hệ quản trị viên.',
      retry: 'Thử lại',
    },
  },
  ja: {
    brand: 'Enterprise Admin Foundation',
    login: {
      title: 'ログイン',
      email: 'メールアドレス',
      password: 'パスワード',
      submit: 'ログイン',
      submitting: 'ログイン中',
      emailRequired: 'メールアドレスを入力してください。',
      passwordRequired: 'パスワードを入力してください。',
      invalid: 'メールアドレスまたはパスワードが正しくありません。',
      system: 'システムエラーのためログインできませんでした。しばらくしてから再度お試しください。',
      reference: '参照コード',
    },
    reauth: {
      title: 'セッションの有効期限が切れました',
      description:
        '{{email}} のパスワードを再入力して続行してください。未保存の変更は保持されています。',
      submit: '再ログイン',
      signOut: 'ログアウト（未保存の変更を破棄）',
    },
    terminated: '別のウィンドウでログアウトされました。続行するには再度ログインしてください。',
    boot: {
      title: 'アプリケーションを起動できません',
      description: 'システムに接続できません。ネットワークを確認して再度お試しください。',
      configTitle: 'アプリケーションを起動できません',
      configDescription: 'モジュールの設定が正しくありません。管理者にお問い合わせください。',
      retry: '再試行',
    },
  },
  en: {
    brand: 'Enterprise Admin Foundation',
    login: {
      title: 'Sign in',
      email: 'Email',
      password: 'Password',
      submit: 'Sign in',
      submitting: 'Signing in',
      emailRequired: 'Enter your email.',
      passwordRequired: 'Enter your password.',
      invalid: 'Incorrect email or password.',
      system: "Couldn't sign in due to a system error. Please try again later.",
      reference: 'Reference',
    },
    reauth: {
      title: 'Your session has expired',
      description: 'Enter the password for {{email}} to continue. Unsaved changes are kept.',
      submit: 'Sign in again',
      signOut: 'Sign out (discard unsaved changes)',
    },
    terminated: 'You were signed out in another window. Sign in again to continue.',
    boot: {
      title: "Couldn't start the app",
      description: "Can't reach the system. Check your connection and try again.",
      configTitle: "Couldn't start the app",
      configDescription: 'Module configuration is invalid. Please contact an administrator.',
      retry: 'Try again',
    },
  },
};
