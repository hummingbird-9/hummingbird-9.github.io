self.addEventListener('install', () => {
	self.skipWaiting();
});

self.addEventListener('activate', event => {
	event.waitUntil(self.clients.claim());
});

function clientState(client) {
	return new Promise(resolve => {
		const channel = new MessageChannel();
		let done = false;
		const finish = value => {
			if (done) return;
			done = true;
			clearTimeout(timer);
			resolve(value || null);
		};
		const timer = setTimeout(() => finish(null), 250);
		channel.port1.onmessage = event => finish(event.data || null);
		try {
			client.postMessage({ type: 'humming-notify-state-request' }, [channel.port2]);
		} catch (_) {
			finish(null);
		}
	});
}

self.addEventListener('push', event => {
	event.waitUntil((async () => {
		let data = {};
		try {
			data = event.data ? event.data.json() : {};
		} catch (_) {
			data = { body: event.data ? event.data.text() : '' };
		}
		if (!data || typeof data !== 'object') data = {};
		const roomKey = typeof data.roomKey === 'string' ? data.roomKey : '';
		let clients = [];
		try {
			clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
		} catch (_) {}
		if (clients.length) {
			const states = await Promise.all(clients.map(clientState));
			const alreadyViewing = states.some(state => state && state.focused && !state.hidden && (!roomKey || state.roomKey === roomKey));
			if (alreadyViewing) return;
		}
		const icon = new URL('./hummingchat-icn.jpg', self.registration.scope).href;
		await self.registration.showNotification(data.title || 'HummingChat', {
			body: data.body || 'New message',
			tag: data.tag || 'hummingchat',
			icon,
			badge: icon,
			data: { roomKey }
		});
	})());
});

self.addEventListener('notificationclick', event => {
	event.notification.close();
	const data = event.notification.data || {};
	event.waitUntil((async () => {
		const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
		const scope = self.registration.scope;
		for (const client of list) {
			if (!client.url.startsWith(scope)) continue;
			try {
				await client.focus();
			} catch (_) {}
			if (data.roomKey) {
				try {
					client.postMessage({ type: 'humming-notify-open', roomKey: data.roomKey });
				} catch (_) {}
			}
			return;
		}
		const url = new URL('./', scope);
		if (data.roomKey) url.searchParams.set('room', data.roomKey);
		await self.clients.openWindow(url.href);
	})());
});
