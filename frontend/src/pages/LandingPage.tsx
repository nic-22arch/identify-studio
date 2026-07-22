import { useNavigate } from "react-router-dom";


function LandingPage() {

  const navigate = useNavigate();


  return (
    <div>

      <h1>
        IDENTIFYHub
      </h1>


      <p>
        Academic tracking and personalized learning insights for students.
      </p>


      <button onClick={() => navigate("/login")}>
        Get Started
      </button>

    </div>
  );
}


export default LandingPage;