import { createFileRoute } from '@tanstack/react-router'
import { AppLogo } from '#/components/AppLogo.tsx'

export const Route = createFileRoute('/sem-acesso')({
  component: SemAcessoPagina,
})

function SemAcessoPagina() {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-5 rounded-3xl border bg-card p-8 text-center shadow-sm">
        <div className="flex justify-center">
          <AppLogo withName size="lg" />
        </div>
        <h1 className="text-2xl font-semibold">Este aparelho ainda não tem acesso</h1>
        <p className="text-lg text-muted-foreground">
          Abra o link de acesso que a Fernanda mandou para você. Depois disso o
          painel abre direto, sem senha.
        </p>
      </div>
    </div>
  )
}
