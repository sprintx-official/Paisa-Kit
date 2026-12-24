import { HomeLayout } from "fumadocs-ui/layouts/home";
import { Footer } from "@/components/footer";
import { Hero } from "@/components/home/hero";
import { Closing, Features, Flow, Frameworks, Providers } from "@/components/home/sections";
import { baseOptions } from "@/lib/layout.shared";

export default function Home() {
  return (
    <HomeLayout {...baseOptions()}>
      <main className="mx-auto w-full max-w-7xl border-x">
        <Hero />
        <Frameworks />
        <Flow />
        <Features />
        <Providers />
        <Closing />
      </main>
      <Footer />
    </HomeLayout>
  );
}
