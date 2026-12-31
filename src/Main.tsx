import "./App.css";

import { css } from "../styled-system/css";
import { Footer } from "./components/Footer";
import { HowItWorks } from "./components/layout/HowItWorks";
import { Masthead } from "./components/layout/Masthead";
import { RestoredNotice } from "./components/RestoredNotice";
import { StandingsController } from "./components/StandingsController";
import { WhatsNew } from "./components/WhatsNew";

const contentContainer = css({
  display: "grid",
  gap: "1.5rem",
  gridTemplateColumns: "repeat(auto-fit, minmax(20rem, 1fr))",
  alignItems: "start",
  maxWidth: "70rem",
  margin: "0 auto",
  padding: "1.5rem 1rem 0",
});

function Main() {
  return (
    <>
      <Masthead />
      <RestoredNotice />
      <main className={contentContainer}>
        <StandingsController />
      </main>
      <HowItWorks />
      <WhatsNew />
      <Footer />
    </>
  );
}

export default Main;
