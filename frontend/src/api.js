import axios from "axios";

const api = axios.create({
  baseURL: "/api/",
});

const REFRESH_PATH = "token/refresh/";

// 毎リクエストで JWT を付与
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function clearSession() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
}

// 進行中の更新を1つだけ保持する。
// 複数のリクエストが同時に 401 になっても、更新は1回で済ませ、
// 2本目以降は進行中の更新の結果を待つ。
let refreshing = null;

function refreshAccessToken() {
  if (refreshing) {
    return refreshing;
  }

  const refresh = localStorage.getItem("refreshToken");
  if (!refresh) {
    return Promise.reject(new Error("リフレッシュトークンがありません"));
  }

  // api ではなく axios を直接使う。api を通すと、この呼び出し自体が
  // 下のレスポンス処理を通り、失敗したときに更新を繰り返すことになる。
  refreshing = axios
    .post(`/api/${REFRESH_PATH}`, { refresh })
    .then((res) => {
      localStorage.setItem("accessToken", res.data.access);
      return res.data.access;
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
      // 更新できない場合は、保存しているトークンを破棄する。
      // 画面側はリクエストの失敗を受けてログアウトに進む。
      clearSession();
      return Promise.reject(error);
    }
  }
);

export default api;
