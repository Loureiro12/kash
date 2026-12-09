/**
 * Análise do mês pela IA (aba Análise no app, Análise na web): quando a última foi gerada.
 * "hoje às 14:20" / "ontem às 9:05" / "em 12/11".
 */
export function analysisGeneratedLabel(iso: string, today: Date): string {
  const d = new Date(iso);
  const time = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(today) - startOf(d)) / 86_400_000);
  if (days <= 0) return `hoje às ${time}`;
  if (days === 1) return `ontem às ${time}`;
  return `em ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}
