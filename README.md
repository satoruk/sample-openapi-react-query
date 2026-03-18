# openapi-react-query CRUD Sample

`openapi-fetch` と `openapi-react-query` を使って、JSONPlaceholder の `posts` API を CRUD ベースで触る React + TypeScript サンプルです。

## できること

- `GET /posts?_limit=10` で一覧表示
- `GET /posts/{id}` で詳細表示
- `POST /posts` で新規作成
- `PUT /posts/{id}` で更新
- `DELETE /posts/{id}` で削除

JSONPlaceholder は更新系 API のレスポンスを返しますが、データは永続化されません。  
そのため、このサンプルでは React Query のキャッシュを更新して UI に CRUD の流れが見えるようにしています。

## セットアップ

```bash
npm install
npm run dev
```

VSCode でこのフォルダをそのまま開けば動く前提です。`.vscode/settings.json` と `.vscode/extensions.json` も同梱しています。

## 主要ファイル

- `src/api/schema.ts`
  JSONPlaceholder の `posts` エンドポイント向けに最小構成の OpenAPI 互換型を定義しています。
- `src/api/client.ts`
  `openapi-fetch` のクライアントを作成し、`openapi-react-query` に渡しています。
- `src/App.tsx`
  一覧取得、詳細取得、作成、更新、削除の UI とキャッシュ更新ロジックを実装しています。

## openapi-react-query の使い方の要点

```ts
const postsQuery = $api.useQuery("get", "/posts", {
  params: { query: { _limit: 10 } },
});

const createMutation = $api.useMutation("post", "/posts");

createMutation.mutate({
  body: {
    userId: 1,
    title: "Hello",
    body: "JSONPlaceholder sample",
  },
});
```

## 補足

今回はサンプルを分かりやすくするために `src/api/schema.ts` を手書きしています。  
実案件では OpenAPI 定義から `openapi-typescript` などで `paths` 型を自動生成する構成にすると管理しやすいです。
