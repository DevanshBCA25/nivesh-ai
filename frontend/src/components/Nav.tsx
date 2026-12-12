import Link from "next/link";
import AuthButton from "./AuthButton";

const links = [
  { href: "/quiz", label: "Risk Quiz" },
  { href: "/mf", label: "Mutual Funds" },
  { href: "/stocks", label: "Stocks" },
  { href: "/compare", label: "Compare" },
  { href: "/sip", label: "SIP Calculator" },
];

export default function Nav() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
        <Link href="/" className="text-lg font-bold text-emerald-700">Nivesh AI</Link>
        <div className="flex flex-wrap items-center gap-4 text-sm font-medium text-slate-700">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-emerald-700">{l.label}</Link>
          ))}
          <AuthButton />
        </div>
      </nav>
    </header>
  );
}
