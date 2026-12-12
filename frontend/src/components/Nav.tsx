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
      <nav className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="whitespace-nowrap text-lg font-bold text-emerald-700">Nivesh AI</Link>
        <div className="-mx-4 flex items-center gap-4 overflow-x-auto whitespace-nowrap px-4 pb-1 text-sm font-medium text-slate-700 sm:mx-0 sm:overflow-visible sm:px-0 sm:pb-0">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-emerald-700">{l.label}</Link>
          ))}
          <AuthButton />
        </div>
      </nav>
    </header>
  );
}
