const base = process.env.EXPO_PUBLIC_API_BASE_URL;

export async function postAppActivity(token, endpoint, data = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(`${base}/api/v1/app-activity/${endpoint}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
            signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Activity request failed (${response.status})`);
    } finally {
        clearTimeout(timeout);
    }
}
