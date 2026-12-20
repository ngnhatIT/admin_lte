import type { Locale } from '../../platform/preferences';

/** Namespace `form`. JA cần người bản ngữ duyệt (D-07). */
export const formLocales: Record<Locale, Record<string, unknown>> = {
  vi: {
    requiredNote: 'Trường có dấu * là bắt buộc.',
    summaryTitle_one: 'Có {{count}} trường cần sửa',
    summaryTitle_other: 'Có {{count}} trường cần sửa',
    failedTitle: 'Không lưu được',
    failedBody: 'Dữ liệu bạn nhập vẫn được giữ nguyên. Hãy kiểm tra rồi thử lại.',
    conflictTitle: 'Bản ghi đã được người khác thay đổi',
    conflictBody:
      'Dữ liệu bạn nhập vẫn được giữ nguyên. Hãy xem bản mới nhất rồi quyết định cách lưu.',
    unknownTitle: 'Chưa xác định được kết quả',
    unknownBody:
      'Hệ thống chưa phản hồi nên chưa rõ bản ghi đã được lưu hay chưa. Đừng gửi lại; hãy kiểm tra lại kết quả.',
    check: 'Kiểm tra lại',
    checking: 'Đang kiểm tra',
    reference: 'Mã tham chiếu',
    copy: 'Sao chép mã',
    copied: 'Đã sao chép',
    notSaved: 'Kiểm tra xong: bản ghi chưa được lưu. Bạn có thể lưu lại.',
    checkFailed:
      'Không kiểm tra được lúc này nên vẫn chưa rõ kết quả. Hãy thử kiểm tra lại sau; đừng gửi lại.',
  },
  ja: {
    requiredNote: '* の付いた項目は必須です。',
    summaryTitle_one: '修正が必要な項目が {{count}} 件あります',
    summaryTitle_other: '修正が必要な項目が {{count}} 件あります',
    failedTitle: '保存できませんでした',
    failedBody: '入力内容は保持されています。内容を確認して再度お試しください。',
    conflictTitle: 'レコードが他のユーザーにより更新されました',
    conflictBody: '入力内容は保持されています。最新の内容を確認してから保存方法を選んでください。',
    unknownTitle: '結果を確認できません',
    unknownBody:
      'システムから応答がなく、保存されたかどうか不明です。再送信せず、結果を再確認してください。',
    check: '再確認',
    checking: '確認中',
    reference: '参照コード',
    copy: 'コードをコピー',
    copied: 'コピーしました',
    notSaved: '確認の結果、レコードは保存されていません。再度保存できます。',
    checkFailed:
      '今は確認できないため、結果は不明のままです。しばらくしてからもう一度確認してください。再送信はしないでください。',
  },
  en: {
    requiredNote: 'Fields marked * are required.',
    summaryTitle_one: '{{count}} field needs attention',
    summaryTitle_other: '{{count}} fields need attention',
    failedTitle: 'Could not save',
    failedBody: 'What you entered is kept. Check it and try again.',
    conflictTitle: 'The record was changed by someone else',
    conflictBody: 'What you entered is kept. Review the latest version, then decide how to save.',
    unknownTitle: 'Outcome unknown',
    unknownBody:
      'The system did not respond, so it is unclear whether the record was saved. Do not resubmit; check the result instead.',
    check: 'Check again',
    checking: 'Checking',
    reference: 'Reference code',
    copy: 'Copy code',
    copied: 'Copied',
    notSaved: 'Checked: the record was not saved. You can save again.',
    checkFailed:
      'Could not check right now, so the outcome is still unknown. Check again later; do not resubmit.',
  },
};
