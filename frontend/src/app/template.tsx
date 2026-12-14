/** Re-mounts on every page change, which replays the fade-and-rise page transition. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
