import { useState, useEffect } from "react";
import Login from "./Login";
import TaskList from "./TaskList";
import ResetPassword from "./ResetPassword";
import { logout, refreshAccessToken } from "./api";

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  // 前回ログインしていた場合は、Cookie でログイン状態を復元し終えるまで待つ
  const [restoring, setRestoring] = useState(() => !!localStorage.getItem("username"));
  const [resetParams, setResetParams] = useState(null);

  useEffect(() => {
    if (localStorage.getItem("username")) {
      refreshAccessToken()
        .then(() => setIsLoggedIn(true))
        .catch(() => {})
        .finally(() => setRestoring(false));
    }

    const params = new URLSearchParams(window.location.search);
    const uid = params.get("reset_uid");
    const resetToken = params.get("reset_token");
    if (uid && resetToken) {
      setResetParams({ uid, token: resetToken });
    }
  }, []);

  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    logout();
    setIsLoggedIn(false);
  };

  const handleResetDone = () => {
    setResetParams(null);
    window.history.replaceState({}, "", window.location.pathname);
  };

  if (resetParams) {
    return <ResetPassword uid={resetParams.uid} token={resetParams.token} onDone={handleResetDone} />;
  }

  if (restoring) {
    return null;
  }

  return (
    <div>
      {isLoggedIn ? (
        <TaskList onLogout={handleLogout} />
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </div>
  );
}

export default App;

