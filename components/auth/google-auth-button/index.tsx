"use client";

import { Button } from "@/components/ui/actions/button";
import { useEffect, useRef, useState } from "react";
import {
    GoogleAuthProvider,
    getRedirectResult,
    signInWithRedirect,
} from "firebase/auth";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { clientAuth } from "@/lib/firebase/firebase-client";
import { FormError } from "@/components/ui/forms/form-error";
import { useI18n } from "@/i18n/client";
import type { MessageKey, Params } from "@/i18n/types";
import { swap } from "@/utils/motion/motion";
import styles from "./google-auth-button.module.css";

type Status = "checking" | "idle" | "redirecting" | "finishing";

// Храним ключ, а не готовый текст: при смене языка сообщение переводится сразу
type ErrorState = { key: MessageKey; params?: Params } | null;

// Код ошибки от сервера или Firebase → ключ перевода
const SESSION_ERRORS: Record<string, MessageKey> = {
    forbidden: "auth.session.forbidden",
    recent_login_required: "auth.session.recentLoginRequired",
    invalid_token: "auth.session.invalidToken",
};

const FIREBASE_ERRORS: Record<string, MessageKey> = {
    "auth/unauthorized-domain": "auth.firebase.unauthorizedDomain",
    "auth/operation-not-allowed": "auth.firebase.operationNotAllowed",
    "auth/invalid-api-key": "auth.firebase.invalidApiKey",
    "auth/auth-domain-config-required": "auth.firebase.authDomainRequired",
    "auth/network-request-failed": "auth.firebase.network",
};

export function GoogleAuthButton({ next }: { next: string }) {
    const { t } = useI18n();
    const [status, setStatus] = useState<Status>("checking");
    const [error, setError] = useState<ErrorState>(null);
    const handled = useRef(false);

    // После возврата от Google завершаем вход: обмениваем результат на session cookie
    useEffect(() => {
        if (handled.current) return; // защита от двойного запуска в React StrictMode
        handled.current = true;

        (async () => {
            try {
                const result = await getRedirectResult(clientAuth);

                if (!result) {
                    setStatus("idle"); // обычный заход на страницу, редиректа не было
                    return;
                }

                setStatus("finishing");
                const idToken = await result.user.getIdToken();

                const response = await fetch("/api/auth/session", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ idToken }),
                });

                if (!response.ok) {
                    const data = await response.json().catch(() => ({}));
                    setError({ key: SESSION_ERRORS[data.error] ?? "auth.failed" });
                    setStatus("idle");
                    return;
                }

                // Полная навигация, чтобы запрос прошёл через proxy и SSR с новой cookie
                window.location.assign(next);
            }
            catch (e) {
                const code = (e as { code?: string }).code ?? "unknown";
                console.error("Firebase redirect error:", e);
                const key = FIREBASE_ERRORS[code];
                setError(key ? { key } : { key: "auth.failedCode", params: { code } });
                setStatus("idle");
            }
        })();
    }, [next]);

    async function handleClick() {
        setStatus("redirecting");
        setError(null);

        try {
            const provider = new GoogleAuthProvider();
            provider.setCustomParameters({ prompt: "select_account" });
            await signInWithRedirect(clientAuth, provider); // уводит со страницы
        }
        catch (e) {
            const code = (e as { code?: string }).code ?? "unknown";
            console.error("Firebase sign-in error:", e);
            const key = FIREBASE_ERRORS[code];
            setError(key ? { key } : { key: "auth.failedCode", params: { code } });
            setStatus("idle");
        }
    }

    const label
        = status === "redirecting"
            ? t("auth.redirecting")
            : status === "finishing"
                ? t("auth.finishing")
                : t("auth.button");

    return (
        <div className={styles.root}>
            <Button
                variant="inverse"
                size="lg"
                type="button"
                className={styles.googlebtn}
                onClick={handleClick}
                disabled={status !== "idle"}
                aria-busy={status === "redirecting" || status === "finishing"}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path
                        fill="#4285F4"
                        d="M22.5 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h5.9a5.04 5.04 0 0 1-2.19 3.31v2.75h3.54c2.07-1.91 3.25-4.72 3.25-8.3z"
                    />
                    <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.54-2.75c-.98.66-2.24 1.06-3.74 1.06-2.87 0-5.3-1.94-6.17-4.55H2.18v2.84A11 11 0 0 0 12 23z"
                    />
                    <path
                        fill="#FBBC05"
                        d="M5.83 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.65-2.84z"
                    />
                    <path
                        fill="#EA4335"
                        d="M12 5.35c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.65 2.84C6.7 7.29 9.13 5.35 12 5.35z"
                    />
                </svg>
                <AnimatePresence mode="wait" initial={false}>
                    <m.span key={label} {...swap}>
                        {label}
                    </m.span>
                </AnimatePresence>
            </Button>

            <FormError>{error && t(error.key, error.params)}</FormError>
        </div>
    );
}
