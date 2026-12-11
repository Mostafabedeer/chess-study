import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";

type FieldControl = "input" | "textarea" | "select";

export default function Field({
  id,
  label,
  as = "input",
  helpText,
  error,
  className = "",
  children,
  inputProps,
  textareaProps,
  selectProps,
}: {
  id?: string;
  label: string;
  as?: FieldControl;
  helpText?: string;
  error?: string;
  className?: string;
  children?: ReactNode;
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
  textareaProps?: TextareaHTMLAttributes<HTMLTextAreaElement>;
  selectProps?: SelectHTMLAttributes<HTMLSelectElement>;
}) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const helpId = helpText ? `${controlId}-help` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(" ") || undefined;
  const controlClass = "ui-field__control";

  return (
    <div className={`ui-field ${className}`.trim()}>
      <label className="ui-field__label" htmlFor={controlId}>
        {label}
      </label>
      {as === "textarea" ? (
        <textarea
          {...textareaProps}
          id={controlId}
          className={`${controlClass} ${textareaProps?.className ?? ""}`.trim()}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        >
          {children}
        </textarea>
      ) : as === "select" ? (
        <select
          {...selectProps}
          id={controlId}
          className={`${controlClass} ${selectProps?.className ?? ""}`.trim()}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        >
          {children}
        </select>
      ) : (
        <input
          {...inputProps}
          id={controlId}
          className={`${controlClass} ${inputProps?.className ?? ""}`.trim()}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
      )}
      {helpText && (
        <span id={helpId} className="ui-field__help">
          {helpText}
        </span>
      )}
      {error && (
        <span id={errorId} className="ui-field__error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}