import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export type CardNetwork = 'visa' | 'mastercard' | 'amex' | 'generic';
export type CheckoutStatus = 'idle' | 'tokenizing' | 'verifying' | 'authorized';

export interface CheckoutCardFormProps {
  /** Charge amount displayed on the checkout submit button and receipt */
  amount?: number;
  /** Three-letter ISO currency code for formatted pricing */
  currency?: 'USD' | 'EUR' | 'GBP';
  /** Enables interactive 3D pointer parallax tilt on the card preview */
  tilt3D?: boolean;
  /** Primary accent hex color for active focus borders, badges, and CTA */
  accentColor?: string;
  /** Merchant label printed on the checkout header and receipt */
  merchantName?: string;
  /** Optional callback fired when simulated authorization completes */
  onAuthorize?: (payload: {
    brand: CardNetwork;
    last4: string;
    authCode: string;
    amount: number;
  }) => void;
  /** Incrementing key to reset checkout form state */
  replayKey?: number;
  /** Optional utility classes applied to the outer container */
  className?: string;
}

const CURRENCY_PREFIX: Record<'USD' | 'EUR' | 'GBP', string> = {
  USD: '$',
  EUR: 'EUR ',
  GBP: 'GBP ',
};

const TEST_CARDS = [
  { label: 'Visa 4242', number: '4242424242424242', expiry: '09/29', cvc: '842', holder: 'ELENA ROSTOVA' },
  { label: 'MC 5555', number: '5555555555554444', expiry: '11/28', cvc: '319', holder: 'MARCUS CHEN' },
  { label: 'Amex 3782', number: '378282246310005', expiry: '04/30', cvc: '7104', holder: 'SORA TAKAHASHI' },
];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function detectNetwork(digits: string): CardNetwork {
  if (/^4/.test(digits)) return 'visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return 'mastercard';
  if (/^3[47]/.test(digits)) return 'amex';
  return 'generic';
}

function formatCardNumber(digits: string, network: CardNetwork): string {
  const maxLen = network === 'amex' ? 15 : 16;
  const clean = digits.slice(0, maxLen);
  if (network === 'amex') {
    const p1 = clean.slice(0, 4);
    const p2 = clean.slice(4, 10);
    const p3 = clean.slice(10, 15);
    return [p1, p2, p3].filter(Boolean).join(' ');
  }
  const groups: string[] = [];
  for (let i = 0; i < clean.length; i += 4) {
    groups.push(clean.slice(i, i + 4));
  }
  return groups.join(' ');
}

function passesLuhn(digits: string): boolean {
  if (digits.length < 13) return false;
  let sum = 0;
  let doubleNext = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (!Number.isFinite(d)) return false;
    if (doubleNext) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    doubleNext = !doubleNext;
  }
  return sum % 10 === 0;
}

function computeAuthCode(digits: string, amount: number): string {
  let hash = Math.round(amount * 100) + 17;
  for (let i = 0; i < digits.length; i++) {
    hash = (hash * 31 + digits.charCodeAt(i)) % 0xffffff;
  }
  return `AUTH-${hash.toString(16).toUpperCase().padStart(6, '0')}`;
}

const NetworkBadgeSvg: React.FC<{ network: CardNetwork }> = ({ network }) => {
  if (network === 'visa') {
    return (
      <svg width="54" height="20" viewBox="0 0 54 20" fill="none" aria-label="Visa">
        <rect x="0.5" y="0.5" width="53" height="19" rx="4" fill="#161922" stroke="#2A2F40" />
        <path d="M12 14L14.3 6H16.6L14.3 14H12Z" fill="#ECEEF2" />
        <path d="M22.2 6.2C21.7 6 20.9 5.8 19.9 5.8C17.4 5.8 15.7 7.1 15.7 8.9C15.7 10.2 16.9 10.9 17.9 11.4C18.9 11.8 19.2 12.1 19.2 12.6C19.2 13.2 18.4 13.5 17.7 13.5C16.7 13.5 16.1 13.3 15.3 13L14.9 14.8C15.6 15.1 16.8 15.3 17.9 15.3C20.6 15.3 22.3 14 22.3 12.1C22.3 11 21.6 10.2 20.2 9.6C19.3 9.2 18.8 8.9 18.8 8.4C18.8 8 19.3 7.6 20.3 7.6C21.1 7.6 21.7 7.8 22.1 8L22.2 6.2Z" fill="#60A5FA" />
        <path d="M28.1 6H26.2C25.6 6 25.1 6.2 24.9 6.8L21.5 14H23.9L24.4 12.6H27.3L27.6 14H29.7L28.1 6ZM25 10.9L26 8.2L26.8 10.9H25Z" fill="#ECEEF2" />
        <path d="M35.5 6H37.8L35 14H32.6L30.8 7.5C30.7 7 30.5 6.8 30.1 6.6C29.5 6.3 28.6 6 28.6 6L28.7 5.8H32.3C32.8 5.8 33.2 6.1 33.3 6.7L34.2 11.4L35.5 6Z" fill="#3B82F6" />
      </svg>
    );
  }
  if (network === 'mastercard') {
    return (
      <svg width="54" height="20" viewBox="0 0 54 20" fill="none" aria-label="Mastercard">
        <rect x="0.5" y="0.5" width="53" height="19" rx="4" fill="#161922" stroke="#2A2F40" />
        <circle cx="22" cy="10" r="6" fill="#EF4444" fillOpacity="0.9" />
        <circle cx="32" cy="10" r="6" fill="#F59E0B" fillOpacity="0.88" />
        <path d="M27 5.3A6 6 0 0 1 27 14.7A6 6 0 0 1 27 5.3Z" fill="#F97316" />
      </svg>
    );
  }
  if (network === 'amex') {
    return (
      <svg width="54" height="20" viewBox="0 0 54 20" fill="none" aria-label="American Express">
        <rect x="0.5" y="0.5" width="53" height="19" rx="4" fill="#17253B" stroke="#3B82F6" strokeOpacity="0.55" />
        <text
          x="27"
          y="13"
          textAnchor="middle"
          fill="#ECEEF2"
          fontSize="8.5"
          fontWeight="700"
          fontFamily="monospace"
          letterSpacing="0.8"
        >
          AMEX
        </text>
      </svg>
    );
  }
  return (
    <svg width="54" height="20" viewBox="0 0 54 20" fill="none" aria-label="Card">
      <rect x="0.5" y="0.5" width="53" height="19" rx="4" fill="#161922" stroke="#2A2F40" />
      <rect x="8" y="7" width="12" height="6" rx="1.5" stroke="#636875" strokeWidth="1.2" />
      <circle cx="38" cy="10" r="2.2" fill="#636875" />
      <circle cx="44" cy="10" r="2.2" fill="#3B82F6" fillOpacity="0.65" />
    </svg>
  );
};

export const CheckoutCardForm: React.FC<CheckoutCardFormProps> = ({
  amount = 150,
  currency = 'USD',
  tilt3D = true,
  accentColor = '#3B82F6',
  merchantName = 'Kinetika Cloud',
  onAuthorize,
  replayKey = 0,
  className = '',
}) => {
  const safeAmount = Number.isFinite(amount) ? Math.max(1, amount) : 150;
  const [rawDigits, setRawDigits] = useState<string>('4242424242424242');
  const [holderName, setHolderName] = useState<string>('ELENA ROSTOVA');
  const [expiry, setExpiry] = useState<string>('09/29');
  const [cvc, setCvc] = useState<string>('842');
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [manualFlip, setManualFlip] = useState<boolean>(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [status, setStatus] = useState<CheckoutStatus>('idle');
  const [authCode, setAuthCode] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(prefersReducedMotion);

  const timerARef = useRef<number | null>(null);
  const timerBRef = useRef<number | null>(null);
  const onAuthorizeRef = useRef(onAuthorize);

  useEffect(() => {
    onAuthorizeRef.current = onAuthorize;
  }, [onAuthorize]);

  const clearTimers = () => {
    if (timerARef.current !== null) {
      window.clearTimeout(timerARef.current);
      timerARef.current = null;
    }
    if (timerBRef.current !== null) {
      window.clearTimeout(timerBRef.current);
      timerBRef.current = null;
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    clearTimers();
    setStatus('idle');
    setAuthCode('');
    setFormError(null);
    setIsFlipped(false);
    setManualFlip(false);
    return () => clearTimers();
  }, [replayKey]);

  const network = useMemo(() => detectNetwork(rawDigits), [rawDigits]);
  const expectedCvcLen = network === 'amex' ? 4 : 3;
  const expectedCardLen = network === 'amex' ? 15 : 16;
  const formattedNumber = useMemo(
    () => formatCardNumber(rawDigits, network),
    [rawDigits, network]
  );

  const maskedPreviewNumber = useMemo(() => {
    const padChar = '#';
    const slots = network === 'amex' ? [4, 6, 5] : [4, 4, 4, 4];
    let idx = 0;
    return slots
      .map((len) => {
        let seg = '';
        for (let i = 0; i < len; i++) {
          seg += rawDigits[idx] ?? padChar;
          idx++;
        }
        return seg;
      })
      .join(' ');
  }, [rawDigits, network]);

  const luhnValid = passesLuhn(rawDigits);
  const expiryValid = useMemo(() => {
    const m = /^(\d{2})\/(\d{2})$/.exec(expiry);
    if (!m) return false;
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    return month >= 1 && month <= 12 && year >= 2026;
  }, [expiry]);

  const cvcValid = cvc.length === expectedCvcLen;
  const holderValid = holderName.trim().length >= 2;
  const showBack = isFlipped || manualFlip;

  const formattedAmount = `${CURRENCY_PREFIX[currency]}${safeAmount.toFixed(2)}`;

  const handleNumberChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, '');
    const nextNet = detectNetwork(digitsOnly);
    const maxDigits = nextNet === 'amex' ? 15 : 16;
    setRawDigits(digitsOnly.slice(0, maxDigits));
    setFormError(null);
  };

  const handleExpiryChange = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) {
      setExpiry(digits);
    } else {
      setExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    }
    setFormError(null);
  };

  const handleCvcChange = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, expectedCvcLen);
    setCvc(digits);
    setFormError(null);
  };

  const handleApplyTestCard = (preset: (typeof TEST_CARDS)[number]) => {
    clearTimers();
    setStatus('idle');
    setAuthCode('');
    setFormError(null);
    setRawDigits(preset.number);
    setExpiry(preset.expiry);
    setCvc(preset.cvc);
    setHolderName(preset.holder);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!tilt3D || reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 12).toFixed(2)),
      ry: Number((px * 14).toFixed(2)),
    });
  };

  const handleCardPointerLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== 'idle') return;

    if (rawDigits.length < expectedCardLen || !luhnValid) {
      setFormError('Enter a valid card number passing Luhn verification.');
      return;
    }
    if (!holderValid) {
      setFormError('Enter the cardholder name as shown on the card.');
      return;
    }
    if (!expiryValid) {
      setFormError('Enter a valid future expiration date (MM/YY).');
      return;
    }
    if (!cvcValid) {
      setFormError(`Enter a ${expectedCvcLen}-digit security code.`);
      return;
    }

    setFormError(null);
    setIsFlipped(false);
    setManualFlip(false);

    const nextCode = computeAuthCode(rawDigits, safeAmount);
    const last4 = rawDigits.slice(-4);

    if (reducedMotion) {
      setAuthCode(nextCode);
      setStatus('authorized');
      onAuthorizeRef.current?.({ brand: network, last4, authCode: nextCode, amount: safeAmount });
      return;
    }

    setStatus('tokenizing');
    clearTimers();
    timerARef.current = window.setTimeout(() => {
      setStatus('verifying');
      timerBRef.current = window.setTimeout(() => {
        setAuthCode(nextCode);
        setStatus('authorized');
        onAuthorizeRef.current?.({
          brand: network,
          last4,
          authCode: nextCode,
          amount: safeAmount,
        });
      }, 650);
    }, 550);
  };

  const handleReset = () => {
    clearTimers();
    setStatus('idle');
    setAuthCode('');
    setFormError(null);
  };

  const cardTransform = showBack
    ? `rotateX(${tilt.rx}deg) rotateY(${180 + tilt.ry}deg)`
    : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`;

  return (
    <div
      className={`w-full max-w-[680px] rounded-xl border border-[#1E2230] bg-[#0F1117] p-4 sm:p-5 text-[#ECEEF2] shadow-2xl ${className}`}
    >
      {/* Header Strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2230] pb-3">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[#2A2F40] bg-[#161922]"
            style={{ color: accentColor }}
          >
            <CreditCard className="h-3.5 w-3.5" strokeWidth={1.75} />
          </span>
          <div>
            <div className="text-[13px] font-semibold tracking-tight text-[#ECEEF2]">
              {merchantName}
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-[#636875]">
              <Lock className="h-2.5 w-2.5" strokeWidth={1.75} />
              <span>TLS 1.3 Tokenized Vault</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {TEST_CARDS.map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={() => handleApplyTestCard(card)}
              className="rounded border border-[#2A2F40] bg-[#161922] px-2 py-1 font-mono text-[10px] text-[#9499A6] transition-colors hover:border-[#3B82F6]/60 hover:text-[#ECEEF2] cursor-pointer"
            >
              {card.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-[270px_1fr] md:items-start">
        {/* Live 3D Card Stage */}
        <div className="flex flex-col items-center">
          <div
            className="relative h-[168px] w-full max-w-[280px] select-none"
            style={{ perspective: '1000px' }}
            onPointerMove={handleCardPointerMove}
            onPointerLeave={handleCardPointerLeave}
          >
            <div
              className="relative h-full w-full"
              style={{
                transformStyle: 'preserve-3d',
                transform: cardTransform,
                transition: reducedMotion
                  ? 'none'
                  : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {/* Front Face */}
              <div
                className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-xl border border-[#2A2F40] bg-[#161922] p-4 shadow-xl"
                style={{
                  backfaceVisibility: 'hidden',
                  backgroundImage: `radial-gradient(circle at 88% 12%, ${accentColor}28, transparent 52%), linear-gradient(145deg, #171B26 0%, #0D1017 100%)`,
                }}
              >
                <div className="flex items-center justify-between">
                  {/* Metallic EMV Chip SVG */}
                  <svg width="34" height="24" viewBox="0 0 34 24" fill="none" aria-hidden="true">
                    <rect x="0.75" y="0.75" width="32.5" height="22.5" rx="4" fill="#1E2230" stroke="#636875" strokeWidth="1" />
                    <path d="M11 1V23M23 1V23M1 9H11M23 9H33M1 15H11M23 15H33" stroke="#636875" strokeWidth="0.9" strokeOpacity="0.65" />
                  </svg>
                  <NetworkBadgeSvg network={network} />
                </div>

                <div className="my-auto pt-2 font-mono text-[15px] tracking-[0.14em] tabular-nums text-[#ECEEF2]">
                  {maskedPreviewNumber}
                </div>

                <div className="flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[9px] uppercase tracking-wider text-[#636875]">
                      Cardholder
                    </div>
                    <div className="truncate font-mono text-[11.5px] font-medium uppercase tracking-wide text-[#ECEEF2]">
                      {holderName.trim() || 'CARDHOLDER NAME'}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono text-[9px] uppercase tracking-wider text-[#636875]">
                      Expires
                    </div>
                    <div className="font-mono text-[11.5px] tabular-nums text-[#ECEEF2]">
                      {expiry || 'MM/YY'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Back Face */}
              <div
                className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-xl border border-[#2A2F40] bg-[#12151E] py-4 shadow-xl"
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                }}
              >
                <div className="h-8 w-full bg-[#0A0B0E] border-y border-[#2A2F40]" />

                <div className="px-4">
                  <div className="mb-1 flex items-center justify-between font-mono text-[9.5px] text-[#636875]">
                    <span>AUTHORIZED SIGNATURE</span>
                    <span>CVC</span>
                  </div>
                  <div className="flex h-8 items-center justify-between rounded border border-[#2A2F40] bg-[#161922] px-3">
                    <div className="h-2 w-32 rounded-full bg-[#2A2F40]/70" />
                    <span className="font-mono text-[13px] font-semibold tracking-widest tabular-nums text-[#ECEEF2]">
                      {cvc.padEnd(expectedCvcLen, '*')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between px-4 font-mono text-[9.5px] text-[#636875]">
                  <span>256-BIT ENCRYPTED</span>
                  <span style={{ color: accentColor }}>{network.toUpperCase()}</span>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setManualFlip((prev) => !prev)}
            className="mt-2.5 inline-flex items-center gap-1.5 rounded border border-[#1E2230] bg-[#161922] px-2.5 py-1 font-mono text-[10.5px] text-[#9499A6] transition-colors hover:border-[#2A2F40] hover:text-[#ECEEF2] cursor-pointer"
          >
            <RotateCw className="h-3 w-3" strokeWidth={1.6} />
            <span>{showBack ? 'Show Front' : 'Flip for CVC'}</span>
          </button>
        </div>

        {/* Payment Inputs or Deterministic Authorization Receipt */}
        {status === 'authorized' ? (
          <div className="flex flex-col justify-between rounded-lg border border-[#22C55E]/35 bg-[#161922] p-4">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#22C55E]">
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>AUTHORIZED</span>
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#9499A6]">{authCode}</span>
              </div>

              <div className="mt-3 text-[14px] font-semibold text-[#ECEEF2]">
                Payment Confirmed · {formattedAmount}
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[#9499A6]">
                Settled via {network.toUpperCase()} ending in {rawDigits.slice(-4)} for{' '}
                {merchantName}.
              </p>

              <div className="mt-3 grid grid-cols-2 gap-2 rounded-md border border-[#1E2230] bg-[#0F1117] p-2.5 font-mono text-[11px]">
                <div>
                  <div className="text-[9.5px] text-[#636875]">METHOD</div>
                  <div className="mt-0.5 text-[#ECEEF2]">
                    {network.toUpperCase()} ···· {rawDigits.slice(-4)}
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] text-[#636875]">ATTESTATION</div>
                  <div className="mt-0.5 flex items-center gap-1 text-[#22C55E]">
                    <ShieldCheck className="h-3 w-3" strokeWidth={1.75} />
                    <span>3DS Verified</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[#2A2F40] bg-[#0F1117] text-[12px] font-medium text-[#ECEEF2] transition-colors hover:bg-[#1C202B] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#9499A6]" strokeWidth={1.6} />
              <span>Run Another Charge</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <label htmlFor="chk-card-num" className="text-[#9499A6]">
                  Card Number
                </label>
                <span
                  className={`font-mono text-[10px] ${
                    rawDigits.length >= 13
                      ? luhnValid
                        ? 'text-[#22C55E]'
                        : 'text-[#EF4444]'
                      : 'text-[#636875]'
                  }`}
                >
                  {rawDigits.length >= 13
                    ? luhnValid
                      ? 'LUHN OK'
                      : 'INVALID CHECKSUM'
                    : `${rawDigits.length}/${expectedCardLen}`}
                </span>
              </div>
              <input
                id="chk-card-num"
                type="text"
                inputMode="numeric"
                autoComplete="cc-number"
                value={formattedNumber}
                onFocus={() => setIsFlipped(false)}
                onChange={(e) => handleNumberChange(e.target.value)}
                placeholder="4242 4242 4242 4242"
                className="h-9 w-full rounded-md border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[12.5px] tabular-nums text-[#ECEEF2] outline-none transition-colors focus:border-[#3B82F6]"
                style={{ borderColor: formError && !luhnValid ? '#EF4444' : undefined }}
              />
            </div>

            <div>
              <label htmlFor="chk-holder" className="mb-1 block text-[11px] text-[#9499A6]">
                Cardholder Name
              </label>
              <input
                id="chk-holder"
                type="text"
                autoComplete="cc-name"
                value={holderName}
                onFocus={() => setIsFlipped(false)}
                onChange={(e) => {
                  setHolderName(e.target.value.toUpperCase());
                  setFormError(null);
                }}
                placeholder="ELENA ROSTOVA"
                className="h-9 w-full rounded-md border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[12px] uppercase tracking-wide text-[#ECEEF2] outline-none transition-colors focus:border-[#3B82F6]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <label htmlFor="chk-expiry" className="text-[#9499A6]">
                    Expiration
                  </label>
                  <span
                    className={`font-mono text-[10px] ${
                      expiry.length === 5
                        ? expiryValid
                          ? 'text-[#22C55E]'
                          : 'text-[#EF4444]'
                        : 'text-[#636875]'
                    }`}
                  >
                    MM/YY
                  </span>
                </div>
                <input
                  id="chk-expiry"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  value={expiry}
                  onFocus={() => setIsFlipped(false)}
                  onChange={(e) => handleExpiryChange(e.target.value)}
                  placeholder="09/29"
                  className="h-9 w-full rounded-md border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[12.5px] tabular-nums text-[#ECEEF2] outline-none transition-colors focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <label htmlFor="chk-cvc" className="text-[#9499A6]">
                    Security Code
                  </label>
                  <span className="font-mono text-[10px] text-[#636875]">
                    {expectedCvcLen} DIGITS
                  </span>
                </div>
                <input
                  id="chk-cvc"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  value={cvc}
                  onFocus={() => {
                    setIsFlipped(true);
                    setManualFlip(false);
                  }}
                  onBlur={() => setIsFlipped(false)}
                  onChange={(e) => handleCvcChange(e.target.value)}
                  placeholder={network === 'amex' ? '7104' : '842'}
                  className="h-9 w-full rounded-md border border-[#2A2F40] bg-[#161922] px-3 font-mono text-[12.5px] tabular-nums text-[#ECEEF2] outline-none transition-colors focus:border-[#3B82F6]"
                />
              </div>
            </div>

            {formError && (
              <div className="rounded-md border border-[#EF4444]/40 bg-[#EF4444]/10 px-2.5 py-1.5 font-mono text-[11px] text-[#EF4444]">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={status !== 'idle'}
              className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-md text-[12.5px] font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-wait disabled:opacity-80 cursor-pointer"
              style={{ backgroundColor: accentColor }}
            >
              {status === 'idle' && (
                <>
                  <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span className="font-mono tabular-nums">Authorize {formattedAmount}</span>
                </>
              )}
              {status === 'tokenizing' && (
                <>
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" strokeWidth={1.75} />
                  <span className="font-mono">Tokenizing PAN...</span>
                </>
              )}
              {status === 'verifying' && (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 animate-pulse" strokeWidth={1.75} />
                  <span className="font-mono">3DS Challenge Verified...</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
