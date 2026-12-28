import { HomeExplorer } from "@/features/tools/components/home-explorer";

export default function Home() {
  return (
    <HomeExplorer
      hero={
        <>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Developer tools that run in your browser
          </h1>
          <p className="text-lg text-muted-foreground">
            Format, validate, convert and inspect JSON, encodings, tokens, timestamps and more. Free
            tools process your data locally.
          </p>
        </>
      }
    />
  );
}
