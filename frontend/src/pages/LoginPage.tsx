import { useNavigate } from "react-router-dom";


function LoginPage(){

  const navigate = useNavigate();


  return (

    <main className="page">

      <div className="card login-card">


        <h1>
          Welcome Back
        </h1>


        <p className="subtitle">
          Login to continue your academic journey
        </p>


        <input
          type="email"
          placeholder="Student Email"
        />


        <input
          type="password"
          placeholder="Password"
        />


        <button
          className="primary-button"
          onClick={() => navigate("/dashboard")}
        >
          Login
        </button>


        <p className="small-text">
          Forgot password?
        </p>


      </div>


    </main>

  );

}


export default LoginPage;