"use client";

import { useId, useRef, useState, useTransition } from "react";
import { deleteAccountAction } from "@/app/me/delete-account";
import {
  DELETE_ACCOUNT_CONFIRMATION,
  isDeleteAccountConfirmation
} from "@/modules/auth/delete-account-policy";

export function DeleteAccountSection({
  blockedReason
}: {
  blockedReason?: string | null;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const errorId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [phrase, setPhrase] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const ready = isDeleteAccountConfirmation(phrase);

  function openDialog() {
    setPhrase("");
    setError(null);
    dialogRef.current?.showModal();
    inputRef.current?.focus();
  }

  function closeDialog() {
    if (pending) return;
    dialogRef.current?.close();
  }

  return (
    <section className="mt-10 border-t border-white/10 pt-4">
      <details>
        <summary className="cursor-pointer text-xs font-medium text-slate-400">
          حذف دائمی حساب
        </summary>
        <div className="mt-3 grid gap-3">
          <p className="text-xs leading-6 text-slate-400">
            این خروج از حساب نیست. پروفایل، شماره، عکس و ثبت‌نام‌های فعال همین
            حساب پاک می‌شود. بعداً با همین تلگرام می‌توانی دوباره ثبت‌نام کنی؛
            حساب جدید از صفر شروع می‌شود.
          </p>
          {blockedReason ? (
            <p className="text-xs leading-6 text-slate-300">{blockedReason}</p>
          ) : (
            <button
              type="button"
              onClick={openDialog}
              className="w-fit cursor-pointer text-start text-sm font-bold text-red-200/80 underline decoration-red-400/30 underline-offset-4"
            >
              می‌خواهم حسابم را برای همیشه حذف کنم
            </button>
          )}
        </div>
      </details>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onCancel={(event) => {
          if (pending) event.preventDefault();
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeDialog();
        }}
        onClose={() => {
          setPhrase("");
          setError(null);
        }}
        className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(22.5rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-red-400/30 bg-night p-4 text-white shadow-2xl backdrop:bg-black/70"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!ready || pending) return;
            const data = new FormData(event.currentTarget);
            startTransition(async () => {
              const result = await deleteAccountAction(data);
              if (result && !result.ok) setError(result.message);
            });
          }}
        >
          <h2 id={titleId} className="text-base font-black text-red-100">
            حذف دائمی حساب
          </h2>
          <p id={descriptionId} className="mt-2 text-sm leading-7 text-slate-300">
            نام و راه‌های تماس این حساب پاک می‌شود. هر وقت بخواهی با همین تلگرام
            دوباره ثبت‌نام می‌کنی و اطلاعات قبلی برنمی‌گردد. اگر فقط می‌خواهی از
            این دستگاه خارج شوی، انصراف بزن.
          </p>
          <label className="mt-4 grid gap-2">
            <span className="text-sm font-bold text-slate-200">
              برای تأیید، بنویس: {DELETE_ACCOUNT_CONFIRMATION}
            </span>
            <input
              ref={inputRef}
              name="confirmation"
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className="h-11 w-full rounded-xl border border-white/10 bg-ink px-3 text-white outline-none focus:border-red-300"
              dir="rtl"
            />
          </label>
          {error ? (
            <p id={errorId} role="alert" className="mt-3 text-sm leading-6 text-red-200">
              {error}
            </p>
          ) : null}
          <div className="mt-4 grid gap-2">
            <button
              type="submit"
              disabled={!ready || pending}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-red-400/40 bg-red-500/15 px-3 text-sm font-bold text-red-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {pending ? "در حال حذف…" : "حذف دائمی حساب"}
            </button>
            <button
              type="button"
              onClick={closeDialog}
              disabled={pending}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-white/15 px-3 text-sm font-bold text-slate-200 disabled:opacity-50"
            >
              انصراف
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
