// Offline support: every file of the game is stored on the device the first
// time it is opened, and served from there afterwards. A fresh copy is fetched
// in the background when there is a connection, so a change shows up the
// second time the game is opened.
//
// When a file is added to the game, add it to FILES.

var CACHE = 'bouncer';

var FILES = [
	'./',
	'index.html',
	'scripts/Box2dWeb-2.1.a.3.min.js',
	'scripts/game.js',
	'fonts/Della-Respira.woff',
	'fonts/WebSymbols-Regular.otf',
	'images/1.png',
	'images/2.png',
	'images/3.png',
	'images/3.1_30x30.png',
	'images/emotion.png',
	'images/star_result_small.png',
	'images/icons/Icon.png',
	'images/icons/favicon.svg',
	'images/icons/iPhoneIcon.png',
	'audio/menu_music.mp3',
	'audio/menu_music.ogg',
	'audio/star.mp3',
	'audio/star.ogg'
];

self.addEventListener('install', function(event) {
	event.waitUntil(
		caches.open(CACHE).then(function(cache) {
			return cache.addAll(FILES);
		}).then(function() {
			return self.skipWaiting();
		})
	);
});

self.addEventListener('activate', function(event) {
	event.waitUntil(self.clients.claim());
});

// Safari asks for audio in pieces ("Range" requests) and does not play it
// unless it gets exactly the piece it asked for.
function partialResponse(response, rangeHeader) {
	return response.arrayBuffer().then(function(buffer) {
		var size = buffer.byteLength;
		var match = /bytes=(\d*)-(\d*)/.exec(rangeHeader) || ['', '0', ''];
		var start, end;
		if (match[1] === '') {
			// The last N bytes
			start = Math.max(0, size - Number(match[2]));
			end = size - 1;
		} else {
			start = Number(match[1]);
			end = match[2] === '' ? size - 1 : Math.min(Number(match[2]), size - 1);
		}
		if (start > end || start >= size) {
			return new Response(null, {
				status: 416,
				headers: { 'Content-Range': 'bytes */' + size }
			});
		}
		return new Response(buffer.slice(start, end + 1), {
			status: 206,
			statusText: 'Partial Content',
			headers: {
				'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream',
				'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
				'Content-Length': String(end - start + 1),
				'Accept-Ranges': 'bytes'
			}
		});
	});
}

function refresh(cache, url) {
	return fetch(url, { cache: 'no-cache' }).then(function(response) {
		if (response && response.status == 200)
			return cache.put(url, response.clone()).then(function() { return response; });
		return response;
	});
}

self.addEventListener('fetch', function(event) {
	var request = event.request;
	var url = new URL(request.url);
	if (request.method != 'GET' || url.origin != self.location.origin)
		return;

	// The stored copy does not depend on "?..." or "#..."
	var key = url.origin + url.pathname;
	var range = request.headers.get('range');

	event.respondWith(
		caches.open(CACHE).then(function(cache) {
			return cache.match(key).then(function(stored) {
				if (!stored)
					return refresh(cache, key).then(function(response) {
						return range && response.status == 200 ? partialResponse(response, range) : response;
					});

				// Answer at once with the stored copy, and renew it for the next time
				event.waitUntil(refresh(cache, key).catch(function() {}));
				return range ? partialResponse(stored, range) : stored;
			});
		})
	);
});
