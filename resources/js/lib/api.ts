const getCsrfToken = (): string => {
    return (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content ?? '';
};

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(url, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': getCsrfToken(),
            Accept: 'application/json',
            ...options.headers,
        },
    });

    if (!res.ok) {
        const error = await res.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(error.message ?? 'Request failed');
    }

    return res.json() as Promise<T>;
}

export const api = {
    get: <T>(url: string) => request<T>(url),

    post: <T>(url: string, data: unknown) =>
        request<T>(url, {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    put: <T>(url: string, data: unknown) =>
        request<T>(url, {
            method: 'PUT',
            body: JSON.stringify(data),
        }),

    delete: <T>(url: string) => request<T>(url, { method: 'DELETE' }),

    upload: <T>(url: string, formData: FormData) =>
        fetch(url, {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': getCsrfToken(),
                Accept: 'application/json',
            },
            body: formData,
        }).then(async (res) => {
            if (!res.ok) {
                const error = await res.json().catch(() => ({ message: 'Upload failed' }));
                throw new Error(error.message ?? 'Upload failed');
            }
            return res.json() as Promise<T>;
        }),
};
