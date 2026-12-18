/** AR-01..AR-03, AR-02 (MAINT-01): ranh giới module và vòng phụ thuộc. */
module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    {
      name: 'foundation-not-import-modules-or-adapters',
      severity: 'error',
      from: { path: '^src/foundation' },
      to: { path: '^src/(modules|adapters)' },
    },
    {
      name: 'ui-independent-of-platform',
      severity: 'error',
      from: { path: '^src/foundation/ui' },
      to: { path: '^src/foundation/platform' },
    },
    {
      name: 'modules-no-cross-deep-import',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: { path: '^src/modules/([^/]+)/(?!index\\.)', pathNot: '^src/modules/$1/' },
    },
    {
      name: 'modules-not-import-app-or-adapters',
      severity: 'error',
      from: { path: '^src/modules' },
      to: { path: '^src/(app|adapters)' },
    },
    {
      name: 'only-app-imports-mocks',
      comment: 'CLAUDE.md §4.1: màn hình không import fixture/handler, chỉ gọi typed service.',
      severity: 'error',
      from: { path: '^src/(foundation|modules|shared|adapters)' },
      to: { path: '^src/mocks' },
    },
    {
      name: 'shared-not-import-others',
      severity: 'error',
      from: { path: '^src/shared' },
      to: { path: '^src/(app|foundation|modules|adapters)' },
    },
  ],
  options: { tsConfig: { fileName: 'tsconfig.app.json' }, doNotFollow: { path: 'node_modules' } },
};
