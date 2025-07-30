import type { HTMLAttributes } from 'react';

export function Logo(props: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className="flex items-center gap-2" {...props}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-primary"
      >
        <path
          d="M14 4.00001C14 4.00001 12 2.00001 8.5 2.00001C5.5 2.00001 3.5 4.00001 3.5 6.50001C3.5 9.00001 5.5 11 8.5 11H12.5M14 4.00001V12M14 4.00001H17.5C19.5 4.00001 20.5 5.50001 20.5 7.00001C20.5 8.50001 19.5 10 17.5 10H15.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M3.5 16.16V13H12.5V16.16C12.5 18.4714 12.5 19.6271 11.8284 20.3107C11.1569 20.9942 10.019 20.9942 7.74313 20.9942C5.46726 20.9942 4.32932 20.9942 3.65779 20.3107C3 19.6271 3 18.4714 3 16.16L3.5 16.16Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <path
          d="M16 13V21"
          stroke="hsl(var(--accent))"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M20 13V21"
          stroke="hsl(var(--accent))"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-bold text-xl text-primary"><span className="text-accent">I</span>voir<span className="text-accent">C</span>onnec<span className="text-accent">T</span></span>
    </div>
  );
}
