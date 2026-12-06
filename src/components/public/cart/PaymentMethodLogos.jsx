"use client";

import { CHECKOUT_CONFIG } from "@/config/checkout.config";

export function StripeLogo({ className = "h-5 w-auto" }) {
    return (
        <svg
            viewBox="0 0 60 25"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
            aria-label="Stripe"
            role="img"
        >
            <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M60 12.8C60 8.55 57.95 5.2 54.02 5.2C50.08 5.2 47.68 8.55 47.68 12.76C47.68 17.75 50.5 20.28 54.55 20.28C56.52 20.28 58.02 19.83 59.15 19.2V15.95C58.02 16.52 56.72 16.87 55.07 16.87C53.45 16.87 52.02 16.3 51.84 14.33H59.96C59.96 14.12 60 13.26 60 12.8ZM51.8 11.23C51.8 9.35 52.95 8.57 54 8.57C55.02 8.57 56.11 9.35 56.11 11.23H51.8ZM41.15 5.2C39.55 5.2 38.52 5.95 37.95 6.47L37.74 5.46H34.16V24.98L38.23 24.11L38.24 19.37C38.83 19.8 39.7 20.28 41.13 20.28C44.05 20.28 46.72 17.93 46.72 12.63C46.7 7.77 44 5.2 41.15 5.2ZM40.17 16.71C39.21 16.71 38.64 16.37 38.25 15.95L38.23 9.93C38.65 9.46 39.24 9.13 40.17 9.13C41.65 9.13 42.68 10.79 42.68 12.91C42.68 15.08 41.67 16.71 40.17 16.71ZM28.34 4.24L32.43 3.37V0.07L28.34 0.93V4.24ZM28.34 5.47H32.43V19.99H28.34V5.47ZM23.96 6.67L23.7 5.47H20.18V19.99H24.25V10.15C25.21 8.89 26.84 9.12 27.35 9.3V5.47C26.82 5.27 24.92 4.91 23.96 6.67ZM15.8 1.94L11.83 2.78L11.81 15.83C11.81 18.24 13.62 20.02 16.03 20.02C17.36 20.02 18.34 19.77 18.88 19.48V16.17C18.36 16.38 15.78 17.13 15.78 14.72V8.93H18.88V5.47H15.78L15.8 1.94ZM4.11 9.69C4.11 9.06 4.63 8.81 5.49 8.81C6.72 8.81 8.28 9.19 9.51 9.85V6.05C8.16 5.51 6.83 5.3 5.49 5.3C2.2 5.3 0.01 7.02 0.01 9.89C0.01 14.37 6.18 13.65 6.18 15.58C6.18 16.33 5.53 16.57 4.62 16.57C3.27 16.57 1.54 16.01 0.17 15.26V19.11C1.69 19.76 3.23 20.04 4.62 20.04C7.99 20.04 10.31 18.38 10.31 15.46C10.29 10.63 4.11 11.49 4.11 9.69Z"
                fill="#635BFF"
            />
        </svg>
    );
}

function VisaLogo() {
    return (
        <span
            className="inline-flex h-7 items-center justify-center rounded-md border border-[#E5DCC8] bg-white px-2.5 shadow-2xs"
            title="Visa"
        >
            <svg viewBox="0 0 48 16" className="h-3.5 w-auto" fill="none" aria-label="Visa" role="img">
                <path
                    d="M19.8 1.5L16.3 14.5H13.4L16.9 1.5H19.8ZM33.1 9.9L34.6 5.7L35.5 9.9H33.1ZM36.3 14.5H39L36.7 1.5H34.2C33.6 1.5 33.1 1.8 32.9 2.3L28.1 14.5H31.2L31.8 12.8H35.6L36.3 14.5ZM28.6 10.2C28.6 6.8 23.9 6.6 23.9 5.1C23.9 4.6 24.4 4.1 25.4 4C25.9 3.9 27.3 3.9 28.9 4.6L29.5 1.8C28.7 1.5 27.6 1.2 26.2 1.2C23.2 1.2 21.1 2.8 21.1 5.1C21.1 6.8 22.6 7.7 23.7 8.3C24.9 8.9 25.3 9.3 25.3 9.8C25.3 10.6 24.3 11 23.4 11C21.8 11 20.9 10.6 20.1 10.2L19.5 13.1C20.3 13.5 21.8 13.8 23.3 13.8C26.5 13.8 28.6 12.2 28.6 10.2ZM14.5 1.5L9.7 14.5H6.6L4.2 4.2C4.1 3.6 3.9 3.4 3.4 3.1C2.6 2.7 1.3 2.3 0.2 2L0.3 1.5H5.2C5.9 1.5 6.4 1.9 6.6 2.7L7.8 9.2L11.4 1.5H14.5Z"
                    fill="#1A1F71"
                />
            </svg>
        </span>
    );
}

function MastercardLogo() {
    return (
        <span
            className="inline-flex h-7 items-center justify-center rounded-md border border-[#E5DCC8] bg-white px-2 shadow-2xs"
            title="Mastercard"
        >
            <svg viewBox="0 0 36 22" className="h-4 w-auto" fill="none" aria-label="Mastercard" role="img">
                <circle cx="13" cy="11" r="8" fill="#EB001B" />
                <circle cx="23" cy="11" r="8" fill="#F79E1B" />
                <path
                    d="M18 4.8A8 8 0 0 1 21 11A8 8 0 0 1 18 17.2A8 8 0 0 1 15 11A8 8 0 0 1 18 4.8Z"
                    fill="#FF5F00"
                />
            </svg>
        </span>
    );
}

function ApplePayLogo() {
    return (
        <span
            className="inline-flex h-7 items-center justify-center rounded-md border border-[#E5DCC8] bg-white px-2.5 text-[11px] font-semibold tracking-tight text-[#1D1D1F] shadow-2xs"
            title="Apple Pay"
            aria-label="Apple Pay"
        >
             Pay
        </span>
    );
}

function GooglePayLogo() {
    return (
        <span
            className="inline-flex h-7 items-center justify-center gap-0.5 rounded-md border border-[#E5DCC8] bg-white px-2.5 text-[11px] font-semibold tracking-tight text-[#3C4043] shadow-2xs"
            title="Google Pay"
            aria-label="Google Pay"
        >
            <span className="text-[#4285F4]">G</span>
            <span>Pay</span>
        </span>
    );
}

/**
 * Displays only payment methods actively supported by the Stripe checkout configuration.
 */
export default function PaymentMethodLogos() {
    const wallets = CHECKOUT_CONFIG.payment?.wallets || {};

    return (
        <div className="flex flex-wrap items-center gap-2" aria-label="Accepted payment methods">
            <VisaLogo />
            <MastercardLogo />
            {wallets.applePay && <ApplePayLogo />}
            {wallets.googlePay && <GooglePayLogo />}
        </div>
    );
}
