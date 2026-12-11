import Link from "next/link";

export type SegmentedLinkOption = {
  label: string;
  href: string;
  active: boolean;
};

export default function SegmentedLinks({
  label,
  options,
}: {
  label: string;
  options: SegmentedLinkOption[];
}) {
  return (
    <nav className="ui-segmented" aria-label={label}>
      {options.map((option) => (
        <Link
          key={option.href}
          href={option.href}
          className="ui-segmented__option"
          aria-current={option.active ? "page" : undefined}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}