import Link from 'next/link';

export default function Brand({ href = '/', label = 'PFH home' }) {
  return (
    <Link className="brand" href={href} aria-label={label}>
      <span className="brand-mark">PFH<span className="brand-streak"></span></span>
      <span className="brand-sub">PETROL<br />FUKNA HAI</span>
    </Link>
  );
}
