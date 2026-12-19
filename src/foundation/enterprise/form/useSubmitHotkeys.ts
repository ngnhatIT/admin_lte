import type { RefObject } from 'react';
import { useHotkey } from '../../platform/hotkeys';

/** §2.2.4: Ctrl/Cmd+S và Ctrl/Cmd+Enter gửi form khi focus nằm trong form; chặn lưu trang chỉ trong phạm vi này. */
export function useSubmitHotkeys(form: RefObject<HTMLFormElement | null>) {
  const submit = () => {
    form.current?.requestSubmit();
    return true;
  };
  useHotkey('mod+s', submit, { within: form });
  useHotkey('mod+enter', submit, { within: form });
}
