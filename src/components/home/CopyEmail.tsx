"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "../icons";
import styles from "./Contact.module.css";

export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked: the mailto link still works */
    }
  };

  return (
    <div className={styles.emailRow}>
      <a className={styles.email} href={`mailto:${email}`}>
        {email}
      </a>
      <button
        type="button"
        className={`btn btnGhost ${styles.copy}`}
        onClick={copy}
        data-copied={copied ? "" : undefined}
      >
        <span className={styles.copyLabel} aria-hidden={copied}>
          <CopyIcon /> Copy
        </span>
        <span className={styles.copiedLabel} aria-hidden={!copied}>
          <CheckIcon /> Copied
        </span>
        <span className="visually-hidden">{copied ? "" : " email address"}</span>
      </button>
      <span className="visually-hidden" role="status" aria-live="polite">
        {copied ? "Email address copied" : ""}
      </span>
    </div>
  );
}
