import Link from "next/link";

const cards = [
  { href: "/quiz", title: "Apna risk profile jaano", body: "7 sawaal, 2 minute. Pata chalega aap kitna risk comfortably le sakte ho." },
  { href: "/mf", title: "Mutual fund check karo", body: "Return, risk level, sabse buri giravat aur Sharpe ratio, simple Hinglish explanation ke saath." },
  { href: "/sip", title: "SIP goal calculator", body: "Pichhle data ke hisaab se best, average aur worst range dekho. Promise nahi, sirf range." },
];

export default function Home() {
  return (
    <div>
      <section className="py-8">
        <h1 className="text-3xl font-bold sm:text-4xl">Nivesh ko samjho, aasaan bhasha mein</h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Mutual funds aur SIP ka data-based analysis. Hum &quot;ye kharido&quot; nahi bolte. Hum numbers ka matlab samjhaate hain
          taaki faisla aap khud soch-samajh kar le sako.
        </p>
      </section>
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-emerald-500">
            <h2 className="font-semibold text-emerald-700">{c.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{c.body}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
