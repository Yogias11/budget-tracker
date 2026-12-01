import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';
import { Icon } from './Icon';
import type { IconName } from './Icon';

/* ----------------------------------------------------------------- Card -- */

export function Card({
  children,
  padding = 24,
  style,
  as: As = 'section',
  ...rest
}: {
  children: ReactNode;
  padding?: number;
  style?: React.CSSProperties;
  as?: 'section' | 'div' | 'article';
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <As
      style={{
        padding,
        borderRadius: 16,
        background: 'var(--color-bg-default)',
        boxShadow: 'inset 0 0 0 1px var(--color-border-default)',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        ...style,
      }}
      {...rest}
    >
      {children}
    </As>
  );
}

/* --------------------------------------------------------------- Button -- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

const buttonStyles: Record<ButtonVariant, React.CSSProperties> = {
  primary: {
    background: 'var(--color-button-primary-bg)',
    color: 'var(--color-button-primary-text)',
  },
  secondary: {
    background: 'var(--color-button-secondary-bg)',
    color: 'var(--color-button-secondary-text)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--color-button-outline-text)',
    boxShadow: 'inset 0 0 0 1px var(--color-button-outline-border)',
  },
  danger: {
    background: 'transparent',
    color: 'var(--color-button-danger-outline-text)',
    boxShadow: 'inset 0 0 0 1px var(--color-button-danger-outline-border)',
  },
};

export function Button({
  variant = 'primary',
  icon,
  block,
  loading,
  children,
  style,
  disabled,
  ...rest
}: {
  variant?: ButtonVariant;
  icon?: IconName;
  block?: boolean;
  loading?: boolean;
  children?: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      style={{
        minHeight: 44,
        padding: '0 16px',
        border: 0,
        borderRadius: 10,
        fontWeight: 600,
        fontSize: 14,
        cursor: disabled || loading ? 'default' : 'pointer',
        opacity: disabled || loading ? 0.55 : 1,
        display: block ? 'flex' : 'inline-flex',
        width: block ? '100%' : undefined,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        ...buttonStyles[variant],
        ...style,
      }}
      {...rest}
    >
      {loading ? <Spinner size={16} /> : icon ? <Icon name={icon} size={16} /> : null}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  name,
  style,
  ...rest
}: { label: string; name: IconName } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      style={{
        width: 36,
        height: 36,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: 0,
        borderRadius: 8,
        background: 'transparent',
        color: 'var(--color-icon-default)',
        cursor: 'pointer',
        ...style,
      }}
      {...rest}
    >
      <Icon name={name} size={18} />
    </button>
  );
}

/* ---------------------------------------------------------------- Badge -- */

export type BadgeIntent = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

export function Badge({ intent = 'neutral', children }: { intent?: BadgeIntent; children: ReactNode }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: '4px 8px',
        borderRadius: 9999,
        fontWeight: 500,
        fontSize: 11,
        lineHeight: '14px',
        whiteSpace: 'nowrap',
        background: `var(--color-badge-${intent}-bg)`,
        color: `var(--color-badge-${intent}-text)`,
      }}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------- StatTile -- */

export function StatTile({
  label,
  value,
  note,
  dot,
  emoji,
}: {
  label: string;
  value: string;
  note?: string;
  dot: string;
  /** Hiasan saja. Ditandai aria-hidden supaya tidak ikut dibacakan. */
  emoji?: string;
}) {
  return (
    <div
      style={{
        padding: '20px 24px',
        borderRadius: 16,
        background: 'var(--color-bg-default)',
        boxShadow: 'inset 0 0 0 1px var(--color-border-default)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        minWidth: 0,
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {emoji ? (
          <span aria-hidden="true" style={{ fontSize: 14, lineHeight: '14px', flexShrink: 0 }}>
            {emoji}
          </span>
        ) : (
          <span style={{ width: 8, height: 8, borderRadius: 9999, background: dot, flexShrink: 0 }} />
        )}
        <span
          style={{
            fontWeight: 500,
            fontSize: 11,
            lineHeight: '14px',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: 'var(--color-text-secondary)',
          }}
        >
          {label}
        </span>
      </span>
      <span className="tnum" style={{ fontWeight: 700, fontSize: 28, lineHeight: '36px' }}>
        {value}
      </span>
      <span style={{ fontWeight: 400, fontSize: 12, lineHeight: '16px', color: 'var(--color-text-secondary)' }}>
        {note ?? ' '}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------- BarList -- */

export function BarList({
  items,
  color = 'var(--color-icon-brand)',
}: {
  items: { label: string; value: string; ratio: number }[];
  color?: string;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {items.map((it) => (
        <div key={it.label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ fontSize: 13, lineHeight: '18px' }}>{it.label}</span>
            <span className="tnum" style={{ fontWeight: 600, fontSize: 13, lineHeight: '18px', whiteSpace: 'nowrap' }}>
              {it.value}
            </span>
          </div>
          <span style={{ display: 'block', height: 10, borderRadius: 9999, background: 'var(--color-bg-muted)' }}>
            <span
              style={{
                display: 'block',
                height: 10,
                borderRadius: 9999,
                background: color,
                width: `${Math.max(2, Math.min(100, it.ratio * 100))}%`,
              }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------- Tabs -- */

export function Tabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div
      role="tablist"
      aria-label="Saring jenis transaksi"
      style={{
        display: 'flex',
        gap: 16,
        alignItems: 'flex-end',
        borderBottom: '1px solid var(--color-border-default)',
        overflowX: 'auto',
      }}
    >
      {options.map((o) => {
        const aktif = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={aktif}
            onClick={() => onChange(o.value)}
            style={{
              minHeight: 44,
              padding: '0 0 10px',
              border: 0,
              borderBottom: `2px solid ${aktif ? 'var(--color-border-brand)' : 'transparent'}`,
              background: 'transparent',
              whiteSpace: 'nowrap',
              fontSize: 13,
              fontWeight: aktif ? 600 : 400,
              color: aktif ? 'var(--color-text-brand)' : 'var(--color-text-secondary)',
              cursor: 'pointer',
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* ----------------------------------------------------------------- Form -- */

const fieldStyle: React.CSSProperties = {
  width: '100%',
  minHeight: 44,
  padding: '8px 12px',
  border: 0,
  borderRadius: 12,
  background: 'var(--color-bg-default)',
  boxShadow: 'inset 0 0 0 1px var(--color-border-default)',
  fontSize: 14,
};

export function Field({
  label,
  hint,
  hintIntent,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  hintIntent?: 'normal' | 'warning' | 'danger';
  htmlFor: string;
  children: ReactNode;
}) {
  const warna =
    hintIntent === 'warning'
      ? 'var(--color-text-warning)'
      : hintIntent === 'danger'
        ? 'var(--color-text-danger)'
        : 'var(--color-text-secondary)';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label htmlFor={htmlFor} style={{ fontWeight: 500, fontSize: 12, lineHeight: '16px' }}>
        {label}
      </label>
      {children}
      {hint ? <span style={{ fontSize: 11, lineHeight: '15px', color: warna }}>{hint}</span> : null}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} style={{ ...fieldStyle, ...props.style }} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} style={{ ...fieldStyle, cursor: 'pointer', ...props.style }} />;
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        width: '100%',
        minHeight: 44,
        padding: 0,
        border: 0,
        background: 'transparent',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <span style={{ flexGrow: 1, fontSize: 13, lineHeight: '18px' }}>{label}</span>
      <span
        style={{
          flexShrink: 0,
          width: 40,
          height: 24,
          padding: 2,
          borderRadius: 9999,
          background: checked ? 'var(--color-bg-brand)' : 'var(--color-bg-muted)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          transition: 'background 120ms ease',
        }}
      >
        <span
          style={{
            width: 20,
            height: 20,
            borderRadius: 9999,
            background: 'var(--white-1000)',
            boxShadow: '0 1px 2px rgba(17,24,39,0.25)',
          }}
        />
      </span>
    </button>
  );
}

/* -------------------------------------------------------------- Keadaan -- */

export function Spinner({ size = 20 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: 9999,
        border: '2px solid currentColor',
        borderTopColor: 'transparent',
        opacity: 0.6,
        display: 'inline-block',
        animation: 'spin 700ms linear infinite',
      }}
    />
  );
}

export function Memuat({ teks = 'Memuat...' }: { teks?: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: 32,
        justifyContent: 'center',
        color: 'var(--color-text-secondary)',
        fontSize: 13,
      }}
    >
      <Spinner />
      {teks}
    </div>
  );
}

export function KeadaanKosong({
  judul,
  pesan,
  aksi,
  emoji = '🐣',
}: {
  judul: string;
  pesan?: string;
  aksi?: ReactNode;
  /** Hiasan saja, besar dan ramah. Tidak dibacakan pembaca layar. */
  emoji?: string;
}) {
  return (
    <div
      style={{
        padding: '40px 24px',
        borderRadius: 16,
        background: 'var(--color-bg-default)',
        boxShadow: 'inset 0 0 0 1px var(--color-border-default)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        alignItems: 'center',
        textAlign: 'center',
      }}
    >
      <span aria-hidden="true" style={{ fontSize: 40, lineHeight: '48px' }}>{emoji}</span>
      <span style={{ fontWeight: 600, fontSize: 16, lineHeight: '24px' }}>{judul}</span>
      {pesan ? (
        <span style={{ maxWidth: 420, fontSize: 13, lineHeight: '18px', color: 'var(--color-text-secondary)' }}>
          {pesan}
        </span>
      ) : null}
      {aksi ? <div style={{ marginTop: 8 }}>{aksi}</div> : null}
    </div>
  );
}

export function PesanGalat({ error }: { error: unknown }) {
  const pesan = error instanceof Error ? error.message : String(error);
  return (
    <div
      role="alert"
      style={{
        padding: '12px 16px',
        borderRadius: 12,
        background: 'var(--color-bg-danger-subtle)',
        color: 'var(--color-text-danger)',
        fontSize: 13,
        lineHeight: '18px',
      }}
    >
      {pesan}
    </div>
  );
}
