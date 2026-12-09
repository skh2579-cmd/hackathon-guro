import type { ReactNode } from "react";

type ContainerProps = {
  children: ReactNode;
  className?: string;
};

// 최대 폭 1440px (spec §4.4 Desktop 기준) + 반응형 좌우 여백
export function Container({ children, className = "" }: ContainerProps) {
  return (
    <div className={`mx-auto w-full max-w-[1440px] px-5 md:px-10 lg:px-16 ${className}`}>
      {children}
    </div>
  );
}
