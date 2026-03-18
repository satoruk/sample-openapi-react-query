import { FormEvent, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { $api } from "./api/client";
import type { NewPost, Post } from "./api/schema";

const LIST_QUERY_PARAMS = { params: { query: { _limit: 10 } } } as const;
const LIST_QUERY_KEY = ["get", "/posts", LIST_QUERY_PARAMS] as const;

const emptyForm: NewPost = {
  userId: 1,
  title: "",
  body: "",
};

function App() {
  const queryClient = useQueryClient();
  const [selectedPostId, setSelectedPostId] = useState<number>(1);
  const [formState, setFormState] = useState<NewPost>(emptyForm);
  const [mode, setMode] = useState<"create" | "edit">("create");
  const [notice, setNotice] = useState<string>("JSONPlaceholder の posts API を利用しています。");

  const postsQuery = $api.useQuery("get", "/posts", LIST_QUERY_PARAMS);
  const postDetailQuery = $api.useQuery("get", "/posts/{id}", {
    params: { path: { id: selectedPostId } },
  });

  const selectedPost = postDetailQuery.data;

  useEffect(() => {
    if (mode === "edit" && selectedPost) {
      setFormState({
        userId: selectedPost.userId,
        title: selectedPost.title,
        body: selectedPost.body,
      });
    }
  }, [mode, selectedPost]);

  const posts = useMemo(() => postsQuery.data ?? [], [postsQuery.data]);

  const createMutation = $api.useMutation("post", "/posts", {
    onSuccess: (createdPost, variables) => {
      const nextPost: Post = {
        id: createdPost.id ?? Date.now(),
        ...variables.body,
      };

      queryClient.setQueryData<Post[]>(LIST_QUERY_KEY, (current = []) => [nextPost, ...current]);
      queryClient.setQueryData(["get", "/posts/{id}", { params: { path: { id: nextPost.id } } }], nextPost);
      setSelectedPostId(nextPost.id);
      setMode("edit");
      setNotice(`Post #${nextPost.id} を作成しました。`);
    },
  });

  const updateMutation = $api.useMutation("put", "/posts/{id}", {
    onSuccess: (updatedPost, variables) => {
      const nextPost: Post = {
        ...updatedPost,
        ...variables.body,
        id: variables.params.path.id,
      };

      queryClient.setQueryData<Post[]>(LIST_QUERY_KEY, (current = []) =>
        current.map((post) => (post.id === nextPost.id ? nextPost : post)),
      );
      queryClient.setQueryData(["get", "/posts/{id}", { params: { path: { id: nextPost.id } } }], nextPost);
      setNotice(`Post #${nextPost.id} を更新しました。`);
    },
  });

  const deleteMutation = $api.useMutation("delete", "/posts/{id}", {
    onSuccess: (_, variables) => {
      const deletedId = variables.params.path.id;

      queryClient.setQueryData<Post[]>(LIST_QUERY_KEY, (current = []) =>
        current.filter((post) => post.id !== deletedId),
      );
      queryClient.removeQueries({
        queryKey: ["get", "/posts/{id}", { params: { path: { id: deletedId } } }],
      });

      const fallbackPostId =
        queryClient.getQueryData<Post[]>(LIST_QUERY_KEY)?.[0]?.id ?? 1;

      setSelectedPostId(fallbackPostId);
      setMode("create");
      setFormState(emptyForm);
      setNotice(`Post #${deletedId} を削除しました。`);
    },
  });

  const isSubmitting =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (mode === "create") {
      createMutation.mutate({
        body: formState,
      });
      return;
    }

    updateMutation.mutate({
      params: { path: { id: selectedPostId } },
      body: formState,
    });
  };

  const handleDelete = () => {
    deleteMutation.mutate({
      params: { path: { id: selectedPostId } },
    });
  };

  const startCreateMode = () => {
    setMode("create");
    setFormState(emptyForm);
    setNotice("新規 Post を入力しています。");
  };

  const startEditMode = (post: Post) => {
    setSelectedPostId(post.id);
    setMode("edit");
    setFormState({
      userId: post.userId,
      title: post.title,
      body: post.body,
    });
    setNotice(`Post #${post.id} を編集中です。`);
  };

  return (
    <div className="app-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">openapi-react-query + JSONPlaceholder</p>
          <h1>CRUD を中心にした React Query サンプル</h1>
          <p className="hero-copy">
            `openapi-fetch` で型付きクライアントを作り、`openapi-react-query`
            で一覧取得・詳細取得・作成・更新・削除をまとめています。
          </p>
        </div>
        <div className="hero-card">
          <span className="hero-card-label">Base URL</span>
          <code>https://jsonplaceholder.typicode.com</code>
          <span className="hero-card-note">
            JSONPlaceholder は更新系レスポンスを返しますが、永続化はされません。
          </span>
        </div>
      </header>

      <main className="grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Posts</h2>
              <p>GET /posts?_limit=10</p>
            </div>
            <button type="button" className="secondary-button" onClick={startCreateMode}>
              New Post
            </button>
          </div>

          {postsQuery.isLoading ? <p className="status">Loading posts...</p> : null}
          {postsQuery.isError ? <p className="status error">一覧の取得に失敗しました。</p> : null}

          <ul className="post-list">
            {posts.map((post) => (
              <li key={post.id}>
                <button
                  type="button"
                  className={post.id === selectedPostId ? "post-item active" : "post-item"}
                  onClick={() => startEditMode(post)}
                >
                  <span className="post-item-id">#{post.id}</span>
                  <span className="post-item-title">{post.title}</span>
                  <span className="post-item-meta">userId: {post.userId}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>{mode === "create" ? "Create Post" : "Edit Post"}</h2>
              <p>{mode === "create" ? "POST /posts" : `PUT /posts/${selectedPostId}`}</p>
            </div>
          </div>

          <form className="post-form" onSubmit={handleSubmit}>
            <label>
              <span>User ID</span>
              <input
                type="number"
                min={1}
                value={formState.userId}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    userId: Number(event.target.value),
                  }))
                }
              />
            </label>

            <label>
              <span>Title</span>
              <input
                type="text"
                value={formState.title}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                placeholder="Post title"
                required
              />
            </label>

            <label>
              <span>Body</span>
              <textarea
                rows={8}
                value={formState.body}
                onChange={(event) =>
                  setFormState((current) => ({
                    ...current,
                    body: event.target.value,
                  }))
                }
                placeholder="Write your content"
                required
              />
            </label>

            <div className="form-actions">
              <button type="submit" className="primary-button" disabled={isSubmitting}>
                {mode === "create" ? "Create" : "Update"}
              </button>
              {mode === "edit" ? (
                <button
                  type="button"
                  className="danger-button"
                  onClick={handleDelete}
                  disabled={isSubmitting}
                >
                  Delete
                </button>
              ) : null}
            </div>
          </form>

          <div className="notice">{notice}</div>

          <div className="detail-card">
            <h3>Selected Post</h3>
            {postDetailQuery.isLoading ? <p className="status">Loading detail...</p> : null}
            {postDetailQuery.isError ? (
              <p className="status error">詳細の取得に失敗しました。</p>
            ) : null}
            {selectedPost ? (
              <>
                <dl className="detail-grid">
                  <div>
                    <dt>ID</dt>
                    <dd>{selectedPost.id}</dd>
                  </div>
                  <div>
                    <dt>User ID</dt>
                    <dd>{selectedPost.userId}</dd>
                  </div>
                </dl>
                <h4>{selectedPost.title}</h4>
                <p>{selectedPost.body}</p>
              </>
            ) : (
              <p className="status">Post を選択してください。</p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
