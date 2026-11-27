import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Welcome WingSpot Agents | RateWings" };

export default function WingSpotWelcomePage() {
  return (
    <article className="mx-auto mt-4 max-w-2xl border-l-8 border-orange-500 bg-[#1a1614] px-6 py-9 text-[#f4ede2] sm:mt-10 sm:px-12 sm:py-14">
      <h1 className="font-display text-4xl uppercase leading-none tracking-tight sm:text-6xl">
        Welcome <span className="text-orange-500">WingSpot</span> Agents
      </h1>
      <div className="mt-5 max-w-prose space-y-4 leading-relaxed text-[#d5c7bc]">
        <p>
          I keep seeing a flood of Wingstop listings and reviews on RateWings. If you&apos;re behind them, I&apos;d really like to hear from you. Why are you sending them? What are you hoping to achieve? If there&apos;s something you want me to know or change about the site, please tell me directly.
        </p>
        <p>
          Wingstop listings and reviews are hidden by default. Turn off Hide Wingstop on the home page to see them again in your browser.
        </p>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-6">
        <a href="https://www.linkedin.com/in/msheppard/" className="inline-flex min-h-11 items-center border-b border-orange-500 font-display text-sm uppercase tracking-wider text-orange-400 hover:text-orange-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-400">
          Message me on LinkedIn
        </a>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-sm text-sm text-[#d5c7bc] underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-orange-400">
          Back to RateWings
        </Link>
      </div>
    </article>
  );
}
