import { cn } from "@/lib/utils";

type Props<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: Props<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex rounded-lg bg-(--nav-bg) p-0.5 text-xs text-(--tab-inactive-fg)"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "h-8 flex-1 rounded-md px-3 whitespace-nowrap",
            option.value === value &&
              "bg-(--tab-active-bg) font-medium text-(--tab-active-fg) shadow-sm",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
