export interface Post {
  id: number;
  userId: number;
  title: string;
  body: string;
}

export interface NewPost {
  userId: number;
  title: string;
  body: string;
}

export interface UpdatePost extends NewPost {}

export interface paths {
  "/posts": {
    get: {
      parameters: {
        query?: {
          _limit?: number;
          _page?: number;
          userId?: number;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Post[];
          };
        };
      };
    };
    post: {
      requestBody: {
        content: {
          "application/json": NewPost;
        };
      };
      responses: {
        201: {
          content: {
            "application/json": Post;
          };
        };
      };
    };
  };
  "/posts/{id}": {
    get: {
      parameters: {
        path: {
          id: number;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Post;
          };
        };
      };
    };
    put: {
      parameters: {
        path: {
          id: number;
        };
      };
      requestBody: {
        content: {
          "application/json": UpdatePost;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Post;
          };
        };
      };
    };
    delete: {
      parameters: {
        path: {
          id: number;
        };
      };
      responses: {
        200: {
          content: {
            "application/json": Record<string, never>;
          };
        };
      };
    };
  };
}
