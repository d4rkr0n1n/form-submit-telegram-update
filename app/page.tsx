import { YapForm } from "./yap-form";

const chat = [
  { from: "you", text: "so what does it do" },
  { from: "yap", text: "someone fills in your form. i text you on Telegram. the end" },
  { from: "you", text: "no dashboard??" },
  { from: "yap", text: "you were never going to check the dashboard" },
  { from: "you", text: "ok rude. but true" },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="flex items-center justify-between py-6">
        <span className="font-display text-2xl">yapform</span>
        <a href="#how" className="py-2 font-medium underline underline-offset-4">
          how it works
        </a>
      </header>

      <main>
        <section className="pt-10 pb-14 sm:pt-16">
          <h1 className="font-display text-[clamp(3.25rem,12.5vw,9.5rem)] leading-[0.88] tracking-tight text-balance">
            forms that text you
          </h1>
          <div className="mt-8 flex flex-col items-start sm:mt-14 gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-md text-xl leading-snug text-pretty">
              Someone hits submit, your Telegram goes off. No inbox, no
              refreshing, no &ldquo;sorry just saw this&rdquo;.
            </p>
            <a
              href="#try"
              className="rounded-full bg-cobalt px-8 py-4 text-lg font-bold text-blush transition-transform hover:-rotate-2 active:scale-95"
            >
              try it rn
            </a>
          </div>
        </section>

        <YapForm />

        <section
          id="how"
          className="grid scroll-mt-6 gap-10 py-24 md:grid-cols-[2fr_3fr] md:py-32"
        >
          <h2 className="font-display text-5xl leading-none sm:text-6xl">
            ok but explain
          </h2>
          <ul className="flex flex-col gap-3 text-lg sm:text-xl">
            {chat.map(({ from, text }) => (
              <li
                key={text}
                className={`max-w-[85%] rounded-3xl px-5 py-3 ${
                  from === "you"
                    ? "self-end rounded-br-md bg-cobalt text-blush"
                    : "self-start rounded-bl-md bg-blush"
                }`}
              >
                <span className="sr-only">
                  {from === "you" ? "You: " : "Yapform: "}
                </span>
                {text}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="flex flex-wrap justify-between gap-3 border-t-2 border-cobalt py-8 font-medium">
        <span>yapform</span>
        <span>go touch grass, we&rsquo;ll text you</span>
      </footer>
    </div>
  );
}
