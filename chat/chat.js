(() => {
	const CHAT_ORIGIN = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
		? 'http://localhost:8787'
		: 'https://chat.humming6ird-9.workers.dev';
	const API_ORIGIN = CHAT_ORIGIN;
	const SOCKET_ORIGIN = CHAT_ORIGIN.replace(/^http/, 'ws');
	const TOKEN_KEY = 'humming-chat-token';
	const NAME_KEY = 'humming-chat-name';
	const GUEST_STYLE_KEY = 'humming-chat-guest-style';
	const DEFAULT_NOTE = '';
	const MAX_CLIENT_MESSAGES = 200;
	const MAX_IMAGE_FILE = 8 * 1024 * 1024;
	const AVATAR_OUTPUT = 160;
	const CROP_STAGE = 512;
	const SETTINGS_KEY = 'hummingbird_site_preferences_v1';
	const EXPLICIT_NOTE = 'Hidden: this message has explicit words. Turn on Show explicit words in Settings to see it.';
	const NAME_COLORS = ['#ff8f8f', '#ffc36b', '#f6e36b', '#8fe388', '#72e0d1', '#7fb8ff', '#c49bff', '#ff9bd2'];
	const NAME_FONTS = [
		{ id: '', label: 'Default' },
		{ id: 'serif', label: 'Serif' },
		{ id: 'mono', label: 'Mono' },
		{ id: 'rounded', label: 'Rounded' },
		{ id: 'comic', label: 'Comic' },
		{ id: 'display', label: 'Display' }
	];
	const SERVER_MEDIA_MB = 8;
	const DEFAULT_MEDIA_MB = 2;
	const MAX_SERVER_CHANNELS = 60;
	const MAX_SERVER_TIERS = 12;
	const TIER_PERMISSION_OPTIONS = Object.freeze([
		{ id: 'moderate', label: 'Delete messages and post in moderator-only channels' },
		{ id: 'channels', label: 'Manage channels' },
		{ id: 'settings', label: 'Change server settings' }
	]);
	const MAX_UPLOAD_SOURCE = 25 * 1024 * 1024;
	const POST_MODE_LABELS = Object.freeze({ all: 'Everyone', mods: 'Moderators only', none: 'Read only' });
	const MAX_PUBLIC_CHANNELS = 30;
	const KLIPY_API_BASE = 'https://api.klipy.com/api/v1';
	const KLIPY_MEDIA_HOSTS = Object.freeze(['static.klipy.com', 'static1.klipy.com', 'static2.klipy.com']);
	const KLIPY_CUSTOMER_KEY = 'humming-chat-klipy-customer';
	const PUBLIC_SERVER_NAME = 'HummingChat';
	const PUBLIC_MOD_USERNAME = 'hummingbird-9';
	const RESTRICTED_CHANNEL_ID = 'website-updates';
	const DEFAULT_PUBLIC_CHANNELS = Object.freeze([
		{ id: 'general', name: 'general', topic: 'Talk about anything', restricted: false, postMode: 'all', media: true, type: 'text' },
		{ id: 'voice', name: 'general-voice', topic: 'Join and talk', restricted: false, postMode: 'all', media: false, type: 'voice' },
		{ id: 'memes', name: 'memes', topic: 'Share the best memes', restricted: false, postMode: 'all', media: true, type: 'text' },
		{ id: RESTRICTED_CHANNEL_ID, name: RESTRICTED_CHANNEL_ID, topic: 'News about the website', restricted: true, postMode: 'mods', media: true },
		{ id: 'help', name: 'help', topic: 'Ask for help', restricted: false, postMode: 'all', media: true },
		{ id: 'off-topic', name: 'off-topic', topic: 'Random chat', restricted: false, postMode: 'all', media: true }
	]);
	const TWEMOJI_ROOT = 'chat/twemoji/';
	const TWEMOJI_SCRIPT = 'chat/twemoji.min.js?v=twemoji-14.0.2';
	const RECENT_EMOJIS_KEY = 'humming-chat-recent-emojis';
	const VOICE_VISUAL_KEY = 'humming-chat-voice-visual';
	const NOTIFY_PROMPT_KEY = 'humming-chat-notify-prompted';
	const GUEST_ID_KEY = 'humming-chat-guest-id';
	const PUSH_PUBLIC_KEY = 'BAkbT3ytTavET7fo9hYX_D6tyGM4nCrbzq-WPZ1ESiZ8iFgKkUhXwsB0KzVuTAv3BQ4nHEYW7THd_j90h4qu2Jo';
	const PUSH_SW_URL = 'chat/notify-sw.js?v=20261231-push-v2';
	const NOTIFY_SW_SCOPE = 'chat/';
	const VOICE_WAVE_BARS = 16;
	const VOICE_SPECTRO_BANDS = 24;
	const FALLBACK_EMOJI_CATEGORIES = Object.freeze([
		{
			id: 'smileys', label: 'Smileys', icon: '😀',
			emojis: ['😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊', '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪', '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '💩', '🤡', '👻', '👽', '🤖']
		},
		{
			id: 'people', label: 'People', icon: '👋',
			emojis: ['👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦵', '🦶', '👂', '👃', '🧠', '👀', '👁️', '👄', '👅', '👶', '🧒', '👦', '👧', '🧑', '👨', '👩', '🧓', '👴', '👵', '🙈', '🙉', '🙊', '💁', '🙅', '🙆', '🙋', '🤦', '🤷', '👮', '🕵️', '💂', '👷', '🤴', '👸', '🧕', '🤵', '👰', '🤰', '🎅', '🤶', '🦸', '🦹', '🧙', '🧚', '🧛', '🧜', '🧝', '🧞', '🧟', '💃', '🕺', '👯', '🏃', '🚶', '🧘']
		},
		{
			id: 'animals', label: 'Animals', icon: '🐻',
			emojis: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐒', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🦗', '🕷️', '🕸️', '🦂', '🐢', '🐍', '🦎', '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🐊', '🐅', '🐆', '🦓', '🦍', '🐘', '🦛', '🦏', '🐪', '🐫', '🦒', '🦘', '🐄', '🐎', '🐖', '🐑', '🦙', '🐐', '🦌', '🐕', '🐩', '🐈', '🐓', '🦃', '🦚', '🦜', '🦢', '🕊️', '🐇', '🦔', '🌵', '🎄', '🌲', '🌳', '🌴', '🌱', '🌿', '🍀', '🍃', '🍂', '🍁', '🌷', '🌹', '🌺', '🌸', '🌼', '🌻', '🌞', '🌙', '⭐', '🌟', '✨', '⚡', '🔥', '🌈', '☁️', '🌊', '💧']
		},
		{
			id: 'food', label: 'Food', icon: '🍔',
			emojis: ['🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶️', '🌽', '🥕', '🧄', '🧅', '🥔', '🍠', '🥐', '🥯', '🥖', '🥨', '🧇', '🥞', '🧈', '🥓', '🥩', '🍗', '🍖', '🌭', '🍔', '🍟', '🍕', '🥪', '🥙', '🧆', '🌮', '🌯', '🥗', '🥘', '🥫', '🍝', '🍜', '🍲', '🍛', '🍣', '🍱', '🥟', '🦪', '🍤', '🍙', '🍚', '🍘', '🍥', '🥠', '🥮', '🍢', '🍡', '🍧', '🍨', '🍦', '🥧', '🧁', '🍰', '🎂', '🍮', '🍭', '🍬', '🍫', '🍿', '🍩', '🍪', '🌰', '🥜', '🍯', '🥛', '🍼', '☕', '🍵', '🍶', '🍾', '🍷', '🍸', '🍹', '🍺', '🍻', '🥂', '🥃', '🥤', '🧃', '🧉']
		},
		{
			id: 'travel', label: 'Activities & travel', icon: '⚽',
			emojis: ['⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🎱', '🏓', '🏸', '🥅', '🏒', '🏑', '🥍', '🏏', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️', '🎗️', '🎫', '🎟️', '🎪', '🎭', '🎨', '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🎷', '🎺', '🎸', '🎻', '🎲', '♟️', '🎯', '🎳', '🎮', '🕹️', '🎰', '🧩', '🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🚚', '🚛', '🚜', '🛴', '🚲', '🛵', '🏍️', '🛺', '🚨', '🚔', '🚍', '🚘', '🚖', '🚠', '🚁', '✈️', '🚀', '🛸', '🚂', '🚆', '🚇', '🚊', '🚉', '🚢', '⛵', '🛶', '🚤', '🏗️', '🏰', '🏯', '🗼', '🗽', '⛲', '⛱️', '🏖️', '🏝️', '🏔️', '⛰️', '🌋', '🏕️', '🎠', '🎡', '🎢']
		},
		{
			id: 'objects', label: 'Objects & symbols', icon: '💡',
			emojis: ['⌚', '📱', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '💾', '💿', '📀', '📷', '📸', '🎥', '📞', '☎️', '📟', '📠', '📺', '📻', '🎙️', '⏰', '⏱️', '⏲️', '🕰️', '🔋', '🔌', '💡', '🔦', '🕯️', '🧯', '🛢️', '💰', '💴', '💵', '💶', '💷', '💸', '💳', '🧾', '💎', '⚖️', '🔧', '🔨', '⚒️', '🛠️', '⛏️', '🔩', '⚙️', '🧰', '🧲', '🧪', '🧫', '🧬', '🔬', '🔭', '📡', '💉', '💊', '🩹', '🩺', '🚪', '🛏️', '🛋️', '🪑', '🚽', '🚿', '🛁', '🧴', '🧷', '🧹', '🧺', '🧻', '🧼', '🪒', '🧽', '🔑', '🗝️', '🧳', '🎁', '🎈', '🎏', '🎀', '🎊', '🎉', '🎎', '🏮', '🎐', '🧧', '✉️', '📩', '📦', '📫', '📪', '📬', '📭', '📮', '📯', '📜', '📃', '📄', '📑', '📊', '📈', '📉', '🗒️', '🗓️', '📆', '📅', '📇', '📌', '📍', '📎', '🖇️', '📏', '📐', '✂️', '🗃️', '🗄️', '🗑️', '🔒', '🔓', '🔏', '🔐', '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💯', '💢', '💥', '💫', '💦', '💨', '💬', '💭', '🗯️', '💤', '✅', '❌', '❓', '❗', '❕', '❔', '⭕', '🚫', '💲', '♻️']
		},
		{
			id: 'flags', label: 'Flags', icon: '🏁',
			emojis: ['🏁', '🚩', '🎌', '🏴', '🏳️', '🏳️‍🌈', '🏳️‍⚧️', '🏴‍☠️', '🇺🇸', '🇬🇧', '🇨🇦', '🇦🇺', '🇮🇪', '🇫🇷', '🇩🇪', '🇪🇸', '🇮🇹', '🇵🇹', '🇳🇱', '🇧🇪', '🇨🇭', '🇦🇹', '🇸🇪', '🇳🇴', '🇩🇰', '🇫🇮', '🇮🇸', '🇵🇱', '🇨🇿', '🇬🇷', '🇹🇷', '🇷🇺', '🇺🇦', '🇮🇳', '🇨🇳', '🇯🇵', '🇰🇷', '🇧🇷', '🇲🇽', '🇦🇷', '🇿🇦', '🇳🇬', '🇪🇬', '🇸🇦', '🇮🇱', '🇮🇩', '🇵🇭', '🇹🇭', '🇻🇳', '🇳🇿', '🇸🇬']
		}
	]);
	const TWEMOJI_DATA = window.CHAT_TWEMOJI && Array.isArray(window.CHAT_TWEMOJI.categories) && window.CHAT_TWEMOJI.categories.length
		? window.CHAT_TWEMOJI
		: null;
	const TWEMOJI_BASE = TWEMOJI_DATA && typeof TWEMOJI_DATA.base === 'string'
		? TWEMOJI_DATA.base
		: TWEMOJI_ROOT;
	function emojiFileId(value) {
		const text = String(value || '');
		const use = text.includes('\u200d') ? text : text.replace(/\ufe0f/g, '');
		return [...use].map(ch => ch.codePointAt(0).toString(16)).join('-');
	}
	const EMOJI_CATEGORIES = Object.freeze(
		(TWEMOJI_DATA
			? TWEMOJI_DATA.categories.map(category => ({
				id: category.id,
				label: category.label,
				icon: category.icon,
				emojis: category.emojis
			}))
			: FALLBACK_EMOJI_CATEGORIES.map(category => ({
				id: category.id,
				label: category.label,
				icon: [category.icon, emojiFileId(category.icon)],
				emojis: category.emojis.map(emoji => [emoji, emojiFileId(emoji), emoji, ''])
			}))
		).map(category => Object.freeze({
			id: category.id,
			label: category.label,
			icon: Array.isArray(category.icon) ? category.icon : [category.icon, emojiFileId(category.icon)],
			emojis: Object.freeze(category.emojis.map(item => Object.freeze(item)))
		}))
	);
	const EMOJI_INDEX = new Map();
	const EMOJI_SEARCH = [];
	for (const category of EMOJI_CATEGORIES) {
		for (const item of category.emojis) {
			const entry = Object.freeze({
				emoji: item[0],
				file: item[1],
				name: item[2] || item[0],
				category: category.id,
				haystack: ((item[2] || '') + ' ' + (item[3] || '') + ' ' + category.label).toLowerCase()
			});
			if (!EMOJI_INDEX.has(entry.emoji)) EMOJI_INDEX.set(entry.emoji, entry);
			EMOJI_SEARCH.push(entry);
		}
	}
	function emojiSearch(query) {
		const raw = String(query || '').trim().toLowerCase();
		const tokens = raw.split(/\s+/).filter(Boolean);
		if (!tokens.length) return [];
		const ranked = [];
		for (let index = 0; index < EMOJI_SEARCH.length; index += 1) {
			const entry = EMOJI_SEARCH[index];
			if (!tokens.every(token => entry.haystack.includes(token))) continue;
			let score = 10;
			if (entry.name === raw) score = 120;
			else if (entry.name === 'letter ' + raw) score = 110;
			else if (tokens.length === 1) {
				const words = entry.haystack.split(/\s+/);
				if (words.includes(raw)) score = 70;
				else if (entry.name.startsWith(raw)) score = 60;
				else if (words.some(word => word.startsWith(raw))) score = 40;
			}
			ranked.push({ entry, score, index });
		}
		ranked.sort((a, b) => b.score - a.score || a.index - b.index);
		return ranked.map(item => item.entry);
	}
	function emojiSuggestions(query, limit = 8) {
		const raw = String(query || '').trim().toLowerCase();
		if (!raw) return [];
		return emojiSearch(raw).slice(0, limit);
	}
	function emojiEntry(emoji) {
		return EMOJI_INDEX.get(emoji) || { emoji, file: emojiFileId(emoji), name: emoji, category: '', haystack: '' };
	}
	function twemojiSrc(file) {
		return TWEMOJI_BASE + encodeURIComponent(String(file || '')) + '.svg';
	}
	function twemojiImage(emoji, file, className = 'chat-twemoji', eager = false) {
		const entry = file ? { emoji, file } : emojiEntry(emoji);
		const img = document.createElement('img');
		img.className = className;
		img.src = twemojiSrc(entry.file);
		img.alt = emoji;
		img.draggable = false;
		img.loading = eager ? 'eager' : 'lazy';
		img.decoding = 'async';
		img.addEventListener('error', () => {
			if (img.dataset.fallback) return;
			img.dataset.fallback = '1';
			img.replaceWith(document.createTextNode(emoji));
		});
		return img;
	}
	let twemojiReady = false;
	let twemojiLoading = false;
	let recentEmojis = [];
	try {
		const savedRecent = JSON.parse(localStorage.getItem(RECENT_EMOJIS_KEY) || '[]');
		if (Array.isArray(savedRecent)) recentEmojis = savedRecent.filter(item => typeof item === 'string').slice(0, 24);
	} catch (_) {}

	function channelPostMode(channel) {
		return channel && (channel.postMode === 'mods' || channel.postMode === 'none') ? channel.postMode : 'all';
	}
	function channelType(channel) {
		return channel && channel.type === 'voice' ? 'voice' : 'text';
	}
	function channelMediaOn(channel) {
		return !channel || channel.media !== false;
	}
	function channelLockLabel(channel) {
		const mode = channelPostMode(channel);
		if (mode === 'none') return 'READ ONLY';
		if (mode === 'mods') return channel && channel.restricted ? 'LOCKED' : 'MODS';
		return '';
	}
	function normalizePublicChannel(channel) {
		if (!channel || typeof channel !== 'object') return null;
		const id = typeof channel.id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(channel.id) ? channel.id : '';
		const name = cleanChannelName(channel.name);
		if (!id || !name) return null;
		const restricted = id === RESTRICTED_CHANNEL_ID;
		const type = restricted ? 'text' : channelType(channel);
		return {
			id,
			name,
			topic: String(channel.topic || '').replace(/\s+/g, ' ').trim().slice(0, 80),
			restricted,
			type,
			postMode: type === 'voice' ? 'all' : restricted ? 'mods' : channelPostMode(channel),
			media: type === 'voice' ? false : channelMediaOn(channel),
			createdBy: typeof channel.createdBy === 'string' ? channel.createdBy : ''
		};
	}

	function findPublicChannel(channelId) {
		return publicChannels.find(channel => channel.id === channelId) || null;
	}

	function makePublicRoom(channelId) {
		const channel = findPublicChannel(channelId) || publicChannels[0] || DEFAULT_PUBLIC_CHANNELS[0];
		if (channelType(channel) === 'voice') {
			return {
				key: 'server:public:' + channel.id,
				kind: 'public',
				serverId: 'public',
				channelId: channel.id,
				title: '🔊 ' + channel.name,
				subtitle: PUBLIC_SERVER_NAME + ' · Voice channel',
				voice: true
			};
		}
		let subtitle = PUBLIC_SERVER_NAME;
		if (channel.topic) subtitle += ' · ' + channel.topic;
		const mode = channelPostMode(channel);
		if (mode === 'mods') subtitle += ' · Only ' + (channel.restricted ? PUBLIC_MOD_USERNAME : 'moderators') + ' can post';
		else if (mode === 'none') subtitle += ' · Read only';
		if (!channelMediaOn(channel)) subtitle += ' · Images off';
		return {
			key: 'server:public:' + channel.id,
			kind: 'public',
			serverId: 'public',
			channelId: channel.id,
			title: '# ' + channel.name,
			subtitle,
			voice: false
		};
	}

	function publicHomeRoom() {
		const general = publicChannels.find(channel => channel.id === 'general');
		return makePublicRoom((general || publicChannels[0] || DEFAULT_PUBLIC_CHANNELS[0]).id);
	}

	function rememberEmoji(emoji) {
		recentEmojis = [emoji, ...recentEmojis.filter(item => item !== emoji)].slice(0, 24);
		try {
			localStorage.setItem(RECENT_EMOJIS_KEY, JSON.stringify(recentEmojis));
		} catch (_) {}
	}

	function replaceLetterEmojis(root) {
		if (!root) return;
		const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
		const nodes = [];
		while (walker.nextNode()) nodes.push(walker.currentNode);
		for (const node of nodes) {
			const chars = [...(node.nodeValue || '')];
			if (!chars.some(ch => { const cp = ch.codePointAt(0); return cp >= 0x1f1e6 && cp <= 0x1f1ff; })) continue;
			const frag = document.createDocumentFragment();
			let text = '';
			let changed = false;
			for (let i = 0; i < chars.length; i += 1) {
				const cp = chars[i].codePointAt(0);
				const next = chars[i + 1] ? chars[i + 1].codePointAt(0) : 0;
				const isLetter = cp >= 0x1f1e6 && cp <= 0x1f1ff;
				const nextIsLetter = next >= 0x1f1e6 && next <= 0x1f1ff;
				if (isLetter && nextIsLetter) {
					text += chars[i] + chars[i + 1];
					i += 1;
				} else if (isLetter) {
					if (text) { frag.append(document.createTextNode(text)); text = ''; }
					frag.append(twemojiImage(chars[i], cp.toString(16), 'chat-twemoji', true));
					changed = true;
				} else {
					text += chars[i];
				}
			}
			if (!changed) continue;
			if (text) frag.append(document.createTextNode(text));
			node.replaceWith(frag);
		}
	}

	function parseEmojis(root) {
		if (!root || !twemojiReady || !window.twemoji || typeof window.twemoji.parse !== 'function') return;
		try {
			window.twemoji.parse(root, {
				base: TWEMOJI_ROOT,
				folder: '.',
				ext: '.svg',
				className: 'chat-twemoji'
			});
			root.querySelectorAll('img.chat-twemoji').forEach(img => {
				if (img.dataset.fallbackBound) return;
				img.dataset.fallbackBound = '1';
				img.addEventListener('error', () => {
					img.replaceWith(document.createTextNode(img.alt || ''));
				});
			});
		} catch (_) {}
		replaceLetterEmojis(root);
	}

	function loadTwemoji() {
		if (twemojiReady || twemojiLoading || typeof document === 'undefined') return;
		twemojiLoading = true;
		const script = document.createElement('script');
		script.src = TWEMOJI_SCRIPT;
		script.async = true;
		script.crossOrigin = 'anonymous';
		script.addEventListener('load', () => {
			twemojiLoading = false;
			twemojiReady = Boolean(window.twemoji && typeof window.twemoji.parse === 'function');
			if (twemojiReady) parseEmojis(document.body);
		});
		script.addEventListener('error', () => {
			twemojiLoading = false;
		});
		document.head.append(script);
	}

	function readShowExplicitWords() {
		try {
			const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
			return Boolean(saved && saved.showExplicitWords === true);
		} catch (_) {
			return false;
		}
	}

	function readJson(key) {
		try {
			const value = JSON.parse(localStorage.getItem(key) || '{}');
			return value && typeof value === 'object' ? value : {};
		} catch (_) {
			return {};
		}
	}

	function notificationsSupported() {
		return typeof window !== 'undefined' && 'Notification' in window;
	}

	function notificationPermission() {
		if (!notificationsSupported()) return 'unsupported';
		const permission = window.Notification.permission;
		return permission === 'granted' || permission === 'denied' ? permission : 'default';
	}

	function readChatNotificationsEnabled() {
		return readJson(SETTINGS_KEY).chatNotifications === true;
	}

	function saveChatNotificationsEnabled(enabled) {
		const saved = readJson(SETTINGS_KEY);
		saved.chatNotifications = Boolean(enabled);
		try {
			localStorage.setItem(SETTINGS_KEY, JSON.stringify(saved));
		} catch (_) {}
	}

	function chatNotificationsActive() {
		return readChatNotificationsEnabled() && notificationPermission() === 'granted';
	}

	function notificationPromptSeen() {
		try {
			return localStorage.getItem(NOTIFY_PROMPT_KEY) === '1';
		} catch (_) {
			return false;
		}
	}

	function markNotificationPromptSeen() {
		try {
			localStorage.setItem(NOTIFY_PROMPT_KEY, '1');
		} catch (_) {}
	}

	function pushSupported() {
		return notificationsSupported() && 'serviceWorker' in navigator && 'PushManager' in window;
	}

	function randomUuid() {
		if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
		const bytes = crypto.getRandomValues(new Uint8Array(16));
		bytes[6] = (bytes[6] & 0x0f) | 0x40;
		bytes[8] = (bytes[8] & 0x3f) | 0x80;
		const hex = [...bytes].map(value => value.toString(16).padStart(2, '0')).join('');
		return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
	}

	function readGuestId() {
		if (guestIdCache) return guestIdCache;
		try {
			let id = localStorage.getItem(GUEST_ID_KEY) || '';
			if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
				id = randomUuid();
				localStorage.setItem(GUEST_ID_KEY, id);
			}
			guestIdCache = id;
			return id;
		} catch (_) {
			guestIdCache = randomUuid();
			return guestIdCache;
		}
	}

	function urlBase64ToBytes(value) {
		const text = String(value || '').replace(/-/g, '+').replace(/_/g, '/');
		const padded = text + '='.repeat((4 - text.length % 4) % 4);
		const binary = atob(padded);
		const bytes = new Uint8Array(binary.length);
		for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
		return bytes;
	}

	function registerNotifyWorker() {
		if (!pushSupported()) return Promise.resolve(null);
		if (notifySwPromise) return notifySwPromise;
		notifySwPromise = navigator.serviceWorker.register(PUSH_SW_URL, { scope: NOTIFY_SW_SCOPE }).catch(() => {
			notifySwPromise = null;
			return null;
		});
		return notifySwPromise;
	}

	function pushIdentity() {
		return me ? 'u:' + me.id : 'g:' + readGuestId();
	}

	async function syncPushSubscription(force = false) {
		if (!pushSupported() || !chatNotificationsActive()) {
			pushActive = false;
			return false;
		}
		const identity = pushIdentity();
		if (!force && pushActive && pushSyncKey === identity) return true;
		const now = Date.now();
		if (!force && pushLastAttempt && now - pushLastAttempt < 30000) return false;
		if (pushSyncPromise) return pushSyncPromise;
		pushLastAttempt = now;
		pushSyncPromise = (async () => {
			try {
				const reg = await registerNotifyWorker();
				if (!reg) return false;
				await Promise.race([
					navigator.serviceWorker.ready.catch(() => null),
					new Promise(resolve => window.setTimeout(resolve, 5000))
				]);
				let subscription = await reg.pushManager.getSubscription();
				if (!subscription) {
					subscription = await reg.pushManager.subscribe({
						userVisibleOnly: true,
						applicationServerKey: urlBase64ToBytes(PUSH_PUBLIC_KEY)
					});
				}
				await api('/push/subscribe', {
					method: 'POST',
					body: { subscription: subscription.toJSON(), guestId: readGuestId() }
				});
				pushActive = true;
				pushSyncKey = identity;
				return true;
			} catch (_) {
				pushActive = false;
				return false;
			} finally {
				pushSyncPromise = null;
			}
		})();
		return pushSyncPromise;
	}

	function refreshPushRegistration() {
		if (!pushSupported() || !chatNotificationsActive()) {
			pushActive = false;
			return;
		}
		if (!pushActive || pushSyncKey !== pushIdentity()) void syncPushSubscription();
	}

	async function disablePushSubscription() {
		pushActive = false;
		pushSyncKey = '';
		if (!pushSupported()) return;
		try {
			const reg = await navigator.serviceWorker.getRegistration();
			const subscription = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
			if (!subscription) return;
			const endpoint = subscription.endpoint;
			try {
				await api('/push/unsubscribe', { method: 'POST', body: { endpoint, guestId: readGuestId() } });
			} catch (_) {}
			await subscription.unsubscribe();
		} catch (_) {}
	}

	function requestNotificationPermission() {
		if (!notificationsSupported()) return Promise.resolve('unsupported');
		return new Promise(resolve => {
			let settled = false;
			const finish = value => {
				if (settled) return;
				settled = true;
				const current = notificationPermission();
				resolve(value === 'granted' || value === 'denied' || value === 'default' ? value : current);
			};
			try {
				const result = window.Notification.requestPermission(finish);
				if (result && typeof result.then === 'function') {
					result.then(finish, () => finish(notificationPermission()));
				}
			} catch (_) {
				finish(notificationPermission());
			}
		});
	}

	async function enableChatNotifications() {
		if (!notificationsSupported()) {
			showNote('This browser does not support notifications.', true);
			return false;
		}
		let permission = notificationPermission();
		if (permission === 'default') permission = await requestNotificationPermission();
		if (permission !== 'granted') {
			saveChatNotificationsEnabled(false);
			showNote(permission === 'denied'
				? 'Notifications are blocked. Allow them for this site in your browser settings.'
				: 'Notifications were not enabled.', true);
			return false;
		}
		saveChatNotificationsEnabled(true);
		markNotificationPromptSeen();
		const pushReady = await syncPushSubscription(true);
		if (!pushReady) showNote('Notifications could not connect to the push service. Reload the page and try again.', true);
		return true;
	}

	function showChatNotification(message) {
		if (!chatNotificationsActive() || pushActive) return;
		if (!document.hidden && document.hasFocus()) return;
		if (isOwn(message)) return;
		const info = currentChannelInfo();
		let label = '';
		if (info.kind === 'public' || info.kind === 'server') label = '#' + info.name;
		const sender = message.name || 'Someone';
		const title = label ? sender + ' in ' + label : sender;
		let body = String(message.text || '').replace(/\s+/g, ' ').trim();
		if (message.explicit === true && !showExplicitWords) body = 'Hidden message';
		if (!body && message.gif) body = 'Sent a GIF';
		if (!body && message.image) body = 'Sent an image';
		if (!body) body = 'New message';
		if (body.length > 160) body = body.slice(0, 157) + '…';
		let notification;
		try {
			notification = new window.Notification(title, {
				body,
				tag: 'hummingchat-' + currentRoom.key,
				icon: new URL('hummingchat-icn.jpg', location.href).href
			});
		} catch (_) {
			return;
		}
		notification.onclick = () => {
			try {
				window.focus();
			} catch (_) {}
			try {
				notification.close();
			} catch (_) {}
		};
	}

	function normalizeColor(value) {
		const color = String(value ?? '').trim();
		return /^#[0-9a-fA-F]{6}$/.test(color) ? color.toLowerCase() : '';
	}

	function normalizeFont(value) {
		const font = String(value ?? '').trim().toLowerCase();
		return NAME_FONTS.some(item => item.id && item.id === font) ? font : '';
	}

	function cleanChannelName(value) {
		return String(value ?? '')
			.trim()
			.toLowerCase()
			.replace(/^#+/, '')
			.replace(/\s+/g, '-')
			.replace(/[^a-z0-9_-]/g, '')
			.slice(0, 24);
	}

	function readGuestStyle() {
		const saved = readJson(GUEST_STYLE_KEY);
		return { color: normalizeColor(saved.color), font: normalizeFont(saved.font) };
	}

	let showExplicitWords = readShowExplicitWords();
	let guestStyle = readGuestStyle();

	const shell = document.getElementById('chatShell');
	const sidebar = document.getElementById('chatSidebar');
	const accountEl = document.getElementById('chatAccount');
	const authEl = document.getElementById('chatAuth');
	const publicLink = document.getElementById('chatPublicLink');
	const dmHomeBtn = document.getElementById('chatDmHomeBtn');
	const dmHomeDivider = document.getElementById('chatDmHomeDivider');
	const publicSection = document.getElementById('chatPublicSection');
	const publicChannelsEl = document.getElementById('chatPublicChannels');
	const channelSectionTitle = document.getElementById('chatChannelSectionTitle');
	const publicAddBtn = document.getElementById('chatPublicAddBtn');
	const guestHint = document.getElementById('chatGuestHint');
	const dmSection = document.getElementById('chatDmSection');
	const dmList = document.getElementById('chatDmList');
	const dmSearchWrap = document.getElementById('chatDmSearchWrap');
	const dmSearchInput = document.getElementById('chatDmSearchInput');
	const serverSection = document.getElementById('chatServerSection');
	const serverList = document.getElementById('chatServerList');
	const inviteSection = document.getElementById('chatInviteSection');
	const inviteList = document.getElementById('chatInviteList');
	const newDmBtn = document.getElementById('chatNewDmBtn');
	const newServerBtn = document.getElementById('chatNewServerBtn');
	const roomView = document.getElementById('chatRoomView');
	const titleEl = document.getElementById('chatTitle');
	const subtitleEl = document.getElementById('chatSubtitle');
	const inviteBtn = document.getElementById('chatInviteBtn');
	const channelSettingsBtn = document.getElementById('chatChannelSettingsBtn');
	const serverSettingsBtn = document.getElementById('chatServerSettingsBtn');
	const panelView = document.getElementById('chatPanelView');
	const panelTitle = document.getElementById('chatPanelTitle');
	const panelSubtitle = document.getElementById('chatPanelSubtitle');
	const panelBody = document.getElementById('chatPanelBody');
	const panelBack = document.getElementById('chatPanelBack');
	const messageList = document.getElementById('chatMessages');
	const emptyEl = document.getElementById('chatEmpty');
	const form = document.getElementById('chatForm');
	const messageInput = document.getElementById('chatMessage');
	const sendBtn = document.getElementById('chatSend');
	const emojiBtn = document.getElementById('chatEmojiBtn');
	const gifBtn = document.getElementById('chatGifBtn');
	const attachBtn = document.getElementById('chatAttachBtn');
	const attachInput = document.getElementById('chatAttachInput');
	const attachPreview = document.getElementById('chatAttachPreview');
	const replyBanner = document.getElementById('chatReplyBanner');
	const replyName = document.getElementById('chatReplyName');
	const replyText = document.getElementById('chatReplyText');
	const replyCancel = document.getElementById('chatReplyCancel');
	const composerLock = document.getElementById('chatComposerLock');
	const statusEl = document.getElementById('chatStatus');
	const noteEl = document.getElementById('chatNote');
	const modal = document.getElementById('chatModal');
	const modalClose = document.getElementById('chatModalClose');
	const modalTitle = document.getElementById('chatModalTitle');
	const modalText = document.getElementById('chatModalText');
	const modalBody = document.getElementById('chatModalBody');
	const notifyPrompt = document.getElementById('chatNotifyPrompt');
	const notifyPromptClose = document.getElementById('chatNotifyPromptClose');
	const notifyPromptLater = document.getElementById('chatNotifyPromptLater');
	const notifyPromptEnable = document.getElementById('chatNotifyPromptEnable');

	if (!shell || !sidebar || !accountEl || !authEl || !publicLink || !dmHomeBtn || !dmHomeDivider || !publicSection || !publicChannelsEl || !channelSectionTitle || !publicAddBtn ||
		!guestHint || !dmSection || !dmList || !dmSearchWrap || !dmSearchInput || !serverSection || !serverList || !inviteSection || !inviteList ||
		!newDmBtn || !newServerBtn || !roomView || !titleEl || !subtitleEl || !inviteBtn ||
		!channelSettingsBtn || !serverSettingsBtn || !panelView || !panelTitle || !panelSubtitle || !panelBody ||
		!panelBack || !messageList || !emptyEl || !form || !messageInput || !sendBtn || !emojiBtn || !gifBtn || !attachBtn || !attachInput || !attachPreview ||
		!replyBanner || !replyName || !replyText || !replyCancel || !composerLock || !statusEl || !noteEl ||
		!modal || !modalClose || !modalTitle || !modalText || !modalBody ||
		!notifyPrompt || !notifyPromptClose || !notifyPromptLater || !notifyPromptEnable) return;
	const composerArea = form.closest('.chat-composer-area');
	if (!composerArea) return;

	let token = '';
	let guestName = '';
	try {
		token = localStorage.getItem(TOKEN_KEY) || '';
		guestName = localStorage.getItem(NAME_KEY) || '';
	} catch (_) {}

	let me = null;
	let chatState = { user: null, servers: [], dms: [], invites: [] };
	let publicChannels = DEFAULT_PUBLIC_CHANNELS.map(channel => ({ ...channel }));
	let lastServerView = 'public';
	let currentRoom = makePublicRoom('general');
	let roomRun = 0;
	let socket = null;
	let retryTimer = 0;
	let retryCount = 0;
	let listsSocket = null;
	let listsRetry = 0;
	let listsRetryTimer = 0;
	let listsHeartbeat = 0;
	let listsRefreshTimer = 0;
	let loaded = false;
	let messages = [];
	let authMode = '';
	let modalReturnFocus = null;
	let modalCleanup = null;
	let panelRenderer = null;
	let notifyPanelSync = null;
	let notifyPromptRetries = 0;
	let pushActive = false;
	let pushSyncKey = '';
	let pushSyncPromise = null;
	let pushLastAttempt = 0;
	let notifySwPromise = null;
	let guestIdCache = '';
	let flashTimer = 0;
	const ownIds = new Set();
	const pending = new Map();
	const lastChannels = new Map();
	let replyTarget = null;
	let editingId = '';
	let editDraft = '';
	let emojiPop = null;
	let emojiPopCleanup = null;
	let gifPop = null;
	let gifPopCleanup = null;
	let gifConfigCache = null;
	let gifSearchTimer = 0;
	let pendingAttachment = null;
	let attachBusy = false;
	let suggestPop = null;
	let suggestItems = [];
	let suggestIndex = 0;
	let suggestRange = null;
	let dmFilter = '';
	const voice = {
		connId: '',
		peers: [],
		joined: false,
		joining: false,
		muted: false,
		deafened: false,
		error: '',
		localStream: null,
		pcs: new Map(),
		audios: new Map(),
		offered: new Set(),
		pendingCandidates: new Map(),
		visualStyle: loadVoiceVisualStyle(),
		audioCtx: null,
		analysers: new Map(),
		nodes: new Map(),
		histories: new Map(),
		frames: 0,
		lastResume: 0,
		accentRgb: [127, 227, 161]
	};

	function el(tag, className = '', text) {
		const node = document.createElement(tag);
		if (className) node.className = className;
		if (text !== undefined) node.textContent = text;
		return node;
	}

	function closeIcon(size = 14) {
		const ns = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(ns, 'svg');
		svg.setAttribute('viewBox', '0 0 24 24');
		svg.setAttribute('width', String(size));
		svg.setAttribute('height', String(size));
		svg.setAttribute('aria-hidden', 'true');
		svg.setAttribute('focusable', 'false');
		const path = document.createElementNS(ns, 'path');
		path.setAttribute('fill', 'none');
		path.setAttribute('stroke', 'currentColor');
		path.setAttribute('stroke-width', '2.4');
		path.setAttribute('stroke-linecap', 'round');
		path.setAttribute('d', 'M6 6l12 12M18 6 6 18');
		svg.append(path);
		return svg;
	}

	function voiceIcon(size = 14) {
		const ns = 'http://www.w3.org/2000/svg';
		const svg = document.createElementNS(ns, 'svg');
		svg.setAttribute('viewBox', '0 0 24 24');
		svg.setAttribute('width', String(size));
		svg.setAttribute('height', String(size));
		svg.setAttribute('aria-hidden', 'true');
		svg.setAttribute('focusable', 'false');
		const speaker = document.createElementNS(ns, 'path');
		speaker.setAttribute('fill', 'none');
		speaker.setAttribute('stroke', 'currentColor');
		speaker.setAttribute('stroke-width', '2');
		speaker.setAttribute('stroke-linecap', 'round');
		speaker.setAttribute('stroke-linejoin', 'round');
		speaker.setAttribute('d', 'M4 9.5v5h3.5L12 18V6L7.5 9.5H4z');
		const waves = document.createElementNS(ns, 'path');
		waves.setAttribute('fill', 'none');
		waves.setAttribute('stroke', 'currentColor');
		waves.setAttribute('stroke-width', '2');
		waves.setAttribute('stroke-linecap', 'round');
		waves.setAttribute('d', 'M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11');
		svg.append(speaker, waves);
		return svg;
	}

	function channelIcon(channel) {
		if (channelType(channel) === 'voice') {
			const icon = el('span', 'chat-channel-voice-icon');
			icon.append(voiceIcon(14));
			return icon;
		}
		return el('span', 'chat-channel-hash', '#');
	}

	function displayGuestName() {
		return guestName.trim() || 'Anonymous';
	}

	function saveGuestStyle() {
		try {
			localStorage.setItem(GUEST_STYLE_KEY, JSON.stringify(guestStyle));
		} catch (_) {}
	}

	function avatarSrc(path) {
		if (typeof path !== 'string' || !path) return '';
		if (/^(data:|blob:|https?:)/i.test(path)) return path;
		return API_ORIGIN + path;
	}

	function avatarCircle(name, path, extra = '') {
		const label = String(name || '').trim().charAt(0).toUpperCase() || '?';
		const node = el('span', 'chat-avatar' + (extra ? ' ' + extra : ''));
		node.setAttribute('aria-hidden', 'true');
		node.append(el('span', 'chat-avatar-letter', label));
		const src = avatarSrc(path);
		if (src) {
			const img = el('img');
			img.alt = '';
			img.src = src;
			img.addEventListener('error', () => img.remove());
			node.append(img);
		}
		return node;
	}

	const FONT_FAMILIES = {
		serif: 'Georgia, "Times New Roman", serif',
		mono: 'ui-monospace, "Cascadia Mono", "Courier New", monospace',
		rounded: '"Trebuchet MS", Verdana, sans-serif',
		comic: '"Comic Sans MS", "Comic Neue", "Marker Felt", cursive',
		display: 'Impact, "Arial Black", sans-serif'
	};

	function applyNameStyle(node, color, font) {
		const safeColor = normalizeColor(color);
		if (safeColor) node.style.setProperty('color', safeColor, 'important');
		else node.style.removeProperty('color');
		NAME_FONTS.forEach(item => {
			if (item.id) node.classList.remove('chat-font-' + item.id);
		});
		const safeFont = normalizeFont(font);
		if (safeFont) {
			node.classList.add('chat-font-' + safeFont);
			node.style.setProperty('font-family', FONT_FAMILIES[safeFont] || '', 'important');
		} else {
			node.style.removeProperty('font-family');
		}
	}

	function showNote(text, isError = false) {
		noteEl.textContent = text;
		noteEl.classList.toggle('is-error', isError);
	}

	async function api(path, options = {}) {
		const headers = { Accept: 'application/json' };
		if (options.body !== undefined) headers['Content-Type'] = 'application/json';
		if (token) headers.Authorization = 'Bearer ' + token;
		let response;
		try {
			response = await fetch(API_ORIGIN + '/api' + path, {
				method: options.method || 'GET',
				headers,
				body: options.body === undefined ? undefined : JSON.stringify(options.body)
			});
		} catch (_) {
			const error = new Error('Could not reach the chat server. Check your connection.');
			error.status = 0;
			throw error;
		}
		let data = null;
		try {
			data = await response.json();
		} catch (_) {}
		if (!response.ok) {
			const error = new Error((data && data.error) || `Request failed (${response.status}).`);
			error.status = response.status;
			throw error;
		}
		return data;
	}

	function setSession(data) {
		token = data.token;
		try {
			localStorage.setItem(TOKEN_KEY, token);
		} catch (_) {}
	}

	function flashNote(text, isError = false) {
		showNote(text, isError);
		clearTimeout(flashTimer);
		if (!isError && text) {
			flashTimer = window.setTimeout(() => {
				if (noteEl.textContent === text) showNote(DEFAULT_NOTE);
			}, 4000);
		}
	}

	function isOpen() {
		return socket !== null && socket.readyState === WebSocket.OPEN;
	}

	function isPublicModerator() {
		return Boolean(me && me.username.toLowerCase() === PUBLIC_MOD_USERNAME);
	}

	function publicChannelCanDelete(channel) {
		if (!me || !channel) return false;
		if (isPublicModerator()) return true;
		return Boolean(channel.createdBy && channel.createdBy === me.id);
	}

	function currentChannelInfo() {
		if (currentRoom.kind === 'dms') {
			return { kind: 'dms', channel: null, server: null, name: '', type: 'text', voice: false, postMode: 'none', media: false, restricted: false };
		}
		if (currentRoom.kind === 'public') {
			const channel = findPublicChannel(currentRoom.channelId);
			const type = channel ? channelType(channel) : 'text';
			return {
				kind: 'public',
				channel,
				server: null,
				name: channel ? channel.name : currentRoom.channelId,
				type,
				voice: type === 'voice',
				postMode: channel ? channelPostMode(channel) : 'all',
				media: channel ? channelMediaOn(channel) : true,
				restricted: Boolean(channel && channel.restricted)
			};
		}
		if (currentRoom.kind === 'server') {
			const server = findServer(currentRoom.serverId);
			const channels = server ? serverChannelsOf(server) : [];
			const channel = channels.find(item => item.id === currentRoom.channelId) || channels[0] || null;
			const type = channel ? channelType(channel) : 'text';
			return {
				kind: 'server',
				server,
				channel,
				name: channel ? channel.name : String(currentRoom.title || 'channel').replace(/^[#🔊]\s*/, ''),
				type,
				voice: type === 'voice',
				postMode: channel ? channelPostMode(channel) : 'all',
				media: channel ? channelMediaOn(channel) : true,
				restricted: false
			};
		}
		return { kind: currentRoom.kind, channel: null, server: null, name: '', type: 'text', voice: false, postMode: 'all', media: true, restricted: false };
	}

	function serverModerators(server) {
		return server && Array.isArray(server.moderators) ? server.moderators.filter(id => typeof id === 'string') : [];
	}

	function serverIsOwner(server) {
		return Boolean(me && server && server.ownerId === me.id);
	}

	function serverIsMod(server) {
		if (!me || !server) return false;
		return server.ownerId === me.id || serverModerators(server).includes(me.id);
	}

	function serverTiers(server) {
		const list = server && Array.isArray(server.tiers) ? server.tiers : [];
		const out = [];
		const ids = new Set();
		for (const item of list) {
			if (!item || typeof item !== 'object') continue;
			const id = typeof item.id === 'string' ? item.id : '';
			const name = String(item.name || '').trim().slice(0, 24);
			if (!id || !name || ids.has(id)) continue;
			ids.add(id);
			out.push({
				id,
				name,
				color: normalizeColor(item.color),
				permissions: Array.isArray(item.permissions)
					? item.permissions.filter(permission => TIER_PERMISSION_OPTIONS.some(option => option.id === permission))
					: []
			});
			if (out.length >= MAX_SERVER_TIERS) break;
		}
		return out;
	}

	function serverTierAssignments(server, tiers = serverTiers(server)) {
		const valid = new Set(tiers.map(tier => tier.id));
		const out = {};
		const raw = server && server.tierAssignments && typeof server.tierAssignments === 'object' ? server.tierAssignments : {};
		for (const [userId, tierId] of Object.entries(raw)) {
			if (typeof tierId === 'string' && valid.has(tierId)) out[userId] = tierId;
		}
		if (server && Array.isArray(server.members)) {
			for (const member of server.members) {
				if (!member || typeof member.id !== 'string' || out[member.id]) continue;
				if (typeof member.tierId === 'string' && valid.has(member.tierId)) out[member.id] = member.tierId;
			}
		}
		return out;
	}

	function serverTierFor(server, userId) {
		if (!server || !userId || server.ownerId === userId) return null;
		const tiers = serverTiers(server);
		const tierId = serverTierAssignments(server, tiers)[userId];
		return tierId ? tiers.find(tier => tier.id === tierId) || null : null;
	}

	function serverTierPermission(server, permission) {
		if (!me || !server) return false;
		if (serverIsMod(server)) return true;
		const tier = serverTierFor(server, me.id);
		return Boolean(tier && tier.permissions.includes(permission));
	}

	function serverCanManageChannels(server) {
		return serverTierPermission(server, 'channels');
	}

	function serverChannelCanDelete(server, channel) {
		if (!me || !server || !channel) return false;
		if (serverCanManageChannels(server)) return true;
		return Boolean(channel.createdBy && channel.createdBy === me.id);
	}

	function serverCanManageSettings(server) {
		return serverTierPermission(server, 'settings');
	}

	function serverCanModerate(server) {
		return serverTierPermission(server, 'moderate');
	}

	function serverAccessKey(server) {
		if (!me || !server) return '';
		const tier = serverTierFor(server, me.id);
		return [
			serverCanModerate(server) ? '1' : '0',
			serverCanManageChannels(server) ? '1' : '0',
			serverCanManageSettings(server) ? '1' : '0',
			tier ? tier.id + ':' + tier.name + ':' + tier.color + ':' + tier.permissions.join(',') : ''
		].join('|');
	}

	function canModerate(info = currentChannelInfo()) {
		if (!me) return false;
		if (info.kind === 'public') return isPublicModerator();
		if (info.kind === 'server') return serverCanModerate(info.server);
		return false;
	}

	function canPostHere() {
		const info = currentChannelInfo();
		if (info.voice) return false;
		if (info.postMode === 'all') return true;
		if (info.postMode === 'mods') return canModerate(info);
		return false;
	}

	function canAttachHere() {
		const info = currentChannelInfo();
		return canPostHere() && info.media;
	}

	function mediaLimitMb() {
		const info = currentChannelInfo();
		if (info.kind === 'server' && info.server) return SERVER_MEDIA_MB;
		return DEFAULT_MEDIA_MB;
	}

	function updateSendState() {
		const hasContent = Boolean(messageInput.value.trim() || pendingAttachment);
		sendBtn.disabled = !isOpen() || !hasContent || !canPostHere() || attachBusy;
		emojiBtn.disabled = messageInput.disabled;
		const info = currentChannelInfo();
		const allowed = canPostHere() && info.media;
		attachBtn.disabled = messageInput.disabled || !allowed || attachBusy;
		gifBtn.disabled = messageInput.disabled || !allowed || attachBusy;
		if (!info.media && info.name) gifBtn.title = 'GIFs are turned off in #' + info.name;
		else if (!canPostHere()) gifBtn.title = 'You cannot post in this channel';
		else gifBtn.title = 'Insert GIF';
		if (!info.media && info.name) attachBtn.title = 'Image attachments are turned off in #' + info.name;
		else if (!canPostHere()) attachBtn.title = 'You cannot post in this channel';
		else attachBtn.title = 'Add an image (up to ' + mediaLimitMb() + ' MB)';
	}

	function updateComposerLock() {
		const info = currentChannelInfo();
		const locked = !canPostHere();
		messageInput.disabled = locked;
		if (locked) {
			if (info.postMode === 'none') {
				composerLock.textContent = '#' + info.name + ' is read-only. You can still read messages.';
				messageInput.placeholder = 'This channel is read-only';
			} else if (info.kind === 'public' && info.restricted) {
				composerLock.textContent = 'Only ' + PUBLIC_MOD_USERNAME + ' can post in #' + info.name + '. You can still read messages and react.';
				messageInput.placeholder = 'Moderators only';
			} else {
				composerLock.textContent = 'Only moderators can post in #' + info.name + '. You can still read messages and react.';
				messageInput.placeholder = 'Moderators only';
			}
		} else {
			messageInput.placeholder = currentRoom.kind === 'public' || currentRoom.kind === 'server'
				? 'Message #' + info.name
				: 'Write a message…';
		}
		composerLock.hidden = !locked;
		updateSendState();
	}

	function setStatus(state, text) {
		statusEl.dataset.state = state;
		statusEl.textContent = text;
		shell.classList.toggle('is-offline', state === 'offline');
		updateSendState();
	}

	function resizeInput() {
		messageInput.style.height = 'auto';
		messageInput.style.height = Math.min(messageInput.scrollHeight, 120) + 'px';
	}

	function formatTime(time) {
		const date = new Date(time);
		if (Number.isNaN(date.getTime())) return '';
		const sameDay = date.toDateString() === new Date().toDateString();
		return sameDay
			? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
			: date.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
	}

	function isMessage(value) {
		return Boolean(value && typeof value.id === 'string' && typeof value.name === 'string' &&
			typeof value.text === 'string' && Number.isFinite(value.time));
	}

	function isOwn(message) {
		return ownIds.has(message.id) || Boolean(me && message.uid && message.uid === me.id);
	}

	function roleLabel(role) {
		if (role === 'moderator') return 'MOD';
		if (role === 'owner') return 'OWNER';
		return '';
	}

	function replyPreviewText(message) {
		if (!message) return '';
		if (message.explicit === true && !showExplicitWords) return 'Hidden message';
		const text = String(message.text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
		if (!text && message.gif) return 'GIF';
		if (!text && message.image) return 'Photo';
		return text;
	}

	function jumpToMessage(messageId) {
		if (!messageId) return;
		for (const node of messageList.querySelectorAll('.chat-msg')) {
			if (node.dataset.messageId !== messageId) continue;
			node.scrollIntoView({ block: 'center', behavior: 'smooth' });
			node.classList.add('is-highlighted');
			window.setTimeout(() => node.classList.remove('is-highlighted'), 1600);
			return;
		}
		showNote('That message is not loaded in this channel.', true);
	}

	function setReplyTarget(message, focus = true) {
		if (!message || typeof message.id !== 'string') return;
		replyTarget = {
			id: message.id,
			name: message.name,
			text: replyPreviewText(message),
			explicit: message.explicit === true,
			uid: message.uid || ''
		};
		replyName.textContent = message.name;
		replyText.textContent = replyTarget.text;
		replyBanner.hidden = false;
		if (focus && !messageInput.disabled) messageInput.focus();
	}

	function clearReplyTarget() {
		replyTarget = null;
		replyBanner.hidden = true;
		replyName.textContent = '';
		replyText.textContent = '';
	}

	function promptLoginFor(action) {
		openAuth('login');
		showNote('Log in to ' + action + '.', true);
	}

	function sendReaction(messageId, emoji) {
		if (!me) {
			promptLoginFor('react to messages');
			return;
		}
		if (!isOpen()) {
			showNote('Chat is offline. Try again when it reconnects.', true);
			return;
		}
		try {
			socket.send(JSON.stringify({ type: 'reaction', id: messageId, emoji }));
		} catch (_) {
			showNote('Chat is offline. Try again when it reconnects.', true);
		}
	}

	function canDeleteMessage(message) {
		if (!me) return false;
		if (message.uid && message.uid === me.id) return true;
		if (currentRoom.kind === 'public') return isPublicModerator();
		if (currentRoom.kind === 'server') {
			const server = findServer(currentRoom.serverId);
			return serverCanModerate(server);
		}
		return false;
	}

	function sendEdit(messageId, text) {
		if (!isOpen()) {
			showNote('Chat is offline. Try again when it reconnects.', true);
			return;
		}
		const payload = { type: 'edit', id: messageId, text };
		if (showExplicitWords) payload.explicit = true;
		try {
			socket.send(JSON.stringify(payload));
		} catch (_) {
			showNote('Chat is offline. Try again when it reconnects.', true);
			return;
		}
		editingId = '';
		editDraft = '';
		renderHistory(messages, true);
	}

	function openDeleteConfirm(message) {
		openModal('Delete message', 'Delete this message for everyone? This cannot be undone.', body => {
			const actions = el('div', 'chat-modal-actions');
			const cancel = el('button', 'chat-mini-btn', 'Cancel');
			cancel.type = 'button';
			cancel.addEventListener('click', closeModal);
			const submit = el('button', 'chat-modal-submit', 'Delete');
			submit.type = 'button';
			submit.addEventListener('click', () => {
				closeModal();
				if (!isOpen()) {
					showNote('Chat is offline. Try again when it reconnects.', true);
					return;
				}
				try {
					socket.send(JSON.stringify({ type: 'delete', id: message.id }));
				} catch (_) {
					showNote('Chat is offline. Try again when it reconnects.', true);
				}
			});
			actions.append(cancel, submit);
			body.append(actions);
		});
	}

	function buildReactions(message) {
		const reactions = message.reactions;
		if (!reactions || typeof reactions !== 'object') return null;
		const row = el('div', 'chat-reactions');
		for (const [emoji, users] of Object.entries(reactions)) {
			if (!Array.isArray(users) || !users.length) continue;
			const mine = Boolean(me && users.includes(me.id));
			const emojiName = emojiEntry(emoji).name || emoji;
			const chip = el('button', 'chat-reaction-chip' + (mine ? ' is-mine' : ''));
			chip.type = 'button';
			chip.title = (mine ? 'Remove your reaction' : 'React with ') + emojiName + ' · ' + users.length;
			chip.setAttribute('aria-label', (mine ? 'Remove reaction ' : 'React with ') + emojiName + ', ' + users.length);
			const emojiNode = el('span', 'chat-reaction-emoji');
			emojiNode.append(twemojiImage(emoji, '', 'chat-reaction-img', true));
			chip.append(emojiNode, el('span', 'chat-reaction-count', String(users.length)));
			chip.addEventListener('click', () => sendReaction(message.id, emoji));
			row.append(chip);
		}
		return row.childElementCount ? row : null;
	}

	function closeEmojiPicker() {
		if (emojiPopCleanup) {
			const cleanup = emojiPopCleanup;
			emojiPopCleanup = null;
			try {
				cleanup();
			} catch (_) {}
		}
		if (emojiPop) {
			emojiPop.remove();
			emojiPop = null;
		}
	}

	function openEmojiPicker(anchor, onPick) {
		closeEmojiPicker();
		closeGifPicker();
		if (!anchor) return;
		const pop = el('div', 'chat-emoji-pop');
		pop.id = 'chatEmojiPop';
		pop.setAttribute('role', 'dialog');
		pop.setAttribute('aria-label', 'Pick an emoji');
		const searchRow = el('div', 'chat-emoji-search-row');
		const searchInput = el('input', 'chat-emoji-search');
		searchInput.type = 'search';
		searchInput.placeholder = 'Search emojis';
		searchInput.maxLength = 60;
		searchInput.autocomplete = 'off';
		searchInput.spellcheck = false;
		searchInput.setAttribute('aria-label', 'Search emojis');
		const searchClear = el('button', 'chat-emoji-search-clear');
		searchClear.type = 'button';
		searchClear.append(closeIcon(14));
		searchClear.title = 'Clear search';
		searchClear.setAttribute('aria-label', 'Clear search');
		searchClear.hidden = true;
		searchRow.append(searchInput, searchClear);
		const tabs = el('div', 'chat-emoji-tabs');
		const status = el('p', 'chat-emoji-status');
		status.hidden = true;
		const grid = el('div', 'chat-emoji-grid');
		const tabItems = [];
		const categories = [];
		if (recentEmojis.length) {
			categories.push({
				id: 'recent',
				label: 'Recently used',
				icon: ['🕘', emojiEntry('🕘').file],
				entries: recentEmojis.map(emoji => emojiEntry(emoji))
			});
		}
		for (const category of EMOJI_CATEGORIES) {
			categories.push({
				id: category.id,
				label: category.label,
				icon: category.icon,
				entries: category.emojis.map(item => emojiEntry(item[0]))
			});
		}
		let activeId = categories.length ? categories[0].id : '';
		let query = '';
		let currentEntries = [];
		let rendered = 0;
		const EMOJI_CHUNK = 180;
		const choose = emoji => {
			rememberEmoji(emoji);
			closeEmojiPicker();
			onPick(emoji);
		};
		const appendChunk = () => {
			if (rendered >= currentEntries.length) return;
			const fragment = document.createDocumentFragment();
			const slice = currentEntries.slice(rendered, rendered + EMOJI_CHUNK);
			for (const entry of slice) {
				const btn = el('button', 'chat-emoji-btn');
				btn.type = 'button';
				btn.title = entry.name || entry.emoji;
				btn.dataset.emoji = entry.emoji;
				btn.setAttribute('aria-label', 'Use ' + (entry.name || entry.emoji));
				btn.append(twemojiImage(entry.emoji, entry.file, 'chat-emoji-img'));
				btn.addEventListener('click', () => choose(entry.emoji));
				fragment.append(btn);
			}
			rendered += slice.length;
			grid.append(fragment);
		};
		const searchEntries = () => emojiSearch(query);
		const paint = () => {
			const searching = Boolean(query.trim());
			searchClear.hidden = !query;
			grid.replaceChildren();
			rendered = 0;
			if (searching) {
				tabItems.forEach(item => item.btn.classList.remove('is-active'));
				currentEntries = searchEntries();
				status.hidden = false;
				status.textContent = currentEntries.length
					? currentEntries.length + (currentEntries.length === 1 ? ' result' : ' results')
					: 'No emojis found for “' + query.trim() + '”';
			} else {
				const category = categories.find(item => item.id === activeId) || categories[0];
				tabItems.forEach(item => item.btn.classList.toggle('is-active', Boolean(category) && item.cat.id === category.id));
				currentEntries = category ? category.entries : [];
				status.hidden = true;
				status.textContent = '';
			}
			appendChunk();
			grid.scrollTop = 0;
		};
		for (const category of categories) {
			const btn = el('button', 'chat-emoji-tab');
			btn.type = 'button';
			btn.title = category.label;
			btn.setAttribute('aria-label', category.label);
			btn.append(twemojiImage(category.icon[0], category.icon[1], 'chat-emoji-tab-img', true));
			btn.addEventListener('click', () => {
				activeId = category.id;
				query = '';
				searchInput.value = '';
				paint();
				searchInput.focus();
			});
			tabs.append(btn);
			tabItems.push({ cat: category, btn });
		}
		searchInput.addEventListener('input', () => {
			query = searchInput.value || '';
			paint();
		});
		searchInput.addEventListener('keydown', event => {
			if (event.key === 'Enter') {
				event.preventDefault();
				const first = currentEntries[0];
				if (first) choose(first.emoji);
			}
		});
		searchClear.addEventListener('click', () => {
			query = '';
			searchInput.value = '';
			paint();
			searchInput.focus();
		});
		grid.addEventListener('scroll', () => {
			if (rendered >= currentEntries.length) return;
			if (grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 140) appendChunk();
		}, { passive: true });
		pop.append(searchRow, tabs, status, grid);
		document.body.append(pop);
		paint();
		const rect = anchor.getBoundingClientRect();
		const pw = pop.offsetWidth || 344;
		const ph = pop.offsetHeight || 420;
		let left = rect.right - pw;
		if (left < 8) left = rect.left;
		left = Math.max(8, Math.min(window.innerWidth - pw - 8, left));
		let top = rect.bottom + 6;
		if (top + ph > window.innerHeight - 8) top = rect.top - ph - 6;
		top = Math.max(8, top);
		pop.style.left = Math.round(left) + 'px';
		pop.style.top = Math.round(top) + 'px';
		const onPointer = event => {
			if (!pop.contains(event.target) && event.target !== anchor) closeEmojiPicker();
		};
		const onKey = event => {
			if (event.key === 'Escape') {
				event.preventDefault();
				event.stopPropagation();
				closeEmojiPicker();
			}
		};
		const onResize = () => closeEmojiPicker();
		const onScroll = event => {
			if (event.target !== grid && event.target !== tabs) closeEmojiPicker();
		};
		const timer = window.setTimeout(() => {
			document.addEventListener('pointerdown', onPointer, true);
			document.addEventListener('keydown', onKey);
			window.addEventListener('resize', onResize);
			window.addEventListener('scroll', onScroll, true);
		}, 0);
		emojiPop = pop;
		emojiPopCleanup = () => {
			window.clearTimeout(timer);
			document.removeEventListener('pointerdown', onPointer, true);
			document.removeEventListener('keydown', onKey);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('scroll', onScroll, true);
		};
		searchInput.focus();
	}

	function insertEmojiIntoMessage(emoji) {
		const start = messageInput.selectionStart ?? messageInput.value.length;
		const end = messageInput.selectionEnd ?? start;
		const next = messageInput.value.slice(0, start) + emoji + messageInput.value.slice(end);
		if (next.length > 1000) {
			showNote('Messages can be at most 1000 characters.', true);
			return;
		}
		closeEmojiSuggest();
		messageInput.value = next;
		resizeInput();
		updateSendState();
		messageInput.focus();
		const position = start + emoji.length;
		try {
			messageInput.setSelectionRange(position, position);
		} catch (_) {}
	}

	function closeGifPicker() {
		if (gifSearchTimer) {
			window.clearTimeout(gifSearchTimer);
			gifSearchTimer = 0;
		}
		if (gifPopCleanup) {
			const cleanup = gifPopCleanup;
			gifPopCleanup = null;
			try {
				cleanup();
			} catch (_) {}
		}
		if (gifPop) {
			gifPop.remove();
			gifPop = null;
		}
	}

	function klipyMediaUrl(path) {
		if (typeof path !== 'string' || !path) return '';
		try {
			const parsed = new URL(path);
			if (parsed.protocol !== 'https:' || !KLIPY_MEDIA_HOSTS.includes(parsed.hostname)) return '';
			return path;
		} catch (_) {
			return '';
		}
	}

	function klipyCustomerId() {
		try {
			let id = localStorage.getItem(KLIPY_CUSTOMER_KEY) || '';
			if (!/^[a-zA-Z0-9_-]{8,64}$/.test(id)) {
				id = typeof crypto.randomUUID === 'function'
					? crypto.randomUUID()
					: 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
				localStorage.setItem(KLIPY_CUSTOMER_KEY, id);
			}
			return id;
		} catch (_) {
			return '';
		}
	}

	function loadGifConfig() {
		if (!gifConfigCache) {
			gifConfigCache = api('/gifs/config').then(data => {
				if (!data || data.enabled !== true || typeof data.key !== 'string' || !data.key) return { enabled: false, key: '' };
				return { enabled: true, key: data.key };
			}).catch(error => {
				gifConfigCache = null;
				throw error;
			});
		}
		return gifConfigCache;
	}

	async function fetchKlipyPage(config, query, page, signal) {
		const q = String(query || '').trim();
		const params = new URLSearchParams({ page: String(page), per_page: '24' });
		if (q) params.set('q', q);
		const cid = klipyCustomerId();
		if (cid) params.set('customer_id', cid);
		const region = String(navigator.language || '').split('-')[1];
		if (region) params.set('locale', region.toLowerCase());
		const url = KLIPY_API_BASE + '/' + encodeURIComponent(config.key) + '/gifs/' + (q ? 'search' : 'trending') + '?' + params.toString();
		const response = await fetch(url, { headers: { Accept: 'application/json' }, signal });
		if (!response.ok) {
			const error = new Error(response.status === 429 ? 'GIF search is busy. Try again in a moment.' : 'Could not load GIFs.');
			error.status = response.status;
			throw error;
		}
		const body = await response.json();
		const data = body && body.data && typeof body.data === 'object' ? body.data : {};
		return { items: Array.isArray(data.data) ? data.data : [], hasNext: data.has_next === true };
	}

	function klipyGifFile(gif, sizes, formats) {
		const file = gif && gif.file && typeof gif.file === 'object' ? gif.file : {};
		for (const size of sizes) {
			const group = file[size];
			if (!group || typeof group !== 'object') continue;
			for (const format of formats) {
				const item = group[format];
				if (item && klipyMediaUrl(item.url)) return item;
			}
		}
		return null;
	}

	function sendGif(gif, media, config, query) {
		if (!gif || !media) return;
		if (!isOpen()) {
			showNote('Chat is offline. Try again when it reconnects.', true);
			return;
		}
		const info = currentChannelInfo();
		if (!canPostHere()) {
			showNote(info.postMode === 'none' ? '#' + info.name + ' is read-only.' : 'Only moderators can post in #' + info.name + '.', true);
			return;
		}
		if (!info.media) {
			showNote('GIFs are turned off' + (info.name ? ' in #' + info.name : '') + '.', true);
			return;
		}
		if (!me) {
			promptLoginFor('send GIFs');
			return;
		}
		if (pendingAttachment) {
			showNote('Send or remove the image you attached first.', true);
			return;
		}
		if (attachBusy) return;
		const id = typeof crypto.randomUUID === 'function'
			? crypto.randomUUID()
			: 'm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
		const activeReply = replyTarget ? { ...replyTarget } : null;
		const payload = {
			type: 'message',
			id,
			text: '',
			gif: {
				url: media.url,
				width: Math.max(1, Math.round(Number(media.width) || 0)),
				height: Math.max(1, Math.round(Number(media.height) || 0)),
				title: String(gif.title || '').slice(0, 120),
				slug: String(gif.slug || '').slice(0, 80)
			}
		};
		if (activeReply) payload.replyTo = activeReply.id;
		if (showExplicitWords) payload.explicit = true;
		try {
			socket.send(JSON.stringify(payload));
		} catch (_) {
			showNote('Chat is offline. Try again when it reconnects.', true);
			return;
		}
		ownIds.add(id);
		if (ownIds.size > 500) ownIds.delete(ownIds.values().next().value);
		pending.set(id, { text: '', reply: activeReply });
		clearReplyTarget();
		showNote(DEFAULT_NOTE);
		updateSendState();
		closeGifPicker();
		if (!messageInput.disabled) messageInput.focus();
		try {
			const slug = String(gif.slug || '');
			if (config && config.key && slug) {
				fetch(KLIPY_API_BASE + '/' + encodeURIComponent(config.key) + '/gifs/share/' + encodeURIComponent(slug), {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ customer_id: klipyCustomerId(), q: String(query || '').trim() }),
					keepalive: true
				}).catch(() => {});
			}
		} catch (_) {}
	}

	function openGifPicker(anchor) {
		closeEmojiPicker();
		closeGifPicker();
		if (!anchor) return;
		const pop = el('div', 'chat-emoji-pop chat-gif-pop');
		pop.id = 'chatGifPop';
		pop.setAttribute('role', 'dialog');
		pop.setAttribute('aria-label', 'Pick a GIF');
		const searchRow = el('div', 'chat-emoji-search-row');
		const searchInput = el('input', 'chat-emoji-search chat-gif-search');
		searchInput.type = 'search';
		searchInput.placeholder = 'Search KLIPY';
		searchInput.maxLength = 60;
		searchInput.autocomplete = 'off';
		searchInput.spellcheck = false;
		searchInput.setAttribute('aria-label', 'Search KLIPY');
		const searchClear = el('button', 'chat-emoji-search-clear');
		searchClear.type = 'button';
		searchClear.append(closeIcon(14));
		searchClear.title = 'Clear search';
		searchClear.setAttribute('aria-label', 'Clear search');
		searchClear.hidden = true;
		searchRow.append(searchInput, searchClear);
		const status = el('p', 'chat-emoji-status');
		status.hidden = true;
		const grid = el('div', 'chat-gif-grid');
		const footer = el('div', 'chat-gif-footer');
		const credit = el('a', '', 'Powered by KLIPY');
		credit.href = 'https://klipy.com';
		credit.target = '_blank';
		credit.rel = 'noopener noreferrer';
		footer.append(credit);
		pop.append(searchRow, status, grid, footer);
		document.body.append(pop);

		let config = null;
		let query = '';
		let page = 1;
		let hasNext = false;
		let loading = false;
		let loadedOnce = false;
		let requestSeq = 0;
		let abort = null;
		let disposed = false;

		const setStatus = text => {
			status.hidden = !text;
			status.textContent = text || '';
		};

		const renderItem = gif => {
			const preview = klipyGifFile(gif, ['sm', 'xs', 'md'], ['webp', 'gif']) || klipyGifFile(gif, ['sm', 'xs', 'md'], ['jpg']);
			if (!preview) return null;
			const btn = el('button', 'chat-gif-item');
			btn.type = 'button';
			btn.title = gif.title || 'GIF';
			btn.setAttribute('aria-label', 'Send ' + (gif.title || 'GIF'));
			const img = el('img');
			img.src = preview.url;
			img.alt = gif.title || 'GIF';
			img.loading = 'lazy';
			img.decoding = 'async';
			img.draggable = false;
			btn.append(img);
			btn.addEventListener('click', () => {
				const media = klipyGifFile(gif, ['md', 'sm', 'hd'], ['webp', 'gif']);
				if (!media) {
					showNote('That GIF is not available. Pick another one.', true);
					return;
				}
				sendGif(gif, media, config, query);
			});
			return btn;
		};

		const load = async reset => {
			if (disposed) return;
			if (!reset && (loading || !hasNext)) return;
			if (reset) {
				page = 1;
				hasNext = false;
				loadedOnce = false;
				grid.replaceChildren();
			}
			loading = true;
			const seq = ++requestSeq;
			if (abort) {
				try { abort.abort(); } catch (_) {}
			}
			abort = typeof AbortController === 'function' ? new AbortController() : null;
			let timedOut = false;
			const timer = abort ? window.setTimeout(() => {
				timedOut = true;
				try { abort.abort(); } catch (_) {}
			}, 10000) : 0;
			setStatus(loadedOnce ? 'Loading more GIFs…' : 'Loading GIFs…');
			try {
				if (!config) config = await loadGifConfig();
				if (disposed || seq !== requestSeq) return;
				if (!config.enabled) {
					setStatus('hurry up and add the api key to cloudflare');
					return;
				}
				const result = await fetchKlipyPage(config, query, page, abort ? abort.signal : undefined);
				if (disposed || seq !== requestSeq) return;
				const fragment = document.createDocumentFragment();
				let added = 0;
				for (const gif of result.items) {
					const node = renderItem(gif);
					if (!node) continue;
					fragment.append(node);
					added += 1;
				}
				grid.append(fragment);
				hasNext = result.hasNext === true;
				loadedOnce = true;
				if (added > 0) page += 1;
				const empty = grid.childElementCount === 0;
				setStatus(empty ? (query.trim() ? 'No GIFs found for “' + query.trim() + '”' : 'No GIFs to show.') : '');
			} catch (error) {
				if (disposed || seq !== requestSeq) return;
				setStatus(timedOut ? 'GIF search took too long. Try again.' : (error && error.message ? error.message : 'Could not load GIFs.'));
			} finally {
				if (timer) window.clearTimeout(timer);
				if (seq === requestSeq) loading = false;
			}
		};

		searchInput.addEventListener('input', () => {
			query = searchInput.value || '';
			searchClear.hidden = !query;
			if (gifSearchTimer) window.clearTimeout(gifSearchTimer);
			gifSearchTimer = window.setTimeout(() => {
				gifSearchTimer = 0;
				load(true);
			}, 320);
		});
		searchInput.addEventListener('keydown', event => {
			if (event.key !== 'Enter') return;
			event.preventDefault();
			if (gifSearchTimer) {
				window.clearTimeout(gifSearchTimer);
				gifSearchTimer = 0;
			}
			query = searchInput.value || '';
			searchClear.hidden = !query;
			load(true);
		});
		searchClear.addEventListener('click', () => {
			query = '';
			searchInput.value = '';
			searchClear.hidden = true;
			load(true);
			searchInput.focus();
		});
		grid.addEventListener('scroll', () => {
			if (loading || !hasNext) return;
			if (grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 140) load(false);
		}, { passive: true });

		const rect = anchor.getBoundingClientRect();
		const pw = pop.offsetWidth || 360;
		const ph = pop.offsetHeight || 440;
		let left = rect.right - pw;
		if (left < 8) left = rect.left;
		left = Math.max(8, Math.min(window.innerWidth - pw - 8, left));
		let top = rect.bottom + 6;
		if (top + ph > window.innerHeight - 8) top = rect.top - ph - 6;
		top = Math.max(8, top);
		pop.style.left = Math.round(left) + 'px';
		pop.style.top = Math.round(top) + 'px';
		const onPointer = event => {
			if (!pop.contains(event.target) && event.target !== anchor) closeGifPicker();
		};
		const onKey = event => {
			if (event.key === 'Escape') {
				event.preventDefault();
				event.stopPropagation();
				closeGifPicker();
			}
		};
		const onResize = () => closeGifPicker();
		const onScroll = event => {
			if (event.target !== grid) closeGifPicker();
		};
		const timer = window.setTimeout(() => {
			document.addEventListener('pointerdown', onPointer, true);
			document.addEventListener('keydown', onKey);
			window.addEventListener('resize', onResize);
			window.addEventListener('scroll', onScroll, true);
		}, 0);
		gifPop = pop;
		gifPopCleanup = () => {
			disposed = true;
			window.clearTimeout(timer);
			if (gifSearchTimer) {
				window.clearTimeout(gifSearchTimer);
				gifSearchTimer = 0;
			}
			if (abort) {
				try { abort.abort(); } catch (_) {}
			}
			document.removeEventListener('pointerdown', onPointer, true);
			document.removeEventListener('keydown', onKey);
			window.removeEventListener('resize', onResize);
			window.removeEventListener('scroll', onScroll, true);
		};
		load(true);
		searchInput.focus();
	}

	function onSuggestPointer(event) {
		if (!suggestPop) return;
		if (suggestPop.contains(event.target) || event.target === messageInput) return;
		closeEmojiSuggest();
	}

	function closeEmojiSuggest() {
		if (!suggestPop) return;
		document.removeEventListener('pointerdown', onSuggestPointer, true);
		suggestPop.remove();
		suggestPop = null;
		suggestItems = [];
		suggestIndex = 0;
		suggestRange = null;
	}

	function renderEmojiSuggest() {
		if (!suggestPop) return;
		suggestPop.replaceChildren();
		suggestItems.forEach((entry, index) => {
			const btn = el('button', 'chat-emoji-suggest-item' + (index === suggestIndex ? ' is-active' : ''));
			btn.type = 'button';
			btn.setAttribute('role', 'option');
			btn.setAttribute('aria-selected', index === suggestIndex ? 'true' : 'false');
			btn.append(twemojiImage(entry.emoji, entry.file, 'chat-emoji-suggest-img', true), el('span', 'chat-emoji-suggest-name', entry.name));
			btn.addEventListener('pointerdown', event => event.preventDefault());
			btn.addEventListener('click', () => insertEmojiSuggestion(index));
			suggestPop.append(btn);
		});
	}

	function updateEmojiSuggest() {
		if (messageInput.disabled) {
			closeEmojiSuggest();
			return;
		}
		const pos = messageInput.selectionStart ?? messageInput.value.length;
		const before = messageInput.value.slice(0, pos);
		const match = /(^|[\s(]):([a-zA-Z0-9_+-]{0,32})$/.exec(before);
		if (!match) {
			closeEmojiSuggest();
			return;
		}
		const query = match[2].toLowerCase();
		let items;
		if (!query) {
			items = recentEmojis.map(emoji => emojiEntry(emoji));
			for (const entry of EMOJI_SEARCH) {
				if (items.length >= 8) break;
				if (!items.includes(entry)) items.push(entry);
			}
			items = items.slice(0, 8);
		} else {
			items = emojiSuggestions(query, 8);
		}
		if (!items.length) {
			closeEmojiSuggest();
			return;
		}
		if (!suggestPop) {
			suggestPop = el('div', 'chat-emoji-suggest');
			suggestPop.setAttribute('role', 'listbox');
			suggestPop.setAttribute('aria-label', 'Emoji suggestions');
			composerArea.append(suggestPop);
			document.addEventListener('pointerdown', onSuggestPointer, true);
			suggestIndex = 0;
		}
		suggestRange = { start: pos - match[2].length - 1, end: pos };
		suggestItems = items;
		if (suggestIndex >= items.length) suggestIndex = 0;
		renderEmojiSuggest();
	}

	function insertEmojiSuggestion(index) {
		const entry = suggestItems[index];
		const range = suggestRange;
		if (!entry || !range) return;
		const next = messageInput.value.slice(0, range.start) + entry.emoji + messageInput.value.slice(range.end);
		if (next.length > 1000) {
			showNote('Messages can be at most 1000 characters.', true);
			return;
		}
		rememberEmoji(entry.emoji);
		messageInput.value = next;
		const position = range.start + entry.emoji.length;
		closeEmojiSuggest();
		resizeInput();
		updateSendState();
		messageInput.focus();
		try {
			messageInput.setSelectionRange(position, position);
		} catch (_) {}
	}

	function attachmentBytes(dataUrl) {
		const comma = dataUrl.indexOf(',');
		const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : '';
		const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
		return Math.floor(base64.length * 3 / 4) - padding;
	}

	function sizeLabel(bytes) {
		if (bytes < 1024) return bytes + ' B';
		if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
		return (Math.round(bytes / (1024 * 1024) * 10) / 10) + ' MB';
	}

	function readFileDataUrl(file) {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(String(reader.result || ''));
			reader.onerror = () => reject(new Error('Could not read that image.'));
			reader.readAsDataURL(file);
		});
	}

	function loadImageFile(file) {
		return new Promise((resolve, reject) => {
			const url = URL.createObjectURL(file);
			const img = new Image();
			img.onload = () => {
				URL.revokeObjectURL(url);
				resolve(img);
			};
			img.onerror = () => {
				URL.revokeObjectURL(url);
				reject(new Error('Could not read that image.'));
			};
			img.src = url;
		});
	}

	async function prepareAttachment(file, maxMb) {
		const type = String(file.type || '').toLowerCase();
		if (!/^image\/(png|jpeg|webp|gif)$/.test(type)) throw new Error('Use a PNG, JPG, WebP, or GIF image.');
		if (file.size > MAX_UPLOAD_SOURCE) throw new Error('Pick an image under 25 MB.');
		const limit = Math.floor(maxMb * 1024 * 1024 * 0.96);
		const baseName = String(file.name || 'image').slice(0, 80);
		if (type === 'image/gif') {
			const dataUrl = await readFileDataUrl(file);
			const bytes = attachmentBytes(dataUrl);
			if (bytes > limit) throw new Error('That GIF is too big here. Images can be up to ' + maxMb + ' MB.');
			return { dataUrl, type, bytes, name: baseName || 'image.gif' };
		}
		const img = await loadImageFile(file);
		const maxSide = 1600;
		const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
		let width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
		let height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
		let outType = 'image/webp';
		let quality = 0.86;
		let dataUrl = '';
		for (let attempt = 0; attempt < 8; attempt += 1) {
			const canvas = document.createElement('canvas');
			canvas.width = width;
			canvas.height = height;
			const ctx = canvas.getContext('2d');
			ctx.drawImage(img, 0, 0, width, height);
			dataUrl = canvas.toDataURL(outType, quality);
			if (!dataUrl.startsWith('data:image/webp')) {
				outType = 'image/jpeg';
				dataUrl = canvas.toDataURL('image/jpeg', quality);
			}
			if (attachmentBytes(dataUrl) <= limit) break;
			if (quality > 0.5) quality -= 0.12;
			else {
				width = Math.max(1, Math.round(width * 0.8));
				height = Math.max(1, Math.round(height * 0.8));
				quality = 0.72;
			}
		}
		const bytes = attachmentBytes(dataUrl);
		if (bytes > limit) throw new Error('That image is too big here. Images can be up to ' + maxMb + ' MB.');
		const actualType = dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
		return {
			dataUrl,
			type: actualType,
			bytes,
			name: baseName.replace(/\.[a-z0-9]+$/i, '') + (actualType === 'image/webp' ? '.webp' : '.jpg')
		};
	}

	function renderAttachPreview() {
		attachPreview.replaceChildren();
		if (!pendingAttachment) {
			attachPreview.hidden = true;
			return;
		}
		attachPreview.hidden = false;
		const card = el('div', 'chat-attach-card');
		const thumb = el('img', 'chat-attach-thumb');
		thumb.src = pendingAttachment.dataUrl;
		thumb.alt = 'Image to send';
		const info = el('div', 'chat-attach-info');
		info.append(
			el('strong', 'chat-attach-name', pendingAttachment.name || 'Image'),
			el('span', 'chat-attach-meta', sizeLabel(pendingAttachment.bytes) + ' · ' + pendingAttachment.type.replace('image/', '').toUpperCase())
		);
		const remove = el('button', 'chat-attach-remove');
		remove.type = 'button';
		remove.append(closeIcon(14));
		remove.title = 'Remove image';
		remove.setAttribute('aria-label', 'Remove image');
		remove.addEventListener('click', clearPendingAttachment);
		card.append(thumb, info, remove);
		attachPreview.append(card);
	}

	function clearPendingAttachment() {
		if (!pendingAttachment) return;
		pendingAttachment = null;
		attachInput.value = '';
		renderAttachPreview();
		updateSendState();
	}

	function handleAttachmentFile(file) {
		if (!file) return;
		const info = currentChannelInfo();
		if (!canPostHere()) {
			showNote(info.postMode === 'none' ? '#' + info.name + ' is read-only.' : 'Only moderators can post in #' + info.name + '.', true);
			return;
		}
		if (!info.media) {
			showNote('Image attachments are turned off' + (info.name ? ' in #' + info.name : '') + '.', true);
			return;
		}
		if (!me) {
			promptLoginFor('send images');
			return;
		}
		if (attachBusy) return;
		const maxMb = mediaLimitMb();
		attachBusy = true;
		updateSendState();
		showNote('Preparing image…');
		prepareAttachment(file, maxMb).then(prepared => {
			attachBusy = false;
			pendingAttachment = prepared;
			renderAttachPreview();
			updateSendState();
			showNote(DEFAULT_NOTE);
			if (!messageInput.disabled) messageInput.focus();
		}).catch(error => {
			attachBusy = false;
			updateSendState();
			showNote(error && error.message ? error.message : 'Could not use that image.', true);
		});
	}

	function clipboardImageFiles(data) {
		const files = [];
		if (!data) return files;
		const ok = type => /^image\/(png|jpeg|webp|gif)$/i.test(type || '');
		if (data.items && data.items.length) {
			for (const item of data.items) {
				if (item.kind !== 'file' || !ok(item.type)) continue;
				const file = item.getAsFile();
				if (file) files.push(file);
			}
		}
		if (!files.length && data.files && data.files.length) {
			for (const file of data.files) {
				if (ok(file.type)) files.push(file);
			}
		}
		return files;
	}

	function handleImagePaste(event) {
		const target = event.target;
		const inComposer = target === messageInput;
		if (!inComposer) {
			const editable = target instanceof HTMLElement && target.closest('input, textarea, [contenteditable="true"]');
			if (editable) return;
			if (!modal.hidden || !panelView.hidden || authMode) return;
		}
		const files = clipboardImageFiles(event.clipboardData);
		if (!files.length) return;
		event.preventDefault();
		handleAttachmentFile(files[0]);
	}

	async function uploadAttachment(attachment, roomKey) {
		const data = await api('/uploads', {
			method: 'POST',
			body: { room: roomKey, image: attachment.dataUrl }
		});
		if (!data || !data.upload || typeof data.upload.id !== 'string') throw new Error('Could not upload that image.');
		return data.upload;
	}

	function copyMessageText(message) {
		if (message.explicit === true && !showExplicitWords) {
			showNote('Turn on Show explicit words to copy this message.', true);
			return;
		}
		const text = String(message.text || '');
		const done = () => showNote('Message copied.');
		if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
			navigator.clipboard.writeText(text).then(done).catch(() => showNote('Could not copy that message.', true));
			return;
		}
		const area = document.createElement('textarea');
		area.value = text;
		area.style.position = 'fixed';
		area.style.opacity = '0';
		document.body.append(area);
		area.select();
		try {
			document.execCommand('copy');
			done();
		} catch (_) {
			showNote('Could not copy that message.', true);
		}
		area.remove();
	}

	function actionButton(label, title = '') {
		const btn = el('button', 'chat-msg-action', label);
		btn.type = 'button';
		if (title) btn.title = title;
		return btn;
	}

	function buildMessageActions(message) {
		const actions = el('div', 'chat-msg-actions');
		if (canPostHere()) {
			const replyBtn = actionButton('Reply', 'Reply to this message');
			replyBtn.addEventListener('click', () => setReplyTarget(message));
			actions.append(replyBtn);
		}
		const reactBtn = actionButton('React', 'Add a reaction');
		reactBtn.addEventListener('click', () => {
			if (!me) {
				promptLoginFor('react to messages');
				return;
			}
			openEmojiPicker(reactBtn, emoji => sendReaction(message.id, emoji));
		});
		actions.append(reactBtn);
		const copyBtn = actionButton('Copy', 'Copy message text');
		copyBtn.addEventListener('click', () => copyMessageText(message));
		actions.append(copyBtn);
		if (me && message.uid === me.id) {
			const editBtn = actionButton('Edit', 'Edit your message');
			editBtn.addEventListener('click', () => startEditMessage(message));
			actions.append(editBtn);
		}
		if (canDeleteMessage(message)) {
			const deleteBtn = actionButton('Delete', 'Delete this message');
			deleteBtn.addEventListener('click', () => openDeleteConfirm(message));
			actions.append(deleteBtn);
		}
		return actions;
	}

	function startEditMessage(message) {
		editingId = message.id;
		editDraft = message.text;
		clearReplyTarget();
		renderHistory(messages, true);
		const area = messageList.querySelector('.chat-edit-input');
		if (area) {
			area.focus();
			try {
				area.setSelectionRange(area.value.length, area.value.length);
			} catch (_) {}
		}
	}

	function buildEditForm(message) {
		const formEl = el('form', 'chat-edit-form');
		const area = el('textarea', 'chat-edit-input');
		area.rows = 2;
		area.maxLength = 1000;
		area.value = editingId === message.id ? editDraft : message.text;
		area.setAttribute('aria-label', 'Edit message');
		area.addEventListener('input', () => {
			editDraft = area.value;
		});
		area.addEventListener('keydown', event => {
			if (event.key === 'Escape') {
				event.preventDefault();
				event.stopPropagation();
				editingId = '';
				editDraft = '';
				renderHistory(messages, true);
			} else if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
				event.preventDefault();
				formEl.requestSubmit();
			}
		});
		const row = el('div', 'chat-edit-actions');
		const saveBtn = el('button', 'chat-edit-btn is-primary', 'Save');
		saveBtn.type = 'submit';
		const cancelBtn = el('button', 'chat-edit-btn', 'Cancel');
		cancelBtn.type = 'button';
		cancelBtn.addEventListener('click', () => {
			editingId = '';
			editDraft = '';
			renderHistory(messages, true);
		});
		row.append(saveBtn, cancelBtn);
		formEl.append(area, row);
		formEl.addEventListener('submit', event => {
			event.preventDefault();
			const text = area.value.trim();
			if (!text) {
				showNote('Write a message first.', true);
				return;
			}
			sendEdit(message.id, text);
		});
		return formEl;
	}

	function openPhoto(path) {
		const src = avatarSrc(path);
		if (!src) return;
		openModal('Shared image', '', body => {
			const img = el('img', 'chat-photo-full');
			img.src = src;
			img.alt = 'Shared image';
			body.append(img);
		});
	}

	function buildMessagePhoto(message) {
		let src = '';
		let isGif = false;
		if (message.gif && typeof message.gif === 'object') {
			src = klipyMediaUrl(message.gif.url);
			isGif = Boolean(src);
		}
		if (!src && typeof message.image === 'string' && message.image) src = avatarSrc(message.image);
		if (!src) return null;
		const figure = el('div', 'chat-msg-media');
		const btn = el('button', 'chat-msg-photo-btn');
		btn.type = 'button';
		btn.title = isGif ? 'Open GIF' : 'Open image';
		const img = el('img', 'chat-msg-photo' + (isGif ? ' chat-msg-gif' : ''));
		img.src = src;
		img.alt = isGif ? (message.gif.title || 'Shared GIF') : 'Shared image';
		img.loading = 'lazy';
		img.decoding = 'async';
		img.addEventListener('error', () => {
			btn.disabled = true;
			btn.replaceChildren(el('span', 'chat-msg-photo-error', isGif ? 'GIF could not load.' : 'Image could not load.'));
		});
		btn.addEventListener('click', () => openPhoto(isGif ? message.gif.url : message.image));
		btn.append(img);
		figure.append(btn);
		return figure;
	}

	function buildMessage(message) {
		const own = isOwn(message);
		const article = el('article', 'chat-msg' + (own ? ' is-own' : '') + (editingId === message.id ? ' is-editing' : ''));
		article.dataset.messageId = message.id;
		const avatar = own && me ? me.avatar : message.avatar;
		article.append(avatarCircle(message.name, avatar, 'chat-msg-avatar'));
		const content = el('div', 'chat-msg-body');
		if (message.reply && typeof message.reply === 'object' && typeof message.reply.id === 'string') {
			const quote = el('button', 'chat-reply-quote');
			quote.type = 'button';
			quote.title = 'Jump to replied message';
			const line = el('span', 'chat-reply-quote-line');
			line.append(el('span', 'chat-reply-quote-name', message.reply.name || 'Unknown'), el('span', 'chat-reply-quote-text', message.reply.text || ''));
			quote.append(line);
			quote.addEventListener('click', () => jumpToMessage(message.reply.id));
			content.append(quote);
		}
		const meta = el('div', 'chat-msg-meta');
		let name;
		if (message.uid) {
			name = el('button', 'chat-msg-name chat-name-btn');
			name.type = 'button';
			name.title = own ? 'Open profile settings' : 'Send a direct message';
			name.addEventListener('click', event => {
				event.stopPropagation();
				onNameClick(message);
			});
		} else {
			name = el('strong', 'chat-msg-name');
			name.title = 'Guest';
		}
		name.textContent = message.name;
		const color = own && me ? me.color : message.color;
		const font = own && me ? me.font : message.font;
		applyNameStyle(name, color, font);
		meta.append(name);
		const badgeText = roleLabel(message.role);
		if (badgeText) {
			const badge = el('span', 'chat-role-badge ' + (message.role === 'moderator' ? 'is-mod' : 'is-owner'), badgeText);
			badge.title = message.role === 'moderator' ? 'Moderator' : 'Server owner';
			meta.append(badge);
		}
		if (message.tier && typeof message.tier === 'object' && typeof message.tier.name === 'string' && message.tier.name) {
			const badge = el('span', 'chat-tier-badge', message.tier.name.slice(0, 24));
			const tierColor = normalizeColor(message.tier.color);
			if (tierColor) badge.style.setProperty('--tier-color', tierColor);
			badge.title = 'Tier';
			meta.append(badge);
		}
		const time = el('time', 'chat-msg-time');
		time.dateTime = new Date(message.time).toISOString();
		time.textContent = formatTime(message.time);
		meta.append(time);
		if (message.edited) meta.append(el('span', 'chat-msg-edited', '(edited)'));
		const hideExplicit = message.explicit === true && !showExplicitWords;
		if (hideExplicit) article.classList.add('is-explicit-hidden');
		if (editingId === message.id) {
			content.append(meta, buildEditForm(message));
		} else {
			if (message.text) content.append(meta, el('p', 'chat-msg-text', hideExplicit ? EXPLICIT_NOTE : message.text));
			else content.append(meta);
			const photo = buildMessagePhoto(message);
			if (photo) content.append(photo);
			const reactions = buildReactions(message);
			if (reactions) content.append(reactions);
			content.append(buildMessageActions(message));
		}
		parseEmojis(content);
		article.append(content);
		return article;
	}

	function onNameClick(message) {
		if (!me) {
			openAuth('login');
			showNote('Log in to send direct messages.', true);
			return;
		}
		if (message.uid === me.id) {
			openProfileSettings();
			return;
		}
		startDmWith(message.name);
	}

	function nearBottom() {
		return messageList.scrollHeight - messageList.scrollTop - messageList.clientHeight < 80;
	}

	function scrollToBottom() {
		messageList.scrollTop = messageList.scrollHeight;
	}

	function refreshExplicitPreference() {
		const next = readShowExplicitWords();
		if (next === showExplicitWords) return;
		showExplicitWords = next;
		if (loaded) renderHistory(messages);
	}

	function currentEmptyText() {
		if (currentRoom.kind === 'public') {
			const channel = findPublicChannel(currentRoom.channelId) || DEFAULT_PUBLIC_CHANNELS[0];
			return channel.restricted
				? 'No updates yet. Only ' + PUBLIC_MOD_USERNAME + ' can post here.'
				: 'No messages in #' + channel.name + ' yet. Say hello.';
		}
		if (currentRoom.kind === 'server') {
			const server = findServer(currentRoom.serverId);
			if (server && server.welcome) return server.welcome;
		}
		return 'No messages yet. Say hello.';
	}

	function renderHistory(list, keepScroll = false) {
		loaded = true;
		const previousTop = messageList.scrollTop;
		messages = list.filter(isMessage).slice(-MAX_CLIENT_MESSAGES);
		messageList.querySelectorAll('.chat-msg').forEach(node => node.remove());
		emptyEl.hidden = messages.length > 0;
		emptyEl.textContent = messages.length ? '' : currentEmptyText();
		const fragment = document.createDocumentFragment();
		messages.forEach(message => fragment.append(buildMessage(message)));
		messageList.append(fragment);
		if (keepScroll) messageList.scrollTop = previousTop;
		else scrollToBottom();
	}

	function addMessage(message) {
		const stick = nearBottom() || isOwn(message);
		messages.push(message);
		if (messages.length > MAX_CLIENT_MESSAGES) {
			messages.shift();
			messageList.querySelector('.chat-msg')?.remove();
		}
		emptyEl.hidden = true;
		emptyEl.textContent = '';
		messageList.append(buildMessage(message));
		if (stick) scrollToBottom();
	}

	function onServerMessage(raw) {
		let data;
		try {
			data = JSON.parse(raw);
		} catch (_) {
			return;
		}
		if (!data || typeof data !== 'object') return;
		if (data.type === 'voice_ready' || data.type === 'voice_peers' || data.type === 'voice_signal') {
			handleVoiceMessage(data);
			return;
		}
		if (data.type === 'room_deleted') {
			showNote('This server was deleted.', true);
			if (currentRoom.kind === 'server') switchRoom(publicHomeRoom());
			refreshState({ silent: true });
			return;
		}
		if (isVoiceRoom()) {
			if (data.type === 'error' && typeof data.error === 'string') showNote(data.error, true);
			return;
		}
		if (data.type === 'history' && Array.isArray(data.messages)) {
			renderHistory(data.messages);
			showNote(DEFAULT_NOTE);
		} else if (data.type === 'message' && isMessage(data.message)) {
			const wasPending = pending.delete(data.message.id);
			addMessage(data.message);
			if (wasPending) showNote(DEFAULT_NOTE);
			else if (!isOwn(data.message)) showChatNotification(data.message);
		} else if (data.type === 'message_update' && isMessage(data.message)) {
			const index = messages.findIndex(item => item.id === data.message.id);
			if (index >= 0) {
				messages[index] = data.message;
				renderHistory(messages, true);
			}
		} else if (data.type === 'message_delete' && typeof data.id === 'string') {
			const index = messages.findIndex(item => item.id === data.id);
			if (index >= 0) {
				messages.splice(index, 1);
				renderHistory(messages, true);
			}
			if (replyTarget && replyTarget.id === data.id) clearReplyTarget();
			if (editingId === data.id) {
				editingId = '';
				editDraft = '';
			}
		} else if (data.type === 'error' && typeof data.error === 'string') {
			if (typeof data.id === 'string') {
				const item = pending.get(data.id);
				pending.delete(data.id);
				if (item && typeof item === 'object' && !messageInput.value.trim()) {
					messageInput.value = item.text;
					resizeInput();
					if (item.reply && !replyTarget) setReplyTarget(item.reply, false);
				}
			}
			showNote(data.error, true);
			updateSendState();
		}
	}

	function findServer(serverId) {
		return chatState.servers.find(server => server.id === serverId);
	}

	function applyServerUpdate(server) {
		if (!server || typeof server.id !== 'string') return null;
		const index = chatState.servers.findIndex(item => item.id === server.id);
		if (index >= 0) chatState.servers[index] = { ...chatState.servers[index], ...server };
		else chatState.servers.push(server);
		return findServer(server.id);
	}

	function serverChannelsOf(server) {
		const list = server && Array.isArray(server.channels)
			? server.channels
				.filter(channel => channel && typeof channel.id === 'string' && typeof channel.name === 'string' && channel.name)
				.map(channel => {
					const type = channelType(channel);
					return {
						...channel,
						type,
						postMode: type === 'voice' ? 'all' : channelPostMode(channel),
						media: type === 'voice' ? false : channelMediaOn(channel)
					};
				})
			: [];
		return list.length ? list : [{ id: 'general', name: 'general', type: 'text', postMode: 'all', media: true }];
	}

	function isVoiceRoom() {
		return Boolean(currentRoom && currentRoom.voice);
	}

	function serverRoom(server, channel) {
		const channels = serverChannelsOf(server);
		const wantedId = channel && channel.id ? channel.id : (currentRoom.kind === 'server' && currentRoom.serverId === server.id ? currentRoom.channelId : '');
		const picked = channels.find(item => item.id === wantedId) || channels[0];
		const count = Array.isArray(server.members) ? server.members.length : 0;
		const memberLabel = count === 1 ? '1 member' : `${count} members`;
		const voice = channelType(picked) === 'voice';
		if (voice) {
			return {
				key: 'server:' + server.id + ':' + picked.id,
				kind: 'server',
				serverId: server.id,
				channelId: picked.id,
				title: '🔊 ' + picked.name,
				subtitle: `${server.name} · Voice channel`,
				voice: true
			};
		}
		let subtitle = `${server.name} · ${memberLabel}`;
		if (server.description) subtitle += ` · ${server.description}`;
		return {
			key: 'server:' + server.id + ':' + picked.id,
			kind: 'server',
			serverId: server.id,
			channelId: picked.id,
			title: '# ' + picked.name,
			subtitle,
			voice: false
		};
	}

	function dmRoomFor(dm) {
		return {
			key: dm.room,
			kind: 'dm',
			partnerId: dm.partner.id,
			title: dm.partner.username,
			subtitle: 'Direct message'
		};
	}

	function dmHomeRoom() {
		return {
			key: 'dms',
			kind: 'dms',
			partnerId: '',
			title: 'Direct Messages',
			subtitle: 'Pick a chat or search for a username'
		};
	}

	function roomForKey(roomKey) {
		const key = typeof roomKey === 'string' ? roomKey : '';
		if (!key) return null;
		if (key === 'dms') return dmHomeRoom();
		if (key.startsWith('dm:')) {
			const dm = chatState.dms.find(item => item.room === key);
			return dm ? dmRoomFor(dm) : null;
		}
		if (key.startsWith('server:public:')) {
			const channelId = key.slice('server:public:'.length);
			return channelId && findPublicChannel(channelId) ? makePublicRoom(channelId) : null;
		}
		if (key.startsWith('server:')) {
			const rest = key.slice('server:'.length);
			const split = rest.indexOf(':');
			if (split <= 0) return null;
			const server = findServer(rest.slice(0, split));
			if (!server) return null;
			const channel = serverChannelsOf(server).find(item => item.id === rest.slice(split + 1));
			return channel ? serverRoom(server, channel) : null;
		}
		return null;
	}

	function openRoomKey(roomKey) {
		const room = roomForKey(roomKey);
		if (!room) return false;
		if (room.key === currentRoom.key && panelView.hidden) return true;
		switchRoom(room);
		return true;
	}

	function isDmMode() {
		return currentRoom.kind === 'dm' || currentRoom.kind === 'dms';
	}

	function renderDmHome() {
		messageList.querySelectorAll('.chat-dm-home').forEach(node => node.remove());
		emptyEl.hidden = true;
		emptyEl.textContent = '';
		const wrap = el('div', 'chat-dm-home');
		wrap.append(el('h3', 'chat-dm-home-title', 'Direct Messages'));
		wrap.append(el('p', 'chat-dm-home-text', chatState.dms.length
			? 'Pick a conversation from the sidebar, or search a username to start a new one.'
			: 'No direct messages yet. Search a username in the sidebar to start a chat.'));
		if (chatState.dms.length) {
			const list = el('div', 'chat-dm-home-list');
			for (const dm of chatState.dms) {
				const row = el('div', 'chat-dm-home-row');
				const btn = el('button', 'chat-dm-home-item');
				btn.type = 'button';
				btn.append(avatarCircle(dm.partner.username, dm.partner.avatar, 'is-small'), el('span', 'chat-dm-home-name', dm.partner.username));
				btn.addEventListener('click', () => switchRoom(dmRoomFor(dm)));
				const removeBtn = el('button', 'chat-channel-tool is-danger is-remove chat-dm-remove');
				removeBtn.type = 'button';
				removeBtn.title = 'Remove from DM list';
				removeBtn.setAttribute('aria-label', 'Remove ' + dm.partner.username + ' from your DM list');
				removeBtn.addEventListener('click', () => removeDm(dm));
				row.append(btn, removeBtn);
				list.append(row);
			}
			wrap.append(list);
		}
		messageList.append(wrap);
	}

	function renderActiveLinks() {
		publicLink.classList.toggle('is-active', currentRoom.kind === 'public');
		dmHomeBtn.classList.toggle('is-active', isDmMode());
		sidebar.querySelectorAll('[data-room-key]').forEach(link => {
			if (link === publicLink) return;
			const isServerLink = link.classList.contains('chat-server-link');
			const active = isServerLink
				? currentRoom.kind === 'server' && currentRoom.serverId === link.dataset.serverId
				: link.dataset.roomKey === currentRoom.key;
			link.classList.toggle('is-active', active);
			if (isServerLink) link.classList.toggle('is-server-active', active);
		});
	}

	function updateRoomHeader() {
		titleEl.textContent = currentRoom.title;
		subtitleEl.textContent = currentRoom.subtitle;
		inviteBtn.hidden = !(me && currentRoom.kind === 'server');
		const server = currentRoom.kind === 'server' ? findServer(currentRoom.serverId) : null;
		serverSettingsBtn.hidden = !serverCanManageSettings(server);
		channelSettingsBtn.hidden = !(serverCanManageChannels(server) || (me && isPublicModerator() && currentRoom.kind === 'public'));
		composerArea.hidden = currentRoom.kind === 'dms' || isVoiceRoom();
		statusEl.hidden = currentRoom.kind === 'dms';
		if (server && server.color) {
			shell.style.setProperty('--server-color', server.color);
			shell.classList.add('has-server-color');
		} else {
			shell.style.removeProperty('--server-color');
			shell.classList.remove('has-server-color');
		}
		updateComposerLock();
		renderActiveLinks();
	}

	function refreshRoomHeader() {
		if (currentRoom.kind === 'server') {
			const server = findServer(currentRoom.serverId);
			if (server) {
				currentRoom = serverRoom(server);
				lastChannels.set(server.id, currentRoom.channelId);
			}
		} else if (currentRoom.kind === 'public') {
			if (!findPublicChannel(currentRoom.channelId)) {
				const home = publicHomeRoom();
				if (currentRoom.key !== home.key) {
					switchRoom(home);
					return;
				}
				currentRoom = home;
			} else {
				currentRoom = makePublicRoom(currentRoom.channelId);
			}
		} else if (currentRoom.kind === 'dm') {
			const dm = chatState.dms.find(item => item.room === currentRoom.key);
			if (dm) currentRoom = dmRoomFor(dm);
		}
		updateRoomHeader();
		renderActiveLinks();
	}

	function renderAccount() {
		accountEl.replaceChildren();
		const button = el('button', 'chat-account-button');
		button.type = 'button';
		const head = el('div', 'chat-account-head');
		const info = el('div', 'chat-account-info');
		if (me) {
			const name = el('strong', 'chat-account-name', me.username);
			applyNameStyle(name, me.color, me.font);
			info.append(name);
			const metaRow = el('span', 'chat-account-meta-row');
			metaRow.append(el('span', 'chat-account-meta', me.status || 'Signed in'));
			if (isPublicModerator()) {
				const badge = el('span', 'chat-role-badge is-mod', 'MOD');
				badge.title = 'HummingChat moderator';
				metaRow.append(badge);
			}
			info.append(metaRow);
			head.append(avatarCircle(me.username, me.avatar, 'is-big'), info);
			button.title = 'Open profile settings';
			button.setAttribute('aria-label', 'Open profile settings for ' + me.username);
		} else {
			const display = displayGuestName();
			const name = el('strong', 'chat-account-name', display);
			applyNameStyle(name, guestStyle.color, guestStyle.font);
			info.append(name, el('span', 'chat-account-meta', 'Guest · No account needed'));
			head.append(avatarCircle(display, '', 'is-big'), info);
			button.title = 'Open guest settings';
			button.setAttribute('aria-label', 'Open guest settings');
		}
		head.append(el('span', 'chat-account-arrow', 'Settings'));
		button.append(head);
		button.addEventListener('click', openProfileSettings);
		accountEl.append(button);
		if (!me) {
			const actions = el('div', 'chat-account-actions chat-account-auth-actions');
			const loginBtn = el('button', 'chat-account-auth-btn', 'Log in');
			loginBtn.type = 'button';
			loginBtn.addEventListener('click', () => openAuth('login'));
			const registerBtn = el('button', 'chat-account-auth-btn is-primary', 'Create account');
			registerBtn.type = 'button';
			registerBtn.addEventListener('click', () => openAuth('register'));
			actions.append(loginBtn, registerBtn);
			accountEl.append(actions);
		}
	}

	function applyPublicChannels(list) {
		const clean = [];
		const ids = new Set();
		const names = new Set();
		if (Array.isArray(list)) {
			for (const item of list) {
				const channel = normalizePublicChannel(item);
				if (!channel) continue;
				const key = channel.name.toLowerCase();
				if (ids.has(channel.id) || names.has(key)) continue;
				ids.add(channel.id);
				names.add(key);
				clean.push(channel);
			}
		}
		if (!clean.length) return false;
		const changed = JSON.stringify(clean) !== JSON.stringify(publicChannels);
		publicChannels = clean;
		return changed;
	}

	function positionServerTip(tile) {
		const tip = tile && tile.querySelector('.chat-server-tip');
		if (!tip) return;
		const sidebar = tile.closest('.chat-sidebar');
		if (!sidebar) return;
		const tileBox = tile.getBoundingClientRect();
		const sidebarBox = sidebar.getBoundingClientRect();
		const room = Math.max(70, Math.min(200, sidebarBox.right - tileBox.right - 18));
		tip.style.maxWidth = Math.round(room) + 'px';
	}

	function renderPublicChannels() {
		publicChannelsEl.replaceChildren();
		const server = lastServerView === 'public' ? null : findServer(lastServerView);
		if (server) {
			const channels = serverChannelsOf(server);
			const canManage = Boolean(serverCanManageChannels(server));
			channelSectionTitle.textContent = server.name;
			publicAddBtn.hidden = !canManage;
			for (const channel of channels) {
				const roomKey = 'server:' + server.id + ':' + channel.id;
				const active = currentRoom.kind === 'server' && currentRoom.serverId === server.id && currentRoom.channelId === channel.id;
				const canDelete = serverChannelCanDelete(server, channel) && channels.length > 1;
				const row = el('div', 'chat-channel-row' + (canManage || canDelete ? ' has-tools' : ''));
				const btn = el('button', 'chat-channel-link' + (active ? ' is-active' : ''));
				btn.type = 'button';
				btn.dataset.roomKey = roomKey;
				const isVoice = channelType(channel) === 'voice';
				btn.title = channel.name;
				btn.append(channelIcon(channel), el('span', 'chat-room-name', channel.name));
				const lockLabel = isVoice ? '' : channelLockLabel(channel);
				if (lockLabel) {
					const lock = el('span', 'chat-channel-lock', lockLabel);
					btn.append(lock);
				}
				btn.addEventListener('click', () => {
					if (currentRoom.key !== roomKey || !panelView.hidden) switchRoom(serverRoom(server, channel));
				});
				row.append(btn);
				if (canManage || canDelete) {
					const tools = el('div', 'chat-channel-tools');
					if (canManage) {
						const editBtn = el('button', 'chat-channel-tool is-edit');
						editBtn.type = 'button';
						editBtn.title = 'Rename or edit channel';
						editBtn.setAttribute('aria-label', 'Edit channel ' + channel.name);
						editBtn.addEventListener('click', event => {
							event.stopPropagation();
							openServerChannelModal(server, channel);
						});
						tools.append(editBtn);
					}
					if (canDelete) {
						const delBtn = el('button', 'chat-channel-tool is-danger is-remove');
						delBtn.type = 'button';
						delBtn.title = 'Delete channel';
						delBtn.setAttribute('aria-label', 'Delete channel ' + channel.name);
						delBtn.addEventListener('click', event => {
							event.stopPropagation();
							openServerChannelDeleteConfirm(server, channel);
						});
						tools.append(delBtn);
					}
					row.append(tools);
				}
				publicChannelsEl.append(row);
			}
			return;
		}
		channelSectionTitle.textContent = PUBLIC_SERVER_NAME + ' channels';
		publicAddBtn.hidden = !isPublicModerator();
		const canManage = Boolean(me && isPublicModerator());
		for (const channel of publicChannels) {
			const roomKey = 'server:public:' + channel.id;
			const active = currentRoom.kind === 'public' && currentRoom.channelId === channel.id;
			const canDelete = publicChannelCanDelete(channel) && channel.id !== RESTRICTED_CHANNEL_ID && publicChannels.length > 1;
			const row = el('div', 'chat-channel-row' + (canManage || canDelete ? ' has-tools' : ''));
				const btn = el('button', 'chat-channel-link' + (active ? ' is-active' : ''));
			btn.type = 'button';
			btn.dataset.roomKey = roomKey;
			const isVoice = channelType(channel) === 'voice';
			btn.title = channel.name;
			btn.append(channelIcon(channel), el('span', 'chat-room-name', channel.name));
			const lockLabel = isVoice ? '' : channelLockLabel(channel);
			if (lockLabel) {
				const lock = el('span', 'chat-channel-lock', lockLabel);
				btn.append(lock);
			}
			btn.addEventListener('click', () => {
				const room = makePublicRoom(channel.id);
				if (currentRoom.key !== room.key || !panelView.hidden) switchRoom(room);
			});
			row.append(btn);
			if (canManage || canDelete) {
				const tools = el('div', 'chat-channel-tools');
				if (canManage) {
					const editBtn = el('button', 'chat-channel-tool is-edit');
					editBtn.type = 'button';
					editBtn.title = 'Rename or edit channel';
					editBtn.setAttribute('aria-label', 'Edit channel ' + channel.name);
					editBtn.addEventListener('click', event => {
						event.stopPropagation();
						openChannelModal(channel);
					});
					tools.append(editBtn);
				}
				if (canDelete) {
					const delBtn = el('button', 'chat-channel-tool is-danger is-remove');
					delBtn.type = 'button';
					delBtn.title = 'Delete channel';
					delBtn.setAttribute('aria-label', 'Delete channel ' + channel.name);
					delBtn.addEventListener('click', event => {
						event.stopPropagation();
						openChannelDeleteConfirm(channel);
					});
					tools.append(delBtn);
				}
				row.append(tools);
			}
			publicChannelsEl.append(row);
		}
		if (!publicChannels.length) publicChannelsEl.append(el('p', 'chat-list-empty', 'No channels yet.'));
	}

	function renderDmList() {
		dmList.replaceChildren();
		if (!me) return;
		const filter = dmFilter.trim().toLowerCase();
		const list = chatState.dms.filter(dm => !filter || dm.partner.username.toLowerCase().includes(filter));
		for (const dm of list) {
			const row = el('div', 'chat-dm-row');
			const btn = el('button', 'chat-room-link chat-dm-link' + (currentRoom.key === dm.room ? ' is-active' : ''));
			btn.type = 'button';
			btn.dataset.roomKey = dm.room;
			btn.title = 'Message ' + dm.partner.username;
			btn.append(avatarCircle(dm.partner.username, dm.partner.avatar, 'is-small'), el('span', 'chat-room-name', dm.partner.username));
			btn.addEventListener('click', () => {
				if (dm.room !== currentRoom.key || !panelView.hidden) switchRoom(dmRoomFor(dm));
			});
			const removeBtn = el('button', 'chat-channel-tool is-danger is-remove chat-dm-remove');
			removeBtn.type = 'button';
			removeBtn.title = 'Remove from DM list';
			removeBtn.setAttribute('aria-label', 'Remove ' + dm.partner.username + ' from your DM list');
			removeBtn.addEventListener('click', event => {
				event.stopPropagation();
				removeDm(dm);
			});
			row.append(btn, removeBtn);
			dmList.append(row);
		}
		if (!chatState.dms.length) dmList.append(el('p', 'chat-list-empty', 'No DMs yet. Search a username to start one.'));
		else if (!list.length) dmList.append(el('p', 'chat-list-empty', 'No DMs match. Press Enter to start a chat with that username.'));
	}

	function renderSidebar() {
		renderAccount();
		renderAuth();
		renderPublicChannels();
		const loggedIn = Boolean(me);
		const dmMode = loggedIn && isDmMode();
		const panelOpen = !panelView.hidden;
		sidebar.classList.toggle('is-logged-in', loggedIn);
		publicSection.hidden = dmMode || panelOpen;
		guestHint.hidden = loggedIn || Boolean(authMode);
		dmHomeBtn.hidden = !loggedIn;
		dmHomeDivider.hidden = !loggedIn;
		dmHomeBtn.classList.toggle('is-active', dmMode);
		dmSearchWrap.hidden = !loggedIn || !dmMode || panelOpen;
		dmSection.hidden = !loggedIn || !dmMode || panelOpen;
		serverSection.hidden = false;
		newServerBtn.hidden = !loggedIn;
		if (!loggedIn) {
			dmFilter = '';
			dmSearchInput.value = '';
		}
		renderDmList();
		serverList.replaceChildren();
		inviteList.replaceChildren();
		if (me) {
			for (const server of chatState.servers) {
				const channels = serverChannelsOf(server);
				const active = currentRoom.kind === 'server' && currentRoom.serverId === server.id;
				const wrap = el('div', 'chat-server-tile-wrap');
				const btn = el('button', 'chat-server-tile chat-server-link' + (active ? ' is-active is-server-active' : ''));
				btn.type = 'button';
				btn.dataset.serverId = server.id;
				btn.setAttribute('aria-label', server.name);
				const remembered = lastChannels.get(server.id);
				const target = channels.find(channel => channel.id === remembered) || channels[0];
				btn.dataset.roomKey = 'server:' + server.id + ':' + target.id;
				btn.append(avatarCircle(server.name, server.icon, 'is-server'));
				const pill = el('span', 'chat-server-pill');
				pill.setAttribute('aria-hidden', 'true');
				const tip = el('span', 'chat-server-tip', server.name);
				tip.setAttribute('aria-hidden', 'true');
				btn.append(pill, tip);
				btn.addEventListener('click', () => {
					const lastId = lastChannels.get(server.id);
					const channel = channels.find(item => item.id === lastId) || channels[0];
					switchRoom(serverRoom(server, channel));
				});
				btn.addEventListener('mouseenter', () => positionServerTip(btn));
				btn.addEventListener('focus', () => positionServerTip(btn));
				wrap.append(btn);
				serverList.append(wrap);
			}
			if (!chatState.servers.length) serverList.append(el('p', 'chat-list-empty chat-rail-empty', 'No servers yet.'));

			for (const invite of chatState.invites) {
				const card = el('div', 'chat-invite');
				card.append(el('p', 'chat-invite-text', `${invite.invitedBy} invited you to ${invite.server.name}.`));
				const actions = el('div', 'chat-invite-actions');
				const accept = el('button', 'chat-mini-btn', 'Accept');
				accept.type = 'button';
				accept.addEventListener('click', () => respondInvite(invite.server.id, true));
				const decline = el('button', 'chat-mini-btn', 'Decline');
				decline.type = 'button';
				decline.addEventListener('click', () => respondInvite(invite.server.id, false));
				actions.append(accept, decline);
				card.append(actions);
				inviteList.append(card);
			}
		}
		inviteSection.hidden = !me || !chatState.invites.length || panelOpen;
		refreshRoomHeader();
	}

	function applyState(data) {
		const wasAccess = currentRoom.kind === 'server' ? serverAccessKey(findServer(currentRoom.serverId)) : '';
		const savedUser = data.user || null;
		me = savedUser ? {
			...savedUser,
			color: normalizeColor(savedUser.color),
			font: normalizeFont(savedUser.font),
			status: String(savedUser.status || '').slice(0, 60)
		} : null;
		chatState = {
			user: me,
			servers: Array.isArray(data.servers) ? data.servers : [],
			dms: Array.isArray(data.dms) ? data.dms : [],
			invites: Array.isArray(data.invites) ? data.invites : []
		};
		if (Array.isArray(data.publicChannels)) applyPublicChannels(data.publicChannels);
		if (currentRoom.kind === 'public' && !findPublicChannel(currentRoom.channelId)) {
			switchRoom(publicHomeRoom());
			return;
		}
		if (currentRoom.kind === 'server') {
			const liveServer = findServer(currentRoom.serverId);
			if (!liveServer) {
				switchRoom(publicHomeRoom());
				return;
			}
			const liveChannel = serverChannelsOf(liveServer).find(channel => channel.id === currentRoom.channelId);
			if (!liveChannel) {
				switchRoom(serverRoom(liveServer, serverChannelsOf(liveServer)[0]));
				return;
			}
		}
		if (currentRoom.kind === 'public') currentRoom = makePublicRoom(currentRoom.channelId);
		renderSidebar();
		if (currentRoom.kind === 'dms') renderDmHome();
		const nextAccess = currentRoom.kind === 'server' ? serverAccessKey(findServer(currentRoom.serverId)) : '';
		if (wasAccess !== nextAccess && loaded) reconnectSocket();
		updateSendState();
		refreshPushRegistration();
	}

	function clearSession() {
		token = '';
		me = null;
		authMode = '';
		dmFilter = '';
		dmSearchInput.value = '';
		closeEmojiSuggest();
		clearPendingAttachment();
		chatState = { user: null, servers: [], dms: [], invites: [] };
		try {
			localStorage.removeItem(TOKEN_KEY);
		} catch (_) {}
		renderSidebar();
		updateSendState();
		pushSyncKey = '';
		refreshPushRegistration();
	}

	async function refreshState(options = {}) {
		if (!token) return;
		try {
			applyState(await api('/state'));
		} catch (error) {
			if (error.status === 401) {
				clearSession();
				switchRoom(publicHomeRoom());
			} else if (!options.silent) {
				showNote(error.message, true);
			}
		}
	}

	async function refreshPublicChannels() {
		try {
			const data = await api('/public/channels');
			if (!data || !applyPublicChannels(data.channels)) return;
			if (currentRoom.kind === 'public' && !findPublicChannel(currentRoom.channelId)) {
				switchRoom(publicHomeRoom());
				return;
			}
			if (currentRoom.kind === 'public') currentRoom = makePublicRoom(currentRoom.channelId);
			renderSidebar();
		} catch (_) {}
	}

	function scheduleListsRefresh() {
		if (listsRefreshTimer) return;
		listsRefreshTimer = window.setTimeout(() => {
			listsRefreshTimer = 0;
			if (me) refreshState({ silent: true });
			else refreshPublicChannels();
		}, 100);
	}

	function scheduleListsReconnect() {
		clearTimeout(listsRetryTimer);
		const wait = Math.min(30000, 1000 * 2 ** Math.min(listsRetry, 5));
		listsRetry += 1;
		listsRetryTimer = window.setTimeout(() => {
			listsRetryTimer = 0;
			if (!document.hidden) openListsSocket();
		}, wait);
	}

	function openListsSocket() {
		if (listsSocket && (listsSocket.readyState === WebSocket.OPEN || listsSocket.readyState === WebSocket.CONNECTING)) return;
		clearTimeout(listsRetryTimer);
		listsRetryTimer = 0;
		let ws;
		try {
			ws = new WebSocket(SOCKET_ORIGIN + '/ws-lists');
		} catch (_) {
			scheduleListsReconnect();
			return;
		}
		listsSocket = ws;
		ws.addEventListener('open', () => {
			if (listsSocket !== ws) return;
			const reconnected = listsRetry > 0;
			listsRetry = 0;
			clearInterval(listsHeartbeat);
			listsHeartbeat = window.setInterval(() => {
				if (listsSocket !== ws || ws.readyState !== WebSocket.OPEN) return;
				try {
					ws.send('ping');
				} catch (_) {}
			}, 25000);
			if (reconnected) scheduleListsRefresh();
		});
		ws.addEventListener('message', event => {
			if (listsSocket !== ws) return;
			let data;
			try {
				data = JSON.parse(event.data);
			} catch (_) {
				return;
			}
			if (data && data.type === 'lists_changed') scheduleListsRefresh();
		});
		ws.addEventListener('close', () => {
			if (listsSocket !== ws) return;
			listsSocket = null;
			clearInterval(listsHeartbeat);
			listsHeartbeat = 0;
			scheduleListsReconnect();
		});
		ws.addEventListener('error', () => {
			try {
				ws.close();
			} catch (_) {}
		});
	}

	async function logout() {
		if (token) {
			try {
				await api('/logout', { method: 'POST' });
			} catch (_) {}
		}
		clearSession();
		switchRoom(publicHomeRoom());
	}

	async function respondInvite(serverId, accept) {
		try {
			await api(accept ? '/invites/accept' : '/invites/decline', {
				method: 'POST',
				body: { serverId }
			});
			await refreshState();
			if (accept) {
				const server = findServer(serverId);
				if (server) switchRoom(serverRoom(server, serverChannelsOf(server)[0]));
			}
		} catch (error) {
			showNote(error.message, true);
		}
	}

	function addPanelSection(body, title, text) {
		const section = el('section', 'chat-panel-section');
		if (title) section.append(el('h3', 'chat-panel-section-title', title));
		if (text) section.append(el('p', 'chat-panel-section-text', text));
		body.append(section);
		return section;
	}

	function panelField(labelText, input, hint) {
		const label = el('label', 'chat-panel-field');
		label.append(el('span', '', labelText), input);
		if (hint) label.append(el('span', 'chat-panel-hint', hint));
		return label;
	}

	function openPanel(title, subtitle, render) {
		panelTitle.textContent = title;
		panelSubtitle.textContent = subtitle;
		panelRenderer = render;
		panelBody.replaceChildren();
		render(panelBody);
		panelView.hidden = false;
		roomView.hidden = true;
		panelBody.scrollTop = 0;
		renderSidebar();
	}

	function closePanel() {
		if (panelView.hidden) return;
		panelView.hidden = true;
		roomView.hidden = false;
		panelRenderer = null;
		notifyPanelSync = null;
		panelBody.replaceChildren();
		panelTitle.textContent = '';
		panelSubtitle.textContent = '';
		renderSidebar();
	}

	function refreshPanel() {
		if (!panelRenderer || panelView.hidden) return;
		const scroll = panelBody.scrollTop;
		panelBody.replaceChildren();
		panelRenderer(panelBody);
		panelBody.scrollTop = scroll;
	}

	function buildNotificationsSection(body) {
		const section = addPanelSection(body, 'Notifications', 'Get a browser notification for new messages in this chat when you are in another tab or outside the browser.');
		const label = el('label', 'chat-check-field');
		const input = el('input');
		input.type = 'checkbox';
		label.append(input, el('span', '', 'Enable notifications'));
		const status = el('p', 'chat-panel-hint', '');
		const sync = () => {
			const supported = notificationsSupported();
			const permission = notificationPermission();
			input.disabled = !supported;
			input.checked = chatNotificationsActive();
			status.classList.toggle('is-error', !supported || permission === 'denied');
			if (!supported) status.textContent = 'This browser does not support notifications.';
			else if (permission === 'denied') status.textContent = 'Notifications are blocked. Allow them for this site in your browser settings.';
			else if (input.checked) status.textContent = 'Notifications are on.';
			else status.textContent = 'Notifications are off.';
		};
		input.addEventListener('change', async () => {
			if (!input.checked) {
				saveChatNotificationsEnabled(false);
				pushActive = false;
				void disablePushSubscription();
				sync();
				return;
			}
			input.disabled = true;
			const enabled = await enableChatNotifications();
			input.disabled = !notificationsSupported();
			sync();
			if (enabled) showNote('Notifications are on.');
		});
		section.append(label, status);
		notifyPanelSync = sync;
		sync();
		return section;
	}

	function hideNotifyPrompt() {
		notifyPrompt.hidden = true;
	}

	function maybePromptNotifications() {
		if (!notificationsSupported() || notificationPromptSeen()) return;
		if (readChatNotificationsEnabled() || notificationPermission() !== 'default') return;
		if (!modal.hidden) {
			if (notifyPromptRetries < 10) {
				notifyPromptRetries += 1;
				window.setTimeout(maybePromptNotifications, 1500);
			}
			return;
		}
		markNotificationPromptSeen();
		notifyPrompt.hidden = false;
	}

	function buildColorControls(parent, draft, onPreview, onSave = () => {}) {
		const row = el('div', 'chat-color-row');
		const swatches = [];
		let colorInput;
		const sync = () => {
			swatches.forEach(item => item.btn.classList.toggle('is-active', draft.color === item.value));
			if (colorInput) colorInput.value = draft.color || '#7fb8ff';
		};
		const addSwatch = (value, label, isDefault = false) => {
			const btn = el('button', 'chat-color-swatch' + (isDefault ? ' is-default' : ''));
			btn.type = 'button';
			if (isDefault) btn.textContent = 'Auto';
			else btn.style.setProperty('background', value, 'important');
			btn.title = label;
			btn.setAttribute('aria-label', label);
			btn.addEventListener('click', () => {
				draft.color = value;
				sync();
				onPreview();
				onSave();
			});
			swatches.push({ value, btn });
			row.append(btn);
		};
		addSwatch('', 'Use theme color', true);
		for (const color of NAME_COLORS) addSwatch(color, 'Use color ' + color);
		const picker = el('label', 'chat-color-picker');
		picker.append(el('span', '', 'Custom'));
		colorInput = el('input');
		colorInput.type = 'color';
		colorInput.value = draft.color || '#7fb8ff';
		colorInput.addEventListener('input', () => {
			draft.color = normalizeColor(colorInput.value);
			sync();
			onPreview();
			onSave();
		});
		picker.append(colorInput);
		row.append(picker);
		sync();
		parent.append(row);
	}

	function buildNameStyleControls(parent, draft, onPreview, onSave = () => {}) {
		buildColorControls(parent, draft, onPreview, onSave);
		const fontSelect = el('select');
		for (const item of NAME_FONTS) {
			const option = el('option', '', item.label);
			option.value = item.id;
			fontSelect.append(option);
		}
		fontSelect.value = draft.font || '';
		fontSelect.addEventListener('change', () => {
			draft.font = normalizeFont(fontSelect.value);
			onPreview();
			onSave();
		});
		parent.append(panelField('Name font', fontSelect));
	}

	function openGuestSettings() {
		const draft = { color: guestStyle.color, font: guestStyle.font };
		const render = body => {
			const display = displayGuestName();
			const preview = el('div', 'chat-profile-preview');
			const avatarNode = avatarCircle(display, '', 'is-big');
			const info = el('div', 'chat-profile-preview-info');
			const nameNode = el('strong', 'chat-profile-name', display);
			applyNameStyle(nameNode, draft.color, draft.font);
			info.append(nameNode, el('span', 'chat-profile-status', 'Guest · No account'));
			preview.append(avatarNode, info);
			body.append(preview);
			const updatePreview = () => {
				const nextName = displayGuestName();
				nameNode.textContent = nextName;
				applyNameStyle(nameNode, draft.color, draft.font);
				const letter = avatarNode.querySelector('.chat-avatar-letter');
				if (letter) letter.textContent = nextName.charAt(0).toUpperCase() || '?';
			};
			const nameSection = addPanelSection(body, 'Name', 'Your guest name shows on your messages. Leave it empty to use Anonymous.');
			const nameInput = el('input');
			nameInput.type = 'text';
			nameInput.maxLength = 24;
			nameInput.value = guestName;
			nameInput.placeholder = 'Anonymous';
			nameInput.autocomplete = 'nickname';
			nameInput.spellcheck = false;
			nameInput.addEventListener('input', () => {
				guestName = nameInput.value;
				try {
					localStorage.setItem(NAME_KEY, guestName);
				} catch (_) {}
				updatePreview();
				renderAccount();
			});
			nameSection.append(panelField('Guest name', nameInput, 'Names used by an account or another online guest are not allowed.'));
			const styleSection = addPanelSection(body, 'Username style', 'Pick a color and font for your guest name.');
			buildNameStyleControls(styleSection, draft, updatePreview, () => {
				guestStyle = { color: draft.color, font: draft.font };
				saveGuestStyle();
				renderAccount();
			});
			buildNotificationsSection(body);
			const actions = el('div', 'chat-panel-actions');
			const doneBtn = el('button', 'chat-panel-submit', 'Done');
			doneBtn.type = 'button';
			doneBtn.addEventListener('click', closePanel);
			const loginBtn = el('button', 'chat-mini-btn', 'Log in');
			loginBtn.type = 'button';
			loginBtn.addEventListener('click', () => {
				closePanel();
				openAuth('login');
			});
			const createBtn = el('button', 'chat-mini-btn', 'Create account');
			createBtn.type = 'button';
			createBtn.addEventListener('click', () => {
				closePanel();
				openAuth('register');
			});
			actions.append(doneBtn, loginBtn, createBtn);
			body.append(actions);
			addPanelSection(body, 'Profile picture and status', 'Create an account to set a profile picture, status, and synced name style.');
		};
		openPanel('Settings', 'Guest name, notifications, and chat look', render);
	}

	function openProfileSettings() {
		if (!me) {
			openGuestSettings();
			return;
		}
		let notice = '';
		let error = '';
		const draft = {
			color: normalizeColor(me.color),
			font: normalizeFont(me.font),
			status: me.status || ''
		};
		const render = body => {
			const preview = el('div', 'chat-profile-preview');
			const avatarNode = avatarCircle(me.username, me.avatar, 'is-big');
			const info = el('div', 'chat-profile-preview-info');
			const previewName = el('strong', 'chat-profile-name', me.username);
			const previewStatus = el('span', 'chat-profile-status');
			info.append(previewName, previewStatus);
			preview.append(avatarNode, info);
			body.append(preview);
			const updatePreview = () => {
				applyNameStyle(previewName, draft.color, draft.font);
				previewStatus.textContent = draft.status.trim();
				previewStatus.hidden = !previewStatus.textContent;
			};
			updatePreview();

			if (error) body.append(el('p', 'chat-panel-error', error));
			if (notice) body.append(el('p', 'chat-panel-notice', notice));

			const pictureSection = addPanelSection(body, 'Profile picture', 'Choose an image, then drag, resize, and rotate it. Your initial shows behind the picture.');
			const pictureRow = el('div', 'chat-inline-row');
			pictureRow.append(avatarCircle(me.username, me.avatar, 'is-big'));
			const fileInput = el('input');
			fileInput.type = 'file';
			fileInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
			fileInput.hidden = true;
			const changeBtn = el('button', 'chat-mini-btn', me.avatar ? 'Change picture' : 'Add picture');
			changeBtn.type = 'button';
			changeBtn.addEventListener('click', () => fileInput.click());
			fileInput.addEventListener('change', () => {
				const file = fileInput.files && fileInput.files[0];
				fileInput.value = '';
				if (!file) return;
				openImageCropper(file, async dataUrl => {
					try {
						await api('/avatar', { method: 'POST', body: { image: dataUrl } });
						applyState(await api('/state'));
						if (loaded) renderHistory(messages);
						notice = 'Profile picture updated.';
						error = '';
					} catch (err) {
						error = err.message || 'Could not save that picture.';
						notice = '';
					}
					refreshPanel();
				}, message => {
					error = message;
					notice = '';
					refreshPanel();
				});
			});
			pictureRow.append(changeBtn, fileInput);
			if (me.avatar) {
				const removeBtn = el('button', 'chat-mini-btn', 'Remove picture');
				removeBtn.type = 'button';
				removeBtn.addEventListener('click', async () => {
					removeBtn.disabled = true;
					try {
						await api('/avatar', { method: 'POST', body: { image: '' } });
						applyState(await api('/state'));
						if (loaded) renderHistory(messages);
						notice = 'Profile picture removed.';
						error = '';
					} catch (err) {
						error = err.message || 'Could not remove that picture.';
						notice = '';
					}
					refreshPanel();
				});
				pictureRow.append(removeBtn);
			}
			pictureSection.append(pictureRow);

			const styleSection = addPanelSection(body, 'Username style', 'Pick a color and font for your username in chat.');
			buildNameStyleControls(styleSection, draft, updatePreview);
			const statusInput = el('input');
			statusInput.type = 'text';
			statusInput.maxLength = 60;
			statusInput.placeholder = 'Say something short';
			statusInput.value = draft.status;
			statusInput.autocomplete = 'off';
			statusInput.addEventListener('input', () => {
				draft.status = statusInput.value.slice(0, 60);
				updatePreview();
			});
			styleSection.append(panelField('Status', statusInput, 'Shown under your name in the sidebar. Up to 60 characters.'));
			const saveRow = el('div', 'chat-panel-actions');
			const saveBtn = el('button', 'chat-panel-submit', 'Save profile');
			saveBtn.type = 'button';
			saveBtn.addEventListener('click', async () => {
				saveBtn.disabled = true;
				saveBtn.textContent = 'Saving…';
				try {
					await api('/profile', {
						method: 'POST',
						body: { color: draft.color, font: draft.font, status: draft.status }
					});
					applyState(await api('/state'));
					draft.color = normalizeColor(me.color);
					draft.font = normalizeFont(me.font);
					draft.status = me.status || '';
					if (loaded) renderHistory(messages);
					reconnectSocket();
					notice = 'Profile saved.';
					error = '';
				} catch (err) {
					error = err.message || 'Could not save your profile.';
					notice = '';
				}
				refreshPanel();
			});
			saveRow.append(saveBtn);
			styleSection.append(saveRow);

			buildNotificationsSection(body);

			const usernameSection = addPanelSection(body, 'Change username', 'Usernames are unique. Use 3 to 20 letters, numbers, hyphens, or underscores.');
			const usernameForm = el('form', 'chat-panel-form');
			const usernameInput = el('input');
			usernameInput.type = 'text';
			usernameInput.maxLength = 20;
			usernameInput.placeholder = 'New username';
			usernameInput.autocomplete = 'username';
			usernameInput.spellcheck = false;
			usernameInput.required = true;
			const usernameSubmit = el('button', 'chat-panel-submit', 'Change username');
			usernameSubmit.type = 'submit';
			usernameForm.append(panelField('New username', usernameInput), usernameSubmit);
			usernameForm.addEventListener('submit', async event => {
				event.preventDefault();
				const nextName = usernameInput.value.trim();
				if (!nextName) {
					error = 'Enter a new username.';
					notice = '';
					refreshPanel();
					return;
				}
				usernameSubmit.disabled = true;
				usernameSubmit.textContent = 'Saving…';
				try {
					await api('/account/username', { method: 'POST', body: { username: nextName } });
					applyState(await api('/state'));
					if (loaded) renderHistory(messages);
					reconnectSocket();
					notice = 'Username changed to ' + me.username + '.';
					error = '';
				} catch (err) {
					error = err.message || 'Could not change your username.';
					notice = '';
				}
				refreshPanel();
			});
			usernameSection.append(usernameForm);

			const passwordSection = addPanelSection(body, 'Change password', 'Enter your current password, then pick a new one with at least 8 characters.');
			const passwordForm = el('form', 'chat-panel-form');
			const currentInput = el('input');
			currentInput.type = 'password';
			currentInput.maxLength = 128;
			currentInput.autocomplete = 'current-password';
			currentInput.required = true;
			const newInput = el('input');
			newInput.type = 'password';
			newInput.maxLength = 128;
			newInput.autocomplete = 'new-password';
			newInput.required = true;
			const confirmInput = el('input');
			confirmInput.type = 'password';
			confirmInput.maxLength = 128;
			confirmInput.autocomplete = 'new-password';
			confirmInput.required = true;
			const passwordSubmit = el('button', 'chat-panel-submit', 'Change password');
			passwordSubmit.type = 'submit';
			passwordForm.append(
				panelField('Current password', currentInput),
				panelField('New password', newInput),
				panelField('Confirm new password', confirmInput),
				passwordSubmit
			);
			passwordForm.addEventListener('submit', async event => {
				event.preventDefault();
				const currentPassword = currentInput.value;
				const newPassword = newInput.value;
				if (!currentPassword || !newPassword) {
					error = 'Enter your current password and a new password.';
					notice = '';
					refreshPanel();
					return;
				}
				if (newPassword !== confirmInput.value) {
					error = 'The new passwords do not match.';
					notice = '';
					refreshPanel();
					return;
				}
				if (newPassword.length < 8) {
					error = 'Use at least 8 characters for the password.';
					notice = '';
					refreshPanel();
					return;
				}
				passwordSubmit.disabled = true;
				passwordSubmit.textContent = 'Saving…';
				try {
					await api('/account/password', {
						method: 'POST',
						body: { currentPassword, newPassword }
					});
					notice = 'Password changed.';
					error = '';
				} catch (err) {
					error = err.message || 'Could not change your password.';
					notice = '';
				}
				refreshPanel();
			});
			passwordSection.append(passwordForm);

			const accountSection = addPanelSection(body, 'Account');
			accountSection.append(el('p', 'chat-panel-section-text', 'Signed in as ' + me.username));
			const logoutBtn = el('button', 'chat-mini-btn', 'Log out');
			logoutBtn.type = 'button';
			logoutBtn.addEventListener('click', () => {
				closePanel();
				logout();
			});
			accountSection.append(logoutBtn);
		};
		openPanel('Settings', 'Profile, picture, notifications, and chat look', render);
	}

	async function removeDm(dm) {
		if (!me || !dm || !dm.partner) return;
		try {
			await api('/dms/remove', { method: 'POST', body: { partnerId: dm.partner.id } });
			chatState.dms = chatState.dms.filter(item => item.room !== dm.room);
			if (currentRoom.key === dm.room) {
				switchRoom(dmHomeRoom());
			} else {
				renderSidebar();
				if (currentRoom.kind === 'dms') renderDmHome();
			}
			showNote(dm.partner.username + ' was removed from your DM list.');
		} catch (error) {
			showNote(error.message || 'Could not remove that DM.', true);
		}
	}

	async function startDmWith(username) {
		try {
			const result = await api('/dms', { method: 'POST', body: { username } });
			dmFilter = '';
			dmSearchInput.value = '';
			await refreshState();
			const dm = chatState.dms.find(item => item.room === result.room);
			const room = dm ? dmRoomFor(dm) : {
				key: result.room,
				kind: 'dm',
				partnerId: result.partner.id,
				title: result.partner.username,
				subtitle: 'Direct message'
			};
			if (currentRoom.key === room.key) {
				closePanel();
				messageInput.focus();
				return;
			}
			switchRoom(room);
			messageInput.focus();
		} catch (error) {
			showNote(error.message || 'Could not start that DM.', true);
		}
	}

	function openDmFromSearch() {
		const value = dmSearchInput.value.trim();
		if (!value) return;
		const lower = value.toLowerCase();
		const match = chatState.dms.find(dm => dm.partner.username.toLowerCase() === lower);
		if (match) {
			dmSearchInput.value = '';
			dmFilter = '';
			renderDmList();
			if (match.room !== currentRoom.key || !panelView.hidden) switchRoom(dmRoomFor(match));
			return;
		}
		startDmWith(value);
	}

	function openNewDmPanel() {
		if (!me) return;
		openPanel('New direct message', 'Send a private message to an account.', body => {
			const section = addPanelSection(body, 'Start a DM', 'Enter the username of the account you want to talk to. You can also click someone’s name in chat.');
			const formEl = el('form', 'chat-panel-form');
			const errorEl = el('p', 'chat-panel-error');
			errorEl.hidden = true;
			errorEl.setAttribute('role', 'alert');
			const input = el('input');
			input.type = 'text';
			input.placeholder = 'Username';
			input.maxLength = 20;
			input.autocomplete = 'off';
			input.spellcheck = false;
			input.required = true;
			formEl.append(panelField('Username', input), errorEl);
			const submit = el('button', 'chat-panel-submit', 'Start DM');
			submit.type = 'submit';
			formEl.append(submit);
			formEl.addEventListener('submit', async event => {
				event.preventDefault();
				errorEl.hidden = true;
				const username = input.value.trim();
				if (!username) {
					errorEl.textContent = 'Enter a username.';
					errorEl.hidden = false;
					return;
				}
				const oldLabel = submit.textContent;
				submit.disabled = true;
				submit.textContent = 'Working…';
				try {
					const result = await api('/dms', { method: 'POST', body: { username } });
					await refreshState();
					closePanel();
					const dm = chatState.dms.find(item => item.room === result.room);
					switchRoom(dm ? dmRoomFor(dm) : {
						key: result.room,
						kind: 'dm',
						partnerId: result.partner.id,
						title: result.partner.username,
						subtitle: 'Direct message'
					});
					messageInput.focus();
				} catch (error) {
					errorEl.textContent = error.message || 'Could not start that DM.';
					errorEl.hidden = false;
					submit.disabled = false;
					submit.textContent = oldLabel;
				}
			});
			section.append(formEl);
		});
	}

	function openInvitePanel(serverId) {
		const server = findServer(serverId);
		if (!me || !server) return;
		let notice = '';
		const render = body => {
			if (notice) body.append(el('p', 'chat-panel-notice', notice));
			const section = addPanelSection(body, 'Invite to ' + server.name, 'Enter the username of an account to invite. They will see the invite in their sidebar.');
			const formEl = el('form', 'chat-panel-form');
			const errorEl = el('p', 'chat-panel-error');
			errorEl.hidden = true;
			errorEl.setAttribute('role', 'alert');
			const input = el('input');
			input.type = 'text';
			input.placeholder = 'Username';
			input.maxLength = 20;
			input.autocomplete = 'off';
			input.spellcheck = false;
			input.required = true;
			formEl.append(panelField('Username', input), errorEl);
			const submit = el('button', 'chat-panel-submit', 'Send invite');
			submit.type = 'submit';
			formEl.append(submit);
			formEl.addEventListener('submit', async event => {
				event.preventDefault();
				errorEl.hidden = true;
				const username = input.value.trim();
				if (!username) {
					errorEl.textContent = 'Enter a username.';
					errorEl.hidden = false;
					return;
				}
				const oldLabel = submit.textContent;
				submit.disabled = true;
				submit.textContent = 'Working…';
				try {
					const result = await api('/servers/invite', {
						method: 'POST',
						body: { serverId, username }
					});
					notice = result.message || 'Invite sent.';
					refreshPanel();
				} catch (error) {
					errorEl.textContent = error.message || 'Could not send that invite.';
					errorEl.hidden = false;
					submit.disabled = false;
					submit.textContent = oldLabel;
				}
			});
			section.append(formEl);
		};
		openPanel('Invite to ' + server.name, 'Invite an account to this server', render);
	}

	function openServerPanel(existingServer) {
		if (!me) return;
		const editing = Boolean(existingServer);
		const server = existingServer || null;
		const channels = editing
			? serverChannelsOf(server).map(channel => ({ id: channel.id, name: channel.name, type: channelType(channel), postMode: channelPostMode(channel), media: channelMediaOn(channel) }))
			: [{ id: '', name: 'general', type: 'text', postMode: 'all', media: true }];
		let iconData = editing ? (server.icon || '') : '';
		let iconChanged = false;
		let notice = '';
		let error = '';
		const draft = {
			name: editing ? server.name : '',
			description: editing ? (server.description || '') : '',
			welcome: editing ? (server.welcome || '') : '',
			color: editing ? normalizeColor(server.color) : '',
			tiers: editing ? serverTiers(server).map(tier => ({ id: tier.id, name: tier.name, color: tier.color, permissions: [...tier.permissions] })) : [],
			assignments: editing ? { ...serverTierAssignments(server) } : {}
		};
		const render = body => {
			const hero = el('div', 'chat-server-hero');
			const heroIcon = el('span', 'chat-server-hero-icon');
			const heroInfo = el('div', 'chat-server-hero-info');
			const heroName = el('strong', 'chat-server-hero-name');
			const heroText = el('span', 'chat-server-hero-text');
			heroInfo.append(heroName, heroText);
			hero.append(heroIcon, heroInfo);
			body.append(hero);
			const paintHero = () => {
				heroIcon.replaceChildren(avatarCircle(draft.name.trim() || 'Server', iconData, 'is-big is-server'));
				heroName.textContent = draft.name.trim() || (editing ? 'Server' : 'New server');
				applyNameStyle(heroName, draft.color, '');
				heroText.textContent = draft.description.trim() || 'Customize your server';
				hero.style.setProperty('--server-hero-color', draft.color || 'var(--panel-border)');
			};
			paintHero();

			const errorEl = el('p', 'chat-panel-error');
			errorEl.hidden = !error;
			errorEl.textContent = error;
			errorEl.setAttribute('role', 'alert');
			const noticeEl = el('p', 'chat-panel-notice');
			noticeEl.hidden = !notice;
			noticeEl.textContent = notice;
			body.append(errorEl, noticeEl);

			const imageSection = addPanelSection(body, 'Server image', 'Choose an image, then drag, resize, and rotate it. The first letter shows behind the image.');
			const imageRow = el('div', 'chat-inline-row');
			const fileInput = el('input');
			fileInput.type = 'file';
			fileInput.accept = 'image/png,image/jpeg,image/webp,image/gif';
			fileInput.hidden = true;
			const chooseBtn = el('button', 'chat-mini-btn', iconData ? 'Change image' : 'Choose image');
			chooseBtn.type = 'button';
			chooseBtn.addEventListener('click', () => fileInput.click());
			fileInput.addEventListener('change', () => {
				const file = fileInput.files && fileInput.files[0];
				fileInput.value = '';
				if (!file) return;
				openImageCropper(file, dataUrl => {
					iconData = dataUrl;
					iconChanged = true;
					error = '';
					notice = '';
					refreshPanel();
				}, message => {
					error = message;
					notice = '';
					refreshPanel();
				});
			});
			imageRow.append(chooseBtn, fileInput);
			if (iconData) {
				const removeBtn = el('button', 'chat-mini-btn', 'Remove image');
				removeBtn.type = 'button';
				removeBtn.addEventListener('click', () => {
					iconData = '';
					iconChanged = true;
					error = '';
					notice = '';
					refreshPanel();
				});
				imageRow.append(removeBtn);
			}
			imageSection.append(imageRow);

			const details = addPanelSection(body, 'Server details', 'These settings show in the sidebar and server header.');
			const nameInput = el('input');
			nameInput.type = 'text';
			nameInput.maxLength = 32;
			nameInput.placeholder = 'Server name';
			nameInput.value = draft.name;
			nameInput.autocomplete = 'off';
			nameInput.spellcheck = false;
			nameInput.addEventListener('input', () => {
				draft.name = nameInput.value;
				paintHero();
			});
			details.append(panelField('Server name', nameInput));
			const descInput = el('textarea');
			descInput.maxLength = 160;
			descInput.placeholder = 'What is this server about?';
			descInput.value = draft.description;
			descInput.spellcheck = false;
			descInput.addEventListener('input', () => {
				draft.description = descInput.value;
				paintHero();
			});
			details.append(panelField('Description', descInput, 'Shown in the server header. Up to 160 characters.'));
			const welcomeInput = el('input');
			welcomeInput.type = 'text';
			welcomeInput.maxLength = 120;
			welcomeInput.placeholder = 'Welcome to the server!';
			welcomeInput.value = draft.welcome;
			welcomeInput.autocomplete = 'off';
			welcomeInput.spellcheck = false;
			welcomeInput.addEventListener('input', () => {
				draft.welcome = welcomeInput.value;
			});
			details.append(panelField('Welcome message', welcomeInput, 'Shown when a channel has no messages yet. Up to 120 characters.'));
			const colorField = el('div', 'chat-panel-field');
			colorField.append(el('span', '', 'Accent color'));
			buildColorControls(colorField, draft, paintHero);
			colorField.append(el('span', 'chat-panel-hint', 'Used for the server header and active channel.'));
			details.append(colorField);

			const channelSection = addPanelSection(body, 'Channels', `Create text and voice channels for different topics. Up to ${MAX_SERVER_CHANNELS} channels per server.`);
			const channelListEl = el('div', 'chat-channel-edit-list');
			const paintChannels = () => {
				channelListEl.replaceChildren();
				channels.forEach((channel, index) => {
					channel.type = channelType(channel);
					const row = el('div', 'chat-channel-edit-row');
					row.append(channelIcon(channel));
					const input = el('input', 'chat-inline-input');
					input.type = 'text';
					input.maxLength = 24;
					input.placeholder = 'channel-name';
					input.value = channel.name;
					input.autocomplete = 'off';
					input.spellcheck = false;
					input.addEventListener('input', () => {
						channel.name = input.value;
					});
					const typeSelect = el('select', 'chat-channel-edit-mode chat-channel-edit-type');
					for (const [value, label] of [['text', 'Text'], ['voice', 'Voice']]) {
						const option = el('option', '', label);
						option.value = value;
						typeSelect.append(option);
					}
					typeSelect.value = channelType(channel);
					typeSelect.title = 'Channel type';
					typeSelect.setAttribute('aria-label', 'Channel type for ' + (channel.name || 'channel'));
					typeSelect.addEventListener('change', () => {
						channel.type = typeSelect.value === 'voice' ? 'voice' : 'text';
						if (channel.type === 'voice') {
							channel.media = false;
							channel.postMode = 'all';
						}
						paintChannels();
					});
					row.append(input, typeSelect);
					if (channelType(channel) === 'text') {
						const modeSelect = el('select', 'chat-channel-edit-mode');
						for (const mode of Object.keys(POST_MODE_LABELS)) {
							const option = el('option', '', POST_MODE_LABELS[mode]);
							option.value = mode;
							modeSelect.append(option);
						}
						modeSelect.value = channelPostMode(channel);
						modeSelect.title = 'Who can type';
						modeSelect.setAttribute('aria-label', 'Who can type in ' + (channel.name || 'channel'));
						modeSelect.addEventListener('change', () => {
							channel.postMode = modeSelect.value;
						});
						const mediaLabel = el('label', 'chat-channel-edit-media');
						const mediaInput = el('input');
						mediaInput.type = 'checkbox';
						mediaInput.checked = channelMediaOn(channel);
						mediaInput.addEventListener('change', () => {
							channel.media = mediaInput.checked;
						});
						mediaLabel.append(mediaInput, el('span', '', 'Images'));
						row.append(modeSelect, mediaLabel);
					}
					if (channel.id) {
						if (channels.length > 1) {
							const deleteBtn = el('button', 'chat-channel-delete-btn', 'Delete channel');
							deleteBtn.type = 'button';
							deleteBtn.addEventListener('click', () => {
								const liveServer = findServer(server.id) || server;
								const liveChannel = serverChannelsOf(liveServer).find(item => item.id === channel.id);
								if (!liveChannel) {
									const idx = channels.findIndex(item => item.id === channel.id);
									if (idx >= 0) channels.splice(idx, 1);
									paintChannels();
									return;
								}
								openServerChannelDeleteConfirm(liveServer, liveChannel, () => {
									const idx = channels.findIndex(item => item.id === channel.id);
									if (idx >= 0) channels.splice(idx, 1);
									if (!panelView.hidden) refreshPanel();
								});
							});
							row.append(deleteBtn);
						}
					} else if (channels.length > 1) {
						const removeBtn = el('button', 'chat-mini-btn', 'Remove');
						removeBtn.type = 'button';
						removeBtn.addEventListener('click', () => {
							channels.splice(index, 1);
							paintChannels();
						});
						row.append(removeBtn);
					}
					channelListEl.append(row);
				});
			};
			paintChannels();
			channelSection.append(channelListEl);
			const addRow = el('div', 'chat-form-row');
			const addInput = el('input', 'chat-inline-input');
			addInput.type = 'text';
			addInput.maxLength = 24;
			addInput.placeholder = 'new-channel';
			addInput.autocomplete = 'off';
			addInput.spellcheck = false;
			const addTypeSelect = el('select', 'chat-channel-edit-mode chat-channel-edit-type');
			for (const [value, label] of [['text', 'Text'], ['voice', 'Voice']]) {
				const option = el('option', '', label);
				option.value = value;
				addTypeSelect.append(option);
			}
			addTypeSelect.title = 'New channel type';
			addTypeSelect.setAttribute('aria-label', 'New channel type');
			const addBtn = el('button', 'chat-mini-btn', 'Add channel');
			addBtn.type = 'button';
			const addChannel = () => {
				const value = addInput.value.trim();
				if (!value) {
					error = 'Enter a channel name first.';
					refreshPanel();
					return;
				}
				if (channels.length >= MAX_SERVER_CHANNELS) {
					error = `This server allows at most ${MAX_SERVER_CHANNELS} channels. Remove a channel first.`;
					refreshPanel();
					return;
				}
				const cleaned = cleanChannelName(value);
				if (!cleaned) {
					error = 'Use 1 to 24 letters, numbers, hyphens, or underscores for channel names.';
					refreshPanel();
					return;
				}
				if (channels.some(channel => cleanChannelName(channel.name) === cleaned)) {
					error = 'Channel names must be different.';
					refreshPanel();
					return;
				}
				const type = addTypeSelect.value === 'voice' ? 'voice' : 'text';
				channels.push({ id: '', name: cleaned, type, postMode: 'all', media: type === 'text' });
				error = '';
				refreshPanel();
			};
			addBtn.addEventListener('click', addChannel);
			addInput.addEventListener('keydown', event => {
				if (event.key === 'Enter') {
					event.preventDefault();
					addChannel();
				}
			});
			addRow.append(addInput, addTypeSelect, addBtn);
			channelSection.append(addRow);

			let paintMembers = () => {};
			if (editing) {
				const liveServer = findServer(server.id) || server;
				const members = Array.isArray(liveServer.members) ? liveServer.members : [];
				const mods = serverModerators(liveServer);
				const canChangeMods = serverIsOwner(liveServer);
				const storedTiers = serverTiers(liveServer);
				if (canChangeMods) {
					const tierSection = addPanelSection(body, 'Tiers', 'Make tiers for your server. Each tier shows a colored tag next to member names and can give permissions. Only the owner can change tiers.');
					const tierList = el('div', 'chat-tier-list');
					const paintTiers = () => {
						tierList.replaceChildren();
						draft.tiers.forEach((tier, index) => {
							const row = el('div', 'chat-tier-row');
							const colorLabel = el('label', 'chat-tier-color');
							colorLabel.title = 'Tier color';
							const colorInput = el('input');
							colorInput.type = 'color';
							colorInput.value = normalizeColor(tier.color) || '#7fb8ff';
							colorInput.setAttribute('aria-label', 'Color for tier ' + (tier.name || index + 1));
							colorInput.addEventListener('input', () => {
								tier.color = normalizeColor(colorInput.value);
								paintMembers();
							});
							colorLabel.append(colorInput);
							const nameInput = el('input', 'chat-tier-name');
							nameInput.type = 'text';
							nameInput.maxLength = 24;
							nameInput.placeholder = 'Tier name';
							nameInput.value = tier.name || '';
							nameInput.autocomplete = 'off';
							nameInput.spellcheck = false;
							nameInput.setAttribute('aria-label', 'Tier name');
							nameInput.addEventListener('input', () => {
								tier.name = nameInput.value;
								paintMembers();
							});
							const remove = el('button', 'chat-mini-btn', 'Remove');
							remove.type = 'button';
							remove.addEventListener('click', () => {
								if (tier.id) {
									for (const [userId, tierId] of Object.entries(draft.assignments)) {
										if (tierId === tier.id) delete draft.assignments[userId];
									}
								}
								draft.tiers.splice(index, 1);
								paintTiers();
								paintMembers();
							});
							row.append(colorLabel, nameInput, remove);
							const perms = el('div', 'chat-tier-perms');
							for (const option of TIER_PERMISSION_OPTIONS) {
								const label = el('label', 'chat-tier-perm');
								const input = el('input');
								input.type = 'checkbox';
								input.checked = tier.permissions.includes(option.id);
								input.addEventListener('change', () => {
									if (input.checked) {
										if (!tier.permissions.includes(option.id)) tier.permissions.push(option.id);
									} else {
										tier.permissions = tier.permissions.filter(permission => permission !== option.id);
									}
								});
								label.append(input, el('span', '', option.label));
								perms.append(label);
							}
							row.append(perms);
							tierList.append(row);
						});
						if (!draft.tiers.length) tierList.append(el('p', 'chat-panel-section-text', 'No tiers yet. Add a tier to give members a colored badge and permissions.'));
					};
					paintTiers();
					tierSection.append(tierList);
					const addTierBtn = el('button', 'chat-mini-btn', 'Add tier');
					addTierBtn.type = 'button';
					addTierBtn.addEventListener('click', () => {
						if (draft.tiers.length >= MAX_SERVER_TIERS) {
							flashNote(`Use at most ${MAX_SERVER_TIERS} tiers.`, true);
							return;
						}
						const id = 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
						draft.tiers.push({ id, name: 'New tier', color: NAME_COLORS[draft.tiers.length % NAME_COLORS.length], permissions: [] });
						paintTiers();
						paintMembers();
					});
					tierSection.append(addTierBtn);
				}
				const memberSection = addPanelSection(body, 'Members', canChangeMods
					? `${members.length} member${members.length === 1 ? '' : 's'}. You can assign tiers and make moderators. Each tier can add a colored tag and permissions, like deleting messages, posting in moderator-only channels, managing channels, and changing server settings.`
					: `${members.length} member${members.length === 1 ? '' : 's'}. Only the server owner can change tiers and moderators.`);
				const list = el('div', 'chat-member-list');
				paintMembers = () => {
					list.replaceChildren();
					members.forEach(member => {
						const row = el('div', 'chat-member-row');
						const info = el('div', 'chat-member-info');
						info.append(avatarCircle(member.username, '', 'is-small'), el('span', 'chat-member-name', member.username));
						const isOwner = member.id === liveServer.ownerId;
						const isMod = isOwner || mods.includes(member.id);
						if (isOwner) info.append(el('span', 'chat-role-badge is-owner', 'OWNER'));
						else if (isMod) info.append(el('span', 'chat-role-badge is-mod', 'MOD'));
						const assignedId = isOwner ? '' : (Object.prototype.hasOwnProperty.call(draft.assignments, member.id) ? draft.assignments[member.id] : (member.tierId || ''));
						const assignedTier = assignedId ? (draft.tiers.find(tier => tier.id === assignedId) || storedTiers.find(tier => tier.id === assignedId)) : null;
						if (assignedTier && assignedTier.name) {
							const badge = el('span', 'chat-tier-badge', assignedTier.name.slice(0, 24));
							const color = normalizeColor(assignedTier.color);
							if (color) badge.style.setProperty('--tier-color', color);
							badge.title = 'Tier';
							info.append(badge);
						}
						row.append(info);
						if (!isOwner && canChangeMods) {
							const controls = el('div', 'chat-member-controls');
							if (draft.tiers.length) {
								const tierSelect = el('select', 'chat-member-tier-select');
								tierSelect.title = 'Member tier';
								tierSelect.setAttribute('aria-label', 'Member tier for ' + member.username);
								const none = el('option', '', 'No tier');
								none.value = '';
								tierSelect.append(none);
								for (const tier of draft.tiers) {
									const option = el('option', '', tier.name || 'Tier');
									option.value = tier.id;
									tierSelect.append(option);
								}
								tierSelect.value = draft.assignments[member.id] || '';
								tierSelect.addEventListener('change', () => {
									if (tierSelect.value) draft.assignments[member.id] = tierSelect.value;
									else delete draft.assignments[member.id];
									paintMembers();
								});
								controls.append(tierSelect);
							}
							const toggle = el('button', 'chat-mini-btn', isMod ? 'Remove moderator' : 'Make moderator');
							toggle.type = 'button';
							toggle.dataset.memberId = member.id;
							toggle.addEventListener('click', async () => {
								toggle.disabled = true;
								toggle.textContent = 'Saving…';
								try {
									const data = await api('/servers/moderators', {
										method: 'POST',
										body: { serverId: server.id, userId: member.id, moderator: !isMod }
									});
									if (data && data.server) applyServerUpdate(data.server);
									await refreshState({ silent: true });
									flashNote(isMod ? member.username + ' is no longer a moderator.' : member.username + ' is now a moderator.');
								} catch (err) {
									showNote(err.message || 'Could not change that moderator.', true);
								}
								refreshPanel();
							});
							controls.append(toggle);
							row.append(controls);
						}
						list.append(row);
					});
					if (!members.length) list.append(el('p', 'chat-panel-section-text', 'No members yet.'));
				};
				paintMembers();
				memberSection.append(list);
				const inviteOpen = el('button', 'chat-mini-btn', 'Invite someone');
				inviteOpen.type = 'button';
				inviteOpen.addEventListener('click', () => openInvitePanel(server.id));
				memberSection.append(inviteOpen);
			}

			const formEl = el('form', 'chat-panel-form');
			const submit = el('button', 'chat-panel-submit', editing ? 'Save changes' : 'Create server');
			submit.type = 'submit';
			const cancel = el('button', 'chat-mini-btn', 'Cancel');
			cancel.type = 'button';
			cancel.addEventListener('click', closePanel);
			const actions = el('div', 'chat-panel-actions');
			if (editing && serverIsOwner(findServer(server.id) || server)) {
				const deleteServerBtn = el('button', 'chat-channel-delete-btn', 'Delete server');
				deleteServerBtn.type = 'button';
				deleteServerBtn.addEventListener('click', () => openServerDeleteModal(findServer(server.id) || server));
				actions.append(deleteServerBtn);
			}
			actions.append(submit, cancel);
			formEl.append(actions);
			body.append(formEl);

			formEl.addEventListener('submit', async event => {
				event.preventDefault();
				error = '';
				notice = '';
				errorEl.hidden = true;
				noticeEl.hidden = true;
				const finalName = draft.name.trim();
				if (finalName.length < 2) {
					error = 'Use 2 to 32 characters for the server name.';
					errorEl.textContent = error;
					errorEl.hidden = false;
					return;
				}
				if (!channels.length) {
					error = 'Add at least one channel.';
					errorEl.textContent = error;
					errorEl.hidden = false;
					return;
				}
				const finalChannels = [];
				for (const channel of channels) {
					const cleaned = cleanChannelName(channel.name);
					if (!cleaned) {
						error = 'Use 1 to 24 letters, numbers, hyphens, or underscores for channel names.';
						errorEl.textContent = error;
						errorEl.hidden = false;
						return;
					}
					if (finalChannels.some(item => item.name === cleaned)) {
						error = 'Channel names must be different.';
						errorEl.textContent = error;
						errorEl.hidden = false;
						return;
					}
					finalChannels.push({
						id: channel.id || '',
						name: cleaned,
						type: channelType(channel),
						postMode: channelType(channel) === 'voice' ? 'all' : channelPostMode(channel),
						media: channelType(channel) === 'voice' ? false : channelMediaOn(channel)
					});
				}
				if (finalChannels.length > MAX_SERVER_CHANNELS) {
					error = `This server allows at most ${MAX_SERVER_CHANNELS} channels.`;
					errorEl.textContent = error;
					errorEl.hidden = false;
					return;
				}
				const oldLabel = submit.textContent;
				submit.disabled = true;
				submit.textContent = 'Working…';
				try {
					if (!editing) {
						const result = await api('/servers', {
							method: 'POST',
							body: {
								name: draft.name,
								description: draft.description,
								welcome: draft.welcome,
								color: draft.color,
								channels: finalChannels.map(channel => ({ name: channel.name, type: channel.type, postMode: channel.postMode, media: channel.media })),
								image: iconData || ''
							}
						});
						await refreshState();
						const created = findServer(result.server.id) || result.server;
						closePanel();
						switchRoom(serverRoom(created, serverChannelsOf(created)[0]));
						flashNote('Server created.');
						return;
					}
					await api('/servers/settings', {
						method: 'POST',
						body: {
							serverId: server.id,
							name: draft.name,
							description: draft.description,
							welcome: draft.welcome,
							color: draft.color,
							channels: finalChannels.map(channel => channel.id
								? { id: channel.id, name: channel.name, type: channel.type, postMode: channel.postMode, media: channel.media }
								: { name: channel.name, type: channel.type, postMode: channel.postMode, media: channel.media })
						}
					});
					if (iconChanged) {
						await api('/servers/icon', {
							method: 'POST',
							body: { serverId: server.id, image: iconData || '' }
						});
					}
					if (serverIsOwner(findServer(server.id) || server)) {
						await api('/servers/tiers', {
							method: 'POST',
							body: {
								serverId: server.id,
								tiers: draft.tiers.map(tier => ({
									id: tier.id,
									name: tier.name.trim(),
									color: normalizeColor(tier.color),
									permissions: tier.permissions
								})),
								assignments: draft.assignments
							}
						});
					}
					await refreshState();
					const updated = findServer(server.id) || resultServerFallback(server);
					closePanel();
					if (currentRoom.kind === 'server' && currentRoom.serverId === server.id) {
						const nextChannels = serverChannelsOf(updated);
						const channel = nextChannels.find(item => item.id === currentRoom.channelId) || nextChannels[0];
						switchRoom(serverRoom(updated, channel));
					} else {
						renderSidebar();
					}
					flashNote('Server updated.');
				} catch (err) {
					error = err.message || 'Could not save the server.';
					errorEl.textContent = error;
					errorEl.hidden = false;
					submit.disabled = false;
					submit.textContent = oldLabel;
				}
			});
		};
		openPanel(editing ? 'Server settings' : 'Create a server', editing ? 'Change the image, details, colors, channels, and tiers' : 'Set up your server with an image, details, colors, and channels', render);
	}

	function resultServerFallback(server) {
		return {
			...server,
			channels: serverChannelsOf(server)
		};
	}

	function openModal(title, text, build) {
		if (!modal.hidden) closeModal();
		modalReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
		modalTitle.textContent = title;
		modalText.textContent = text || '';
		modalText.hidden = !text;
		modalBody.replaceChildren();
		build(modalBody);
		modal.hidden = false;
		const first = modalBody.querySelector('button, input, select, textarea');
		if (first) first.focus();
	}

	function closeModal() {
		if (modal.hidden) return;
		if (modalCleanup) {
			const cleanup = modalCleanup;
			modalCleanup = null;
			try {
				cleanup();
			} catch (_) {}
		}
		modal.hidden = true;
		modalText.hidden = false;
		modalBody.replaceChildren();
		const target = modalReturnFocus;
		modalReturnFocus = null;
		if (target && document.contains(target)) target.focus();
	}

	function openImageCropper(file, onDone, onError) {
		if (!file || !/^image\/(png|jpeg|webp|gif)$/i.test(file.type || '')) {
			onError('Pick a PNG, JPG, or WebP image.');
			return;
		}
		if (file.size > MAX_IMAGE_FILE) {
			onError('Pick an image under 8 MB.');
			return;
		}
		const objectUrl = URL.createObjectURL(file);
		const img = new Image();
		img.onload = () => {
			const stage = CROP_STAGE;
			const baseScale = Math.max(stage / img.naturalWidth, stage / img.naturalHeight);
			let zoom = 1;
			let rotation = 0;
			let offsetX = 0;
			let offsetY = 0;
			let drag = null;
			openModal('Crop & rotate', 'Drag the image to move it. Use the slider to change the size, or rotate it. Then click Next.', body => {
				const wrap = el('div', 'chat-crop');
				const canvas = el('canvas', 'chat-crop-canvas');
				canvas.width = stage;
				canvas.height = stage;
				const ctx = canvas.getContext('2d');
				const clampOffsets = () => {
					const scale = baseScale * zoom;
					const dw = img.naturalWidth * scale;
					const dh = img.naturalHeight * scale;
					const rad = rotation * Math.PI / 180;
					const cos = Math.abs(Math.cos(rad));
					const sin = Math.abs(Math.sin(rad));
					const maxX = Math.max(0, (dw * cos + dh * sin) / 2 - stage / 2);
					const maxY = Math.max(0, (dw * sin + dh * cos) / 2 - stage / 2);
					offsetX = Math.max(-maxX, Math.min(maxX, offsetX));
					offsetY = Math.max(-maxY, Math.min(maxY, offsetY));
				};
				const draw = () => {
					clampOffsets();
					ctx.clearRect(0, 0, stage, stage);
					const scale = baseScale * zoom;
					const dw = img.naturalWidth * scale;
					const dh = img.naturalHeight * scale;
					ctx.save();
					ctx.translate(stage / 2 + offsetX, stage / 2 + offsetY);
					ctx.rotate(rotation * Math.PI / 180);
					ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
					ctx.restore();
				};
				draw();
				canvas.addEventListener('pointerdown', event => {
					drag = { x: event.clientX, y: event.clientY, ox: offsetX, oy: offsetY };
					try {
						canvas.setPointerCapture(event.pointerId);
					} catch (_) {}
					event.preventDefault();
				});
				canvas.addEventListener('pointermove', event => {
					if (!drag) return;
					const rect = canvas.getBoundingClientRect();
					const ratio = stage / Math.max(1, rect.width);
					offsetX = drag.ox + (event.clientX - drag.x) * ratio;
					offsetY = drag.oy + (event.clientY - drag.y) * ratio;
					draw();
				});
				const endDrag = event => {
					if (!drag) return;
					drag = null;
					try {
						canvas.releasePointerCapture(event.pointerId);
					} catch (_) {}
				};
				canvas.addEventListener('pointerup', endDrag);
				canvas.addEventListener('pointercancel', endDrag);
				wrap.append(canvas);

				const controls = el('div', 'chat-crop-controls');
				const zoomLabel = el('label', 'chat-crop-zoom');
				zoomLabel.append(el('span', '', 'Size'));
				const zoomInput = el('input');
				zoomInput.type = 'range';
				zoomInput.min = '1';
				zoomInput.max = '3';
				zoomInput.step = '0.01';
				zoomInput.value = '1';
				zoomInput.addEventListener('input', () => {
					zoom = Math.max(1, Math.min(3, parseFloat(zoomInput.value) || 1));
					draw();
				});
				zoomLabel.append(zoomInput);
				const rotateBtn = el('button', 'chat-mini-btn', 'Rotate');
				rotateBtn.type = 'button';
				rotateBtn.addEventListener('click', () => {
					rotation = (rotation + 90) % 360;
					draw();
				});
				const centerBtn = el('button', 'chat-mini-btn', 'Center');
				centerBtn.type = 'button';
				centerBtn.addEventListener('click', () => {
					offsetX = 0;
					offsetY = 0;
					zoom = 1;
					zoomInput.value = '1';
					draw();
				});
				controls.append(zoomLabel, rotateBtn, centerBtn);
				wrap.append(controls);

				const cropError = el('p', 'chat-crop-error');
				cropError.hidden = true;
				cropError.setAttribute('role', 'alert');
				wrap.append(cropError);

				const actions = el('div', 'chat-crop-actions');
				const cancelBtn = el('button', 'chat-mini-btn', 'Cancel');
				cancelBtn.type = 'button';
				cancelBtn.addEventListener('click', closeModal);
				const nextBtn = el('button', 'chat-modal-submit', 'Next');
				nextBtn.type = 'button';
				nextBtn.addEventListener('click', () => {
					try {
						const out = document.createElement('canvas');
						out.width = AVATAR_OUTPUT;
						out.height = AVATAR_OUTPUT;
						const octx = out.getContext('2d');
						const ratio = AVATAR_OUTPUT / stage;
						const scale = baseScale * zoom;
						const dw = img.naturalWidth * scale;
						const dh = img.naturalHeight * scale;
						octx.save();
						octx.translate((stage / 2 + offsetX) * ratio, (stage / 2 + offsetY) * ratio);
						octx.rotate(rotation * Math.PI / 180);
						octx.drawImage(img, -dw / 2 * ratio, -dh / 2 * ratio, dw * ratio, dh * ratio);
						octx.restore();
						let data = out.toDataURL('image/webp', 0.84);
						if (!/^data:image\/(webp|png);base64,/.test(data)) data = out.toDataURL('image/png');
						if (data.length > 120000) data = out.toDataURL('image/webp', 0.65);
						if (data.length > 120000) {
							cropError.textContent = 'That image is too big. Try a smaller crop.';
							cropError.hidden = false;
							return;
						}
						closeModal();
						onDone(data);
					} catch (_) {
						cropError.textContent = 'Could not crop that image. Try another one.';
						cropError.hidden = false;
					}
				});
				actions.append(cancelBtn, nextBtn);
				wrap.append(actions);
				body.append(wrap);
			});
			modalCleanup = () => URL.revokeObjectURL(objectUrl);
		};
		img.onerror = () => {
			URL.revokeObjectURL(objectUrl);
			onError('Could not read that image. Try another one.');
		};
		img.src = objectUrl;
	}

	function renderAuth() {
		authEl.replaceChildren();
		const open = Boolean(authMode && !me);
		sidebar.classList.toggle('is-auth-open', open);
		if (!open) {
			authEl.hidden = true;
			return;
		}
		authEl.hidden = false;
		const isRegister = authMode === 'register';
		const head = el('div', 'chat-auth-head');
		head.append(el('strong', 'chat-auth-title', isRegister ? 'Create account' : 'Log in'));
		const closeBtn = el('button', 'chat-auth-close');
		closeBtn.type = 'button';
		closeBtn.append(closeIcon(13));
		closeBtn.setAttribute('aria-label', 'Close');
		closeBtn.addEventListener('click', closeAuth);
		head.append(closeBtn);
		const hint = el('p', 'chat-auth-hint', isRegister ? 'Pick a username and password. No email needed.' : 'Use your username and password.');
		const formEl = el('form', 'chat-auth-form');
		const userLabel = el('label', 'chat-auth-field');
		userLabel.append(el('span', '', 'Username'));
		const userInput = el('input');
		userInput.type = 'text';
		userInput.name = 'username';
		userInput.placeholder = 'Username';
		userInput.maxLength = 20;
		userInput.autocomplete = 'username';
		userInput.spellcheck = false;
		userInput.required = true;
		userLabel.append(userInput);
		const passLabel = el('label', 'chat-auth-field');
		passLabel.append(el('span', '', 'Password'));
		const passInput = el('input');
		passInput.type = 'password';
		passInput.name = 'password';
		passInput.placeholder = isRegister ? 'At least 8 characters' : 'Password';
		passInput.maxLength = 128;
		passInput.autocomplete = isRegister ? 'new-password' : 'current-password';
		passInput.required = true;
		passLabel.append(passInput);
		const errorEl = el('p', 'chat-auth-error');
		errorEl.hidden = true;
		errorEl.setAttribute('role', 'alert');
		const submit = el('button', 'chat-auth-submit', isRegister ? 'Create account' : 'Log in');
		submit.type = 'submit';
		formEl.append(userLabel, passLabel, errorEl, submit);
		formEl.addEventListener('submit', async event => {
			event.preventDefault();
			errorEl.hidden = true;
			const oldLabel = submit.textContent;
			submit.disabled = true;
			submit.textContent = 'Working…';
			try {
				const data = await api(isRegister ? '/register' : '/login', {
					method: 'POST',
					body: { username: userInput.value, password: passInput.value }
				});
				setSession(data);
				authMode = '';
				applyState(await api('/state'));
				switchRoom(publicHomeRoom());
				showNote(DEFAULT_NOTE);
			} catch (error) {
				errorEl.textContent = error && error.message ? error.message : 'Something went wrong. Try again.';
				errorEl.hidden = false;
				submit.disabled = false;
				submit.textContent = oldLabel;
			}
		});
		const alt = el('p', 'chat-auth-alt', isRegister ? 'Already have an account? ' : 'New here? ');
		const altBtn = el('a', 'chat-link-btn', isRegister ? 'Log in' : 'Create an account');
		altBtn.href = '#';
		altBtn.addEventListener('click', event => {
			event.preventDefault();
			openAuth(isRegister ? 'login' : 'register');
		});
		alt.append(altBtn);
		authEl.append(head, hint, formEl, alt);
	}

	function openAuth(mode) {
		if (me) return;
		closePanel();
		authMode = mode;
		renderAuth();
		guestHint.hidden = Boolean(me || authMode);
		const first = authEl.querySelector('input');
		if (first) first.focus();
		authEl.scrollIntoView({ block: 'nearest' });
	}

	function closeAuth() {
		authMode = '';
		renderAuth();
		guestHint.hidden = Boolean(me);
	}

	function syncPublicChannelView() {
		if (currentRoom.kind === 'public') {
			const channel = findPublicChannel(currentRoom.channelId);
			if (!channel) {
				switchRoom(publicHomeRoom());
				return;
			}
			currentRoom = makePublicRoom(currentRoom.channelId);
		}
		renderSidebar();
		if (!panelView.hidden) refreshPanel();
	}

	function buildChannelPermissionFields(parent, channel, options = {}) {
		const restricted = Boolean(options.restricted);
		const typeField = el('label', 'chat-modal-field');
		typeField.append(el('span', '', 'Channel type'));
		const typeSelect = el('select');
		for (const [value, label] of [['text', 'Text channel'], ['voice', 'Voice channel']]) {
			const option = el('option', '', label);
			option.value = value;
			typeSelect.append(option);
		}
		typeSelect.value = restricted ? 'text' : channelType(channel || {});
		typeSelect.disabled = restricted;
		typeField.append(typeSelect);
		const textOptions = el('div', 'chat-modal-channel-options');
		const modeField = el('label', 'chat-modal-field');
		modeField.append(el('span', '', 'Who can type'));
		const modeSelect = el('select');
		for (const mode of Object.keys(POST_MODE_LABELS)) {
			const option = el('option', '', POST_MODE_LABELS[mode]);
			option.value = mode;
			modeSelect.append(option);
		}
		modeSelect.value = restricted ? 'mods' : channelPostMode(channel || {});
		modeSelect.disabled = restricted;
		modeField.append(modeSelect);
		const mediaLabel = el('label', 'chat-check-field');
		const mediaInput = el('input');
		mediaInput.type = 'checkbox';
		mediaInput.checked = channelMediaOn(channel || {});
		mediaLabel.append(mediaInput, el('span', '', 'Allow image attachments'));
		textOptions.append(modeField, mediaLabel);
		const textHint = restricted
			? 'Only ' + PUBLIC_MOD_USERNAME + ' can post here. You can still turn image attachments on or off.'
			: options.kind === 'server'
				? 'Moderators and tiers with the Moderate permission can post in moderator-only channels. Pick Read only to lock the channel.'
				: 'Moderators are HummingChat moderators. Pick Read only to lock the channel.';
		const voiceHint = 'Voice channels let people join a call with their microphone. Text and image options do not apply.';
		const hint = el('p', 'chat-modal-hint', textHint);
		const syncType = () => {
			const voice = !restricted && typeSelect.value === 'voice';
			textOptions.hidden = voice;
			hint.textContent = voice ? voiceHint : textHint;
		};
		typeSelect.addEventListener('change', syncType);
		syncType();
		parent.append(typeField, textOptions, hint);
		return {
			get type() { return restricted ? 'text' : typeSelect.value; },
			get postMode() { return restricted ? 'mods' : modeSelect.value; },
			get media() { return mediaInput.checked; }
		};
	}

	function openChannelModal(channel) {
		if (!isPublicModerator()) {
			promptLoginFor('manage channels');
			return;
		}
		const editing = Boolean(channel && channel.id);
		const protectedChannel = editing && channel.id === RESTRICTED_CHANNEL_ID;
		openModal(editing ? 'Edit channel' : 'Create channel', editing ? '#' + channel.name : 'Add a channel to ' + PUBLIC_SERVER_NAME, body => {
			const formEl = el('form', 'chat-modal-form');
			const nameField = el('label', 'chat-modal-field');
			nameField.append(el('span', '', 'Channel name'));
			const nameInput = el('input');
			nameInput.type = 'text';
			nameInput.placeholder = 'new-channel';
			nameInput.maxLength = 24;
			nameInput.value = editing ? channel.name : '';
			nameInput.autocomplete = 'off';
			nameInput.spellcheck = false;
			nameInput.required = true;
			nameField.append(nameInput);
			const topicField = el('label', 'chat-modal-field');
			topicField.append(el('span', '', 'Topic (optional)'));
			const topicInput = el('input');
			topicInput.type = 'text';
			topicInput.placeholder = 'What is this channel about?';
			topicInput.maxLength = 80;
			topicInput.value = editing ? (channel.topic || '') : '';
			topicInput.autocomplete = 'off';
			topicField.append(topicInput);
			const hint = el('p', 'chat-modal-hint', protectedChannel
				? 'Only ' + PUBLIC_MOD_USERNAME + ' can post here. You can rename it or change its topic, but it cannot be deleted.'
				: 'Use lowercase letters, numbers, dashes, or underscores. Hashtags are added for you.');
			const errorEl = el('p', 'chat-auth-error');
			errorEl.hidden = true;
			errorEl.setAttribute('role', 'alert');
			const actions = el('div', 'chat-modal-actions');
			const cancel = el('button', 'chat-mini-btn', 'Cancel');
			cancel.type = 'button';
			cancel.addEventListener('click', closeModal);
			const save = el('button', 'chat-primary-btn', editing ? 'Save changes' : 'Create channel');
			save.type = 'submit';
			actions.append(cancel, save);
			formEl.append(nameField, topicField);
			const perms = buildChannelPermissionFields(formEl, editing ? channel : null, { restricted: protectedChannel, kind: 'public' });
			formEl.append(hint, errorEl, actions);
			formEl.addEventListener('submit', async event => {
				event.preventDefault();
				errorEl.hidden = true;
				const name = cleanChannelName(nameInput.value);
				const topic = String(topicInput.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
				if (!name) {
					errorEl.textContent = 'Pick a channel name with lowercase letters, numbers, or dashes.';
					errorEl.hidden = false;
					nameInput.focus();
					return;
				}
				const oldLabel = save.textContent;
				save.disabled = true;
				save.textContent = 'Saving…';
			try {
					const data = await api(editing ? '/public/channels/rename' : '/public/channels', {
						method: 'POST',
						body: editing
							? { id: channel.id, name, topic, type: perms.type, postMode: perms.postMode, media: perms.media }
							: { name, topic, type: perms.type, postMode: perms.postMode, media: perms.media }
					});
					if (data && Array.isArray(data.channels)) applyPublicChannels(data.channels);
					else await refreshPublicChannels();
					closeModal();
					if (editing) {
						if (currentRoom.kind === 'public' && currentRoom.channelId === channel.id) switchRoom(makePublicRoom(channel.id));
						else syncPublicChannelView();
						showNote('Channel saved.');
					} else {
						const created = normalizePublicChannel(data && data.channel) || publicChannels.find(item => item.name === name);
						renderSidebar();
						if (created && findPublicChannel(created.id)) switchRoom(makePublicRoom(created.id));
						else switchRoom(publicHomeRoom());
						showNote('Channel created.');
					}
				} catch (error) {
					errorEl.textContent = error && error.message ? error.message : 'Could not save the channel. Try again.';
					errorEl.hidden = false;
					save.disabled = false;
					save.textContent = oldLabel;
				}
			});
			body.append(formEl);
		});
	}

	function openChannelDeleteModal(options) {
		const channelName = options.channelName;
		openModal('Delete channel', '', modalBody => {
			const wrap = el('div', 'chat-modal-stack');
			wrap.append(el('p', 'chat-modal-text', 'Delete #' + channelName + '? This will permanently delete the channel and all its messages. This action cannot be undone.'));
			const field = el('label', 'chat-modal-field');
			field.append(el('span', '', 'Type ' + channelName + ' to confirm'));
			const input = el('input');
			input.type = 'text';
			input.autocomplete = 'off';
			input.spellcheck = false;
			input.placeholder = channelName;
			field.append(input);
			const hint = el('p', 'chat-modal-hint', 'Channel names are case-sensitive.');
			const errorEl = el('p', 'chat-auth-error');
			errorEl.hidden = true;
			errorEl.setAttribute('role', 'alert');
			const actions = el('div', 'chat-modal-actions');
			const cancel = el('button', 'chat-mini-btn', 'Cancel');
			cancel.type = 'button';
			cancel.addEventListener('click', closeModal);
			const del = el('button', 'chat-primary-btn is-danger', 'Delete channel');
			del.type = 'button';
			const sync = () => {
				del.disabled = input.disabled || input.value.trim() !== channelName;
			};
			input.addEventListener('input', sync);
			sync();
			del.addEventListener('click', async () => {
				if (input.value.trim() !== channelName) return;
				del.disabled = true;
				cancel.disabled = true;
				input.disabled = true;
				errorEl.hidden = true;
				const oldLabel = del.textContent;
				del.textContent = 'Deleting…';
				try {
					const data = await api(options.endpoint, { method: 'POST', body: options.body });
					closeModal();
					await options.onDeleted(data);
					showNote('Channel deleted.');
				} catch (error) {
					del.disabled = false;
					cancel.disabled = false;
					input.disabled = false;
					del.textContent = oldLabel;
					errorEl.textContent = error && error.message ? error.message : 'Could not delete the channel. Try again.';
					errorEl.hidden = false;
					sync();
				}
			});
			actions.append(cancel, del);
			wrap.append(field, hint, errorEl, actions);
			modalBody.append(wrap);
			window.setTimeout(() => input.focus(), 0);
		});
	}

	function openChannelDeleteConfirm(channel) {
		if (!channel || !publicChannelCanDelete(channel)) return;
		if (channel.id === RESTRICTED_CHANNEL_ID) {
			showNote('The ' + RESTRICTED_CHANNEL_ID + ' channel cannot be deleted.', true);
			return;
		}
		openChannelDeleteModal({
			channelName: channel.name,
			endpoint: '/public/channels/delete',
			body: { id: channel.id },
			onDeleted: async data => {
				if (data && Array.isArray(data.channels)) applyPublicChannels(data.channels);
				else await refreshPublicChannels();
				if (currentRoom.kind === 'public' && currentRoom.channelId === channel.id) switchRoom(publicHomeRoom());
				else syncPublicChannelView();
			}
		});
	}

	function openServerChannelModal(server, channel) {
		if (!me || !server) return;
		if (!serverCanManageChannels(server)) {
			showNote('You do not have permission to manage channels in this server.', true);
			return;
		}
		const editing = Boolean(channel && channel.id);
		openModal(editing ? 'Edit channel' : 'Create channel', editing ? '#' + channel.name : 'Add a channel to ' + server.name, body => {
			const formEl = el('form', 'chat-modal-form');
			const nameField = el('label', 'chat-modal-field');
			nameField.append(el('span', '', 'Channel name'));
			const nameInput = el('input');
			nameInput.type = 'text';
			nameInput.placeholder = 'new-channel';
			nameInput.maxLength = 24;
			nameInput.value = editing ? channel.name : '';
			nameInput.autocomplete = 'off';
			nameInput.spellcheck = false;
			nameInput.required = true;
			nameField.append(nameInput);
			const hint = el('p', 'chat-modal-hint', 'Use lowercase letters, numbers, dashes, or underscores. Channel names are added without a #.');
			const errorEl = el('p', 'chat-auth-error');
			errorEl.hidden = true;
			errorEl.setAttribute('role', 'alert');
			const actions = el('div', 'chat-modal-actions');
			const cancel = el('button', 'chat-mini-btn', 'Cancel');
			cancel.type = 'button';
			cancel.addEventListener('click', closeModal);
			const save = el('button', 'chat-primary-btn', editing ? 'Save changes' : 'Create channel');
			save.type = 'submit';
			if (editing && serverChannelCanDelete(server, channel) && serverChannelsOf(server).length > 1) {
				const deleteBtn = el('button', 'chat-channel-delete-btn', 'Delete channel');
				deleteBtn.type = 'button';
				deleteBtn.addEventListener('click', () => {
					const liveServer = findServer(server.id) || server;
					const liveChannel = serverChannelsOf(liveServer).find(item => item.id === channel.id) || channel;
					openServerChannelDeleteConfirm(liveServer, liveChannel, updated => {
						if (!panelView.hidden) refreshPanel();
					});
				});
				actions.append(deleteBtn);
			}
			actions.append(cancel, save);
			formEl.append(nameField);
			const perms = buildChannelPermissionFields(formEl, editing ? channel : null, { kind: 'server' });
			formEl.append(hint, errorEl, actions);
			formEl.addEventListener('submit', async event => {
				event.preventDefault();
				errorEl.hidden = true;
				const name = cleanChannelName(nameInput.value);
				if (!name) {
					errorEl.textContent = 'Pick a channel name with lowercase letters, numbers, or dashes.';
					errorEl.hidden = false;
					nameInput.focus();
					return;
				}
				const oldLabel = save.textContent;
				save.disabled = true;
				save.textContent = 'Saving…';
			try {
					const data = await api(editing ? '/servers/channels/rename' : '/servers/channels', {
						method: 'POST',
						body: editing
							? { serverId: server.id, id: channel.id, name, type: perms.type, postMode: perms.postMode, media: perms.media }
							: { serverId: server.id, name, type: perms.type, postMode: perms.postMode, media: perms.media }
					});
					const updated = applyServerUpdate(data && data.server);
					const savedChannel = (data && data.channel) || (updated && serverChannelsOf(updated).find(item => item.name === name));
					closeModal();
					if (editing) {
						if (currentRoom.kind === 'server' && currentRoom.serverId === server.id) {
							renderSidebar();
							refreshRoomHeader();
						} else {
							renderSidebar();
						}
						if (!panelView.hidden) refreshPanel();
						showNote('Channel saved.');
					} else {
						if (updated && savedChannel) switchRoom(serverRoom(updated, savedChannel));
						else renderSidebar();
						showNote('Channel created.');
					}
				} catch (error) {
					errorEl.textContent = error && error.message ? error.message : 'Could not save the channel. Try again.';
					errorEl.hidden = false;
					save.disabled = false;
					save.textContent = oldLabel;
				}
			});
			body.append(formEl);
		});
	}

	function openServerDeleteModal(server) {
		if (!me || !server) return;
		if (!serverIsOwner(server)) {
			showNote('Only the server owner can delete this server.', true);
			return;
		}
		openModal('Delete server', '', modalBody => {
			const wrap = el('div', 'chat-modal-stack');
			wrap.append(el('p', 'chat-modal-text', 'Delete ' + server.name + '? This will permanently delete the server, all channels, and all messages. This action cannot be undone.'));
			const field = el('label', 'chat-modal-field');
			field.append(el('span', '', 'Type ' + server.name + ' to confirm'));
			const input = el('input');
			input.type = 'text';
			input.autocomplete = 'off';
			input.spellcheck = false;
			input.placeholder = server.name;
			field.append(input);
			const hint = el('p', 'chat-modal-hint', 'Server names are case-sensitive.');
			const errorEl = el('p', 'chat-auth-error');
			errorEl.hidden = true;
			errorEl.setAttribute('role', 'alert');
			const actions = el('div', 'chat-modal-actions');
			const cancel = el('button', 'chat-mini-btn', 'Cancel');
			cancel.type = 'button';
			cancel.addEventListener('click', closeModal);
			const del = el('button', 'chat-primary-btn is-danger', 'Delete server');
			del.type = 'button';
			const sync = () => {
				del.disabled = input.disabled || input.value.trim() !== server.name;
			};
			input.addEventListener('input', sync);
			sync();
			del.addEventListener('click', async () => {
				if (input.value.trim() !== server.name) return;
				del.disabled = true;
				cancel.disabled = true;
				input.disabled = true;
				errorEl.hidden = true;
				const oldLabel = del.textContent;
				del.textContent = 'Deleting…';
				try {
					await api('/servers/delete', { method: 'POST', body: { serverId: server.id, confirmName: input.value.trim() } });
					closeModal();
					chatState.servers = chatState.servers.filter(item => item.id !== server.id);
					if (currentRoom.kind === 'server' && currentRoom.serverId === server.id) {
						switchRoom(publicHomeRoom());
					} else {
						closePanel();
						renderSidebar();
						refreshRoomHeader();
					}
					await refreshState({ silent: true });
					showNote('Server deleted.');
				} catch (error) {
					del.disabled = false;
					cancel.disabled = false;
					input.disabled = false;
					del.textContent = oldLabel;
					errorEl.textContent = error && error.message ? error.message : 'Could not delete the server. Try again.';
					errorEl.hidden = false;
					sync();
				}
			});
			actions.append(cancel, del);
			wrap.append(field, hint, errorEl, actions);
			modalBody.append(wrap);
			window.setTimeout(() => input.focus(), 0);
		});
	}

	function openServerChannelDeleteConfirm(server, channel, afterDelete) {
		if (!me || !server || !channel) return;
		if (!serverChannelCanDelete(server, channel)) {
			showNote('You do not have permission to delete this channel in this server.', true);
			return;
		}
		if (serverChannelsOf(server).length <= 1) {
			showNote('A server needs at least one channel.', true);
			return;
		}
		openChannelDeleteModal({
			channelName: channel.name,
			endpoint: '/servers/channels/delete',
			body: { serverId: server.id, id: channel.id },
			onDeleted: data => {
				const updated = applyServerUpdate(data && data.server);
				if (currentRoom.kind === 'server' && currentRoom.serverId === server.id && currentRoom.channelId === channel.id) {
					const nextChannels = updated ? serverChannelsOf(updated) : [];
					if (updated && nextChannels.length) switchRoom(serverRoom(updated, nextChannels[0]));
					else switchRoom(publicHomeRoom());
				} else {
					renderSidebar();
					refreshRoomHeader();
				}
				if (typeof afterDelete === 'function') afterDelete(updated);
				else if (!panelView.hidden) refreshPanel();
			}
		});
	}

	function sendVoice(payload) {
		if (!isOpen()) return false;
		try {
			socket.send(JSON.stringify(payload));
			return true;
		} catch (_) {
			return false;
		}
	}

	function loadVoiceVisualStyle() {
		try {
			return localStorage.getItem(VOICE_VISUAL_KEY) === 'spectrogram' ? 'spectrogram' : 'waveform';
		} catch (_) {
			return 'waveform';
		}
	}

	function saveVoiceVisualStyle() {
		try {
			localStorage.setItem(VOICE_VISUAL_KEY, voice.visualStyle === 'spectrogram' ? 'spectrogram' : 'waveform');
		} catch (_) {}
	}

	function parseCssRgb(value) {
		const text = String(value || '').trim();
		let match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text);
		if (match) {
			let hex = match[1];
			if (hex.length === 3) hex = hex.split('').map(ch => ch + ch).join('');
			return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
		}
		match = /^rgba?\(([^)]+)\)$/i.exec(text);
		if (match) {
			const parts = match[1].split(',').map(part => parseFloat(part));
			if (parts.length >= 3 && parts.slice(0, 3).every(Number.isFinite)) {
				return [Math.round(parts[0]), Math.round(parts[1]), Math.round(parts[2])];
			}
		}
		match = /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*[\d.]+)?\)$/i.exec(text);
		if (match) {
			return [Math.round(parseFloat(match[1]) * 255), Math.round(parseFloat(match[2]) * 255), Math.round(parseFloat(match[3]) * 255)];
		}
		return null;
	}

	function resolveVoiceAccent() {
		try {
			for (const node of [document.body, document.documentElement]) {
				const raw = getComputedStyle(node).getPropertyValue('--accent').trim();
				const parsed = parseCssRgb(raw);
				if (parsed) return parsed;
			}
			const probe = el('span');
			probe.style.backgroundColor = 'var(--accent, #7fe3a1)';
			probe.style.display = 'none';
			document.body.append(probe);
			const value = getComputedStyle(probe).backgroundColor;
			probe.remove();
			return parseCssRgb(value) || [127, 227, 161];
		} catch (_) {
			return [127, 227, 161];
		}
	}

	function ensureVoiceAudioContext() {
		if (voice.audioCtx && voice.audioCtx.state !== 'closed') return voice.audioCtx;
		const Ctx = window.AudioContext || window.webkitAudioContext;
		if (!Ctx) return null;
		try {
			voice.audioCtx = new Ctx();
		} catch (_) {
			voice.audioCtx = null;
		}
		return voice.audioCtx;
	}

	function resumeVoiceAudioContext() {
		const ctx = voice.audioCtx;
		if (!ctx || ctx.state !== 'suspended') return;
		try {
			const playing = ctx.resume();
			if (playing && typeof playing.catch === 'function') playing.catch(() => {});
		} catch (_) {}
	}

	function removeVoiceAnalyser(key) {
		const entry = voice.analysers.get(key);
		if (!entry) return;
		try { entry.source.disconnect(); } catch (_) {}
		try { entry.analyser.disconnect(); } catch (_) {}
		voice.analysers.delete(key);
	}

	function setupVoiceAnalyser(key, stream) {
		removeVoiceAnalyser(key);
		const ctx = ensureVoiceAudioContext();
		if (!ctx || !stream || typeof ctx.createMediaStreamSource !== 'function') return;
		try {
			const source = ctx.createMediaStreamSource(stream);
			const analyser = ctx.createAnalyser();
			analyser.fftSize = 256;
			analyser.smoothingTimeConstant = 0.72;
			source.connect(analyser);
			voice.analysers.set(key, {
				source,
				analyser,
				time: new Float32Array(analyser.fftSize),
				freq: new Uint8Array(analyser.frequencyBinCount)
			});
		} catch (_) {}
	}

	function buildVoiceActivity(card, key) {
		const wrap = el('div', 'chat-voice-activity');
		wrap.setAttribute('aria-hidden', 'true');
		let stored = voice.histories.get(key);
		if (voice.visualStyle === 'spectrogram') {
			const canvas = el('canvas', 'chat-voice-spectrogram');
			canvas.width = 140;
			canvas.height = 28;
			wrap.append(canvas);
			if (!stored || stored.kind !== 'spectrogram') {
				stored = { kind: 'spectrogram', data: [] };
				voice.histories.set(key, stored);
			}
			return {
				root: wrap,
				node: { key, kind: 'spectrogram', card, canvas, ctx: canvas.getContext('2d'), lastPaint: 0 }
			};
		}
		const wave = el('div', 'chat-voice-waveform');
		const bars = [];
		for (let index = 0; index < VOICE_WAVE_BARS; index += 1) {
			const bar = el('span', 'chat-voice-wave-bar');
			bar.style.transform = 'scaleY(0.12)';
			wave.append(bar);
			bars.push(bar);
		}
		wrap.append(wave);
		if (!stored || stored.kind !== 'waveform' || !stored.data || stored.data.length !== VOICE_WAVE_BARS) {
			stored = { kind: 'waveform', data: new Float32Array(VOICE_WAVE_BARS) };
			voice.histories.set(key, stored);
		}
		return {
			root: wrap,
			node: { key, kind: 'waveform', card, bars, heights: stored.data }
		};
	}

	function stopVoiceMeter() {
		if (voice.frames) cancelAnimationFrame(voice.frames);
		voice.frames = 0;
	}

	function ensureVoiceMeter() {
		if (!voice.joined || !isVoiceRoom() || !voice.nodes.size) {
			stopVoiceMeter();
			return;
		}
		if (!voice.frames) voice.frames = requestAnimationFrame(voiceMeterTick);
	}

	function voiceMeterTick(now) {
		voice.frames = 0;
		if (!voice.joined || !isVoiceRoom() || !voice.nodes.size) return;
		updateVoiceMeterFrame(now);
		voice.frames = requestAnimationFrame(voiceMeterTick);
	}

	function updateVoiceWaveform(node, timeData, silent) {
		const count = node.bars.length;
		let peak = 0;
		let rms = 0;
		if (timeData && timeData.length && !silent) {
			let sum = 0;
			for (let index = 0; index < timeData.length; index += 1) sum += timeData[index] * timeData[index];
			rms = Math.sqrt(sum / timeData.length);
			const size = Math.max(1, Math.floor(timeData.length / count));
			for (let barIndex = 0; barIndex < count; barIndex += 1) {
				let max = 0;
				const start = barIndex * size;
				const end = Math.min(timeData.length, start + size);
				for (let sample = start; sample < end; sample += 1) {
					const value = Math.abs(timeData[sample]);
					if (value > max) max = value;
				}
				const target = Math.min(1, Math.pow(max * 7, 0.75));
				const current = node.heights[barIndex];
				const next = target > current ? current + (target - current) * 0.65 : current + (target - current) * 0.16;
				node.heights[barIndex] = next;
				node.bars[barIndex].style.transform = 'scaleY(' + Math.max(0.12, next).toFixed(3) + ')';
				if (next > peak) peak = next;
			}
		} else {
			for (let barIndex = 0; barIndex < count; barIndex += 1) {
				const next = node.heights[barIndex] * 0.72;
				node.heights[barIndex] = next;
				node.bars[barIndex].style.transform = 'scaleY(' + Math.max(0.12, next).toFixed(3) + ')';
				if (next > peak) peak = next;
			}
		}
		const speaking = !silent && rms > 0.012 && peak > 0.16;
		node.card.classList.toggle('is-speaking', speaking);
	}

	function updateVoiceSpectrogram(node, freqData, silent, now) {
		const canvas = node.canvas;
		const ctx = node.ctx;
		if (!ctx) return;
		if (!node.lastPaint) node.lastPaint = now;
		if (now - node.lastPaint < 60) return;
		node.lastPaint = now;
		const width = canvas.width;
		const height = canvas.height;
		try {
			ctx.globalCompositeOperation = 'copy';
			ctx.drawImage(canvas, -1, 0);
			ctx.globalCompositeOperation = 'source-over';
		} catch (_) {}
		const accent = voice.accentRgb || [127, 227, 161];
		const bands = VOICE_SPECTRO_BANDS;
		const usable = freqData ? Math.min(freqData.length - 1, 104) : 0;
		let level = 0;
		for (let band = 0; band < bands; band += 1) {
			let value = 0;
			if (freqData && !silent && usable > 0) {
				const startBin = Math.max(1, Math.floor(Math.pow(band / bands, 1.65) * usable));
				const endBin = Math.max(startBin + 1, Math.min(freqData.length, Math.floor(Math.pow((band + 1) / bands, 1.65) * usable) + 1));
				let max = 0;
				let sum = 0;
				let count = 0;
				for (let bin = startBin; bin < endBin; bin += 1) {
					const sample = freqData[bin];
					if (sample > max) max = sample;
					sum += sample;
					count += 1;
				}
				value = count ? (max * 0.55 + (sum / count) * 0.45) / 255 : 0;
				if (value > level) level = value;
			}
			const alpha = 0.05 + Math.min(1, value * 2.4) * 0.92;
			ctx.fillStyle = 'rgba(' + accent[0] + ',' + accent[1] + ',' + accent[2] + ',' + alpha.toFixed(3) + ')';
			const y0 = Math.round((bands - 1 - band) * height / bands);
			const y1 = Math.round((bands - band) * height / bands);
			ctx.fillRect(width - 1, y0, 1, Math.max(1, y1 - y0));
		}
		node.card.classList.toggle('is-speaking', !silent && level > 0.1);
	}

	function updateVoiceMeterFrame(now) {
		const meterTime = typeof now === 'number' ? now : performance.now();
		if (voice.audioCtx && voice.audioCtx.state === 'suspended' && meterTime - voice.lastResume > 1000) {
			voice.lastResume = meterTime;
			resumeVoiceAudioContext();
		}
		for (const node of voice.nodes.values()) {
			if (!node || !node.card || !node.card.isConnected) continue;
			const isLocal = node.key === 'local';
			const peer = isLocal ? null : voice.peers.find(item => item && item.connId === node.key);
			const silent = Boolean((isLocal && voice.muted) || (peer && peer.muted));
			const entry = voice.analysers.get(node.key);
			let timeData = null;
			let freqData = null;
			if (entry && !silent) {
				try {
					entry.analyser.getFloatTimeDomainData(entry.time);
					timeData = entry.time;
					if (node.kind === 'spectrogram') {
						entry.analyser.getByteFrequencyData(entry.freq);
						freqData = entry.freq;
					}
				} catch (_) {}
			}
			if (node.kind === 'waveform') updateVoiceWaveform(node, timeData, silent);
			else updateVoiceSpectrogram(node, freqData, silent, meterTime);
		}
	}

	function removeVoicePeer(connId) {
		const pc = voice.pcs.get(connId);
		if (pc) {
			try {
				pc.onicecandidate = null;
				pc.ontrack = null;
				pc.close();
			} catch (_) {}
			voice.pcs.delete(connId);
		}
		voice.offered.delete(connId);
		voice.pendingCandidates.delete(connId);
		const audio = voice.audios.get(connId);
		if (audio) {
			try {
				audio.pause();
			} catch (_) {}
			audio.srcObject = null;
			audio.remove();
			voice.audios.delete(connId);
		}
		removeVoiceAnalyser(connId);
	}

	function resetVoicePeers() {
		const ids = new Set([...voice.pcs.keys(), ...voice.audios.keys(), ...voice.offered, ...voice.pendingCandidates.keys()]);
		for (const connId of ids) removeVoicePeer(connId);
		voice.peers = [];
	}

	function teardownVoice() {
		stopVoiceMeter();
		resetVoicePeers();
		removeVoiceAnalyser('local');
		for (const key of [...voice.analysers.keys()]) removeVoiceAnalyser(key);
		if (voice.audioCtx) {
			try { voice.audioCtx.close(); } catch (_) {}
			voice.audioCtx = null;
		}
		voice.histories.clear();
		voice.nodes.clear();
		if (voice.localStream) {
			voice.localStream.getTracks().forEach(track => {
				try {
					track.stop();
				} catch (_) {}
			});
		}
		voice.localStream = null;
		voice.joined = false;
		voice.joining = false;
		voice.muted = false;
		voice.deafened = false;
		voice.error = '';
	}

	function attachVoiceAudio(connId, stream) {
		let audio = voice.audios.get(connId);
		if (!audio) {
			audio = document.createElement('audio');
			audio.autoplay = true;
			audio.setAttribute('playsinline', '');
			audio.className = 'chat-voice-audio';
			audio.hidden = true;
			document.body.append(audio);
			voice.audios.set(connId, audio);
		}
		audio.srcObject = stream;
		audio.muted = voice.deafened;
		setupVoiceAnalyser(connId, stream);
		const playing = audio.play();
		if (playing && typeof playing.catch === 'function') playing.catch(() => {});
	}

	function createVoicePeer(connId) {
		let pc;
		try {
			pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
		} catch (_) {
			voice.error = 'Voice chat is not available in this browser.';
			renderVoiceRoom();
			return null;
		}
		if (voice.localStream) {
			for (const track of voice.localStream.getTracks()) pc.addTrack(track, voice.localStream);
		}
		pc.onicecandidate = event => {
			if (!event.candidate) return;
			sendVoice({ type: 'voice_signal', to: connId, data: { type: 'candidate', candidate: event.candidate } });
		};
		pc.ontrack = event => {
			const stream = event.streams && event.streams[0] ? event.streams[0] : new MediaStream([event.track]);
			attachVoiceAudio(connId, stream);
		};
		voice.pcs.set(connId, pc);
		return pc;
	}

	async function startVoiceOffer(connId) {
		if (voice.offered.has(connId)) return;
		const pc = voice.pcs.get(connId);
		if (!pc || !voice.joined || !voice.localStream) return;
		voice.offered.add(connId);
		try {
			const offer = await pc.createOffer();
			await pc.setLocalDescription(offer);
			sendVoice({ type: 'voice_signal', to: connId, data: { type: 'offer', sdp: pc.localDescription.sdp } });
		} catch (_) {
			voice.offered.delete(connId);
		}
	}

	function syncVoicePeers() {
		const remoteIds = new Set();
		if (voice.joined && voice.localStream && voice.connId) {
			for (const peer of voice.peers) {
				if (!peer || typeof peer.connId !== 'string' || !peer.connId || peer.connId === voice.connId) continue;
				remoteIds.add(peer.connId);
			}
		}
		const existing = new Set([...voice.pcs.keys(), ...voice.audios.keys(), ...voice.offered, ...voice.pendingCandidates.keys()]);
		for (const connId of existing) {
			if (!remoteIds.has(connId)) removeVoicePeer(connId);
		}
		for (const connId of remoteIds) {
			if (!voice.pcs.has(connId) && !createVoicePeer(connId)) continue;
			if (voice.connId < connId) startVoiceOffer(connId);
		}
	}

	async function flushVoiceCandidates(pc, connId) {
		const list = voice.pendingCandidates.get(connId);
		if (!list || !list.length) return;
		voice.pendingCandidates.delete(connId);
		for (const candidate of list) {
			try {
				await pc.addIceCandidate(candidate);
			} catch (_) {}
		}
	}

	async function handleVoiceSignal(from, data) {
		if (!voice.joined || !voice.localStream || !from || !data || typeof data !== 'object') return;
		let pc = voice.pcs.get(from);
		if (data.type === 'offer' && typeof data.sdp === 'string') {
			if (!pc) pc = createVoicePeer(from);
			if (!pc) return;
			try {
				await pc.setRemoteDescription({ type: 'offer', sdp: data.sdp });
				await flushVoiceCandidates(pc, from);
				const answer = await pc.createAnswer();
				await pc.setLocalDescription(answer);
				sendVoice({ type: 'voice_signal', to: from, data: { type: 'answer', sdp: pc.localDescription.sdp } });
			} catch (_) {}
		} else if (data.type === 'answer' && typeof data.sdp === 'string') {
			if (!pc) return;
			try {
				await pc.setRemoteDescription({ type: 'answer', sdp: data.sdp });
				await flushVoiceCandidates(pc, from);
			} catch (_) {}
		} else if (data.type === 'candidate' && data.candidate) {
			if (pc && pc.remoteDescription) {
				try {
					await pc.addIceCandidate(data.candidate);
				} catch (_) {}
			} else {
				const list = voice.pendingCandidates.get(from) || [];
				list.push(data.candidate);
				voice.pendingCandidates.set(from, list);
			}
		}
	}

	function handleVoiceMessage(data) {
		if (!isVoiceRoom()) return;
		if (data.type === 'voice_ready') {
			voice.connId = typeof data.connId === 'string' ? data.connId : '';
			voice.peers = Array.isArray(data.peers) ? data.peers : [];
			if (voice.joined && voice.localStream) sendVoice({ type: 'voice_join' });
			syncVoicePeers();
			renderVoiceRoom();
		} else if (data.type === 'voice_peers') {
			voice.peers = Array.isArray(data.peers) ? data.peers : [];
			syncVoicePeers();
			renderVoiceRoom();
		} else if (data.type === 'voice_signal') {
			handleVoiceSignal(typeof data.from === 'string' ? data.from : '', data.data);
		}
	}

	async function joinVoice() {
		if (!isVoiceRoom() || voice.joining || voice.joined) return;
		if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
			voice.error = 'Voice chat is not available in this browser.';
			renderVoiceRoom();
			return;
		}
		const roomKey = currentRoom.key;
		voice.joining = true;
		voice.error = '';
		ensureVoiceAudioContext();
		resumeVoiceAudioContext();
		renderVoiceRoom();
		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
				video: false
			});
			if (!isVoiceRoom() || currentRoom.key !== roomKey) {
				stream.getTracks().forEach(track => track.stop());
				return;
			}
			voice.localStream = stream;
			voice.joining = false;
			voice.joined = true;
			voice.muted = false;
			voice.deafened = false;
			stream.getAudioTracks().forEach(track => {
				track.enabled = true;
			});
			setupVoiceAnalyser('local', stream);
			if (isOpen()) sendVoice({ type: 'voice_join' });
			syncVoicePeers();
			renderVoiceRoom();
		} catch (error) {
			voice.joining = false;
			voice.error = error && (error.name === 'NotAllowedError' || error.name === 'SecurityError')
				? 'Microphone permission was blocked. Allow the microphone to join voice.'
				: 'Could not start your microphone. Check your audio device and try again.';
			renderVoiceRoom();
			showNote(voice.error, true);
		}
	}

	function leaveVoice() {
		sendVoice({ type: 'voice_leave' });
		teardownVoice();
		if (isVoiceRoom()) renderVoiceRoom();
	}

	function toggleVoiceMute() {
		if (!voice.joined) return;
		voice.muted = !voice.muted;
		if (voice.localStream) {
			voice.localStream.getAudioTracks().forEach(track => {
				track.enabled = !voice.muted;
			});
		}
		sendVoice({ type: 'voice_state', muted: voice.muted });
		const selfPeer = voice.peers.find(peer => peer && peer.connId === voice.connId);
		if (selfPeer) selfPeer.muted = voice.muted;
		renderVoiceRoom();
	}

	function toggleVoiceDeafen() {
		if (!voice.joined) return;
		voice.deafened = !voice.deafened;
		for (const audio of voice.audios.values()) audio.muted = voice.deafened;
		renderVoiceRoom();
	}

	function renderVoiceRoom() {
		if (!isVoiceRoom()) return;
		voice.nodes.clear();
		voice.accentRgb = resolveVoiceAccent();
		messageList.querySelectorAll('.chat-msg, .chat-dm-home, .chat-voice-panel').forEach(node => node.remove());
		emptyEl.hidden = true;
		emptyEl.textContent = '';
		const info = currentChannelInfo();
		const panel = el('div', 'chat-voice-panel');
		const head = el('div', 'chat-voice-head');
		const icon = el('div', 'chat-voice-icon');
		icon.append(voiceIcon(26));
		const headText = el('div', 'chat-voice-head-text');
		headText.append(el('h3', 'chat-voice-title', info.name || 'Voice channel'));
		const statusText = voice.joining
			? 'Starting your microphone…'
			: voice.joined
				? (voice.connId ? 'You are in this voice channel.' : 'Reconnecting to voice…')
				: voice.connId ? 'Join voice to talk with others.' : 'Connecting to voice…';
		headText.append(el('p', 'chat-voice-status', voice.error || statusText));
		head.append(icon, headText);
		panel.append(head);
		const controls = el('div', 'chat-voice-controls');
		const joinBtn = el('button', 'chat-voice-btn is-primary', voice.joined ? 'Leave voice' : voice.joining ? 'Connecting…' : 'Join voice');
		joinBtn.type = 'button';
		joinBtn.disabled = voice.joining;
		joinBtn.addEventListener('click', () => {
			if (voice.joined) leaveVoice();
			else joinVoice();
		});
		controls.append(joinBtn);
		const muteBtn = el('button', 'chat-voice-btn', voice.muted ? 'Unmute' : 'Mute');
		muteBtn.type = 'button';
		muteBtn.disabled = !voice.joined;
		muteBtn.addEventListener('click', toggleVoiceMute);
		const deafenBtn = el('button', 'chat-voice-btn', voice.deafened ? 'Undeafen' : 'Deafen');
		deafenBtn.type = 'button';
		deafenBtn.disabled = !voice.joined;
		deafenBtn.addEventListener('click', toggleVoiceDeafen);
		const visualWrap = el('label', 'chat-voice-visual');
		visualWrap.append(el('span', 'chat-voice-visual-label', 'Voice visual'));
		const visualSelect = el('select', 'chat-voice-visual-select');
		visualSelect.setAttribute('aria-label', 'Voice visual');
		for (const [value, label] of [['waveform', 'Waveform'], ['spectrogram', 'Spectrogram']]) {
			const option = el('option', '', label);
			option.value = value;
			visualSelect.append(option);
		}
		visualSelect.value = voice.visualStyle;
		visualSelect.addEventListener('change', () => {
			voice.visualStyle = visualSelect.value === 'spectrogram' ? 'spectrogram' : 'waveform';
			saveVoiceVisualStyle();
			renderVoiceRoom();
		});
		visualWrap.append(visualSelect);
		controls.append(muteBtn, deafenBtn, visualWrap);
		panel.append(controls);
		const people = Array.isArray(voice.peers) ? voice.peers : [];
		const peopleWrap = el('div', 'chat-voice-people');
		peopleWrap.append(el('h4', 'chat-voice-people-title', `In voice (${people.length})`));
		if (!people.length) {
			peopleWrap.append(el('p', 'chat-voice-empty', voice.joined ? 'Waiting for others to join.' : 'No one is in voice yet. Join to start talking.'));
		} else {
			const grid = el('div', 'chat-voice-grid');
			for (const peer of people) {
				const isSelf = peer && peer.connId === voice.connId;
				const card = el('div', 'chat-voice-person' + (isSelf ? ' is-self' : '') + (peer && peer.muted ? ' is-muted' : ''));
				card.append(avatarCircle(peer && peer.name ? peer.name : 'Anonymous', peer && peer.avatar ? peer.avatar : '', 'is-big'));
				const meta = el('div', 'chat-voice-person-meta');
				const nameRow = el('div', 'chat-voice-person-name');
				nameRow.append(el('span', 'chat-voice-person-label', (peer && peer.name ? peer.name : 'Anonymous') + (isSelf ? ' (you)' : '')));
				if (peer && (peer.role === 'moderator' || peer.role === 'owner')) {
					nameRow.append(el('span', 'chat-role-badge ' + (peer.role === 'moderator' ? 'is-mod' : 'is-owner'), peer.role === 'moderator' ? 'MOD' : 'OWNER'));
				}
				if (peer && peer.tierName) {
					const badge = el('span', 'chat-tier-badge', String(peer.tierName).slice(0, 24));
					const tierColor = normalizeColor(peer.tierColor);
					if (tierColor) badge.style.setProperty('--tier-color', tierColor);
					nameRow.append(badge);
				}
				meta.append(nameRow);
				const activityKey = isSelf ? 'local' : (peer && typeof peer.connId === 'string' ? peer.connId : '');
				const activity = buildVoiceActivity(card, activityKey);
				meta.append(activity.root);
				meta.append(el('span', 'chat-voice-person-state', peer && peer.muted ? 'Muted' : 'Connected'));
				card.append(meta);
				if (activityKey) voice.nodes.set(activityKey, activity.node);
				grid.append(card);
			}
			peopleWrap.append(grid);
		}
		panel.append(peopleWrap);
		panel.append(el('p', 'chat-voice-hint', 'Voice uses your microphone. Everyone in this voice channel can hear you.'));
		messageList.append(panel);
		ensureVoiceMeter();
	}

	function scheduleReconnect(run) {
		const wait = Math.min(15000, 1000 * 2 ** retryCount);
		retryCount += 1;
		clearTimeout(retryTimer);
		retryTimer = window.setTimeout(() => {
			if (run === roomRun) openSocket(run);
		}, wait);
	}

	async function openSocket(run) {
		if (run !== roomRun) return;
		clearTimeout(retryTimer);
		statusEl.hidden = false;
		setStatus('connecting', 'Connecting…');
		if (!loaded) {
			emptyEl.hidden = false;
			emptyEl.textContent = 'Loading messages…';
		}
		let url;
		try {
			if (me) {
				const result = await api('/ws-ticket', {
					method: 'POST',
					body: { room: currentRoom.key }
				});
				if (run !== roomRun) return;
				url = SOCKET_ORIGIN + '/ws?ticket=' + encodeURIComponent(result.ticket);
			} else {
				url = SOCKET_ORIGIN + '/ws?room=' + encodeURIComponent(currentRoom.key) + '&name=' + encodeURIComponent(displayGuestName());
			}
		} catch (error) {
			if (run !== roomRun) return;
			if (error.status === 401 && me) {
				clearSession();
				switchRoom(publicHomeRoom());
				return;
			}
			setStatus('offline', 'Offline');
			showNote(error.message || 'Chat is offline. Retrying…', true);
			if (!loaded) {
				emptyEl.hidden = false;
				emptyEl.textContent = 'Could not load messages yet.';
			}
			if (error.status !== 403) scheduleReconnect(run);
			return;
		}
		if (run !== roomRun) return;
		let ws;
		try {
			ws = new WebSocket(url);
		} catch (_) {
			setStatus('offline', 'Offline');
			showNote('Chat is offline. Retrying…', true);
			scheduleReconnect(run);
			return;
		}
		socket = ws;
		ws.addEventListener('open', () => {
			if (socket !== ws || run !== roomRun) return;
			retryCount = 0;
			setStatus('online', 'Connected');
			showNote(DEFAULT_NOTE);
			if (isVoiceRoom()) sendVoice({ type: 'voice_watch' });
		});
		ws.addEventListener('message', event => {
			if (socket === ws && run === roomRun) onServerMessage(event.data);
		});
		ws.addEventListener('close', () => {
			if (socket !== ws || run !== roomRun) return;
			socket = null;
			if (isVoiceRoom()) {
				resetVoicePeers();
				voice.connId = '';
				renderVoiceRoom();
			}
			setStatus('offline', 'Offline — reconnecting…');
			showNote('Chat is offline. Retrying…', true);
			if (!loaded) {
				emptyEl.hidden = false;
				emptyEl.textContent = 'Could not load messages yet. Retrying…';
			}
			scheduleReconnect(run);
		});
		ws.addEventListener('error', () => {
			try {
				ws.close();
			} catch (_) {}
		});
	}

	function reconnectSocket() {
		roomRun += 1;
		const run = roomRun;
		clearTimeout(retryTimer);
		retryCount = 0;
		if (socket) {
			const old = socket;
			socket = null;
			try {
				old.close();
			} catch (_) {}
		}
		openSocket(run);
	}

	function switchRoom(room) {
		closePanel();
		roomRun += 1;
		const run = roomRun;
		clearTimeout(retryTimer);
		retryCount = 0;
		if (socket) {
			const old = socket;
			socket = null;
			try {
				old.close();
			} catch (_) {}
		}
		teardownVoice();
		voice.connId = '';
		currentRoom = room;
		closeEmojiPicker();
		closeEmojiSuggest();
		clearPendingAttachment();
		attachBusy = false;
		if (room.kind === 'public') lastServerView = 'public';
		if (room.kind === 'server' && room.serverId && room.channelId) {
			lastChannels.set(room.serverId, room.channelId);
			lastServerView = room.serverId;
		}
		loaded = false;
		messages = [];
		ownIds.clear();
		pending.clear();
		replyTarget = null;
		clearReplyTarget();
		editingId = '';
		editDraft = '';
		messageList.querySelectorAll('.chat-msg, .chat-dm-home, .chat-voice-panel').forEach(node => node.remove());
		emptyEl.hidden = false;
		emptyEl.textContent = 'Loading messages…';
		showNote(DEFAULT_NOTE);
		if (room.kind === 'dms') {
			loaded = true;
			updateRoomHeader();
			renderSidebar();
			renderDmHome();
			messageList.scrollTop = 0;
			return;
		}
		if (room.voice) {
			loaded = true;
			emptyEl.hidden = true;
			emptyEl.textContent = '';
			updateRoomHeader();
			renderSidebar();
			renderVoiceRoom();
			messageList.scrollTop = 0;
			openSocket(run);
			return;
		}
		updateRoomHeader();
		renderSidebar();
		messageList.scrollTop = 0;
		openSocket(run);
	}

	form.addEventListener('submit', async event => {
		event.preventDefault();
		const text = messageInput.value.trim();
		const attachment = pendingAttachment;
		if ((!text && !attachment) || !isOpen() || !canPostHere() || attachBusy) return;
		if (attachment) {
			const info = currentChannelInfo();
			if (!info.media) {
				showNote('Image attachments are turned off' + (info.name ? ' in #' + info.name : '') + '.', true);
				return;
			}
			if (!me) {
				promptLoginFor('send images');
				return;
			}
		}
		const id = typeof crypto.randomUUID === 'function'
			? crypto.randomUUID()
			: 'm-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
		const activeReply = replyTarget ? { ...replyTarget } : null;
		const run = roomRun;
		const roomKey = currentRoom.key;
		let imageId = '';
		if (attachment) {
			attachBusy = true;
			updateSendState();
			showNote('Uploading image…');
			try {
				const upload = await uploadAttachment(attachment, roomKey);
				imageId = upload.id;
			} catch (error) {
				attachBusy = false;
				updateSendState();
				if (run === roomRun) showNote(error && error.message ? error.message : 'Could not upload that image.', true);
				return;
			}
			attachBusy = false;
			if (run !== roomRun) return;
			if (!isOpen()) {
				updateSendState();
				showNote('Chat is offline. Try again when it reconnects.', true);
				return;
			}
		}
		const payload = { type: 'message', id, text };
		if (imageId) payload.imageId = imageId;
		if (activeReply) payload.replyTo = activeReply.id;
		if (showExplicitWords) payload.explicit = true;
		if (!me) {
			payload.name = displayGuestName();
			payload.color = guestStyle.color;
			payload.font = guestStyle.font;
		}
		try {
			socket.send(JSON.stringify(payload));
		} catch (_) {
			attachBusy = false;
			updateSendState();
			showNote('Chat is offline. Try again when it reconnects.', true);
			return;
		}
		ownIds.add(id);
		if (ownIds.size > 500) ownIds.delete(ownIds.values().next().value);
		pending.set(id, { text, reply: activeReply });
		clearReplyTarget();
		messageInput.value = '';
		clearPendingAttachment();
		resizeInput();
		showNote(DEFAULT_NOTE);
		updateSendState();
		messageInput.focus();
	});

	messageInput.addEventListener('input', () => {
		resizeInput();
		updateSendState();
		updateEmojiSuggest();
	});

	messageInput.addEventListener('keyup', event => {
		if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End') updateEmojiSuggest();
	});
	messageInput.addEventListener('click', updateEmojiSuggest);

	messageInput.addEventListener('keydown', event => {
		if (suggestPop) {
			if (event.key === 'ArrowDown') {
				event.preventDefault();
				suggestIndex = (suggestIndex + 1) % suggestItems.length;
				renderEmojiSuggest();
				return;
			}
			if (event.key === 'ArrowUp') {
				event.preventDefault();
				suggestIndex = (suggestIndex - 1 + suggestItems.length) % suggestItems.length;
				renderEmojiSuggest();
				return;
			}
			if ((event.key === 'Enter' || event.key === 'Tab') && !event.isComposing) {
				event.preventDefault();
				insertEmojiSuggestion(suggestIndex);
				return;
			}
			if (event.key === 'Escape') {
				event.preventDefault();
				event.stopPropagation();
				closeEmojiSuggest();
				return;
			}
		}
		if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
			event.preventDefault();
			form.requestSubmit();
		}
	});

	replyCancel.addEventListener('click', () => {
		clearReplyTarget();
		if (!messageInput.disabled) messageInput.focus();
	});
	publicLink.addEventListener('click', () => {
		if (authMode && !me) closeAuth();
		if (currentRoom.kind !== 'public' || currentRoom.channelId !== publicHomeRoom().channelId || !panelView.hidden) {
			switchRoom(publicHomeRoom());
		}
	});
	dmHomeBtn.addEventListener('click', () => {
		if (!me) {
			openAuth('login');
			return;
		}
		if (currentRoom.kind === 'dms' && panelView.hidden) return;
		switchRoom(dmHomeRoom());
	});
	dmHomeBtn.addEventListener('mouseenter', () => positionServerTip(dmHomeBtn));
	dmHomeBtn.addEventListener('focus', () => positionServerTip(dmHomeBtn));
	publicLink.addEventListener('click', () => {
		if (authMode && !me) closeAuth();
		if (currentRoom.kind !== 'public' || currentRoom.channelId !== publicHomeRoom().channelId || !panelView.hidden) {
			switchRoom(publicHomeRoom());
		}
	});
	publicLink.addEventListener('mouseenter', () => positionServerTip(publicLink));
	publicLink.addEventListener('focus', () => positionServerTip(publicLink));
	publicAddBtn.addEventListener('click', () => {
		const server = lastServerView !== 'public' ? findServer(lastServerView) : null;
		if (server) {
			openServerChannelModal(server, null);
			return;
		}
		openChannelModal(null);
	});
	channelSettingsBtn.addEventListener('click', () => {
		if (currentRoom.kind === 'server') {
			const server = findServer(currentRoom.serverId);
			if (!server) return;
			const channel = serverChannelsOf(server).find(item => item.id === currentRoom.channelId) || null;
			if (channel) openServerChannelModal(server, channel);
			return;
		}
		if (currentRoom.kind !== 'public' || !isPublicModerator()) return;
		const channel = findPublicChannel(currentRoom.channelId);
		if (channel) openChannelModal(channel);
	});
	emojiBtn.addEventListener('click', () => {
		if (messageInput.disabled) return;
		closeEmojiSuggest();
		closeGifPicker();
		openEmojiPicker(emojiBtn, insertEmojiIntoMessage);
	});
	gifBtn.addEventListener('click', () => {
		if (gifBtn.disabled || messageInput.disabled) return;
		closeEmojiSuggest();
		openGifPicker(gifBtn);
	});
	attachBtn.addEventListener('click', () => {
		if (attachBtn.disabled) return;
		attachInput.click();
	});
	attachInput.addEventListener('change', () => {
		const file = attachInput.files && attachInput.files[0];
		attachInput.value = '';
		handleAttachmentFile(file);
	});
	composerArea.addEventListener('dragover', event => {
		if (event.dataTransfer && Array.from(event.dataTransfer.types || []).includes('Files')) event.preventDefault();
	});
	composerArea.addEventListener('drop', event => {
		const files = event.dataTransfer && event.dataTransfer.files;
		if (!files || !files.length) return;
		event.preventDefault();
		handleAttachmentFile(files[0]);
	});
	document.addEventListener('paste', handleImagePaste);
	dmSearchInput.addEventListener('input', () => {
		dmFilter = dmSearchInput.value;
		renderDmList();
	});
	dmSearchInput.addEventListener('keydown', event => {
		if (event.key === 'Enter') {
			event.preventDefault();
			openDmFromSearch();
		} else if (event.key === 'Escape') {
			dmSearchInput.value = '';
			dmFilter = '';
			renderDmList();
		}
	});
	newDmBtn.addEventListener('click', openNewDmPanel);
	newServerBtn.addEventListener('click', () => openServerPanel(null));
	inviteBtn.addEventListener('click', () => {
		if (currentRoom.kind === 'server') openInvitePanel(currentRoom.serverId);
	});
	serverSettingsBtn.addEventListener('click', () => {
		if (currentRoom.kind !== 'server') return;
		const server = findServer(currentRoom.serverId);
		if (server) openServerPanel(server);
	});
	// The winter overlay sits behind the chat shell but still listens for pointerdown on window.
	// Keep its hit area from swallowing clicks on chat controls, and close the emoji picker on outside presses.
	window.addEventListener('pointerdown', event => {
		const target = event.target instanceof Element ? event.target : null;
		if (!target) return;
		if (emojiPop && !target.closest('.chat-emoji-pop') && !target.closest('#chatEmojiBtn')) closeEmojiPicker();
		if (gifPop && !target.closest('.chat-gif-pop') && !target.closest('#chatGifBtn')) closeGifPicker();
		if (target.closest('#chatShell button, #chatShell textarea, #chatShell input, #chatShell select, #chatShell a, #chatModal button, #chatModal input, #chatModal a, .chat-emoji-pop button, .chat-emoji-pop input')) {
			event.stopImmediatePropagation();
		}
	}, true);
	panelBack.addEventListener('click', closePanel);
	modalClose.addEventListener('click', closeModal);
	modal.addEventListener('click', event => {
		if (event.target === modal) closeModal();
	});
	notifyPromptClose.addEventListener('click', hideNotifyPrompt);
	notifyPromptLater.addEventListener('click', hideNotifyPrompt);
	notifyPromptEnable.addEventListener('click', async () => {
		notifyPromptEnable.disabled = true;
		notifyPromptEnable.textContent = 'Enabling…';
		const enabled = await enableChatNotifications();
		notifyPromptEnable.disabled = false;
		notifyPromptEnable.textContent = 'Enable notifications';
		hideNotifyPrompt();
		if (!enabled) showNote('Notifications are not enabled. You can turn them on in Settings.', true);
	});
	document.addEventListener('keydown', event => {
		if (event.key !== 'Escape') return;
		if (suggestPop) closeEmojiSuggest();
		else if (gifPop) closeGifPicker();
		else if (emojiPop) closeEmojiPicker();
		else if (!modal.hidden) closeModal();
		else if (!panelView.hidden) closePanel();
		else if (authMode) closeAuth();
		else if (!notifyPrompt.hidden) hideNotifyPrompt();
	});

	async function boot() {
		if (token) {
			try {
				applyState(await api('/state'));
			} catch (error) {
				if (error.status === 401) {
					token = '';
					try {
						localStorage.removeItem(TOKEN_KEY);
					} catch (_) {}
				} else {
					showNote('Could not load your account. You can still chat as a guest in HummingChat.', true);
				}
			}
		}
		loadTwemoji();
		await refreshPublicChannels();
		renderSidebar();
		updateSendState();
		const initialRoomKey = new URLSearchParams(location.search).get('room') || '';
		const initialRoom = initialRoomKey ? roomForKey(initialRoomKey) : null;
		switchRoom(initialRoom || publicHomeRoom());
		if (initialRoomKey) {
			try {
				const url = new URL(location.href);
				url.searchParams.delete('room');
				history.replaceState(null, '', url.pathname + url.search + url.hash);
			} catch (_) {}
		}
		refreshPushRegistration();
		if ('serviceWorker' in navigator) {
			navigator.serviceWorker.addEventListener('message', event => {
				const data = event.data || {};
				if (data.type === 'humming-notify-state-request') {
					const port = event.ports && event.ports[0];
					if (port) port.postMessage({ roomKey: currentRoom.key, hidden: document.hidden, focused: document.hasFocus() });
					return;
				}
				if (data.type === 'humming-notify-open') openRoomKey(data.roomKey);
			});
		}
		openListsSocket();
		window.setTimeout(maybePromptNotifications, 1200);
		window.addEventListener('focus', () => {
			openListsSocket();
			refreshExplicitPreference();
			if (me) refreshState({ silent: true });
			refreshPublicChannels();
		});
		window.addEventListener('pageshow', () => {
			refreshExplicitPreference();
			openListsSocket();
		});
		window.addEventListener('storage', event => {
			if (event.key !== SETTINGS_KEY && event.key !== null) return;
			refreshExplicitPreference();
			if (notifyPanelSync) notifyPanelSync();
			if (chatNotificationsActive()) refreshPushRegistration();
			else void disablePushSubscription();
		});
		document.addEventListener('visibilitychange', () => {
			if (document.hidden) return;
			openListsSocket();
			refreshExplicitPreference();
			if (me) refreshState({ silent: true });
			refreshPublicChannels();
		});
	}

	resizeInput();
	updateSendState();
	boot();
})();
