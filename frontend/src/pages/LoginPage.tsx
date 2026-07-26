import { useNavigate } from "react-router-dom";
import Logo from "../components/Logo";


function LoginPage(){

  const navigate = useNavigate();


  return (

    <main className="page">


      <div className="card login-card">


        <Logo />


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



        <div className="login-options">

          <label>

            <input
              type="checkbox"
            />

            Remember me

          </label>


          <span>
            Forgot password?
          </span>

        </div>





        <button
          className="primary-button"
          onClick={() => navigate("/dashboard")}
        >
          Login
        </button>




        <p className="signup-text">

          Don't have an account?

          <span>
            Sign up
          </span>

        </p>


      </div>


    </main>

  );

}


export default LoginPage;