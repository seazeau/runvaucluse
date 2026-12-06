'use client';

import type { ReactNode } from 'react';

interface TrackedRegistrationLinkProps {
  href: string;
  className?: string;
  raceSlug: string;
  raceName: string;
  platform?: string;
  children: ReactNode;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export default function TrackedRegistrationLink({
  href,
  className,
  raceSlug,
  raceName,
  platform,
  children,
}: TrackedRegistrationLinkProps) {
  const handleClick = () => {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', 'click_inscription_course', {
        race_slug: raceSlug,
        race_name: raceName,
        platform: platform || 'Site officiel',
        link_url: href,
      });
    }
  };

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={handleClick}
    >
      {children}
    </a>
  );
}
