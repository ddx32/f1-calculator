import "./App.css";

import { Footer } from "./components/layout/Footer";
import { HowItWorks } from "./components/layout/HowItWorks";
import { Masthead } from "./components/layout/Masthead";
import { pageGrid } from "./components/layout/pageGrid";
import { WhatsNew } from "./components/layout/WhatsNew";
import { RestoredNotice } from "./features/simulator/RestoredNotice";
import { StandingsController } from "./features/simulator/StandingsController";

function Main() {
  return (
    <>
      <Masthead />
      <RestoredNotice />
      <main className={pageGrid}>
        <StandingsController />
      </main>
      <HowItWorks />
      <WhatsNew />
      <Footer />
    </>
  );
}

export default Main;
