import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import api, { getAccessToken, logout, setAccessToken } from "./api";

// api インスタンス宛の通信と、更新要求に使う axios 本体の通信を、それぞれ差し替える
let apiMock;
let axiosMock;

beforeEach(() => {
  apiMock = new MockAdapter(api);
  axiosMock = new MockAdapter(axios);
  localStorage.clear();
  setAccessToken("expired-access");
});

afterEach(() => {
  apiMock.restore();
  axiosMock.restore();
});

test("401 を受けたらトークンを更新し、元のリクエストを再送する", async () => {
  apiMock
    .onGet("tasks/")
    .replyOnce(401)
    .onGet("tasks/")
    .replyOnce(200, [{ id: 1, title: "タスク" }]);

  axiosMock.onPost("/api/token/refresh/").reply(200, { access: "new-access" });

  const res = await api.get("tasks/");

  expect(res.status).toBe(200);
  expect(getAccessToken()).toBe("new-access");
  // JavaScript から読める場所にトークンを残さない
  expect(localStorage).toHaveLength(0);
  // 再送時は新しいトークンが使われている
  expect(apiMock.history.get[1].headers.Authorization).toBe("Bearer new-access");
});

test("同時に複数のリクエストが 401 になっても、更新は1回だけ走る", async () => {
  apiMock.onGet("tasks/").replyOnce(401).onGet("tasks/").reply(200, []);
  apiMock.onGet("me/").replyOnce(401).onGet("me/").reply(200, {});

  axiosMock.onPost("/api/token/refresh/").reply(200, { access: "new-access" });

  await Promise.all([api.get("tasks/"), api.get("me/")]);

  expect(axiosMock.history.post).toHaveLength(1);
});

test("更新に失敗したらトークンを破棄し、呼び出し元にエラーを返す", async () => {
  apiMock.onGet("tasks/").reply(401);
  axiosMock.onPost("/api/token/refresh/").reply(401);

  await expect(api.get("tasks/")).rejects.toThrow();

  expect(getAccessToken()).toBeNull();
});

test("ログインの失敗（トークンなしの 401）では更新を試みない", async () => {
  setAccessToken(null);
  apiMock.onPost("token/").reply(401);

  await expect(api.post("token/", {})).rejects.toThrow();

  expect(axiosMock.history.post).toHaveLength(0);
});

test("ログアウトの通信に失敗しても、ログイン中の目印は残らない", async () => {
  localStorage.setItem("username", "demo");
  axiosMock.onPost("/api/token/logout/").networkError();

  await logout();

  expect(getAccessToken()).toBeNull();
  expect(localStorage.getItem("username")).toBeNull();
});

test("401 以外のエラーでは更新を試みない", async () => {
  apiMock.onGet("tasks/").reply(500);

  await expect(api.get("tasks/")).rejects.toThrow();

  expect(axiosMock.history.post).toHaveLength(0);
  // 通信障害やサーバー側の問題で、保持しているトークンを捨てない
  expect(getAccessToken()).toBe("expired-access");
});
