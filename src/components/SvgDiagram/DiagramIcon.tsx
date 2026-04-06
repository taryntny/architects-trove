import { useState } from "react";

type Props = {
  src: string;
  /** First letter shown in fallback box. */
  label: string;
  className?: string;
};

/**
 * Diagram node icon with graceful onError fallback.
 * Shows a coloured initial badge when the icon URL fails to load.
 */
export function DiagramIcon({ src, label, className = "" }: Props) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className={`flex items-center justify-center text-[9px] font-bold text-slate-500 leading-none select-none ${className}`}
        title={label}
      >
        {label.charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      draggable={false}
      loading="lazy"
      decoding="async"
      title={label}
      onError={() => setFailed(true)}
      className={`max-h-full max-w-full object-contain ${className}`}
    />
  );
}
