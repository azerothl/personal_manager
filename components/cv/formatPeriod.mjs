const month = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

export function formatPeriod(range) {
    const [start, end] = range ?? [];
    if (!(start instanceof Date) || !Number.isFinite(start.getTime())) return '';
    const from = month.format(start);
    if (!(end instanceof Date) || !Number.isFinite(end.getTime())) return `depuis ${from}`;
    const to = month.format(end);
    return from === to ? from : `de ${from} à ${to}`;
}
