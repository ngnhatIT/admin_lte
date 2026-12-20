/** "Kiểm tra lại" chỉ đọc: refetch không ném lỗi và vẫn giữ data cũ, nên phải xét isError (không dùng cache cũ làm bằng chứng). */
export async function readStatusCheck(
  refetch: () => Promise<{ data?: { status: string }; isError: boolean }>,
  action: 'lock' | 'unlock' | undefined,
): Promise<'applied' | 'notDone' | 'failed'> {
  try {
    const r = await refetch();
    if (r.isError || !r.data) return 'failed';
    return r.data.status === (action === 'lock' ? 'locked' : 'active') ? 'applied' : 'notDone';
  } catch {
    return 'failed';
  }
}
