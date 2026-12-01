import Image from "next/image";
import Link from "next/link";
import { brand } from "@/content/spa";
import s from "./Footer.module.css";

const explore = [
  { href: "/#treatments", label: "Treatments" },
  { href: "/#visit", label: "Your visit" },
  { href: "/#membership", label: "Membership" },
  { href: "/#branches", label: "Branches" },
];
const act = [
  { href: "/book", label: "Book now" },
  { href: "/#questions", label: "Questions" },
  { href: `mailto:${brand.email}`, label: "Email us" },
];

export default function Footer() {
  return (
    <footer className={s.footer} data-bg="#f1efe4" data-theme="light">
      <div className={s.top}>
        <div className={s.brand}>
          <Link href="/" aria-label="Green Day Spa, home" className={s.logo}>
            <Image src="/media/logo.png" alt="" width={146} height={90} />
          </Link>
          <div className={s.details}>
            <p className="ui">Chennai and Puducherry</p>
            <p className="ui">{brand.hours}</p>
            <a href={`mailto:${brand.email}`} className="ui u-link">
              {brand.email}
            </a>
          </div>
        </div>
        <nav className={s.cols} aria-label="Footer">
          <ul>
            {explore.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="ui u-link">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <ul>
            {act.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="ui u-link">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className={s.bottom}>
        <p className="ui-sm">© {new Date().getFullYear()} Green Day Spa. All rights reserved.</p>
        <p className="ui-sm">{brand.mission}</p>
      </div>
    </footer>
  );
}
