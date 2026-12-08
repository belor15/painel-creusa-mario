import { useSearch } from '@tanstack/react-router'
import { lerPessoa } from '#/lib/pessoa.ts'
import type { Pessoa } from '#/lib/pessoa.ts'

export function usePessoa(): Pessoa {
  const s = useSearch({ strict: false })
  return lerPessoa(s.p)
}
