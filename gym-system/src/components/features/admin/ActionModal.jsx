import React, { useId } from "react";
import { X } from "lucide-react";

const TITLES = {
  addMember: "Register New Member",
  invoice: "Generate Invoice",
  reportIssue: "Report Equipment Issue",
};

const FIELD =
  "w-full rounded-xl border border-white/10 bg-[#111310] px-4 py-3 text-sm text-white outline-none transition-colors focus:border-[#D5F34B]";
const LABEL = "block text-xs font-semibold text-[#a9afa2]";

const ActionModal = ({ type, onClose, onSubmit }) => {
  const titleId = useId();
  if (!type) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-[#1a1d18] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 p-6">
          <h3 id={titleId} className="text-xl font-semibold tracking-tight text-white">
            {TITLES[type]}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full bg-white/5 p-2 text-[#a9afa2] transition-colors hover:bg-white/10 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 p-6">
          {type === "addMember" && (
            <>
              <InputGroup label="Full Name" name="name" placeholder="John Doe" />
              <InputGroup label="Email" name="email" type="email" placeholder="john@example.com" />
              <SelectGroup label="Plan" name="plan" options={["Gold Plan", "Silver Plan", "Platinum Plan"]} />
            </>
          )}

          {type === "invoice" && (
            <>
              <SelectGroup label="Select Member" name="member" options={["Kartik Agarwal", "John Doe", "Sarah Connor"]} />
              <InputGroup label="Amount (₹)" name="amount" type="number" placeholder="4999" />
              <InputGroup label="Due Date" name="dueDate" type="date" />
            </>
          )}

          {type === "reportIssue" && (
            <>
              <SelectGroup label="Equipment" name="equipment" options={["Treadmill", "Cable Machine", "Other"]} />
              <SelectGroup label="Priority" name="priority" options={["High", "Medium", "Low"]} />
              <label className="block space-y-2">
                <span className={LABEL}>Description</span>
                <textarea name="description" rows="3" className={`${FIELD} resize-none`} />
              </label>
            </>
          )}

          <button
            type="submit"
            className="mt-4 w-full rounded-full bg-[#D5F34B] py-3.5 text-sm font-bold text-black transition hover:bg-[#C6E63B] active:scale-[0.98]"
          >
            Confirm Action
          </button>
        </form>
      </div>
    </div>
  );
};

const InputGroup = ({ label, name, type = "text", placeholder }) => (
  <label className="block space-y-2">
    <span className={LABEL}>{label}</span>
    <input name={name} type={type} placeholder={placeholder} required className={`${FIELD} [color-scheme:dark]`} />
  </label>
);

const SelectGroup = ({ label, name, options }) => (
  <label className="block space-y-2">
    <span className={LABEL}>{label}</span>
    <select name={name} className={FIELD}>
      {options.map((opt) => (
        <option key={opt}>{opt}</option>
      ))}
    </select>
  </label>
);

export default ActionModal;