interface ToggleProps {
  enabled: boolean;
  onChange: (enabled: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export function Toggle({ enabled, onChange, label, disabled }: ToggleProps) {
  return (
    <div className="flex items-center justify-between">
      {label && (
        <span className={`text-sm text-slate-300 ${disabled ? 'opacity-40' : ''}`}>
          {label}
        </span>
      )}
      <button
        role="switch"
        aria-checked={enabled}
        onClick={() => !disabled && onChange(!enabled)}
        className={`toggle-switch ${enabled ? 'active' : ''} ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
        disabled={disabled}
      />
    </div>
  );
}
