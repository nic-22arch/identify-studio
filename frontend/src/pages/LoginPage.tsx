import { useNavigate } from "react-router-dom";

function LoginPage() {
  const navigate = useNavigate();

  function handleLogin() {
    navigate("/dashboard");
  }

  return (
    <div>
      <h1>Login</h1>

      <input
        type="email"
        placeholder="Email"
      />

      <br />

      <input
        type="password"
        placeholder="Password"
      />

      <br />

      <button onClick={handleLogin}>
        Login
      </button>
    </div>
  );
}

export default LoginPage;