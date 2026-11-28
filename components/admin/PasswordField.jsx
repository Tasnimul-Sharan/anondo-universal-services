import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

export default function PasswordField({
  label = "Password",
  showStrength = false,
  hint,
  ...props
}) {
  const [visible, setVisible] = useState(false);
  const [length, setLength] = useState(0);

  return (
    <label className="block text-sm font-medium text-slate-700">
      <span>
        {label}
        {props.required && <span className="ml-0.5 text-red-600">*</span>}
      </span>
      <div className="relative mt-1.5">
        <input
          {...props}
          type={visible ? "text" : "password"}
          onChange={(event) => {
            setLength(event.target.value.length);
            props.onChange?.(event);
          }}
          className="block w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-sm text-slate-900 shadow-xs transition focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20 disabled:bg-slate-50"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
        >
          {visible ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
        </button>
      </div>
      {showStrength && length > 0 && (
        <div className="mt-1.5 flex items-center gap-2 text-xs">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full transition-all ${
                length < 12
                  ? "w-1/3 bg-amber-500"
                  : length < 16
                  ? "w-2/3 bg-emerald-500"
                  : "w-full bg-emerald-600"
              }`}
            />
          </div>
          <span className={length < 12 ? "text-amber-700" : "text-emerald-700"}>
            {length < 12 ? `${12 - length} more chars needed` : "Strong"}
          </span>
        </div>
      )}
      {hint && <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span>}
    </label>
  );
}
