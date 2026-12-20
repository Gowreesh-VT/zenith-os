import Loader from "@/components/Loader";
import Chrome from "@/components/Chrome";
import Intro from "@/components/Intro";
import Compare from "@/components/Compare";
import Depth from "@/components/Depth";
import Features from "@/components/Features";
import LockZoom from "@/components/LockZoom";
import Results from "@/components/Results";
import Setup from "@/components/Setup";
import Ending from "@/components/Ending";

export default function Home() {
  return (
    <>
      <Loader />
      <Chrome />
      <main id="top">
        <Intro />
        <Compare />
        <Depth />
        <Features />
        <LockZoom />
        <Results />
        <Setup />
        <Ending />
      </main>
    </>
  );
}
