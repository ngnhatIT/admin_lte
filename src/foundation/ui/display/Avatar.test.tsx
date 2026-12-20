import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Avatar, initials } from './Avatar';

afterEach(cleanup);

describe('initials', () => {
  it('lấy chữ đầu của từ đầu và từ cuối', () => {
    expect(initials('Nguyễn Văn An')).toBe('NA');
    expect(initials('Đỗ')).toBe('Đ');
    expect(initials('  ')).toBe('?');
  });
  it('tên tiếng Nhật chỉ lấy ký tự đầu', () => {
    expect(initials('山田 太郎')).toBe('山');
  });
});

describe('Avatar', () => {
  it('có ảnh thì dùng img trang trí (alt rỗng) vì tên đã đứng cạnh; không đọc tên hai lần', () => {
    const { container } = render(<Avatar name="Lê Chi" src="/a.png" />);
    const img = container.querySelector('img[data-avatar]');
    expect(img).toHaveAttribute('src', '/a.png');
    expect(img).toHaveAttribute('alt', '');
    expect(screen.queryByRole('img', { name: 'Lê Chi' })).not.toBeInTheDocument();
  });
  it('không ảnh thì hiện chữ cái đầu, cùng tên cùng màu', () => {
    const { container } = render(
      <>
        <Avatar name="Trần Quản Lý" />
        <Avatar name="Trần Quản Lý" />
      </>,
    );
    const [a, b] = container.querySelectorAll('[data-avatar]');
    expect(a).toHaveTextContent('TL');
    expect(a!.className).toBe(b!.className);
  });
});
