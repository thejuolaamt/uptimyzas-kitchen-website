export default function Pillars() {
  const facts = [
    { title: "Ready fast", text: "Your food is ready before you settle in." },
    { title: "Fair prices", text: "Good food does not have to cost a lot." },
    { title: "Open every day", text: "Monday to Sunday, 6am to 10pm." },
  ];

  return (
    <section aria-label="Why eat with us" className="border-b border-gray-200 bg-white">
      <ul className="mx-auto grid max-w-6xl px-5 sm:px-6 md:grid-cols-3 md:gap-8">
        {facts.map((f) => (
          <li key={f.title} className="border-t border-gray-200 py-6 first:border-t-0 md:border-t-0 md:py-10">
            <h2 className="border-l-4 border-[#8B0000] pl-3 text-xl font-bold text-[#2C2C2C]">{f.title}</h2>
            <p className="mt-2 pl-4 text-[#666666]">{f.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}