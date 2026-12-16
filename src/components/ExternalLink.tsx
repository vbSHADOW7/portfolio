import { ExternalIcon } from "./icons";

type Props = React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; icon?: boolean };

/** External link: new tab, rel safety, visible icon + visually-hidden hint. */
export function ExternalLink({ children, icon = true, ...rest }: Props) {
  return (
    <a target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
      {icon && <ExternalIcon className="extIcon" />}
      <span className="visually-hidden"> (opens in new tab)</span>
    </a>
  );
}
