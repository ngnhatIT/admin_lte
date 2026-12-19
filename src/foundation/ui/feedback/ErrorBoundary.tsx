import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from '../action/Button';
import { ErrorState } from './ErrorState';

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** Đổi giá trị này (vd. pathname) thì boundary tự thoát trạng thái lỗi. */
  resetKey?: string;
  title?: string;
  description?: string;
  retryLabel?: string;
  referenceLabel?: string;
}

interface State {
  reference: string | null;
  resetKey?: string;
}

/** REL-02, OBS-01: lỗi render của một khối không làm sập phần còn lại; có mã tham chiếu để tra log. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  state: State = { reference: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(): Partial<State> {
    return { reference: crypto.randomUUID() };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: State): Partial<State> | null {
    return props.resetKey === state.resetKey ? null : { reference: null, resetKey: props.resetKey };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Log kèm mã tham chiếu; không đưa stack ra giao diện.
    console.error(`[${this.state.reference}]`, error, info.componentStack);
  }

  render() {
    const { reference } = this.state;
    if (!reference) return this.props.children;
    const { title, description, retryLabel, referenceLabel } = this.props;
    return (
      <ErrorState
        title={title ?? 'Không thể hiển thị khối này'}
        description={
          description ?? 'Hãy thử lại. Nếu lỗi vẫn còn, gửi mã tham chiếu cho quản trị viên.'
        }
        reference={reference}
        referenceLabel={referenceLabel}
        actions={
          <Button onClick={() => this.setState({ reference: null })}>
            {retryLabel ?? 'Thử lại'}
          </Button>
        }
      />
    );
  }
}
