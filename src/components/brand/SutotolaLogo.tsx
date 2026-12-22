'use client';

import React from 'react';

interface SutotolaLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom iconic 40×40 speech-bubble logo inspired by Badamtola's playful vector mark,
 * crafted for BUTEX's "সুতোতলা" (Sutotola): a warm terracotta-red yarn-spool chat bubble.
 */
export function SutotolaLogo({ size = 38, className = '' }: SutotolaLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Speech bubble body with bottom-left tail */}
      <path
        d="M8 6.5C8 4.567 9.567 3 11.5 3H30.5C33.538 3 36 5.462 36 8.5V25.5C36 28.538 33.538 31 30.5 31H15.2L7.4 36.6C6.62 37.16 5.55 36.52 5.7 35.58L6.8 29.2C5.08 28.08 4 26.15 4 24V10.5C4 8.29 5.79 6.5 8 6.5Z"
        fill="#C6432B"
      />
      {/* Stylized Cream Yarn Spool inside bubble */}
      <rect x="11.5" y="9" width="17" height="3.2" rx="1.6" fill="#FFF4DC" />
      <rect x="11.5" y="21.8" width="17" height="3.2" rx="1.6" fill="#FFF4DC" />
      <rect x="14.2" y="12.2" width="11.6" height="9.6" fill="#FFF4DC" fillOpacity="0.22" />
      {/* Criss-cross golden-cream woven threads */}
      <path
        d="M14.5 14L25.5 17.5M14.5 17.5L25.5 21M25.5 14L14.5 17.5M25.5 17.5L14.5 21"
        stroke="#FFD25E"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Playful loose trailing thread */}
      <path
        d="M26 20.5C29.5 20.8 31 23 32.8 22.6"
        stroke="#FFF4DC"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
