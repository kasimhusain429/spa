import Preloader from "@/components/Preloader";
import Header from "@/components/Header";
import Overlays from "@/components/Overlays";
import Backdrop from "@/components/Backdrop";
import Footer from "@/components/Footer";
import Intro from "@/components/sections/Intro";
import Treatments from "@/components/sections/Treatments";
import Visit from "@/components/sections/Visit";
import Care from "@/components/sections/Care";
import Questions from "@/components/sections/Questions";
import Membership from "@/components/sections/Membership";
import Spaces from "@/components/sections/Spaces";

export default function Home() {
  return (
    <>
      <Preloader />
      <Header />
      <main id="main">
        <Intro />
        <Treatments />
        <Visit />
        <Care />
        <Questions />
        <Membership />
        <Spaces />
      </main>
      <Footer />
      <Overlays />
      <Backdrop />
    </>
  );
}
