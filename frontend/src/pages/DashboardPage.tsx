function DashboardPage(){

  return (

    <main className="dashboard-page">


      <div className="dashboard">


        <header className="dashboard-header">

          <div>

            <h1>
              Good Morning, Student 👋
            </h1>

            <p>
              Here is your academic progress overview.
            </p>

          </div>


          <div className="profile-circle">
            S
          </div>


        </header>




        <section className="stats">


          <div className="stat-card">

            <h3>
              GPA
            </h3>

            <strong>
              3.42
            </strong>

            <p>
              Current semester
            </p>

          </div>




          <div className="stat-card">

            <h3>
              Progress
            </h3>

            <strong>
              78%
            </strong>

            <p>
              Degree completion
            </p>

          </div>




          <div className="stat-card">

            <h3>
              Assessments
            </h3>

            <strong>
              12
            </strong>

            <p>
              Completed
            </p>

          </div>


        </section>





        <section className="dashboard-card">


          <h2>
            Recent Assessments
          </h2>


          <div className="assessment">

            <span>
              Data Structures
            </span>

            <b>
              85%
            </b>

          </div>



          <div className="assessment">

            <span>
              Software Engineering
            </span>

            <b>
              92%
            </b>

          </div>



          <div className="assessment">

            <span>
              Database Systems
            </span>

            <b>
              88%
            </b>

          </div>


        </section>






        <section className="dashboard-card">


          <h2>
            Personalized Recommendations
          </h2>


          <ul>

            <li>
              Practice more algorithm problems
            </li>

            <li>
              Explore backend development
            </li>

            <li>
              Improve database design skills
            </li>

          </ul>


        </section>


      </div>


    </main>

  );

}


export default DashboardPage;