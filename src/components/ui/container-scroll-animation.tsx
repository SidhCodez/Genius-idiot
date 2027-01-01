import React, { useRef } from 'react';
import { useScroll, useTransform, useReducedMotion, motion } from 'framer-motion';
import type { MotionValue } from 'framer-motion';

/**
 * Scroll-linked 3D card reveal.
 *
 * Adapted from the Aceternity "Container Scroll Animation" component.
 * The geometry/scroll behaviour is unchanged; the chrome is themed with the
 * /welcome design tokens (near-black device frame, warm cream screen, warm
 * layered shadow) so it sits inside the page instead of fighting it.
 */
export const ContainerScroll = ({
  titleComponent,
  children,
}: {
  titleComponent: string | React.ReactNode;
  children: React.ReactNode;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
  });
  const [isMobile, setIsMobile] = React.useState(false);
  const reduceMotion = useReducedMotion();

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  const scaleDimensions = () => {
    return isMobile ? [0.7, 0.9] : [1.05, 1];
  };

  const rotate = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [20, 0]);
  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [1, 1] : scaleDimensions(),
  );
  const translate = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [0, -100]);

  return (
    <div
      className="relative flex h-[52rem] items-center justify-center p-2 md:h-[68rem] md:p-20"
      ref={containerRef}
    >
      <div
        className="relative w-full py-10 md:py-32"
        style={{
          perspective: '1000px',
        }}
      >
        <Header translate={translate} titleComponent={titleComponent} />
        <Card rotate={rotate} translate={translate} scale={scale}>
          {children}
        </Card>
      </div>
    </div>
  );
};

export const Header = ({
  translate,
  titleComponent,
}: {
  translate: MotionValue<number>;
  titleComponent: React.ReactNode;
}) => {
  return (
    <motion.div
      style={{
        translateY: translate,
      }}
      className="mx-auto max-w-5xl text-center"
    >
      {titleComponent}
    </motion.div>
  );
};

export const Card = ({
  rotate,
  scale,
  children,
}: {
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  translate: MotionValue<number>;
  children: React.ReactNode;
}) => {
  return (
    <motion.div
      style={{
        rotateX: rotate,
        scale,
        boxShadow:
          'inset 0 0 0 1px rgb(255 255 255 / 0.12), 0 2px 8px -4px rgb(80 30 5 / 0.3), 0 40px 80px -40px rgb(80 30 5 / 0.45), 0 84px 120px -60px rgb(80 30 5 / 0.35)',
      }}
      className="mx-auto -mt-10 h-[24rem] w-full max-w-5xl rounded-[30px] border-[8px] border-[#140A05] bg-[#140A05] p-2 md:-mt-12 md:h-[38rem] md:p-3"
    >
      {/* Cream matte + inset photo well: gives the image a real frame. */}
      <div className="h-full w-full overflow-hidden rounded-[22px] bg-[#F8F4EE] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] md:p-4">
        <div className="h-full w-full overflow-hidden rounded-[14px] ring-1 ring-[#140A05]/10 md:rounded-[16px]">
          {children}
        </div>
      </div>
    </motion.div>
  );
};
