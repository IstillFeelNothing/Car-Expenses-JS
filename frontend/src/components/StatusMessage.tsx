import type { ReactNode } from 'react'

interface StatusMessageProps {
  kind: 'loading' | 'empty' | 'error'
  children: ReactNode
  action?: ReactNode
}

export function StatusMessage({ kind, children, action }: StatusMessageProps) {
  return (
    <div
      className={`status status-${kind}`}
      role={kind === 'error' ? 'alert' : 'status'}
      aria-live="polite"
    >
      <span>{children}</span>
      {action}
    </div>
  )
}
