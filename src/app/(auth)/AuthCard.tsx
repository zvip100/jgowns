import type { ReactNode } from 'react';

type AuthCardProps = { children: ReactNode };

export default function AuthCard({ children }: AuthCardProps) {
  return (
    <div className="mx-auto mt-12 max-w-md sm:mt-20">
      <div className="surface-panel hairline stagger-rise rounded-[1.7rem] p-7 sm:p-9">
        {children}
      </div>
    </div>
  );
}
