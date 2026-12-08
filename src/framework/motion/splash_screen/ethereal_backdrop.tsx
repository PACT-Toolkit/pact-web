import { Component as EtherealShadow } from '@/src/components/ui/etheral-shadow';

export const EtherealBackdrop = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute -inset-8 -z-10 blur-xl"
  >
    <EtherealShadow
      color="rgba(128, 128, 128, 1)"
      animation={{ scale: 100, speed: 90 }}
      noise={{ opacity: 0.4, scale: 0.8 }}
      sizing="fill"
    />
  </div>
);
