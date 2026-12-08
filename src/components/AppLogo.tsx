import { APP_NAME } from '#/lib/app.ts'
import { cn } from '#/lib/utils.ts'

type Size = 'sm' | 'md' | 'lg'
const SQUARES: Record<Size, string> = { sm: 'size-5', md: 'size-6', lg: 'size-8' }

export function AppLogo({
  surface = 'page',
  withName = false,
  size = 'md',
  className,
}: {
  surface?: 'page' | 'sidebar'
  withName?: boolean
  size?: Size
  className?: string
}) {
  return (
    <span className={cn('flex max-w-full min-w-0 items-center gap-2', className)}>
      <img
        src="./logo.png"
        alt={withName ? '' : APP_NAME}
        className={cn('shrink-0 rounded-md object-contain', SQUARES[size])}
      />
      {withName ? (
        <span
          className={cn(
            'truncate font-medium',
            surface === 'sidebar' && 'group-data-[collapsible=icon]:hidden',
          )}
        >
          {APP_NAME}
        </span>
      ) : null}
    </span>
  )
}
