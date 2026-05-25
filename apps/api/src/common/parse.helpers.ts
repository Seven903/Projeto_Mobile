export function parseOptionalFloat(val: string | undefined): number | undefined {
  if (val === undefined || val === '') return undefined
  const n = parseFloat(val)
  return isNaN(n) ? undefined : n
}

export function parseOptionalInt(val: string | undefined): number | undefined {
  if (val === undefined || val === '') return undefined
  const n = parseInt(val, 10)
  return isNaN(n) ? undefined : n
}

export function parseOptionalBool(val: string | undefined): boolean | undefined {
  if (val === undefined || val === '') return undefined
  return val === 'true'
}
