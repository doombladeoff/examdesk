"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/actions/button";
import { useI18n } from "@/i18n/client";

/** Значок «скопировать»: после нажатия ненадолго становится галочкой, размер не меняется. */
export function CopyButton({ value, label }: { value: string; /** Что копируется, для подсказки. */ label: string }) {
    const { t } = useI18n();
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 1500);
        return () => clearTimeout(timer);
    }, [copied]);

    return (
        <>
            <Button
                variant="ghost"
                size="sm"
                isIconOnly
                aria-label={label}
                title={label}
                onClick={async () => {
                    try {
                        await navigator.clipboard.writeText(value);
                        setCopied(true);
                    }
                    catch { /* Браузер не дал доступ к буферу: текст можно выделить */ }
                }}
            >
                {copied ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
            </Button>
            <span className="sr-only" role="status">{copied && t("common.copied")}</span>
        </>
    );
}
