export function formatKES(amount: number): string {
    if (Number.isInteger(amount)) {
        return `KES ${amount.toLocaleString('en-KE')}`;
    }
    return `KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function today(): string {
    return new Date().toISOString().split('T')[0];
}
