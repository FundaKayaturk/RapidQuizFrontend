export function formatNumber(value: number): string {
  return value.toLocaleString('tr-TR')
}

/** 1840 -> "1,8 sn" */
export function formatSeconds(ms: number): string {
  const seconds = (ms / 1000).toLocaleString('tr-TR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return `${seconds} sn`
}
