import { Treasury } from "@/components/kavach/Treasury";
export const metadata = { title: "Treasury | Kavach" };
export default function Page() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-12 md:px-8 md:py-16">
      <Treasury />
    </div>
  );
}
