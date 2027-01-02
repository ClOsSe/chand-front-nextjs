type Props = {
  className?: string;
};

export function CandlesIcon({ className }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      strokeWidth={2}
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <g className="fill-green-500 stroke-green-500">
        <path d="M7 3v16" />
        <rect x="4.5" y="6" width="5" height="9" />
      </g>
      <g className="fill-red-500 stroke-red-500">
        <path d="M17 5v16" />
        <rect x="14.5" y="9" width="5" height="9" />
      </g>
    </svg>
  );
}
