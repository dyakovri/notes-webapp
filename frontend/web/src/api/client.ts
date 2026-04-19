import createClient from "openapi-fetch";
import type { paths } from "./schema";

let accessToken: string | null = null;

const BASE_URL = import.meta.env.VITE_API_URL ?? "";
const MAX_RETRIES = 5;
const RETRY_BASE_DELAY = 200;

function delay(ms: number) {
	return new Promise(resolve => setTimeout(resolve, ms));
}

// Функция для обновления токена через refresh token в куках
async function refreshAccessToken(retries = 0): Promise<string> {
	try {
		const resp = await fetch(`${BASE_URL}/api/v1/auth/refresh`, {
			method: "POST",
			credentials: "include",
		});

		if (resp.status === 401) {
			// refresh token недействителен — редирект на OIDC
			const redirectResp = await fetch(`${BASE_URL}/api/v1/auth/login`);
			const { authorization_url } = await redirectResp.json();
			window.location.href = authorization_url;
			throw new Error("Redirecting to OIDC login...");
		}

		if (!resp.ok) {
			throw new Error(`Failed to refresh token, status ${resp.status}`);
		}

		const data = await resp.json();
		accessToken = data.access_token;
		return accessToken!;
	} catch (err) {
		if (retries < MAX_RETRIES) {
			await delay(RETRY_BASE_DELAY * 2 ** retries);
			return refreshAccessToken(retries + 1);
		}
		accessToken = null;
		throw err;
	}
}

// Создаём клиент openapi-fetch с нашим кастомным fetch
export const apiClient = createClient<paths>({ baseUrl: BASE_URL });

apiClient.use({
	async onRequest({ request }) {
		if (!accessToken) {
			await refreshAccessToken();
		}

		request.headers.set("Authorization", `Bearer ${accessToken}`);
		return request;
	},
});

apiClient.use({
	async onResponse({ request, response }) {
		// Обработка 401 → refresh + повтор
		if (response.status === 401 && !request.url.endsWith("/auth/token")) {
			await refreshAccessToken();

			const newRequest = new Request(request);
			newRequest.headers.set("Authorization", `Bearer ${accessToken}`);

			return fetch(newRequest);
		}

		// Retry для 5xx
		if (response.status >= 500) {
			for (let i = 0; i < MAX_RETRIES; i++) {
				await delay(RETRY_BASE_DELAY * 2 ** i);

				const retryRequest = new Request(request);
				const retryResponse = await fetch(retryRequest);

				if (retryResponse.ok) {
					return retryResponse;
				}
			}
		}

		return response;
	},
});

// Функция для установки токена вручную (например после логина)
export function setAuthToken(token: string | null) {
	accessToken = token;
}
