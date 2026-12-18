import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { GridQuery } from './types';
import { buildGridParams, canonicalQuery, parseGridQuery, type UrlQuerySpec } from './urlQuery';

/** `state` đánh dấu điều hướng do chính tab thực hiện, để workspace không coi đó là deep link mới. */
const FROM_TAB = { inTab: true };

/**
 * URL là nguồn sự thật (WS-01). Query đổi bởi người dùng → ghi URL (replace, không làm đầy history).
 * URL đổi từ bên ngoài (deep link, click tab) → query của URL thắng và selection bị xóa (WS-03).
 */
export function GridUrlSync({
  query,
  replaceQuery,
  spec,
}: {
  query: GridQuery;
  replaceQuery: (q: GridQuery) => void;
  spec: UrlQuerySpec;
}) {
  const [params, setParams] = useSearchParams();
  const fromUrl = parseGridQuery(params, spec);
  const urlKey = canonicalQuery(fromUrl);
  const ownKey = canonicalQuery(query);
  const [seen, setSeen] = useState(urlKey);
  if (urlKey !== seen) {
    setSeen(urlKey);
    if (urlKey !== ownKey) replaceQuery(fromUrl);
  }
  useEffect(() => {
    if (ownKey !== urlKey) setParams(buildGridParams(query), { replace: true, state: FROM_TAB });
    // chỉ phản ứng khi query của grid đổi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownKey]);
  return null;
}
