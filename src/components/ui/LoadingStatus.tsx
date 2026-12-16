import { SpinnerIcon } from './icons';

export function LoadingStatus({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <div className={className ? `nb-loading-status ${className}` : 'nb-loading-status'} role="status">
      <SpinnerIcon />
      <span>{children}</span>
    </div>
  );
}
