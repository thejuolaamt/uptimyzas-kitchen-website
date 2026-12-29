import Link from "next/link";

export default function HowItWorks() {
  const steps = [
    { title: "Pick your food", text: "Choose from the menu and add it to your cart." },
    { title: "Pay online", text: "Pay safely with Paystack, then track your order." },
    { title: "Collect and eat", text: "Pick up your food at the kitchen." },
  ];

  return (
    <section className="bg-[#F9F9F9] py-14 md:py-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <h2 className="text-3xl font-bold tracking-tight text-[#2C2C2C] md:text-4xl">How to order</h2>

        <ol className="mt-8 grid gap-6 md:grid-cols-3 md:gap-8">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md bg-[#8B0000] font-bold text-white">
                {i + 1}
              </span>
              <div>
                <h3 className="text-lg font-bold text-[#2C2C2C]">{step.title}</h3>
                <p className="mt-1 text-[#666666]">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link href="/menu" className="rounded-md bg-[#8B0000] px-8 py-4 text-center font-medium text-white hover:bg-[#6B0000]">
            Start your order
          </Link>
          <p className="text-[#666666]">Prefer to walk in? We are open every day, 6am to 10pm.</p>
        </div>
      </div>
    </section>
  );
}