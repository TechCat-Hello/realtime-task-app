import axios from "axios";

const api = axios.create({
  baseURL: "/api/",
});

const REFRESH_PATH = "token/refresh/";

// アクセストークンは保存せず、メモリ上だけに持つ。再読み込みで消えるが、
// HttpOnly Cookie のリフレッシュトークンを使って取り直す。
let accessToken = null;

export const getAccessToken = () => accessToken;
export const setAccessToken = (token) => {
  accessToken = token;
};

// 以前のバージョンが localStorage に保存したトークンを消す
localStorage.removeItem("accessToken");
localStorage.removeItem("refreshToken");

// 毎リクエストで JWT を付与
api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// 進行中の更新を1つだけ保持する。
// 複数のリクエストが同時に 401 になっても、更新は1回で済ませ、
// 2本目以降は進行中の更新の結果を待つ。
let refreshing = null;

export function refreshAccessToken() {
  if (refreshing) {
    return refreshing;
  }

  // api ではなく axios を直接使う。api を通すと、この呼び出し自体が
  // 下のレスポンス処理を通り、失敗したときに更新を繰り返すことになる。
  refreshing = axios
    .post(`/api/${REFRESH_PATH}`) // トークンは Cookie としてブラウザが送る
    .then((res) => {
      accessToken = res.data.access;
      return accessToken;
    })
    .finally(() => {
      refreshing = null;
    });

  return refreshing;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    const shouldRetry =
      error.response?.status === 401 &&
      original &&
      // トークンを付けていない 401（パスワード間違いなど）は更新の対象外。
      original.headers?.Authorization &&
      // 1リクエストにつき再試行は1回だけ。繰り返しを防ぐ。
      !original._retried &&
      // 更新要求そのものが 401 を返した場合は、再度更新しても意味がない。
      !original.url?.includes(REFRESH_PATH);

    if (!shouldRetry) {
      return Promise.reject(error);
    }

    original._retried = true;

    try {
      const access = await refreshAccessToken();
      original.headers.Authorization = `Bearer ${access}`;
      return api(original);
    } catch {
      // 更新できない場合は、保持しているトークンを破棄する。
      // 画面側はリクエストの失敗を受けてログアウトに進む。
      accessToken = null;
      return Promise.reject(error);
    }
  }
);

// username は「ログイン中」の目印も兼ねる。先に消しておくことで、通信に失敗して
// Cookie が残った場合でも、再読み込みでログイン状態に戻らない。
export function logout() {
  accessToken = null;
  localStorage.removeItem("username");
  localStorage.removeItem("is_staff");
  return axios.post("/api/token/logout/").catch(() => {});
}

export default api;
