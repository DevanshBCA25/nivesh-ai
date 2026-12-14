import Link from "next/link";
import AuthButton from "./AuthButton";
import WarmUp from "./WarmUp";

const links = [
  { href: "/markets", label: "Markets" },
  { href: "/stocks", label: "Stocks" },
  { href: "/mf", label: "Funds" },
  { href: "/sip", label: "SIP" },
  { href: "/screener", label: "Screener" },
  { href: "/compare", label: "Compare" },
  { href: "/watchlists", label: "Watchlists" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/news", label: "News" },
  { href: "/quiz", label: "Risk Profile" },
];

export default function Nav() {
  return (
    <>
    <WarmUp />
    <header className="sticky top-0 z-30 border-b border-line bg-ink/80 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap">
          <span className="grid h-8 w-8 place-items-center rounded-lg border border-gold/50 bg-gradient-to-br from-gold-light/20 to-gold-dark/10 font-display text-base text-gold-light">N</span>
          <span className="font-display text-xl text-cream">Nivesh <span className="gold-text">AI</span></span>
        </Link>
        <div className="-mx-4 flex items-center gap-4 overflow-x-auto lg:gap-5 whitespace-nowrap px-4 text-sm text-muted sm:mx-0 sm:px-0">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="transition hover:text-gold-light">{l.label}</Link>
          ))}
          <AuthButton />
        </div>
      </nav>
    </header>
    </>
  );
}
