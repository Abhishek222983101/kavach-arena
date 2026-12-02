import Link from "next/link";

export default function Home() {
  return (
    <section className="mx-auto max-w-5xl px-6 py-32">
      <h1 className="font-display text-[56px] leading-[1] md:text-[72px]">A treasury anyone can try to rob.</h1>
      <p className="mt-6 max-w-[56ch] text-[17px] leading-7 text-muted-foreground">
        Kavach runs an AI agent&apos;s money behind limits the AI can&apos;t change. Its keys are public. Every attempt is a real QoreChain transaction, and every one is refused.
      </p>
      <Link href="/arena" className="mt-10 inline-flex h-12 items-center rounded-[10px] bg-primary px-6 text-primary-foreground">Rob it</Link>
    </section>
  );
}
