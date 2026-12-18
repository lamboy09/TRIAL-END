'use client';

import { CSSProperties, useEffect, useState } from 'react';
import { Icon } from '@iconify-icon/react';
import { resolveIconName, toIconifyName } from '@/lib/icons';

interface SubscriptionIconProps {
  icon?: string | null;
  /** Used for the letter-avatar fallback when the icon cannot be found. */
  name?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Renders a subscription icon from any user input (MDI name, service alias or
 * full Iconify name). If the icon cannot be resolved, renders a letter avatar
 * instead of leaving an empty box.
 */
export default function SubscriptionIcon({
  icon,
  name,
  className,
  style,
}: SubscriptionIconProps) {
  const [resolved, setResolved] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setChecked(false);
    setResolved(null);

    resolveIconName(icon).then(result => {
      if (!cancelled) {
        setResolved(result);
        setChecked(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [icon]);

  if (checked && !resolved) {
    const initial = (name || icon || '?').trim().charAt(0).toUpperCase() || '?';
    return (
      <span
        className={className}
        aria-label={name ? `${name} icon` : undefined}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '1em',
          height: '1em',
          fontWeight: 700,
          lineHeight: 1,
          ...style,
        }}
      >
        {initial}
      </span>
    );
  }

  const iconName = resolved || toIconifyName(icon) || 'mdi:help-circle';
  return <Icon icon={iconName} className={className} style={style} />;
}
