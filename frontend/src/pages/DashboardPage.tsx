import { useState } from "react";
import Logo from "../components/Logo";


function DashboardPage(){

  const [activeTab, setActiveTab] = useState("Home");


  return (

    <main className="dashboard-page">


      <div className="dashboard">


        <header className="dashboard-header">


          <div>

            <Logo />

            <p>
              Your personalized academic companion
            </p>

          </div>




          <div className="profile-area">


            <div className="profile-circle">
              S
            </div>


            <div className="profile-info">

              <strong>
                Student User
              </strong>


              <span>
                Computer Science
              </span>

            </div>


          </div>


        </header>






        <nav className="dashboard-nav">


          <button
            className={activeTab === "Home" ? "active" : ""}
            onClick={() => setActiveTab("Home")}
          >
            Home
          </button>



          <button
            className={activeTab === "Analysis" ? "active" : ""}
            onClick={() => setActiveTab("Analysis")}
          >
            Analysis
          </button>



          <button
            className={activeTab === "Profile" ? "active" : ""}
            onClick={() => setActiveTab("Profile")}
          >
            Profile
          </button>


        </nav>







        {activeTab === "Home" && (

        <section>


          <div className="stats">


            <div className="stat-card">

              <div className="card-title">
                📊 GPA
              </div>


              <strong>
                3.42
              </strong>


              <p>
                Current semester
              </p>

            </div>





            <div className="stat-card">

              <div className="card-title">
                📈 Progress
              </div>


              <strong>
                78%
              </strong>


              <div className="progress-bar">

                <div className="progress-fill"></div>

              </div>


              <p>
                Degree completion
              </p>

            </div>





            <div className="stat-card">

              <div className="card-title">
                📝 Assessments
              </div>


              <strong>
                12
              </strong>


              <p>
                Completed
              </p>

            </div>


          </div>






          <div className="dashboard-card">


            <h2>
              Recent Activity
            </h2>



            <div className="activity-item">

              <span>
                Data Structures assessment
              </span>

              <b>
                85%
              </b>

            </div>




            <div className="activity-item">

              <span>
                Software Engineering project
              </span>

              <b>
                92%
              </b>

            </div>




            <div className="activity-item">

              <span>
                Database Systems quiz
              </span>

              <b>
                88%
              </b>

            </div>


          </div>






          <div className="dashboard-card">


            <h2>
              Personalized Recommendations
            </h2>



            <div className="recommendation">

              🚀 Practice more algorithm problems

            </div>



            <div className="recommendation">

              💻 Explore backend development

            </div>



            <div className="recommendation">

              🗄 Improve database design skills

            </div>


          </div>



        </section>

        )}









        {activeTab === "Analysis" && (

        <section>


          <div className="dashboard-card">


            <h2>
              Academic Performance Overview
            </h2>


            <p>
              Your performance is improving.
              Continue developing your technical skills.
            </p>





            <div className="skill">


              <div className="skill-header">

                <span>
                  Programming
                </span>

                <b>
                  85%
                </b>

              </div>


              <div className="progress-bar">

                <div
                  className="progress-fill"
                  style={{width:"85%"}}
                />

              </div>


            </div>





            <div className="skill">


              <div className="skill-header">

                <span>
                  Algorithms
                </span>

                <b>
                  70%
                </b>

              </div>


              <div className="progress-bar">

                <div
                  className="progress-fill"
                  style={{width:"70%"}}
                />

              </div>


            </div>





            <div className="skill">


              <div className="skill-header">

                <span>
                  Database Design
                </span>

                <b>
                  65%
                </b>

              </div>


              <div className="progress-bar">

                <div
                  className="progress-fill"
                  style={{width:"65%"}}
                />

              </div>


            </div>


          </div>






          <div className="dashboard-card">


            <h2>
              Strengths
            </h2>


            <div className="recommendation">
              ⭐ Problem Solving
            </div>


            <div className="recommendation">
              ⭐ Programming Fundamentals
            </div>


            <div className="recommendation">
              ⭐ Software Development
            </div>


          </div>






          <div className="dashboard-card">


            <h2>
              Areas To Improve
            </h2>


            <div className="recommendation">
              📌 Advanced Algorithms
            </div>


            <div className="recommendation">
              📌 Database Architecture
            </div>


            <div className="recommendation">
              📌 System Design
            </div>


          </div>






          <div className="dashboard-card">


            <h2>
              Recommended Career Path
            </h2>


            <div className="recommendation">
              💻 Software Engineer
            </div>


            <div className="recommendation">
              🚀 Backend Developer
            </div>


          </div>


        </section>

        )}








        {activeTab === "Profile" && (

        <section className="dashboard-card">


          <h2>
            Student Profile
          </h2>


          <p>
            <strong>
              Name:
            </strong>
            {" "}
            Student User
          </p>


          <p>
            <strong>
              Programme:
            </strong>
            {" "}
            Computer Science
          </p>


          <p>
            <strong>
              Career Goal:
            </strong>
            {" "}
            Software Engineering
          </p>


          <p>
            <strong>
              Learning Style:
            </strong>
            {" "}
            Technical & Project Based
          </p>


        </section>

        )}



      </div>


    </main>

  );

}


export default DashboardPage;