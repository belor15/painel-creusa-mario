import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createHashHistory, createRouter } from '@tanstack/react-router'
import { routeTree } from './routeTree.gen'
import { iniciarChave } from '#/lib/auth.ts'
import { aoAtualizar } from '#/lib/api.ts'
import './styles.css'

iniciarChave()

const router = createRouter({
  routeTree,
  history: createHashHistory(),
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
  scrollRestoration: true,
})

aoAtualizar(() => void router.invalidate())
window.addEventListener('focus', () => void router.invalidate())

/**
 * O iPhone guarda a página por alguns minutos. Aqui o app confere se saiu
 * versão nova no site e, se saiu, recarrega sozinho com a versão nova.
 */
function scriptAtual(html: string): string {
  return html.match(/assets\/index-[^"']+\.js/)?.[0] ?? ''
}
const meuScript = scriptAtual(document.documentElement.outerHTML)
async function conferirVersao() {
  if (!meuScript) return
  try {
    const r = await fetch(`./index.html?v=${Date.now()}`, { cache: 'no-store' })
    if (!r.ok) return
    const novo = scriptAtual(await r.text())
    if (novo && novo !== meuScript) {
      const u = new URL(location.href)
      u.searchParams.set('v', String(Date.now()))
      location.replace(u.toString())
    }
  } catch {
    // sem internet: segue com a versão guardada
  }
}
void conferirVersao()

// Para o Android oferecer "Instalar app" (abre em tela cheia, como no iPhone).
if ('serviceWorker' in navigator) {
  void navigator.serviceWorker.register('./sw.js').catch(() => {})
}
window.addEventListener('focus', () => void conferirVersao())
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void conferirVersao()
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
