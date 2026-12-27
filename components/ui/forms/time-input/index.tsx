"use client";

import { completeTime, typeTime } from "@/utils/date/time-input";

type Props = {
    label: string;
    /** HH:MM; пока вводят, может быть неполным. */
    value: string;
    placeholder: string;
    disabled?: boolean;
    invalid?: boolean;
    describedBy?: string;
    onChange: (value: string) => void;
};

/** Время в 24-часовом виде. Двоеточие ставится само, системный выбор времени не открывается. */
export function TimeInput({ label, value, placeholder, disabled, invalid, describedBy, onChange }: Props) {
    return (
        <input
            className="input"
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            aria-label={label}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            placeholder={placeholder}
            value={value}
            disabled={disabled}
            onChange={event => onChange(typeTime(event.target.value))}
            onBlur={() => {
                const complete = completeTime(value);
                if (complete !== value) onChange(complete);
            }}
        />
    );
}
