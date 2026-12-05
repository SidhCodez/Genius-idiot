import type { ReactNode } from 'react';

type DeviceMockupProps = {
  /** Content rendered inside the phone screen. Ignored when `imageSrc` is set. */
  children?: ReactNode;
  /** Optional image to frame instead of children. */
  imageSrc?: string;
  imageAlt?: string;
  className?: string;
  screenClassName?: string;
};

/**
 * Studio-lit 3D phone mockup that frames any image or content.
 *
 * Equivalent to the React Bits Pro "Device" component (the Pro registry is
 * license-gated), built with the /welcome design tokens. The tilt is pure CSS
 * and flattens under `prefers-reduced-motion`.
 */
export default function DeviceMockup({
  children,
  imageSrc,
  imageAlt = '',
  className = '',
  screenClassName = '',
}: DeviceMockupProps) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      {/* Studio glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[118%] w-[118%] rounded-full bg-[radial-gradient(closest-side,rgba(255,91,20,0.22),rgba(255,91,20,0.06)_55%,transparent_76%)] blur-2xl"
      />
      {/* Contact shadow on the floor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-4%] h-10 w-[72%] rounded-[100%] bg-[#140A05]/20 blur-2xl"
      />

      <div className="device-tilt relative w-[clamp(228px,23vw,308px)]">
        {/* Hardware buttons */}
        <span aria-hidden="true" className="absolute -left-[3px] top-[21%] h-9 w-[3px] rounded-full bg-[#2a1a12]" />
        <span aria-hidden="true" className="absolute -left-[3px] top-[33%] h-14 w-[3px] rounded-full bg-[#2a1a12]" />
        <span aria-hidden="true" className="absolute -right-[3px] top-[27%] h-16 w-[3px] rounded-full bg-[#2a1a12]" />

        {/* Bezel */}
        <div className="relative rounded-[3rem] border border-white/10 bg-gradient-to-b from-[#261812] to-[#140A05] p-[10px] shadow-[0_2px_6px_rgba(20,10,5,0.28),0_40px_80px_-30px_rgba(80,30,5,0.55),0_90px_130px_-55px_rgba(80,30,5,0.4)]">
          {/* Screen */}
          <div className={`relative overflow-hidden rounded-[2.35rem] bg-[#F8F4EE] ${screenClassName}`}>
            {/* Dynamic island */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-2.5 z-30 h-[18px] w-[76px] -translate-x-1/2 rounded-full bg-[#140A05]"
            />

            <div className="relative aspect-[9/19] w-full">
              {imageSrc ? (
                <img
                  src={imageSrc}
                  alt={imageAlt}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  draggable={false}
                />
              ) : (
                children
              )}
            </div>

            {/* Glass glare + inner rim */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-tr from-transparent via-white/0 to-white/25"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 rounded-[2.35rem] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
