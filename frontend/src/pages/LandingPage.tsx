import { useNavigate } from "react-router-dom";
import Logo from "../components/Logo";


function LandingPage(){

  const navigate = useNavigate();


  return (

    <main className="landing">


      <div className="hero">


        <Logo />


        <p>
          Track your academic journey.
          <br />
          Discover your strengths.
          <br />
          Build your future.
        </p>


        <button
          className="primary-button"
          onClick={() => navigate("/login")}
        >
          Get Started
        </button>


      </div>


    </main>

  );

}


export default LandingPage;