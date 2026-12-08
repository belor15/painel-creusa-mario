import { useRouter } from '@tanstack/react-router'
import type { ErrorComponentProps } from '@tanstack/react-router'
import { RefreshCwIcon, TriangleAlertIcon } from 'lucide-react'
import { Button } from '#/components/ui/button.tsx'

export function Erro({ reset }: ErrorComponentProps) {
  const router = useRouter()
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
        <TriangleAlertIcon className="size-7" />
      </span>
      <h1 className="text-2xl font-semibold">Não deu para carregar agora</h1>
      <p className="text-lg text-muted-foreground">
        Confira a internet e tente de novo. Se continuar, avise a Fernanda.
      </p>
      <Button
        size="lg"
        className="h-12 px-6 text-lg"
        onClick={() => {
          reset()
          void router.invalidate()
        }}
      >
        <RefreshCwIcon className="size-5" />
        Tentar de novo
      </Button>
    </div>
  )
}
