import { Suspense } from "react";
import { Arena } from "@/components/kavach/Arena";

export const metadata = { title: "Arena: rob the treasury | Kavach" };
export default function Page() {
  return (
    <section className="mx-auto w-full max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
      <Suspense fallback={<div className="h-[600px]" />}><Arena /></Suspense>
    </section>
  );
}
