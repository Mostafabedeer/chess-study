import type { InputHTMLAttributes, ReactNode } from "react";

export default function Switch({
  label,
  className = "",
  id,
  ...inputProps
}: Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
}) {
  return (
    <label className={`ui-switch ${className}`.trim()}>
      <input {...inputProps} id={id} type="checkbox" role="switch" />
      <span className="ui-switch__label">{label}</span>
    </label>
  );
}