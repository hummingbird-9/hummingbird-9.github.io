import bannedWords from "../../chat/banned.json";

const MAX_NAME = 24;
const MAX_TEXT = 1000;
const MAX_HISTORY = 100;
const MAX_STORED = 250;
const MIN_GAP_MS = 1000;
const RATE_WINDOW_MS = 10000;
const RATE_MAX = 8;
const MAX_PAYLOAD = 20000;
const MAX_AVATAR_DATA = 120000;
const MAX_SERVER_ICON_DATA = 120000;
const MAX_SERVER_TIERS = 12;
const MAX_SERVER_CHANNELS = 60;
const TIER_PERMISSIONS = Object.freeze(["moderate", "channels", "settings"]);
const PUBLIC_VOICE_SEEDED_KEY = "public:voice-seeded";
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const DEFAULT_MEDIA_BYTES = 2 * 1024 * 1024;
const UPLOAD_CHUNK_CHARS = 100000;
const MAX_UPLOAD_CHUNKS = Math.ceil((MAX_UPLOAD_BYTES * 4 / 3 + 4) / UPLOAD_CHUNK_CHARS);
const PROFILE_FONTS = ["serif", "mono", "rounded", "comic", "display"];
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const TICKET_MS = 60 * 1000;
const PBKDF2_ITERATIONS = 100000;
const MSG_PREFIX = "m:";
const FILTER_MESSAGE = "Keep messages PG-13. Remove the bad word and try again.";
const FILTER_NAME_MESSAGE = "Keep names PG-13 and try again.";
const DATA_NAME = "main";
const INTERNAL_HEADER = "x-chat-internal";
const RESERVED_USERNAMES = ["anonymous"];
const PUBLIC_SERVER_ID = "public";
const PUBLIC_ROOM_PREFIX = "server:" + PUBLIC_SERVER_ID + ":";
const PUBLIC_MOD_USERNAME = "hummingbird-9";
const PUBLIC_CHANNELS_KEY = "public:channels";
const RESTRICTED_CHANNEL_ID = "website-updates";
const MAX_PUBLIC_CHANNELS = 30;
const MAX_REACTIONS = 24;
const DEFAULT_PUBLIC_CHANNELS = Object.freeze([
	{ id: "general", name: "general", topic: "Talk about anything", restricted: false, postMode: "all", media: true, type: "text" },
	{ id: "voice", name: "general-voice", topic: "Join and talk", restricted: false, postMode: "all", media: false, type: "voice" },
	{ id: "memes", name: "memes", topic: "Share the best memes", restricted: false, postMode: "all", media: true, type: "text" },
	{ id: RESTRICTED_CHANNEL_ID, name: RESTRICTED_CHANNEL_ID, topic: "News about the website", restricted: true, postMode: "mods", media: true, type: "text" },
	{ id: "help", name: "help", topic: "Ask for help", restricted: false, postMode: "all", media: true, type: "text" },
	{ id: "off-topic", name: "off-topic", topic: "Random chat", restricted: false, postMode: "all", media: true, type: "text" }
]);
const EMOJI_SEQUENCE = /^(?:\p{Extended_Pictographic}(?:[\u{1F3FB}-\u{1F3FF}]|\uFE0F|\uFE0E)?(?:\u200D\p{Extended_Pictographic}(?:[\u{1F3FB}-\u{1F3FF}]|\uFE0F|\uFE0E)?)*[\u{E0020}-\u{E007F}]*|[\u{1F1E6}-\u{1F1FF}]{1,2}|[0-9#*]\uFE0F?\u20E3|[\u{1F3FB}-\u{1F3FF}])$/u;
const ROLES = ["moderator", "owner"];
const GUEST_ACCOUNT_NAME_MESSAGE = "That name belongs to an account. Log in with it or pick another name.";
const GUEST_DUPLICATE_MESSAGE = "Someone in chat is already using that name. Pick another name.";
const GUEST_SIGNUP_MESSAGE = "Someone in chat is using that name right now. Pick another username.";
const BLOCKED_WORDS = Array.isArray(bannedWords.words) ? bannedWords.words : [];
const GIF_MEDIA_HOSTS = Object.freeze(["static.klipy.com", "static1.klipy.com", "static2.klipy.com"]);
const VAPID_PUBLIC_KEY = "BAkbT3ytTavET7fo9hYX_D6tyGM4nCrbzq-WPZ1ESiZ8iFgKkUhXwsB0KzVuTAv3BQ4nHEYW7THd_j90h4qu2Jo";
const VAPID_SUBJECT = "https://ghp.hummingbird.rf.gd";
const PUSH_TTL_SECONDS = 86400;
const PUSH_RECORD_SIZE = 4096;
let vapidKeyCache = { secret: "", key: null };

const LEET = {
	a: "a4@",
	b: "b8",
	e: "e3",
	g: "g9",
	i: "i1!|",
	l: "l1|",
	o: "o0",
	s: "s5$",
	t: "t7+",
	z: "z2"
};

function charClass(letter) {
	const variants = LEET[letter] || letter;
	return "[" + variants.replace(/[\\\]^-]/g, "\\$&") + "]+";
}

function blockedPattern(word) {
	const letters = [...word];
	let pattern = "(?<![a-z])" + charClass(letters[0]);
	for (const letter of letters.slice(1)) {
		pattern += "[\\W_]*(?:" + charClass(letter) + "|\\*+)";
	}
	return pattern + "(?![a-z])";
}

const BLOCKED_PATTERN = new RegExp(BLOCKED_WORDS.map(blockedPattern).join("|"), "i");
const encoder = new TextEncoder();

function containsBlocked(value) {
	const text = String(value ?? "")
		.normalize("NFKD")
		.replace(/[\u0300-\u036f]/g, "");
	return BLOCKED_PATTERN.test(text);
}

function originAllowed(origin) {
	if (!origin) return false;
	try {
		const url = new URL(origin);
		if (url.protocol === "https:") return true;
		return url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
	} catch (_) {
		return false;
	}
}

function cleanText(value) {
	return String(value ?? "")
		.replace(/\r\n?/g, "\n")
		.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{4,}/g, "\n\n\n")
		.trim();
}

function cleanName(value) {
	const name = String(value ?? "")
		.replace(/[\u0000-\u001f\u007f]/g, " ")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, MAX_NAME);
	return name || "Anonymous";
}

function isPublicModerator(username) {
	return String(username ?? "").trim().toLowerCase() === PUBLIC_MOD_USERNAME;
}

function serverModerators(server) {
	const list = Array.isArray(server && server.moderators) ? server.moderators : [];
	const ownerId = server && typeof server.ownerId === "string" ? server.ownerId : "";
	const ids = [];
	for (const value of list) {
		const id = cleanUid(value);
		if (!id || id === ownerId || ids.includes(id)) continue;
		ids.push(id);
	}
	return ids;
}

function isServerModerator(server, userId) {
	if (!server || !userId) return false;
	if (server.ownerId === userId) return true;
	return serverModerators(server).includes(userId);
}

function cleanTierId(value) {
	return typeof value === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(value) ? value : "";
}

function normalizeTierPermissions(value) {
	const list = Array.isArray(value) ? value : [];
	return TIER_PERMISSIONS.filter(permission => list.includes(permission));
}

function serverTiers(server) {
	const list = Array.isArray(server && server.tiers) ? server.tiers : [];
	const tiers = [];
	const ids = new Set();
	for (const item of list) {
		if (!item || typeof item !== "object") continue;
		const id = cleanTierId(item.id) || crypto.randomUUID();
		if (ids.has(id)) continue;
		const name = cleanServerText(item.name, 24);
		if (!name) continue;
		ids.add(id);
		tiers.push({
			id,
			name,
			color: normalizeColor(item.color),
			permissions: normalizeTierPermissions(item.permissions)
		});
		if (tiers.length >= MAX_SERVER_TIERS) break;
	}
	return tiers;
}

function serverTierAssignments(server, tiers = serverTiers(server)) {
	const raw = server && server.tierAssignments && typeof server.tierAssignments === "object" ? server.tierAssignments : {};
	const valid = new Set(tiers.map(tier => tier.id));
	const assignments = {};
	for (const [userId, tierId] of Object.entries(raw)) {
		const uid = cleanUid(userId);
		if (!uid || uid === server.ownerId || typeof tierId !== "string" || !valid.has(tierId)) continue;
		assignments[uid] = tierId;
	}
	return assignments;
}

function serverTierFor(server, userId, tiers = serverTiers(server), assignments = null) {
	if (!server || !userId || server.ownerId === userId) return null;
	const map = assignments || serverTierAssignments(server, tiers);
	const tierId = map[userId];
	return tierId ? tiers.find(tier => tier.id === tierId) || null : null;
}

function serverTierPermission(server, userId, permission) {
	if (!server || !userId) return false;
	if (isServerModerator(server, userId)) return true;
	const tier = serverTierFor(server, userId);
	return Boolean(tier && tier.permissions.includes(permission));
}

function isReactionEmoji(value) {
	if (typeof value !== "string" || value.length < 1 || value.length > 24) return false;
	return EMOJI_SEQUENCE.test(value);
}

function publicChannelIdFromRoom(room) {
	if (typeof room !== "string") return "";
	return room.startsWith(PUBLIC_ROOM_PREFIX) ? room.slice(PUBLIC_ROOM_PREFIX.length) : "";
}

function isPublicServerRoom(room) {
	return room === "public" || (typeof room === "string" && room.startsWith(PUBLIC_ROOM_PREFIX));
}

function roomStorageName(room) {
	if (room === "public" || room === PUBLIC_ROOM_PREFIX + "general") return "public";
	return room;
}

function normalizeReactions(value) {
	const clean = {};
	if (!value || typeof value !== "object") return clean;
	for (const [emoji, list] of Object.entries(value)) {
		if (!isReactionEmoji(emoji)) continue;
		const users = Array.isArray(list) ? list.map(cleanUid).filter(Boolean) : [];
		const unique = [...new Set(users)].slice(0, 500);
		if (unique.length) clean[emoji] = unique;
		if (Object.keys(clean).length >= MAX_REACTIONS) break;
	}
	return clean;
}

function cleanReplyText(message) {
	if (!message) return "";
	if (message.explicit === true) return "Hidden message";
	const text = String(message.text ?? "").replace(/\s+/g, " ").trim().slice(0, 140);
	if (!text && message.gif) return "GIF";
	if (!text && message.image) return "Photo";
	return text;
}

function klipyMediaUrl(value) {
	if (typeof value !== "string") return "";
	const raw = value.trim();
	if (!raw || raw.length > 1200) return "";
	try {
		const url = new URL(raw);
		if (url.protocol !== "https:" || !GIF_MEDIA_HOSTS.includes(url.hostname)) return "";
		return raw;
	} catch (_) {
		return "";
	}
}

function cleanGif(value) {
	if (!value || typeof value !== "object") return null;
	const url = klipyMediaUrl(value.url);
	if (!url) return null;
	const width = Math.min(4000, Math.max(0, Math.round(Number(value.width) || 0)));
	const height = Math.min(4000, Math.max(0, Math.round(Number(value.height) || 0)));
	if (!width || !height) return null;
	const title = String(value.title ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
	const slug = typeof value.slug === "string" ? value.slug.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80) : "";
	return { url, width, height, title, slug };
}

function cleanServerName(value) {
	return String(value ?? "")
		.replace(/[\u0000-\u001f\u007f]/g, " ")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, 32);
}

function cleanId(value) {
	return typeof value === "string" && /^[a-zA-Z0-9_-]{8,64}$/.test(value) ? value : "";
}

function cleanUid(value) {
	return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
		? value
		: "";
}

function isStoredMessage(value) {
	return Boolean(value && typeof value === "object" &&
		typeof value.id === "string" &&
		typeof value.name === "string" &&
		typeof value.text === "string" &&
		Number.isFinite(value.time));
}

function bytesToHex(bytes) {
	return [...bytes].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
	const bytes = new Uint8Array(hex.length / 2);
	for (let index = 0; index < bytes.length; index += 1) {
		bytes[index] = parseInt(hex.slice(index * 2, index * 2 + 2), 16);
	}
	return bytes;
}

function randomHex(size = 32) {
	return bytesToHex(crypto.getRandomValues(new Uint8Array(size)));
}

async function sha256Hex(value) {
	const digest = await crypto.subtle.digest("SHA-256", encoder.encode(value));
	return bytesToHex(new Uint8Array(digest));
}

async function hashPassword(password, saltHex, iterations = PBKDF2_ITERATIONS) {
	const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
	const bits = await crypto.subtle.deriveBits({
		name: "PBKDF2",
		salt: hexToBytes(saltHex),
		iterations,
		hash: "SHA-256"
	}, key, 256);
	return bytesToHex(new Uint8Array(bits));
}

function validateUsername(username) {
	if (!/^[A-Za-z0-9_-]{3,20}$/.test(username)) {
		return "Use 3 to 20 letters, numbers, hyphens, or underscores for the username.";
	}
	if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
		return "That username is reserved. Pick another one.";
	}
	if (containsBlocked(username)) {
		return "Pick a different username. That one is not PG-13.";
	}
	return "";
}

function validatePassword(password) {
	if (password.length < 8) return "Use at least 8 characters for the password.";
	if (password.length > 128) return "Use at most 128 characters for the password.";
	return "";
}

function dmRoom(firstId, secondId) {
	return "dm:" + [firstId, secondId].sort().join("|");
}

function avatarUrl(userId, avatar) {
	if (!avatar || !avatar.data) return "";
	return "/api/avatar/" + userId + "?v=" + encodeURIComponent(avatar.v || 0);
}

function normalizeColor(value) {
	const color = String(value ?? "").trim();
	return /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : "";
}

function normalizeFont(value) {
	const font = String(value ?? "").trim().toLowerCase();
	return PROFILE_FONTS.includes(font) ? font : "";
}

function cleanStatus(value) {
	return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
}

function cleanServerText(value, max) {
	return String(value ?? "")
		.replace(/\r\n?/g, "\n")
		.replace(/[\u0000-\u001f\u007f]/g, " ")
		.replace(/\s+/g, " ")
		.trim()
		.slice(0, max);
}

function cleanChannelName(value) {
	return String(value ?? "")
		.trim()
		.toLowerCase()
		.replace(/^#+/, "")
		.replace(/\s+/g, "-")
		.replace(/[^a-z0-9_-]/g, "")
		.slice(0, 24);
}

function channelNameProblem(value) {
	const name = cleanChannelName(value);
	if (!name) return "Use 1 to 24 letters, numbers, hyphens, or underscores for channel names.";
	if (containsBlocked(name)) return "Keep channel names PG-13 and try again.";
	return "";
}

function normalizePostMode(value, fallback = "all") {
	return value === "all" || value === "mods" || value === "none" ? value : fallback;
}

function normalizeChannelType(value) {
	return value === "voice" ? "voice" : "text";
}

function formatMb(bytes) {
	const mb = bytes / (1024 * 1024);
	return (Number.isInteger(mb) ? String(mb) : mb.toFixed(1)) + " MB";
}

function channelSettings(value, existing) {
	const fallbackMode = existing ? existing.postMode : (value && value.restricted ? "mods" : "all");
	const fallbackMedia = existing ? existing.media !== false : true;
	const type = value && value.type !== undefined
		? normalizeChannelType(value.type)
		: normalizeChannelType(existing && existing.type);
	const media = value && typeof value.media === "boolean" ? value.media : fallbackMedia;
	return {
		type,
		postMode: type === "voice" ? "all" : normalizePostMode(value && value.postMode, fallbackMode),
		media: type === "voice" ? false : media
	};
}

function normalizePublicChannel(value) {
	if (!value || typeof value !== "object") return null;
	const id = typeof value.id === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(value.id) ? value.id : "";
	const name = cleanChannelName(value.name);
	if (!id || !name) return null;
	const restricted = id === RESTRICTED_CHANNEL_ID;
	const settings = channelSettings(value, null);
	const type = restricted ? "text" : settings.type;
	return {
		id,
		name,
		topic: cleanServerText(value.topic, 80),
		restricted,
		type,
		postMode: type === "voice" ? "all" : restricted ? "mods" : settings.postMode,
		media: type === "voice" ? false : settings.media,
		createdBy: cleanUid(value.createdBy) || undefined
	};
}

function normalizePublicChannels(value) {
	const out = [];
	const ids = new Set();
	const names = new Set();
	if (!Array.isArray(value)) return out;
	for (const item of value) {
		const channel = normalizePublicChannel(item);
		if (!channel) continue;
		const nameKey = channel.name.toLowerCase();
		if (ids.has(channel.id) || names.has(nameKey)) continue;
		ids.add(channel.id);
		names.add(nameKey);
		out.push(channel);
	}
	return out;
}

function serverChannels(server) {
	const list = Array.isArray(server && server.channels)
		? server.channels
			.filter(channel => channel && typeof channel.id === "string" && typeof channel.name === "string" && channel.name)
			.map(channel => {
				const settings = channelSettings(channel, null);
				return {
					id: channel.id,
					name: channel.name,
					type: settings.type,
					postMode: settings.postMode,
					media: settings.media,
					createdBy: cleanUid(channel.createdBy) || undefined
				};
			})
		: [];
	return list.length ? list : [{ id: "general", name: "general", type: "text", postMode: "all", media: true }];
}

function serverIconUrl(serverId, icon) {
	if (!icon || !icon.data) return "";
	return "/api/server-icon/" + serverId + "?v=" + encodeURIComponent(icon.v || 0);
}

function parseImageData(image, maxLength) {
	if (typeof image !== "string" || !image) return { error: "No image." };
	if (image.length > maxLength) return { error: "That image is too big. Pick a smaller one." };
	const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
	if (!match) return { error: "Use a PNG, JPG, or WebP image." };
	return { record: { type: "image/" + match[1], data: match[2], v: Date.now() } };
}

function parseUploadData(image, maxBytes) {
	if (typeof image !== "string" || !image) return { error: "No image." };
	const match = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
	if (!match) return { error: "Use a PNG, JPG, WebP, or GIF image." };
	const base64 = match[2];
	const padding = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;
	const size = Math.floor(base64.length * 3 / 4) - padding;
	if (size <= 0) return { error: "No image." };
	if (size > maxBytes) return { error: `That image is too big here. Use an image up to ${formatMb(maxBytes)}.` };
	return { type: "image/" + match[1], base64, size };
}

function storedImageResponse(record) {
	if (!record || !record.data) return errorResponse(404, "Not found.");
	let bytes;
	try {
		const binary = atob(record.data);
		bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
	} catch (_) {
		return errorResponse(404, "Not found.");
	}
	return new Response(bytes, {
		status: 200,
		headers: {
			"Content-Type": record.type || "image/webp",
			"Cache-Control": "no-store"
		}
	});
}

function base64UrlToBytes(value) {
	if (typeof value !== "string" || !/^[A-Za-z0-9_-]+={0,2}$/.test(value)) return null;
	const trimmed = value.replace(/=+$/, "");
	try {
		const padded = trimmed.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - trimmed.length % 4) % 4);
		const binary = atob(padded);
		const bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
		return bytes;
	} catch (_) {
		return null;
	}
}

function bytesToBase64Url(bytes) {
	let binary = "";
	for (let index = 0; index < bytes.length; index += 1) binary += String.fromCharCode(bytes[index]);
	return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function concatBytes(...parts) {
	const length = parts.reduce((sum, part) => sum + part.length, 0);
	const out = new Uint8Array(length);
	let offset = 0;
	for (const part of parts) {
		out.set(part, offset);
		offset += part.length;
	}
	return out;
}

async function hmacSha256(keyBytes, dataBytes) {
	const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	return new Uint8Array(await crypto.subtle.sign("HMAC", key, dataBytes));
}

function pushEndpointAllowed(hostname, pathname) {
	const host = String(hostname || "").toLowerCase();
	const path = String(pathname || "");
	if (host === "fcm.googleapis.com" || host.endsWith(".fcm.googleapis.com") || host === "google.com" || host.endsWith(".google.com")) {
		return path.startsWith("/fcm/send/");
	}
	return host === "updates.push.services.mozilla.com" || host === "push.services.mozilla.com" ||
		host === "web.push.apple.com" || host.endsWith(".push.apple.com") ||
		host === "notify.windows.com" || host.endsWith(".notify.windows.com");
}

function normalizePushSubscription(value) {
	if (!value || typeof value !== "object") return null;
	const endpoint = typeof value.endpoint === "string" ? value.endpoint.trim() : "";
	if (!endpoint || endpoint.length > 2048) return null;
	try {
		const url = new URL(endpoint);
		if (url.protocol !== "https:" || !pushEndpointAllowed(url.hostname, url.pathname)) return null;
	} catch (_) {
		return null;
	}
	const keys = value.keys && typeof value.keys === "object" ? value.keys : {};
	const p256dh = typeof keys.p256dh === "string" ? keys.p256dh.trim() : "";
	const auth = typeof keys.auth === "string" ? keys.auth.trim() : "";
	const publicBytes = base64UrlToBytes(p256dh);
	const authBytes = base64UrlToBytes(auth);
	if (!publicBytes || publicBytes.length !== 65 || publicBytes[0] !== 4) return null;
	if (!authBytes || authBytes.length !== 16) return null;
	return { endpoint, keys: { p256dh, auth } };
}

async function getVapidKey(secret) {
	if (vapidKeyCache.secret === secret && vapidKeyCache.key) return vapidKeyCache.key;
	let jwk;
	try {
		jwk = JSON.parse(secret);
	} catch (_) {
		return null;
	}
	try {
		const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
		vapidKeyCache = { secret, key };
		return key;
	} catch (_) {
		return null;
	}
}

async function sendWebPush(record, payload, secret) {
	const endpoint = record && typeof record.endpoint === "string" ? record.endpoint : "";
	if (!endpoint) return { ok: false, gone: true };
	const p256dh = base64UrlToBytes(record.keys && record.keys.p256dh);
	const auth = base64UrlToBytes(record.keys && record.keys.auth);
	if (!p256dh || p256dh.length !== 65 || !auth || auth.length !== 16) return { ok: false, gone: true };
	const vapidKey = await getVapidKey(secret);
	if (!vapidKey) return { ok: false, gone: false };
	let audience;
	try {
		audience = new URL(endpoint).origin;
	} catch (_) {
		return { ok: false, gone: true };
	}
	const ephemeral = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
	const clientKey = await crypto.subtle.importKey("raw", p256dh, { name: "ECDH", namedCurve: "P-256" }, false, []);
	const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: clientKey }, ephemeral.privateKey, 256));
	const asPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));
	const authPrk = await hmacSha256(auth, shared);
	const info = concatBytes(encoder.encode("WebPush: info\0"), p256dh, asPublic);
	const ikm = await hmacSha256(authPrk, concatBytes(info, new Uint8Array([1])));
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const prk = await hmacSha256(salt, ikm);
	const cek = (await hmacSha256(prk, concatBytes(encoder.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
	const nonce = (await hmacSha256(prk, concatBytes(encoder.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
	const aesKey = await crypto.subtle.importKey("raw", cek, { name: "AES-GCM" }, false, ["encrypt"]);
	const plaintext = concatBytes(encoder.encode(payload), new Uint8Array([2]));
	const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, aesKey, plaintext));
	const recordSize = new Uint8Array(4);
	new DataView(recordSize.buffer).setUint32(0, PUSH_RECORD_SIZE);
	const body = concatBytes(salt, recordSize, new Uint8Array([asPublic.length]), asPublic, cipher);
	const header = bytesToBase64Url(encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
	const claims = bytesToBase64Url(encoder.encode(JSON.stringify({
		aud: audience,
		exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
		sub: VAPID_SUBJECT
	})));
	const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, vapidKey, encoder.encode(header + "." + claims)));
	const jwt = header + "." + claims + "." + bytesToBase64Url(signature);
	let response;
	try {
		response = await fetch(endpoint, {
			method: "POST",
			headers: {
				"Authorization": "vapid t=" + jwt + ", k=" + VAPID_PUBLIC_KEY,
				"Content-Encoding": "aes128gcm",
				"Content-Type": "application/octet-stream",
				"TTL": String(PUSH_TTL_SECONDS)
			},
			body
		});
	} catch (_) {
		return { ok: false, gone: false };
	}
	if (response.status === 404 || response.status === 410) return { ok: false, gone: true, status: response.status };
	return { ok: response.ok, gone: false, status: response.status };
}

function jsonResponse(data, status = 200) {
	return Response.json(data, {
		status,
		headers: { "Cache-Control": "no-store" }
	});
}

function errorResponse(status, error) {
	return jsonResponse({ error }, status);
}

export class ChatRoom {
	constructor(ctx, env) {
		this.ctx = ctx;
		this.env = env;
		this.pendingGuestNames = new Set();
	}

	async fetch(request) {
		const url = new URL(request.url);
		if (url.pathname === "/guest-name-in-use") {
			if (request.headers.get(INTERNAL_HEADER) !== "1") {
				return new Response("Not found.", { status: 404 });
			}
			const name = String(url.searchParams.get("name") || "").trim().toLowerCase();
			return jsonResponse({ inUse: this.guestNameInUse(name) });
		}
		if (url.pathname === "/clear") {
			if (request.headers.get(INTERNAL_HEADER) !== "1") {
				return new Response("Not found.", { status: 404 });
			}
			this.broadcast({ type: "room_deleted" });
			for (const client of this.ctx.getWebSockets()) {
				try {
					client.close(1000, "Room deleted.");
				} catch (_) {}
			}
			await this.ctx.storage.deleteAll();
			return jsonResponse({ ok: true });
		}
		if (url.pathname !== "/ws") {
			return new Response("Not found.", { status: 404 });
		}
		if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
			return new Response("Expected a WebSocket upgrade.", { status: 426 });
		}
		const history = await this.history();
		const [client, server] = Object.values(new WebSocketPair());
		const room = url.searchParams.get("room") || "public";
		const requestedRole = url.searchParams.get("role") || "";
		const state = {
			ip: url.searchParams.get("ip") || "unknown",
			connId: crypto.randomUUID(),
			uid: cleanUid(url.searchParams.get("uid") || ""),
			name: cleanName(url.searchParams.get("uname") || url.searchParams.get("guest") || ""),
			avatar: String(url.searchParams.get("avatar") || "").slice(0, 200),
			color: normalizeColor(url.searchParams.get("ucolor") || ""),
			font: normalizeFont(url.searchParams.get("ufont") || ""),
			room,
			channelName: String(url.searchParams.get("cname") || "").slice(0, 24),
			role: ROLES.includes(requestedRole) ? requestedRole : "",
			tierName: cleanServerText(url.searchParams.get("tname") || "", 24),
			tierColor: normalizeColor(url.searchParams.get("tcolor") || ""),
			canModerate: url.searchParams.get("canmod") === "1",
			voice: false,
			voiceMuted: false
		};
		if (state.uid && isPublicServerRoom(room) && isPublicModerator(state.name)) state.role = "moderator";
		state.moderator = Boolean(state.uid) && (state.role === "moderator" || state.role === "owner" || state.canModerate);
		let issue = "";
		let release = () => {};
		if (state.uid) {
			this.clearGuestName(state.name);
		} else {
			const reservation = await this.reserveGuestName(state.name, null);
			issue = reservation.issue;
			release = reservation.release;
			if (issue) state.name = "Anonymous";
		}
		try {
			this.ctx.acceptWebSocket(server);
			server.serializeAttachment(state);
		} finally {
			release();
		}
		server.send(JSON.stringify({ type: "history", messages: history }));
		if (issue) this.sendError(server, issue);
		return new Response(null, { status: 101, webSocket: client });
	}

	async usernameExists(name) {
		try {
			const stub = this.env.CHAT_DATA.get(this.env.CHAT_DATA.idFromName(DATA_NAME));
			const response = await stub.fetch(new Request("https://chat-data/username-exists?name=" + encodeURIComponent(name), {
				headers: { [INTERNAL_HEADER]: "1" }
			}));
			if (!response.ok) return false;
			const data = await response.json();
			return Boolean(data && data.exists);
		} catch (_) {
			return false;
		}
	}

	guestNameTaken(key, self) {
		for (const client of this.ctx.getWebSockets()) {
			if (client === self) continue;
			let attachment = {};
			try {
				attachment = client.deserializeAttachment() || {};
			} catch (_) {
				continue;
			}
			if (!attachment.uid && String(attachment.name || "").toLowerCase() === key) return true;
		}
		return false;
	}

	guestNameInUse(key) {
		if (!key) return false;
		return this.pendingGuestNames.has(key) || this.guestNameTaken(key, null);
	}

	async reserveGuestName(name, self) {
		const key = String(name || "").trim().toLowerCase();
		if (!key || RESERVED_USERNAMES.includes(key)) return { issue: "", release: () => {} };
		if (this.guestNameTaken(key, self) || this.pendingGuestNames.has(key)) {
			return { issue: GUEST_DUPLICATE_MESSAGE, release: () => {} };
		}
		this.pendingGuestNames.add(key);
		let issue = "";
		try {
			if (await this.usernameExists(name)) issue = GUEST_ACCOUNT_NAME_MESSAGE;
			else if (this.guestNameTaken(key, self)) issue = GUEST_DUPLICATE_MESSAGE;
		} catch (_) {
			this.pendingGuestNames.delete(key);
			throw _;
		}
		return { issue, release: () => this.pendingGuestNames.delete(key) };
	}

	clearGuestName(name) {
		const key = String(name || "").trim().toLowerCase();
		if (!key || RESERVED_USERNAMES.includes(key)) return;
		for (const client of this.ctx.getWebSockets()) {
			let attachment = {};
			try {
				attachment = client.deserializeAttachment() || {};
			} catch (_) {
				continue;
			}
			if (attachment.uid || String(attachment.name || "").toLowerCase() !== key) continue;
			attachment.name = "Anonymous";
			try {
				client.serializeAttachment(attachment);
				this.sendError(client, GUEST_ACCOUNT_NAME_MESSAGE);
			} catch (_) {}
		}
	}

	async history() {
		const stored = await this.ctx.storage.list({
			prefix: MSG_PREFIX,
			reverse: true,
			limit: MAX_HISTORY
		});
		return [...stored.values()].reverse().filter(isStoredMessage);
	}

	async trim() {
		const keys = await this.ctx.storage.list({ prefix: MSG_PREFIX, limit: MAX_STORED + 1 });
		if (keys.size <= MAX_STORED) return;
		const remove = [...keys.keys()].slice(0, keys.size - MAX_STORED);
		await this.ctx.storage.delete(remove);
	}

	async roomRules(state, imageId = "") {
		try {
			const params = new URLSearchParams({
				room: state.room || "public",
				uid: state.uid || "",
				uname: state.name || ""
			});
			if (imageId) params.set("image", imageId);
			const stub = this.env.CHAT_DATA.get(this.env.CHAT_DATA.idFromName(DATA_NAME));
			const response = await stub.fetch(new Request("https://chat-data/room-rules?" + params.toString(), {
				headers: { [INTERNAL_HEADER]: "1" }
			}));
			if (!response.ok) return { canPost: false, postError: "Could not check channel permissions. Try again." };
			return await response.json();
		} catch (_) {
			return { canPost: false, postError: "Could not check channel permissions. Try again." };
		}
	}

	async takeRate(ip, now) {
		const key = "rl:" + await sha256Hex("ip:" + ip);
		const record = (await this.ctx.storage.get(key)) || { lastAt: 0, windowStart: now, count: 0 };
		if (now - record.lastAt < MIN_GAP_MS) {
			return { ok: false, error: "You are sending messages too fast. Wait a moment." };
		}
		if (now - record.windowStart >= RATE_WINDOW_MS) {
			record.windowStart = now;
			record.count = 0;
		}
		if (record.count >= RATE_MAX) {
			return { ok: false, error: "You are sending messages too fast. Wait a few seconds." };
		}
		record.lastAt = now;
		record.count += 1;
		await this.ctx.storage.put(key, record);
		return { ok: true };
	}

	sendError(ws, error, id = "") {
		const payload = id ? { type: "error", error, id } : { type: "error", error };
		try {
			ws.send(JSON.stringify(payload));
		} catch (_) {}
	}

	broadcast(payload) {
		const raw = JSON.stringify(payload);
		for (const client of this.ctx.getWebSockets()) {
			try {
				client.send(raw);
			} catch (_) {}
		}
	}

	async notifyPush(state, message) {
		try {
			const stub = this.env.CHAT_DATA.get(this.env.CHAT_DATA.idFromName(DATA_NAME));
			await stub.fetch(new Request("https://chat-data/push/fanout", {
				method: "POST",
				headers: { "Content-Type": "application/json", [INTERNAL_HEADER]: "1" },
				body: JSON.stringify({
					room: state.room || "public",
					channelName: state.channelName || "",
					senderId: state.uid || "",
					message: {
						id: message.id,
						name: message.name,
						text: message.text,
						uid: message.uid || "",
						time: message.time,
						explicit: message.explicit === true,
						gif: Boolean(message.gif),
						image: Boolean(message.image)
					}
				})
			}));
		} catch (_) {}
	}

	async findMessage(messageId) {
		const id = cleanId(messageId);
		if (!id) return null;
		const stored = await this.ctx.storage.list({ prefix: MSG_PREFIX, limit: MAX_STORED });
		for (const [key, value] of stored) {
			if (isStoredMessage(value) && value.id === id) return { key, message: value };
		}
		return null;
	}

	async webSocketMessage(ws, raw) {
		if (typeof raw !== "string" || raw.length > MAX_PAYLOAD) {
			this.sendError(ws, "Message is too long.");
			return;
		}
		let data;
		try {
			data = JSON.parse(raw);
		} catch (_) {
			this.sendError(ws, "Invalid message.");
			return;
		}
		if (!data || typeof data !== "object") return;
		if (data.type === "message") await this.handleMessage(ws, data);
		else if (data.type === "reaction") await this.handleReaction(ws, data);
		else if (data.type === "edit") await this.handleEdit(ws, data);
		else if (data.type === "delete") await this.handleDelete(ws, data);
		else if (data.type === "voice_watch") this.handleVoiceWatch(ws);
		else if (data.type === "voice_join") this.handleVoiceJoin(ws);
		else if (data.type === "voice_leave") this.handleVoiceLeave(ws);
		else if (data.type === "voice_state") this.handleVoiceState(ws, data);
		else if (data.type === "voice_signal") this.handleVoiceSignal(ws, data);
	}

	voicePeers() {
		const peers = [];
		for (const client of this.ctx.getWebSockets()) {
			let state = {};
			try {
				if (client.readyState !== undefined && client.readyState !== 1) continue;
				state = client.deserializeAttachment() || {};
			} catch (_) {
				continue;
			}
			if (!state.voice || !state.connId) continue;
			peers.push({
				connId: state.connId,
				name: state.name || "Anonymous",
				avatar: state.avatar || "",
				color: state.color || "",
				font: state.font || "",
				role: state.role || "",
				tierName: state.tierName || "",
				tierColor: state.tierColor || "",
				muted: state.voiceMuted === true
			});
		}
		return peers;
	}

	broadcastVoice() {
		this.broadcast({ type: "voice_peers", peers: this.voicePeers() });
	}

	handleVoiceWatch(ws) {
		const state = ws.deserializeAttachment() || {};
		try {
			ws.send(JSON.stringify({ type: "voice_ready", connId: state.connId || "", peers: this.voicePeers() }));
		} catch (_) {}
	}

	handleVoiceJoin(ws) {
		const state = ws.deserializeAttachment() || {};
		state.voice = true;
		state.voiceMuted = false;
		try {
			ws.serializeAttachment(state);
		} catch (_) {}
		this.broadcastVoice();
	}

	handleVoiceLeave(ws) {
		const state = ws.deserializeAttachment() || {};
		state.voice = false;
		state.voiceMuted = false;
		try {
			ws.serializeAttachment(state);
		} catch (_) {}
		this.broadcastVoice();
	}

	handleVoiceState(ws, data) {
		const state = ws.deserializeAttachment() || {};
		if (!state.voice) return;
		state.voiceMuted = data.muted === true;
		try {
			ws.serializeAttachment(state);
		} catch (_) {}
		this.broadcastVoice();
	}

	handleVoiceSignal(ws, data) {
		const state = ws.deserializeAttachment() || {};
		const target = typeof data.to === "string" ? data.to : "";
		const signal = data.data && typeof data.data === "object" ? data.data : null;
		if (!state.connId || !target || !signal) return;
		for (const client of this.ctx.getWebSockets()) {
			if (client === ws) continue;
			let other = {};
			try {
				other = client.deserializeAttachment() || {};
			} catch (_) {
				continue;
			}
			if (!other.voice || other.connId !== target) continue;
			try {
				client.send(JSON.stringify({ type: "voice_signal", from: state.connId, data: signal }));
			} catch (_) {}
			return;
		}
	}

	async handleMessage(ws, data) {
		const id = cleanId(data.id);
		const text = cleanText(data.text);
		const imageId = cleanUid(String(data.imageId ?? ""));
		const rawGif = data.gif !== undefined && data.gif !== null;
		const gif = rawGif ? cleanGif(data.gif) : null;
		if (rawGif && !gif) {
			this.sendError(ws, "That GIF is not supported.", id);
			return;
		}
		if (!text && !imageId && !gif) {
			this.sendError(ws, "Write a message or add an image first.", id);
			return;
		}
		if (text.length > MAX_TEXT) {
			this.sendError(ws, `Messages can be at most ${MAX_TEXT} characters.`, id);
			return;
		}

		const state = ws.deserializeAttachment() || {};
		let name;
		if (state.uid) {
			name = state.name;
		} else {
			name = cleanName(data.name || state.name);
			if (containsBlocked(name)) {
				this.sendError(ws, FILTER_NAME_MESSAGE, id);
				return;
			}
			const reservation = await this.reserveGuestName(name, ws);
			if (reservation.issue) {
				reservation.release();
				this.sendError(ws, reservation.issue, id);
				return;
			}
			try {
				state.name = name;
				ws.serializeAttachment(state);
			} finally {
				reservation.release();
			}
		}
		const rules = await this.roomRules(state, imageId);
		if (!rules.canPost) {
			this.sendError(ws, rules.postError || "You cannot post in that channel.", id);
			return;
		}
		if (imageId) {
			if (!rules.canMedia) {
				this.sendError(ws, rules.mediaError || "Media attachments are turned off in that channel.", id);
				return;
			}
			if (!rules.imageOk) {
				this.sendError(ws, rules.imageError || "That image is no longer available. Send it again.", id);
				return;
			}
		}
		if (gif) {
			if (!state.uid) {
				this.sendError(ws, "Log in to send GIFs.", id);
				return;
			}
			if (!rules.canMedia) {
				this.sendError(ws, rules.mediaError || "Media attachments are turned off in that channel.", id);
				return;
			}
		}
		const blocked = text ? containsBlocked(text) : false;
		if (blocked && data.explicit !== true) {
			this.sendError(ws, FILTER_MESSAGE, id);
			return;
		}

		const now = Date.now();
		const rate = await this.takeRate(state.ip || "unknown", now);
		if (!rate.ok) {
			this.sendError(ws, rate.error, id);
			return;
		}

		let reply;
		const replyTo = cleanId(data.replyTo || "");
		if (replyTo) {
			const target = await this.findMessage(replyTo);
			if (!target) {
				this.sendError(ws, "That message is no longer available to reply to.", id);
				return;
			}
			reply = {
				id: target.message.id,
				name: target.message.name,
				text: cleanReplyText(target.message)
			};
		}

		const color = state.uid ? normalizeColor(state.color) : normalizeColor(data.color);
		const font = state.uid ? normalizeFont(state.font) : normalizeFont(data.font);
		const message = { id: id || crypto.randomUUID(), name, text, time: now };
		if (imageId) {
			message.image = rules.image.url;
			message.imageId = imageId;
		}
		if (gif) message.gif = gif;
		if (blocked) message.explicit = true;
		if (color) message.color = color;
		if (font) message.font = font;
		if (state.uid) {
			message.uid = state.uid;
			if (state.avatar) message.avatar = state.avatar;
		}
		if (state.role) message.role = state.role;
		if (state.tierName) message.tier = { name: state.tierName, color: state.tierColor || "" };
		if (reply) message.reply = reply;
		try {
			const key = MSG_PREFIX + String(now).padStart(13, "0") + ":" + message.id;
			await this.ctx.storage.put(key, message);
			await this.trim();
		} catch (_) {
			this.sendError(ws, "Message could not be saved. Try again.", id);
			return;
		}

		this.broadcast({ type: "message", message });
		const pushTask = this.notifyPush(state, message);
		if (typeof this.ctx.waitUntil === "function") this.ctx.waitUntil(pushTask);
		else await pushTask;
	}

	async handleReaction(ws, data) {
		const state = ws.deserializeAttachment() || {};
		const id = cleanId(data.id);
		if (!state.uid) {
			this.sendError(ws, "Log in to react to messages.", id);
			return;
		}
		const emoji = typeof data.emoji === "string" ? data.emoji : "";
		if (!isReactionEmoji(emoji)) {
			this.sendError(ws, "That reaction is not supported.", id);
			return;
		}
		const found = await this.findMessage(id);
		if (!found) {
			this.sendError(ws, "That message was deleted.", id);
			return;
		}
		const message = found.message;
		const reactions = normalizeReactions(message.reactions);
		if (!reactions[emoji] && Object.keys(reactions).length >= MAX_REACTIONS) {
			this.sendError(ws, "Too many reactions on this message.", id);
			return;
		}
		const users = Array.isArray(reactions[emoji]) ? reactions[emoji] : [];
		const index = users.indexOf(state.uid);
		if (index >= 0) users.splice(index, 1);
		else users.push(state.uid);
		if (users.length) reactions[emoji] = users;
		else delete reactions[emoji];
		if (Object.keys(reactions).length) message.reactions = reactions;
		else delete message.reactions;
		try {
			await this.ctx.storage.put(found.key, message);
		} catch (_) {
			this.sendError(ws, "Could not save that reaction. Try again.", id);
			return;
		}
		this.broadcast({ type: "message_update", message });
	}

	async handleEdit(ws, data) {
		const state = ws.deserializeAttachment() || {};
		const id = cleanId(data.id);
		if (!state.uid) {
			this.sendError(ws, "Log in to edit your messages.", id);
			return;
		}
		const found = await this.findMessage(id);
		if (!found) {
			this.sendError(ws, "That message was deleted.", id);
			return;
		}
		if (found.message.uid !== state.uid) {
			this.sendError(ws, "You can only edit your own messages.", id);
			return;
		}
		const text = cleanText(data.text);
		if (!text) {
			this.sendError(ws, "Write a message first.", id);
			return;
		}
		if (text.length > MAX_TEXT) {
			this.sendError(ws, `Messages can be at most ${MAX_TEXT} characters.`, id);
			return;
		}
		const blocked = containsBlocked(text);
		if (blocked && data.explicit !== true) {
			this.sendError(ws, FILTER_MESSAGE, id);
			return;
		}
		const message = found.message;
		message.text = text;
		if (blocked) message.explicit = true;
		else delete message.explicit;
		message.edited = Date.now();
		try {
			await this.ctx.storage.put(found.key, message);
		} catch (_) {
			this.sendError(ws, "Could not save that edit. Try again.", id);
			return;
		}
		this.broadcast({ type: "message_update", message });
	}

	async handleDelete(ws, data) {
		const state = ws.deserializeAttachment() || {};
		const id = cleanId(data.id);
		if (!state.uid) {
			this.sendError(ws, "Log in to delete messages.", id);
			return;
		}
		const found = await this.findMessage(id);
		if (!found) {
			this.sendError(ws, "That message was already deleted.", id);
			return;
		}
		const own = found.message.uid === state.uid;
		if (!own && state.moderator !== true) {
			this.sendError(ws, "You can only delete your own messages.", id);
			return;
		}
		try {
			await this.ctx.storage.delete(found.key);
		} catch (_) {
			this.sendError(ws, "Could not delete that message. Try again.", id);
			return;
		}
		this.broadcast({ type: "message_delete", id: found.message.id });
	}

	async webSocketClose(ws) {
		try {
			ws.close(1000, "Connection closed.");
		} catch (_) {}
		this.broadcastVoice();
	}

	async webSocketError(ws) {
		try {
			ws.close(1011, "WebSocket error.");
		} catch (_) {}
		this.broadcastVoice();
	}
}

export class ChatData {
	constructor(ctx, env) {
		this.ctx = ctx;
		this.env = env;
	}

	async fetch(request) {
		const url = new URL(request.url);
		if (url.pathname === "/lists-ws") return this.openListsSocket(request);
		try {
			if (url.pathname === "/push/fanout" && request.method === "POST" && request.headers.get(INTERNAL_HEADER) === "1") {
				return await this.handlePushFanout(request);
			}
			return await this.route(request);
		} catch (_) {
			return errorResponse(500, "Something went wrong. Try again.");
		}
	}

	openListsSocket(request) {
		if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
			return new Response("Expected a WebSocket upgrade.", { status: 426 });
		}
		const [client, server] = Object.values(new WebSocketPair());
		this.ctx.acceptWebSocket(server);
		server.send(JSON.stringify({ type: "lists_ready" }));
		return new Response(null, { status: 101, webSocket: client });
	}

	broadcastListsChanged() {
		const raw = JSON.stringify({ type: "lists_changed" });
		for (const client of this.ctx.getWebSockets()) {
			try {
				client.send(raw);
			} catch (_) {}
		}
	}

	async webSocketMessage(ws, raw) {
		if (raw !== "ping") return;
		try {
			ws.send("pong");
		} catch (_) {}
	}

	async webSocketClose(ws) {
		try {
			ws.close(1000, "Connection closed.");
		} catch (_) {}
	}

	async webSocketError(ws) {
		try {
			ws.close(1011, "WebSocket error.");
		} catch (_) {}
	}

	async registerPushSubscription(body, user) {
		const subscription = normalizePushSubscription(body.subscription);
		if (!subscription) return errorResponse(400, "Invalid push subscription.");
		let guestId = "";
		if (!user) {
			guestId = cleanUid(body.guestId || "");
			if (!guestId) return errorResponse(400, "Invalid guest id.");
		}
		const key = "push:" + await sha256Hex(subscription.endpoint);
		const existing = await this.ctx.storage.get(key);
		await this.ctx.storage.put(key, {
			endpoint: subscription.endpoint,
			keys: subscription.keys,
			userId: user ? user.id : "",
			guestId: user ? "" : guestId,
			createdAt: existing && existing.createdAt ? existing.createdAt : Date.now(),
			updatedAt: Date.now()
		});
		return jsonResponse({ ok: true });
	}

	async unregisterPushSubscription(body, user) {
		const endpoint = typeof body.endpoint === "string" ? body.endpoint.trim() : "";
		if (!endpoint) return errorResponse(400, "Missing subscription.");
		const key = "push:" + await sha256Hex(endpoint);
		const record = await this.ctx.storage.get(key);
		if (!record) return jsonResponse({ ok: true });
		const guestId = cleanUid(body.guestId || "");
		if (user) {
			if (record.userId !== user.id) return errorResponse(403, "Not your subscription.");
		} else if (!guestId || record.guestId !== guestId) {
			return errorResponse(403, "Not your subscription.");
		}
		await this.ctx.storage.delete(key);
		return jsonResponse({ ok: true });
	}

	async handlePushFanout(request) {
		let body;
		try {
			body = await request.json();
		} catch (_) {
			return errorResponse(400, "Invalid message.");
		}
		if (!body || typeof body !== "object") return errorResponse(400, "Invalid message.");
		const room = typeof body.room === "string" ? body.room : "public";
		const message = body.message && typeof body.message === "object" ? body.message : null;
		if (!message || typeof message.name !== "string") return errorResponse(400, "Invalid message.");
		const senderId = cleanUid(body.senderId || message.uid || "");
		let allowedUserIds = null;
		let channelLabel = "";
		if (isPublicServerRoom(room)) {
			const channelId = room === "public" ? "general" : publicChannelIdFromRoom(room);
			const channel = (await this.getPublicChannels()).find(item => item.id === channelId);
			channelLabel = "#" + (channel ? channel.name : (String(body.channelName || "").trim() || channelId || "general"));
		} else if (room.startsWith("dm:")) {
			const ids = room.slice(3).split("|").map(cleanUid).filter(Boolean);
			if (ids.length !== 2) return jsonResponse({ ok: true, sent: 0 });
			allowedUserIds = new Set(ids);
		} else if (room.startsWith("server:")) {
			const parts = room.slice(7).split(":");
			const serverId = parts[0] || "";
			const channelId = parts[1] || "general";
			if (!/^[0-9a-f-]{36}$/i.test(serverId)) return jsonResponse({ ok: true, sent: 0 });
			const server = await this.ctx.storage.get(`server:${serverId}`);
			if (!server) return jsonResponse({ ok: true, sent: 0 });
			const channel = serverChannels(server).find(item => item.id === channelId);
			if (!channel) return jsonResponse({ ok: true, sent: 0 });
			channelLabel = "#" + channel.name;
			allowedUserIds = new Set();
			const members = await this.ctx.storage.list({ prefix: `member:${serverId}:` });
			for (const [key, member] of members) {
				const id = cleanUid(member && member.userId) || cleanUid(String(key).slice(`member:${serverId}:`.length));
				if (id) allowedUserIds.add(id);
			}
			const ownerId = cleanUid(server.ownerId);
			if (ownerId) allowedUserIds.add(ownerId);
		} else {
			return jsonResponse({ ok: true, sent: 0 });
		}
		const secret = typeof this.env.VAPID_PRIVATE_KEY === "string" ? this.env.VAPID_PRIVATE_KEY.trim() : "";
		if (!secret) return jsonResponse({ ok: true, sent: 0 });
		const sender = cleanName(message.name || "Someone");
		const title = channelLabel ? sender + " in " + channelLabel : sender;
		let bodyText = String(message.text ?? "").replace(/\s+/g, " ").trim();
		if (message.explicit === true) bodyText = "Hidden message";
		if (!bodyText && message.gif) bodyText = "Sent a GIF";
		if (!bodyText && message.image) bodyText = "Sent an image";
		if (!bodyText) bodyText = "New message";
		if (bodyText.length > 160) bodyText = bodyText.slice(0, 157) + "…";
		const payload = JSON.stringify({
			title,
			body: bodyText,
			tag: "hummingchat-" + room,
			roomKey: room
		});
		const records = await this.ctx.storage.list({ prefix: "push:" });
		const targets = [];
		for (const [key, record] of records) {
			if (!record || typeof record.endpoint !== "string") continue;
			if (allowedUserIds && (!record.userId || !allowedUserIds.has(record.userId))) continue;
			if (senderId && record.userId === senderId) continue;
			targets.push([key, record]);
			if (targets.length >= 500) break;
		}
		let sent = 0;
		let removed = 0;
		await Promise.all(targets.map(async ([key, record]) => {
			const result = await sendWebPush(record, payload, secret);
			if (result.ok) sent += 1;
			if (result.gone) {
				removed += 1;
				try {
					await this.ctx.storage.delete(key);
				} catch (_) {}
			}
		}));
		return jsonResponse({ ok: true, sent, removed });
	}

	async auth(request) {
		const header = request.headers.get("Authorization") || "";
		const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
		if (!token) return null;
		const sessionKey = "session:" + await sha256Hex(token);
		const session = await this.ctx.storage.get(sessionKey);
		if (!session) return null;
		if (!session.exp || session.exp < Date.now()) {
			await this.ctx.storage.delete(sessionKey);
			return null;
		}
		return {
			sessionKey,
			user: {
				id: session.userId,
				username: session.username
			}
		};
	}

	async avatarUrlFor(userId) {
		const avatar = await this.ctx.storage.get("avatar:" + userId);
		return avatarUrl(userId, avatar);
	}

	async createSession(user) {
		const token = randomHex(32);
		await this.ctx.storage.put("session:" + await sha256Hex(token), {
			userId: user.id,
			username: user.username,
			exp: Date.now() + SESSION_MS
		});
		return token;
	}

	async profileFor(userId) {
		const profile = (await this.ctx.storage.get("profile:" + userId)) || {};
		return {
			color: normalizeColor(profile.color),
			font: normalizeFont(profile.font),
			status: cleanStatus(profile.status || "")
		};
	}

	async serverView(server) {
		const icon = await this.ctx.storage.get("servericon:" + server.id);
		const members = await this.ctx.storage.list({ prefix: `member:${server.id}:` });
		const moderators = serverModerators(server);
		const tiers = serverTiers(server);
		const tierAssignments = serverTierAssignments(server, tiers);
		return {
			id: server.id,
			name: server.name,
			ownerId: server.ownerId,
			description: server.description || "",
			color: server.color || "",
			welcome: server.welcome || "",
			channels: serverChannels(server),
			icon: serverIconUrl(server.id, icon),
			moderators,
			tiers,
			tierAssignments,
			members: [...members.values()].map(member => ({
				id: member.userId,
				username: member.username,
				role: member.userId === server.ownerId ? "owner" : moderators.includes(member.userId) ? "moderator" : "member",
				tierId: member.userId === server.ownerId ? "" : tierAssignments[member.userId] || ""
			}))
		};
	}

	async isMember(userId, serverId) {
		return Boolean(await this.ctx.storage.get(`member:${serverId}:${userId}`));
	}

	async getPublicChannels() {
		const saved = await this.ctx.storage.get(PUBLIC_CHANNELS_KEY);
		let channels = normalizePublicChannels(saved);
		if (!channels.length) channels = DEFAULT_PUBLIC_CHANNELS.map(channel => ({ ...channel }));
		if (!channels.some(channel => channel.id === RESTRICTED_CHANNEL_ID)) {
			const restricted = DEFAULT_PUBLIC_CHANNELS.find(channel => channel.id === RESTRICTED_CHANNEL_ID);
			channels.splice(Math.min(1, channels.length), 0, { ...restricted });
		}
		if (!(await this.ctx.storage.get(PUBLIC_VOICE_SEEDED_KEY))) {
			if (!channels.some(channel => channel.type === "voice")) {
				const voice = DEFAULT_PUBLIC_CHANNELS.find(channel => channel.id === "voice");
				channels.splice(Math.min(1, channels.length), 0, { ...voice });
			}
			await this.ctx.storage.put(PUBLIC_VOICE_SEEDED_KEY, true);
		}
		if (JSON.stringify(saved) !== JSON.stringify(channels)) {
			await this.ctx.storage.put(PUBLIC_CHANNELS_KEY, channels);
		}
		return channels;
	}

	async guestNameInUse(name) {
		try {
			const room = this.env.CHAT_ROOM.get(this.env.CHAT_ROOM.idFromName("public"));
			const response = await room.fetch(new Request("https://chat-room/guest-name-in-use?name=" + encodeURIComponent(name), {
				headers: { [INTERNAL_HEADER]: "1" }
			}));
			if (!response.ok) return false;
			const data = await response.json();
			return Boolean(data && data.inUse);
		} catch (_) {
			return false;
		}
	}

	async canJoinRoom(user, room) {
		if (room === "public") return true;
		if (typeof room !== "string") return false;
		if (isPublicServerRoom(room)) {
			const channelId = publicChannelIdFromRoom(room);
			return Boolean(channelId) && (await this.getPublicChannels()).some(channel => channel.id === channelId);
		}
		if (room.startsWith("server:")) {
			const parts = room.slice(7).split(":");
			if (parts.length > 2) return false;
			const serverId = parts[0];
			const channelId = parts[1] || "general";
			if (!/^[0-9a-f-]{36}$/i.test(serverId) || !/^[a-zA-Z0-9_-]{1,64}$/.test(channelId)) return false;
			if (!(await this.isMember(user.id, serverId))) return false;
			const server = await this.ctx.storage.get(`server:${serverId}`);
			if (!server) return false;
			return serverChannels(server).some(channel => channel.id === channelId);
		}
		if (room.startsWith("dm:")) {
			const ids = room.slice(3).split("|");
			if (ids.length !== 2 || !ids.every(id => /^[0-9a-f-]{36}$/i.test(id))) return false;
			if (!ids.includes(user.id)) return false;
			const otherId = ids[0] === user.id ? ids[1] : ids[0];
			return Boolean(await this.ctx.storage.get(`userdm:${user.id}:${otherId}`));
		}
		return false;
		}

	async roomRulesFor(room, user) {
		const result = {
			canPost: true,
			canMedia: true,
			postMode: "all",
			media: true,
			channelName: "",
			uploadBytes: DEFAULT_MEDIA_BYTES,
			postError: "",
			mediaError: ""
		};
		if (isPublicServerRoom(room)) {
			const channelId = room === "public" ? "general" : publicChannelIdFromRoom(room);
			const channel = (await this.getPublicChannels()).find(item => item.id === channelId);
			if (!channel) {
				result.canPost = false;
				result.canMedia = false;
				result.postError = "That channel no longer exists.";
				return result;
			}
			if (channel.type === "voice") {
				result.canPost = false;
				result.canMedia = false;
				result.postMode = "none";
				result.channelName = channel.name;
				result.postError = `#${channel.name} is a voice channel.`;
				result.mediaError = `#${channel.name} is a voice channel.`;
				return result;
			}
			const postMode = normalizePostMode(channel.postMode, channel.restricted ? "mods" : "all");
			const isMod = Boolean(user.id) && isPublicModerator(user.username);
			const canPost = postMode === "all" || (postMode === "mods" && isMod);
			result.postMode = postMode;
			result.media = channel.media !== false;
			result.channelName = channel.name;
			result.canPost = canPost;
			result.canMedia = result.media;
			if (!canPost) {
				if (postMode === "none") result.postError = `#${channel.name} is read-only.`;
				else if (channel.restricted) result.postError = `Only ${PUBLIC_MOD_USERNAME} can post in #${channel.name}.`;
				else result.postError = `Only moderators can post in #${channel.name}.`;
			}
			if (!result.media) result.mediaError = `Media attachments are turned off in #${channel.name}.`;
			return result;
		}
		if (typeof room === "string" && room.startsWith("server:")) {
			const parts = room.slice(7).split(":");
			const server = /^[0-9a-f-]{36}$/i.test(parts[0] || "") ? await this.ctx.storage.get(`server:${parts[0]}`) : null;
			const channel = server ? serverChannels(server).find(item => item.id === (parts[1] || "general")) : null;
			if (!server || !channel) {
				result.canPost = false;
				result.canMedia = false;
				result.postError = "That channel no longer exists.";
				return result;
			}
			if (channel.type === "voice") {
				result.canPost = false;
				result.canMedia = false;
				result.postMode = "none";
				result.channelName = channel.name;
				result.postError = `#${channel.name} is a voice channel.`;
				result.mediaError = `#${channel.name} is a voice channel.`;
				result.uploadBytes = MAX_UPLOAD_BYTES;
				return result;
			}
			const postMode = normalizePostMode(channel.postMode, "all");
			const isMod = Boolean(user.id) && serverTierPermission(server, user.id, "moderate");
			const canPost = postMode === "all" || (postMode === "mods" && isMod);
			result.postMode = postMode;
			result.media = channel.media !== false;
			result.channelName = channel.name;
			result.canPost = canPost;
			result.canMedia = result.media;
			result.uploadBytes = MAX_UPLOAD_BYTES;
			if (!canPost) {
				result.postError = postMode === "none" ? `#${channel.name} is read-only.` : `Only moderators can post in #${channel.name}.`;
			}
			if (!result.media) result.mediaError = `Media attachments are turned off in #${channel.name}.`;
			return result;
		}
		return result;
	}

	async roomRole(user, room) {
		if (isPublicServerRoom(room) && isPublicModerator(user.username)) return "moderator";
		if (typeof room === "string" && room.startsWith("server:")) {
			const serverId = room.slice(7).split(":")[0];
			if (/^[0-9a-f-]{36}$/i.test(serverId)) {
				const server = await this.ctx.storage.get(`server:${serverId}`);
				if (server && server.ownerId === user.id) return "owner";
				if (server && isServerModerator(server, user.id)) return "moderator";
			}
		}
		return "";
	}

	async buildState(user) {
		const storage = this.ctx.storage;
		const profile = await this.profileFor(user.id);
		const state = {
			user: { id: user.id, username: user.username, avatar: await this.avatarUrlFor(user.id), ...profile },
			publicChannels: await this.getPublicChannels(),
			servers: [],
			dms: [],
			invites: []
		};
		const [serverKeys, dmKeys, inviteKeys] = await Promise.all([
			storage.list({ prefix: `userv:${user.id}:` }),
			storage.list({ prefix: `userdm:${user.id}:` }),
			storage.list({ prefix: `invite:${user.id}:` })
		]);
		for (const record of serverKeys.values()) {
			const server = await storage.get(`server:${record.serverId}`);
			if (!server) continue;
			state.servers.push(await this.serverView(server));
		}
		for (const record of dmKeys.values()) {
			state.dms.push({
				room: dmRoom(user.id, record.partnerId),
				partner: { id: record.partnerId, username: record.username, avatar: await this.avatarUrlFor(record.partnerId) }
			});
		}
		for (const invite of inviteKeys.values()) {
			const server = await storage.get(`server:${invite.serverId}`);
			if (server) {
				state.invites.push({
					server: { id: server.id, name: server.name },
					invitedBy: invite.invitedBy,
					createdAt: invite.createdAt
				});
			}
		}
		state.servers.sort((a, b) => a.name.localeCompare(b.name));
		state.dms.sort((a, b) => a.partner.username.localeCompare(b.partner.username));
		state.invites.sort((a, b) => b.createdAt - a.createdAt);
		return state;
	}

	async route(request) {
		const url = new URL(request.url);
		const path = url.pathname;
		const method = request.method;
		let body = {};
		if (method === "POST") {
			const text = await request.text();
			if (text.trim()) {
				try {
					body = JSON.parse(text);
				} catch (_) {
					return errorResponse(400, "Invalid request.");
				}
				if (!body || typeof body !== "object") return errorResponse(400, "Invalid request.");
			}
		}

		if (method === "GET" && path.startsWith("/avatar/")) {
			const userId = cleanUid(path.slice("/avatar/".length));
			if (!userId) return errorResponse(404, "Not found.");
			return storedImageResponse(await this.ctx.storage.get("avatar:" + userId));
		}

		if (method === "GET" && path.startsWith("/server-icon/")) {
			const serverId = cleanUid(path.slice("/server-icon/".length));
			if (!serverId) return errorResponse(404, "Not found.");
			return storedImageResponse(await this.ctx.storage.get("servericon:" + serverId));
		}

		if (method === "GET" && path.startsWith("/chat-image/")) {
			const uploadId = cleanUid(path.slice("/chat-image/".length));
			if (!uploadId) return errorResponse(404, "Not found.");
			const record = await this.ctx.storage.get("upload:" + uploadId);
			if (!record || !Number.isInteger(record.chunks) || record.chunks < 1 || record.chunks > MAX_UPLOAD_CHUNKS) {
				return errorResponse(404, "Not found.");
			}
			const keys = Array.from({ length: record.chunks }, (_, index) => `upload:${uploadId}:${index}`);
			const parts = await this.ctx.storage.get(keys);
			let base64 = "";
			for (const key of keys) {
				const part = parts.get(key);
				if (typeof part !== "string") return errorResponse(404, "Not found.");
				base64 += part;
			}
			let binary;
			try {
				binary = atob(base64);
			} catch (_) {
				return errorResponse(404, "Not found.");
			}
			const bytes = new Uint8Array(binary.length);
			for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
			return new Response(bytes, {
				status: 200,
				headers: {
					"Content-Type": record.type || "image/webp",
					"Cache-Control": "private, max-age=86400"
				}
			});
		}

		if (method === "GET" && path === "/room-rules") {
			if (request.headers.get(INTERNAL_HEADER) !== "1") return errorResponse(404, "Not found.");
			const room = String(url.searchParams.get("room") || "public");
			const user = {
				id: cleanUid(url.searchParams.get("uid") || ""),
				username: cleanName(url.searchParams.get("uname") || "")
			};
			const rules = await this.roomRulesFor(room, user);
			const imageId = cleanUid(url.searchParams.get("image") || "");
			if (imageId) {
				const record = await this.ctx.storage.get("upload:" + imageId);
				if (!record || !record.id || record.uid !== user.id || record.room !== room) {
					rules.imageOk = false;
					rules.imageError = "That image is no longer available. Send it again.";
				} else {
					rules.imageOk = true;
					rules.image = { id: record.id, url: "/api/chat-image/" + record.id + "?v=" + record.createdAt };
				}
			}
			return jsonResponse(rules);
		}

		if (method === "POST" && path === "/ticket/redeem") {
			const ticket = String(body.ticket ?? "");
			if (!ticket) return errorResponse(401, "Invalid or expired chat ticket.");
			const key = "ticket:" + ticket;
			const record = await this.ctx.storage.get(key);
			if (!record) return errorResponse(401, "Invalid or expired chat ticket.");
			await this.ctx.storage.delete(key);
			if (!record.exp || record.exp < Date.now()) {
				return errorResponse(401, "Invalid or expired chat ticket.");
			}
			return jsonResponse({
				ok: true,
				userId: record.userId,
				username: record.username,
				avatar: record.avatar || "",
				color: record.color || "",
				font: record.font || "",
				room: record.room,
				role: record.role || "",
				canModerate: record.canModerate === true,
				tierName: record.tierName || "",
				tierColor: record.tierColor || ""
			});
		}

		if (method === "GET" && path === "/public/channels") {
			return jsonResponse({ channels: await this.getPublicChannels() });
		}

		if (method === "GET" && path === "/username-exists") {
			if (request.headers.get(INTERNAL_HEADER) !== "1") {
				return errorResponse(404, "Not found.");
			}
			const name = String(url.searchParams.get("name") ?? "").trim();
			if (!name) return jsonResponse({ exists: false });
			const account = await this.ctx.storage.get("user:" + name.toLowerCase());
			return jsonResponse({ exists: Boolean(account) });
		}

		if (method === "POST" && path === "/register") {
			const username = String(body.username ?? "").trim();
			const password = String(body.password ?? "");
			const problem = validateUsername(username) || validatePassword(password);
			if (problem) return errorResponse(400, problem);
			const key = "user:" + username.toLowerCase();
			if (await this.ctx.storage.get(key)) {
				return errorResponse(409, "That username is already taken.");
			}
			if (await this.guestNameInUse(username)) {
				return errorResponse(409, GUEST_SIGNUP_MESSAGE);
			}
			const salt = randomHex(16);
			const user = {
				id: crypto.randomUUID(),
				username,
				salt,
				hash: await hashPassword(password, salt),
				iterations: PBKDF2_ITERATIONS,
				createdAt: Date.now()
			};
			await this.ctx.storage.put(key, user);
			const token = await this.createSession(user);
			return jsonResponse({ token, user: { id: user.id, username: user.username, avatar: "" } }, 201);
		}

		if (method === "POST" && path === "/login") {
			const username = String(body.username ?? "").trim();
			const password = String(body.password ?? "");
			if (!username || !password) {
				return errorResponse(400, "Enter your username and password.");
			}
			const user = await this.ctx.storage.get("user:" + username.toLowerCase());
			if (!user) return errorResponse(401, "Wrong username or password.");
			const hash = await hashPassword(password, user.salt, user.iterations || PBKDF2_ITERATIONS);
			if (hash !== user.hash) return errorResponse(401, "Wrong username or password.");
			const token = await this.createSession(user);
			return jsonResponse({ token, user: { id: user.id, username: user.username, avatar: await this.avatarUrlFor(user.id) } });
		}

		if (method === "POST" && path === "/logout") {
			const auth = await this.auth(request);
			if (auth) await this.ctx.storage.delete(auth.sessionKey);
			return jsonResponse({ ok: true });
		}

		if (method === "POST" && path === "/push/subscribe") {
			const auth = await this.auth(request);
			return this.registerPushSubscription(body, auth ? auth.user : null);
		}

		if (method === "POST" && path === "/push/unsubscribe") {
			const auth = await this.auth(request);
			return this.unregisterPushSubscription(body, auth ? auth.user : null);
		}

		const auth = await this.auth(request);
		if (!auth) return errorResponse(401, "Please log in again.");
		return this.routeAuthed(auth.user, url, path, method, body, auth.sessionKey);
	}

	async routeAuthed(user, url, path, method, body, keepSessionKey) {
		const storage = this.ctx.storage;

		if (method === "GET" && path === "/state") {
			return jsonResponse(await this.buildState(user));
		}

		if (method === "POST" && path === "/public/channels") {
			if (!isPublicModerator(user.username)) {
				return errorResponse(403, `Only ${PUBLIC_MOD_USERNAME} can manage public channels.`);
			}
			const problem = channelNameProblem(body.name);
			if (problem) return errorResponse(400, problem);
			const name = cleanChannelName(body.name);
			const topic = cleanServerText(body.topic, 80);
			if (topic && containsBlocked(topic)) return errorResponse(400, "Keep channel topics PG-13 and try again.");
			const channels = await this.getPublicChannels();
			if (channels.length >= MAX_PUBLIC_CHANNELS) {
				return errorResponse(400, `Use at most ${MAX_PUBLIC_CHANNELS} public channels.`);
			}
			if (channels.some(channel => channel.name.toLowerCase() === name.toLowerCase())) {
				return errorResponse(409, "A channel with that name already exists.");
			}
			const settings = channelSettings(body, null);
			const channel = { id: crypto.randomUUID(), name, topic, restricted: false, type: settings.type, postMode: settings.postMode, media: settings.media, createdBy: user.id };
			channels.push(channel);
			await storage.put(PUBLIC_CHANNELS_KEY, channels);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, channel, channels }, 201);
		}

		if (method === "POST" && path === "/public/channels/rename") {
			if (!isPublicModerator(user.username)) {
				return errorResponse(403, `Only ${PUBLIC_MOD_USERNAME} can manage public channels.`);
			}
			const id = String(body.id ?? "");
			const channels = await this.getPublicChannels();
			const channel = channels.find(item => item.id === id);
			if (!channel) return errorResponse(404, "That channel no longer exists.");
			const problem = channelNameProblem(body.name);
			if (problem) return errorResponse(400, problem);
			const name = cleanChannelName(body.name);
			const topic = cleanServerText(body.topic, 80);
			if (topic && containsBlocked(topic)) return errorResponse(400, "Keep channel topics PG-13 and try again.");
			if (channels.some(item => item.id !== id && item.name.toLowerCase() === name.toLowerCase())) {
				return errorResponse(409, "A channel with that name already exists.");
			}
			const settings = channelSettings(body, channel);
			channel.name = name;
			channel.topic = topic;
			channel.restricted = channel.id === RESTRICTED_CHANNEL_ID;
			channel.type = channel.restricted ? "text" : settings.type;
			channel.postMode = channel.type === "voice" ? "all" : channel.restricted ? "mods" : settings.postMode;
			channel.media = channel.type === "voice" ? false : settings.media;
			await storage.put(PUBLIC_CHANNELS_KEY, channels);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, channel, channels });
		}

		if (method === "POST" && path === "/public/channels/delete") {
			const id = String(body.id ?? "");
			const channels = await this.getPublicChannels();
			const index = channels.findIndex(item => item.id === id);
			if (index < 0) return errorResponse(404, "That channel no longer exists.");
			const channel = channels[index];
			const canManage = isPublicModerator(user.username);
			const isCreator = Boolean(channel.createdBy && channel.createdBy === user.id);
			if (!canManage && !isCreator) {
				return errorResponse(403, `Only ${PUBLIC_MOD_USERNAME} can manage public channels.`);
			}
			if (id === RESTRICTED_CHANNEL_ID) {
				return errorResponse(400, "The website-updates channel cannot be deleted.");
			}
			if (channels.length <= 1) return errorResponse(400, "Keep at least one public channel.");
			channels.splice(index, 1);
			await storage.put(PUBLIC_CHANNELS_KEY, channels);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, id, channels });
		}

		if (method === "POST" && path === "/servers/channels") {
			const serverId = String(body.serverId ?? "");
			const server = await storage.get(`server:${serverId}`);
			if (!server) return errorResponse(404, "That server does not exist.");
			if (!serverTierPermission(server, user.id, "channels")) return errorResponse(403, "You do not have permission to manage channels in this server.");
			const problem = channelNameProblem(body.name);
			if (problem) return errorResponse(400, problem);
			const name = cleanChannelName(body.name);
			const channels = serverChannels(server);
			if (channels.length >= MAX_SERVER_CHANNELS) {
				return errorResponse(400, `This server allows at most ${MAX_SERVER_CHANNELS} channels.`);
			}
			if (channels.some(channel => channel.name.toLowerCase() === name.toLowerCase())) {
				return errorResponse(409, "A channel with that name already exists.");
			}
			const settings = channelSettings(body, null);
			const channel = { id: crypto.randomUUID(), name, type: settings.type, postMode: settings.postMode, media: settings.media, createdBy: user.id };
			channels.push(channel);
			server.channels = channels;
			await storage.put(`server:${server.id}`, server);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, channel, server: await this.serverView(server) }, 201);
		}

		if (method === "POST" && path === "/servers/channels/rename") {
			const serverId = String(body.serverId ?? "");
			const server = await storage.get(`server:${serverId}`);
			if (!server) return errorResponse(404, "That server does not exist.");
			if (!serverTierPermission(server, user.id, "channels")) return errorResponse(403, "You do not have permission to manage channels in this server.");
			const id = String(body.id ?? "");
			const channels = serverChannels(server);
			const channel = channels.find(item => item.id === id);
			if (!channel) return errorResponse(404, "That channel no longer exists.");
			const problem = channelNameProblem(body.name);
			if (problem) return errorResponse(400, problem);
			const name = cleanChannelName(body.name);
			if (channels.some(item => item.id !== id && item.name.toLowerCase() === name.toLowerCase())) {
				return errorResponse(409, "A channel with that name already exists.");
			}
			const settings = channelSettings(body, channel);
			channel.name = name;
			channel.type = settings.type;
			channel.postMode = settings.postMode;
			channel.media = settings.media;
			server.channels = channels;
			await storage.put(`server:${server.id}`, server);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, channel, server: await this.serverView(server) });
		}

		if (method === "POST" && path === "/servers/channels/delete") {
			const serverId = String(body.serverId ?? "");
			const server = await storage.get(`server:${serverId}`);
			if (!server) return errorResponse(404, "That server does not exist.");
			const id = String(body.id ?? "");
			const channels = serverChannels(server);
			const index = channels.findIndex(item => item.id === id);
			if (index < 0) return errorResponse(404, "That channel no longer exists.");
			const channel = channels[index];
			const canManage = serverTierPermission(server, user.id, "channels");
			const isCreator = Boolean(channel.createdBy && channel.createdBy === user.id) && await this.isMember(user.id, serverId);
			if (!canManage && !isCreator) return errorResponse(403, "You do not have permission to delete this channel in this server.");
			if (channels.length <= 1) return errorResponse(400, "A server needs at least one channel.");
			channels.splice(index, 1);
			server.channels = channels;
			await storage.put(`server:${server.id}`, server);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, id, server: await this.serverView(server) });
		}

		if (method === "POST" && path === "/avatar") {
			const image = typeof body.image === "string" ? body.image : "";
			if (!image) {
				await storage.delete("avatar:" + user.id);
				this.broadcastListsChanged();
				return jsonResponse({ ok: true, avatar: "" });
			}
			if (image.length > MAX_AVATAR_DATA) {
				return errorResponse(400, "That image is too big. Pick a smaller one.");
			}
			const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
			if (!match) return errorResponse(400, "Use a PNG, JPG, or WebP image.");
			const record = { type: "image/" + match[1], data: match[2], v: Date.now() };
			await storage.put("avatar:" + user.id, record);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, avatar: avatarUrl(user.id, record) });
		}

		if (method === "POST" && path === "/profile") {
			const color = normalizeColor(body.color);
			const font = normalizeFont(body.font);
			const status = cleanStatus(body.status);
			if (status && containsBlocked(status)) {
				return errorResponse(400, "Keep your status PG-13 and try again.");
			}
			const profile = { color, font, status };
			await storage.put("profile:" + user.id, profile);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, profile });
		}

		if (method === "POST" && path === "/account/username") {
			const currentName = user.username;
			const nextName = String(body.username ?? "").trim();
			if (nextName === currentName) return errorResponse(400, "That is already your username.");
			const problem = validateUsername(nextName);
			if (problem) return errorResponse(400, problem);
			if (isPublicModerator(currentName)) {
				return errorResponse(403, `The ${PUBLIC_MOD_USERNAME} username cannot be changed.`);
			}
			if (isPublicModerator(nextName)) return errorResponse(409, "That username is reserved. Pick another one.");
			const oldKey = "user:" + currentName.toLowerCase();
			const newKey = "user:" + nextName.toLowerCase();
			const record = await storage.get(oldKey);
			if (!record || record.id !== user.id) return errorResponse(401, "Please log in again.");
			if (oldKey !== newKey && (await storage.get(newKey))) return errorResponse(409, "That username is already taken.");
			if (oldKey !== newKey && (await this.guestNameInUse(nextName))) return errorResponse(409, GUEST_SIGNUP_MESSAGE);
			const entries = {};
			const sessions = await storage.list({ prefix: "session:" });
			for (const [key, session] of sessions) {
				if (session && session.userId === user.id) entries[key] = { ...session, username: nextName };
			}
			const tickets = await storage.list({ prefix: "ticket:" });
			for (const [key, ticket] of tickets) {
				if (ticket && ticket.userId === user.id) entries[key] = { ...ticket, username: nextName };
			}
			const members = await storage.list({ prefix: "member:" });
			for (const [key, member] of members) {
				if (member && member.userId === user.id) entries[key] = { ...member, username: nextName };
			}
			const dms = await storage.list({ prefix: "userdm:" });
			for (const [key, dm] of dms) {
				if (dm && dm.partnerId === user.id) entries[key] = { ...dm, username: nextName };
			}
			const invites = await storage.list({ prefix: "invite:" });
			for (const [key, invite] of invites) {
				if (invite && String(invite.invitedBy || "").toLowerCase() === currentName.toLowerCase()) {
					entries[key] = { ...invite, invitedBy: nextName };
				}
			}
			entries[newKey] = { ...record, username: nextName };
			await storage.put(entries);
			if (oldKey !== newKey) await storage.delete(oldKey);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, user: { id: user.id, username: nextName } });
		}

		if (method === "POST" && path === "/account/password") {
			const currentPassword = String(body.currentPassword ?? "");
			const nextPassword = String(body.newPassword ?? "");
			if (!currentPassword || !nextPassword) return errorResponse(400, "Enter your current password and a new password.");
			const key = "user:" + user.username.toLowerCase();
			const record = await storage.get(key);
			if (!record || record.id !== user.id) return errorResponse(401, "Please log in again.");
			const currentHash = await hashPassword(currentPassword, record.salt, record.iterations || PBKDF2_ITERATIONS);
			if (currentHash !== record.hash) return errorResponse(401, "Your current password is wrong.");
			if (nextPassword === currentPassword) return errorResponse(400, "Pick a new password that is different.");
			const problem = validatePassword(nextPassword);
			if (problem) return errorResponse(400, problem);
			const salt = randomHex(16);
			await storage.put(key, {
				...record,
				salt,
				hash: await hashPassword(nextPassword, salt),
				iterations: PBKDF2_ITERATIONS
			});
			const sessions = await storage.list({ prefix: "session:" });
			const stale = [];
			for (const [key, session] of sessions) {
				if (session && session.userId === user.id && key !== keepSessionKey) stale.push(key);
			}
			if (stale.length) await storage.delete(stale);
			return jsonResponse({ ok: true });
		}

		if (method === "POST" && path === "/uploads") {
			const room = String(body.room ?? "");
			if (!(await this.canJoinRoom(user, room))) {
				return errorResponse(403, "You do not have access to that chat.");
			}
			const rules = await this.roomRulesFor(room, user);
			if (!rules.canPost) return errorResponse(403, rules.postError || "You cannot post in that channel.");
			if (!rules.canMedia) return errorResponse(403, rules.mediaError || "Media attachments are turned off in that channel.");
			const parsed = parseUploadData(body.image, rules.uploadBytes);
			if (parsed.error) return errorResponse(400, parsed.error);
			const uploadId = crypto.randomUUID();
			const parts = Math.max(1, Math.ceil(parsed.base64.length / UPLOAD_CHUNK_CHARS));
			if (parts > MAX_UPLOAD_CHUNKS) return errorResponse(400, "That image is too big here.");
			const entries = {};
			for (let index = 0; index < parts; index += 1) {
				entries[`upload:${uploadId}:${index}`] = parsed.base64.slice(index * UPLOAD_CHUNK_CHARS, (index + 1) * UPLOAD_CHUNK_CHARS);
			}
			await storage.put(entries);
			const record = { id: uploadId, uid: user.id, room, type: parsed.type, size: parsed.size, chunks: parts, createdAt: Date.now() };
			await storage.put("upload:" + uploadId, record);
			return jsonResponse({
				ok: true,
				upload: { id: uploadId, url: "/api/chat-image/" + uploadId + "?v=" + record.createdAt, type: record.type, size: record.size }
			}, 201);
		}

		return this.routeServers(user, url, path, method, body);
	}

	async routeServers(user, url, path, method, body) {
		const storage = this.ctx.storage;

		if (method === "POST" && path === "/servers") {
			const name = cleanServerName(body.name);
			if (name.length < 2) {
				return errorResponse(400, "Use 2 to 32 characters for the server name.");
			}
			if (containsBlocked(name)) {
				return errorResponse(400, "Pick a different server name. That one is not PG-13.");
			}
			const description = cleanServerText(body.description, 160);
			if (description && containsBlocked(description)) {
				return errorResponse(400, "Keep the server description PG-13 and try again.");
			}
			const welcome = cleanServerText(body.welcome, 120);
			if (welcome && containsBlocked(welcome)) {
				return errorResponse(400, "Keep the welcome message PG-13 and try again.");
			}
			const color = normalizeColor(body.color);
			const rawChannels = Array.isArray(body.channels) ? body.channels : [];
			const channels = [];
			for (const item of rawChannels) {
				const rawName = typeof item === "string" ? item : item && item.name;
				const problem = channelNameProblem(rawName);
				if (problem) return errorResponse(400, problem);
				const channelName = cleanChannelName(rawName);
				if (channels.some(existing => existing.name.toLowerCase() === channelName.toLowerCase())) continue;
				const settings = channelSettings(item && typeof item === "object" ? item : {}, null);
				channels.push({ id: crypto.randomUUID(), name: channelName, type: settings.type, postMode: settings.postMode, media: settings.media, createdBy: user.id });
			}
			if (!channels.length) channels.push({ id: crypto.randomUUID(), name: "general", type: "text", postMode: "all", media: true, createdBy: user.id });
			if (channels.length > MAX_SERVER_CHANNELS) {
				return errorResponse(400, `Use at most ${MAX_SERVER_CHANNELS} channels.`);
			}
			let iconRecord = null;
			if (typeof body.image === "string" && body.image) {
				const parsed = parseImageData(body.image, MAX_SERVER_ICON_DATA);
				if (parsed.error) return errorResponse(400, parsed.error);
				iconRecord = parsed.record;
			}
			const server = {
				id: crypto.randomUUID(),
				name,
				ownerId: user.id,
				description,
				color,
				welcome,
				channels,
				createdAt: Date.now()
			};
			await storage.put(`server:${server.id}`, server);
			if (iconRecord) await storage.put("servericon:" + server.id, iconRecord);
			await storage.put(`member:${server.id}:${user.id}`, {
				serverId: server.id,
				userId: user.id,
				username: user.username,
				joinedAt: server.createdAt
			});
			await storage.put(`userv:${user.id}:${server.id}`, { serverId: server.id });
			this.broadcastListsChanged();
			return jsonResponse({ server: await this.serverView(server) }, 201);
		}

		if (method === "POST" && path === "/servers/delete") {
			const serverId = String(body.serverId ?? "");
			const server = await storage.get(`server:${serverId}`);
			if (!server) return errorResponse(404, "That server does not exist.");
			if (server.ownerId !== user.id) return errorResponse(403, "Only the server owner can delete this server.");
			if (String(body.confirmName ?? "").trim() !== server.name) {
				return errorResponse(400, "Type the server name exactly to confirm.");
			}
			const channels = serverChannels(server);
			for (const channel of channels) {
				const room = `server:${serverId}:${channel.id}`;
				try {
					const stub = this.env.CHAT_ROOM.get(this.env.CHAT_ROOM.idFromName(roomStorageName(room)));
					await stub.fetch(new Request("https://chat-room/clear", {
						method: "POST",
						headers: { [INTERNAL_HEADER]: "1" }
					}));
				} catch (_) {}
			}
			const members = await storage.list({ prefix: `member:${serverId}:` });
			const deleteKeys = [`server:${serverId}`, `servericon:${serverId}`];
			for (const [key, member] of members) {
				deleteKeys.push(key);
				const memberId = cleanUid(member && member.userId) || cleanUid(String(key).slice(`member:${serverId}:`.length));
				if (memberId) deleteKeys.push(`userv:${memberId}:${serverId}`);
			}
			const invites = await storage.list({ prefix: "invite:" });
			for (const key of invites.keys()) {
				if (String(key).endsWith(`:${serverId}`)) deleteKeys.push(key);
			}
			const tickets = await storage.list({ prefix: "ticket:" });
			for (const [key, record] of tickets) {
				if (record && String(record.room || "").startsWith(`server:${serverId}:`)) deleteKeys.push(key);
			}
			const uploads = await storage.list({ prefix: "upload:" });
			for (const [key, record] of uploads) {
				if (!record || typeof record !== "object" || String(record.room || "").indexOf(`server:${serverId}:`) !== 0) continue;
				deleteKeys.push(key);
				const chunks = Number.isInteger(record.chunks) ? record.chunks : 0;
				for (let index = 0; index < chunks; index += 1) deleteKeys.push(`upload:${record.id}:${index}`);
			}
			await storage.delete([...new Set(deleteKeys)]);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, id: serverId });
		}

		if (method === "POST" && path === "/servers/settings") {
			const serverId = String(body.serverId ?? "");
			const server = await storage.get(`server:${serverId}`);
			if (!server) return errorResponse(404, "That server does not exist.");
			if (!serverTierPermission(server, user.id, "settings")) return errorResponse(403, "You do not have permission to change server settings.");
			const name = cleanServerName(body.name);
			if (name.length < 2) return errorResponse(400, "Use 2 to 32 characters for the server name.");
			if (containsBlocked(name)) return errorResponse(400, "Pick a different server name. That one is not PG-13.");
			const description = cleanServerText(body.description, 160);
			if (description && containsBlocked(description)) return errorResponse(400, "Keep the server description PG-13 and try again.");
			const welcome = cleanServerText(body.welcome, 120);
			if (welcome && containsBlocked(welcome)) return errorResponse(400, "Keep the welcome message PG-13 and try again.");
			const color = normalizeColor(body.color);
			const currentChannels = serverChannels(server);
			const rawChannels = Array.isArray(body.channels) ? body.channels : currentChannels;
			const nextChannels = [];
			for (const item of rawChannels) {
				const rawName = typeof item === "string" ? item : item && item.name;
				const problem = channelNameProblem(rawName);
				if (problem) return errorResponse(400, problem);
				const channelName = cleanChannelName(rawName);
				if (nextChannels.some(channel => channel.name.toLowerCase() === channelName.toLowerCase())) {
					return errorResponse(409, "Channel names must be different.");
				}
				const rawId = item && typeof item === "object" ? String(item.id ?? "") : "";
				const existing = currentChannels.find(channel => channel.id === rawId);
				const settings = channelSettings(item && typeof item === "object" ? item : {}, existing || null);
				nextChannels.push({ id: existing ? existing.id : crypto.randomUUID(), name: channelName, type: settings.type, postMode: settings.postMode, media: settings.media, createdBy: existing ? existing.createdBy : user.id });
			}
			if (!nextChannels.length) return errorResponse(400, "A server needs at least one channel.");
			if (nextChannels.length > MAX_SERVER_CHANNELS) return errorResponse(400, `This server allows at most ${MAX_SERVER_CHANNELS} channels.`);
			server.name = name;
			server.description = description;
			server.welcome = welcome;
			server.color = color;
			server.channels = nextChannels;
			await storage.put(`server:${server.id}`, server);
			this.broadcastListsChanged();
			return jsonResponse({ server: await this.serverView(server) });
		}

		if (method === "POST" && path === "/servers/tiers") {
			const serverId = String(body.serverId ?? "");
			const server = await storage.get(`server:${serverId}`);
			if (!server) return errorResponse(404, "That server does not exist.");
			if (server.ownerId !== user.id) return errorResponse(403, "Only the server owner can change tiers.");
			const rawTiers = Array.isArray(body.tiers) ? body.tiers : [];
			if (rawTiers.length > MAX_SERVER_TIERS) return errorResponse(400, `Use at most ${MAX_SERVER_TIERS} tiers.`);
			const tiers = [];
			const ids = new Set();
			for (const item of rawTiers) {
				if (!item || typeof item !== "object") continue;
				const name = cleanServerText(item.name, 24);
				if (!name) return errorResponse(400, "Give each tier a name.");
				if (containsBlocked(name)) return errorResponse(400, "Keep tier names PG-13 and try again.");
				let id = cleanTierId(item.id);
				if (!id || ids.has(id)) {
					id = crypto.randomUUID();
					while (ids.has(id)) id = crypto.randomUUID();
				}
				ids.add(id);
				tiers.push({
					id,
					name,
					color: normalizeColor(item.color),
					permissions: normalizeTierPermissions(item.permissions)
				});
			}
			const rawAssignments = body.assignments && typeof body.assignments === "object" && !Array.isArray(body.assignments)
				? body.assignments
				: serverTierAssignments(server, tiers);
			const assignments = {};
			for (const [userId, tierId] of Object.entries(rawAssignments)) {
				const memberId = cleanUid(userId);
				if (!memberId || memberId === server.ownerId || typeof tierId !== "string" || !ids.has(tierId)) continue;
				if (!(await this.isMember(memberId, serverId))) continue;
				assignments[memberId] = tierId;
			}
			server.tiers = tiers;
			server.tierAssignments = assignments;
			await storage.put(`server:${server.id}`, server);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, server: await this.serverView(server) });
		}

		if (method === "POST" && path === "/servers/moderators") {
			const serverId = String(body.serverId ?? "");
			const server = await storage.get(`server:${serverId}`);
			if (!server) return errorResponse(404, "That server does not exist.");
			if (server.ownerId !== user.id) return errorResponse(403, "Only the server owner can change moderators.");
			const memberId = cleanUid(String(body.userId ?? ""));
			if (!memberId) return errorResponse(400, "Pick a server member.");
			if (memberId === server.ownerId) return errorResponse(400, "The server owner is always a moderator.");
			if (!(await this.isMember(memberId, serverId))) return errorResponse(404, "That person is not in this server.");
			const moderators = serverModerators(server);
			const index = moderators.indexOf(memberId);
			if (body.moderator === true && index < 0) moderators.push(memberId);
			else if (body.moderator !== true && index >= 0) moderators.splice(index, 1);
			server.moderators = moderators;
			await storage.put(`server:${server.id}`, server);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, server: await this.serverView(server) });
		}

		if (method === "POST" && path === "/servers/icon") {
			const serverId = String(body.serverId ?? "");
			const server = await storage.get(`server:${serverId}`);
			if (!server) return errorResponse(404, "That server does not exist.");
			if (!serverTierPermission(server, user.id, "settings")) return errorResponse(403, "You do not have permission to change the server image.");
			const image = typeof body.image === "string" ? body.image : "";
			if (!image) {
				await storage.delete("servericon:" + serverId);
				this.broadcastListsChanged();
				return jsonResponse({ ok: true, icon: "" });
			}
			const parsed = parseImageData(image, MAX_SERVER_ICON_DATA);
			if (parsed.error) return errorResponse(400, parsed.error);
			await storage.put("servericon:" + serverId, parsed.record);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, icon: serverIconUrl(serverId, parsed.record) });
		}

		if (method === "POST" && path === "/servers/invite") {
			const serverId = String(body.serverId ?? "");
			const server = await storage.get(`server:${serverId}`);
			if (!server) return errorResponse(404, "That server does not exist.");
			if (!(await this.isMember(user.id, serverId))) {
				return errorResponse(403, "You must be in this server to invite people.");
			}
			const targetName = String(body.username ?? "").trim();
			if (!targetName) return errorResponse(400, "Enter a username.");
			const target = await storage.get("user:" + targetName.toLowerCase());
			if (!target) return errorResponse(404, "No account has that username.");
			if (target.id === user.id) return errorResponse(400, "You are already in this server.");
			if (await this.isMember(target.id, serverId)) {
				return errorResponse(409, "That person is already in this server.");
			}
			const inviteKey = `invite:${target.id}:${serverId}`;
			if (await storage.get(inviteKey)) {
				return errorResponse(409, "You already invited that person.");
			}
			await storage.put(inviteKey, {
				serverId,
				invitedBy: user.username,
				createdAt: Date.now()
			});
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, message: `Invite sent to ${target.username}.` });
		}

		if (method === "POST" && (path === "/invites/accept" || path === "/invites/decline")) {
			const serverId = String(body.serverId ?? "");
			const inviteKey = `invite:${user.id}:${serverId}`;
			const invite = await storage.get(inviteKey);
			if (!invite) return errorResponse(404, "That invite is no longer available.");
			if (path === "/invites/decline") {
				await storage.delete(inviteKey);
				this.broadcastListsChanged();
				return jsonResponse({ ok: true });
			}
			const server = await storage.get(`server:${serverId}`);
			if (!server) {
				await storage.delete(inviteKey);
				this.broadcastListsChanged();
				return errorResponse(404, "That server no longer exists.");
			}
			if (!(await this.isMember(user.id, serverId))) {
				await storage.put(`member:${serverId}:${user.id}`, {
					serverId,
					userId: user.id,
					username: user.username,
					joinedAt: Date.now()
				});
				await storage.put(`userv:${user.id}:${serverId}`, { serverId });
			}
			await storage.delete(inviteKey);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, server: { id: server.id, name: server.name } });
		}

		return this.routeSocial(user, url, path, method, body);
	}

	async routeSocial(user, url, path, method, body) {
		const storage = this.ctx.storage;

		if (method === "POST" && path === "/dms") {
			const targetName = String(body.username ?? "").trim();
			if (!targetName) return errorResponse(400, "Enter a username.");
			const target = await storage.get("user:" + targetName.toLowerCase());
			if (!target) return errorResponse(404, "No account has that username.");
			if (target.id === user.id) return errorResponse(400, "You cannot send a DM to yourself.");
			await storage.put(`userdm:${user.id}:${target.id}`, {
				partnerId: target.id,
				username: target.username
			});
			await storage.put(`userdm:${target.id}:${user.id}`, {
				partnerId: user.id,
				username: user.username
			});
			this.broadcastListsChanged();
			return jsonResponse({
				ok: true,
				room: dmRoom(user.id, target.id),
				partner: { id: target.id, username: target.username }
			});
		}

		if (method === "POST" && path === "/dms/remove") {
			const partnerId = cleanUid(String(body.partnerId ?? ""));
			if (!partnerId) return errorResponse(400, "Pick a DM to remove.");
			if (partnerId === user.id) return errorResponse(400, "You cannot remove yourself.");
			await storage.delete(`userdm:${user.id}:${partnerId}`);
			this.broadcastListsChanged();
			return jsonResponse({ ok: true, partnerId });
		}

		if (method === "POST" && path === "/ws-ticket") {
			const room = String(body.room ?? "");
			if (!(await this.canJoinRoom(user, room))) {
				return errorResponse(403, "You do not have access to that chat.");
			}
			const ticket = randomHex(24);
			const profile = await this.profileFor(user.id);
			const role = await this.roomRole(user, room);
			let canModerate = role === "moderator" || role === "owner";
			let tierName = "";
			let tierColor = "";
			if (typeof room === "string" && room.startsWith("server:") && !isPublicServerRoom(room)) {
				const serverId = room.slice(7).split(":")[0];
				if (/^[0-9a-f-]{36}$/i.test(serverId)) {
					const server = await storage.get(`server:${serverId}`);
					if (server) {
						if (serverTierPermission(server, user.id, "moderate")) canModerate = true;
						const tier = serverTierFor(server, user.id);
						if (tier) {
							tierName = tier.name;
							tierColor = tier.color;
						}
					}
				}
			}
			await storage.put("ticket:" + ticket, {
				userId: user.id,
				username: user.username,
				avatar: await this.avatarUrlFor(user.id),
				color: profile.color,
				font: profile.font,
				room,
				role,
				canModerate,
				tierName,
				tierColor,
				exp: Date.now() + TICKET_MS
			});
			return jsonResponse({ ticket });
		}

		return errorResponse(404, "Not found.");
	}
}

async function handleApi(request, env, url) {
	const origin = request.headers.get("Origin") || "";
	if (origin && !originAllowed(origin)) {
		return jsonResponse({ error: "Origin not allowed." }, 403);
	}
	const cors = origin ? {
		"Access-Control-Allow-Origin": origin,
		"Access-Control-Allow-Headers": "Authorization, Content-Type",
		"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
		"Access-Control-Max-Age": "86400",
		"Vary": "Origin"
	} : {};
	if (request.method === "OPTIONS") {
		return new Response(null, { status: 204, headers: { "Cache-Control": "no-store", ...cors } });
	}
	if (request.method !== "GET" && request.method !== "POST") {
		return jsonResponse({ error: "Not found." }, 404);
	}
	const path = url.pathname.slice(4);
	if (!path || path === "/ticket/redeem") {
		return jsonResponse({ error: "Not found." }, 404);
	}
	if (request.method === "GET" && path === "/gifs/config") {
		const key = typeof env.KLIPY_API_KEY === "string" ? env.KLIPY_API_KEY.trim() : "";
		const response = jsonResponse(key ? { enabled: true, key } : { enabled: false });
		for (const [name, value] of Object.entries(cors)) response.headers.set(name, value);
		return response;
	}
	const stub = env.CHAT_DATA.get(env.CHAT_DATA.idFromName(DATA_NAME));
	let response;
	try {
		const forwardedHeaders = new Headers(request.headers);
		forwardedHeaders.delete(INTERNAL_HEADER);
		forwardedHeaders.delete("content-length");
		const init = { method: request.method, headers: forwardedHeaders };
		if (request.method === "POST") init.body = await request.text();
		response = await stub.fetch(new Request("https://chat-data" + path + url.search, init));
	} catch (_) {
		response = errorResponse(502, "Could not reach the chat service.");
	}
	const headers = new Headers(response.headers);
	headers.set("Cache-Control", "no-store");
	for (const [name, value] of Object.entries(cors)) headers.set(name, value);
	return new Response(response.body, { status: response.status, headers });
}

async function fetchPublicChannels(env) {
	try {
		const stub = env.CHAT_DATA.get(env.CHAT_DATA.idFromName(DATA_NAME));
		const response = await stub.fetch(new Request("https://chat-data/public/channels"));
		if (!response.ok) return [];
		const data = await response.json();
		return Array.isArray(data.channels) ? data.channels : [];
	} catch (_) {
		return [];
	}
}

async function handleSocket(request, env, url) {
	if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
		return new Response("Expected a WebSocket upgrade.", { status: 426 });
	}
	if (!originAllowed(request.headers.get("Origin") || "")) {
		return new Response("Origin not allowed.", { status: 403 });
	}
	const ip = request.headers.get("CF-Connecting-IP") || "unknown";
	const ticket = url.searchParams.get("ticket") || "";
	let room = "public";
	let userId = "";
	let username = "";
	let avatar = "";
	let color = "";
	let font = "";
	let role = "";
	let canModerate = false;
	let tierName = "";
	let tierColor = "";
	let guest = "";
	let channelName = "";
	let publicChannels = null;
	const getChannels = async () => {
		if (!publicChannels) publicChannels = await fetchPublicChannels(env);
		return publicChannels;
	};
	if (ticket) {
		const data = env.CHAT_DATA.get(env.CHAT_DATA.idFromName(DATA_NAME));
		let result = {};
		let status = 401;
		try {
			const response = await data.fetch(new Request("https://chat-data/ticket/redeem", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ ticket })
			}));
			status = response.status;
			result = await response.json();
		} catch (_) {}
		if (status !== 200) {
			return new Response(result.error || "Invalid or expired chat ticket.", { status: 401 });
		}
		room = String(result.room || "");
		userId = cleanUid(result.userId || "");
		username = cleanName(result.username || "");
		avatar = typeof result.avatar === "string" ? result.avatar : "";
		color = normalizeColor(result.color || "");
		font = normalizeFont(result.font || "");
		role = ROLES.includes(result.role || "") ? result.role : "";
		canModerate = result.canModerate === true;
		tierName = typeof result.tierName === "string" ? result.tierName.slice(0, 24) : "";
		tierColor = normalizeColor(result.tierColor || "");
		if (!room || !userId) return new Response("Invalid or expired chat ticket.", { status: 401 });
	} else {
		const requested = url.searchParams.get("room") || "public";
		if (requested !== "public") {
			const channelId = publicChannelIdFromRoom(requested);
			const channel = channelId ? (await getChannels()).find(item => item.id === channelId) : null;
			if (!channel) return new Response("Log in to join that chat.", { status: 403 });
			channelName = channel.name;
		} else {
			channelName = "general";
		}
		room = requested;
		guest = cleanName(url.searchParams.get("name") || "Anonymous");
	}
	if (isPublicServerRoom(room)) {
		if (room === "public") {
			if (!channelName) channelName = "general";
		} else {
			const channelId = publicChannelIdFromRoom(room);
			const channel = (await getChannels()).find(item => item.id === channelId);
			if (!channel) return new Response("That channel no longer exists.", { status: 403 });
			channelName = channel.name;
		}
	}
	const stub = env.CHAT_ROOM.get(env.CHAT_ROOM.idFromName(roomStorageName(room)));
	const forward = new URL(request.url);
	forward.search = "";
	forward.searchParams.set("room", room);
	forward.searchParams.set("ip", ip);
	if (channelName) forward.searchParams.set("cname", channelName);
	if (role) forward.searchParams.set("role", role);
	if (canModerate) forward.searchParams.set("canmod", "1");
	if (tierName) forward.searchParams.set("tname", tierName);
	if (tierColor) forward.searchParams.set("tcolor", tierColor);
	if (userId) {
		forward.searchParams.set("uid", userId);
		forward.searchParams.set("uname", username);
		if (avatar) forward.searchParams.set("avatar", avatar);
		if (color) forward.searchParams.set("ucolor", color);
		if (font) forward.searchParams.set("ufont", font);
	} else {
		forward.searchParams.set("guest", guest);
	}
	return stub.fetch(new Request(forward.toString(), request));
}

async function handleListsSocket(request, env) {
	if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
		return new Response("Expected a WebSocket upgrade.", { status: 426 });
	}
	if (!originAllowed(request.headers.get("Origin") || "")) {
		return new Response("Origin not allowed.", { status: 403 });
	}
	const stub = env.CHAT_DATA.get(env.CHAT_DATA.idFromName(DATA_NAME));
	return stub.fetch(new Request("https://chat-data/lists-ws", request));
}

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		if (url.pathname === "/health") {
			return jsonResponse({ ok: true, worker: "chat" });
		}
		if (url.pathname.startsWith("/api/")) {
			return handleApi(request, env, url);
		}
		if (url.pathname === "/ws") {
			return handleSocket(request, env, url);
		}
		if (url.pathname === "/ws-lists") {
			return handleListsSocket(request, env);
		}
		if (url.pathname === "/") {
			return jsonResponse({ ok: true, worker: "chat", websocket: "/ws", api: "/api/" });
		}
		return new Response("Not found.", { status: 404 });
	}
};
