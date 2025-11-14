(function () {
	'use strict';

	const canvas = document.getElementById('galaxyCanvas');
	const overlay = document.getElementById('overlay');
	const phrasesContainer = document.getElementById('phrases');
	const centerMessage = document.getElementById('centerMessage');
	const bgAudio = document.getElementById('bgAudio');

	let renderer;
	try {
		renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
	} catch (e) {
		return;
	}
	if (!renderer) {
		return;
	}

	const scene = new THREE.Scene();

	const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
	camera.position.set(0, 2.2, 16);

	const cameraGroup = new THREE.Group();
	cameraGroup.add(camera);
	scene.add(cameraGroup);

	// Rendimiento: bajar pixel ratio para ganar FPS
	renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.2));
	renderer.setClearColor(new THREE.Color('#00070d'), 1);
	resize();

	const glowColor = new THREE.Color('#40E0D0');
	const light = new THREE.PointLight(glowColor, 1.1, 120, 2);
	light.position.set(0, 0, 0);
	scene.add(light);

	const params = {
		particleCount: 65000, // Reducido de 110000 para mejor rendimiento
		radius: 18,
		branches: 5,
		spin: 1.25,
		randomness: 0.46,
		randomnessPower: 2.5,
		size: 0.038,
		coreColor: new THREE.Color('#8ff5ea'),
		edgeColor: new THREE.Color('#18a89d')
	};

	const galaxy = createGalaxy(params);
	scene.add(galaxy.points);

	const planet = createParticleSphere({ count: 15000, radius: 2.4, colorInside: '#9ff7ee', colorOutside: '#1ab7aa' }); // Reducido de 26000
	scene.add(planet);

	const ring = createRing({ count: 14000, inner: 4.2, outer: 7.2, thicknessY: 0.35, colorA: '#7ef2e6', colorB: '#23c9ba' }); // Reducido de 24000
	scene.add(ring);

	const backgroundStars = createBackgroundStars(8000, 800); // Reducido de 12000
	scene.add(backgroundStars);

// Letras en 3D como sprites (mezcladas con las estrellas)
const textGroup = createTextSprites();
scene.add(textGroup);

// Control de pausa de letras
let textsPaused = false;
const toggleTextBtn = document.getElementById('toggleTextBtn');
// Controles de música
const musicUI = {
	prev: document.getElementById('prevTrack'),
	next: document.getElementById('nextTrack'),
	playPause: document.getElementById('playPause'),
	select: document.getElementById('trackSelect'),
	volume: document.getElementById('volume')
};

// Playlist de música (puedes agregar/quitar URLs)
// Playlist de música de fondo (solo MP3 locales)
const playlist = [
	{ title: 'Te amo Liz', url: 'Musica/1.mp3' },
	{ title: 'te amo tanto', url: 'Musica/JESSE _ JOY, Luis Fonsi  Tanto (Video Oficial).mp3' },
	{ title: 'tienes la magia', url: 'Musica/Lil Silvio _ El Vega - Tienes La Magia.mp3' },
	{ title: 'Ni la distancia podra', url: 'Musica/3AM - Distancia (Video Oficial)  Love City.mp3' },
	{ title: 'Por mil años mas', url: 'Musica/AMARTE POR MIL AÑOS MAS.mp3' },
];

// Enlaces de música de YouTube Music
const musicLinks = [
	
];
let trackIndex = 0;

function initMusicLinks() {
	const musicLinksList = document.getElementById('musicLinksList');
	if (!musicLinksList) return;
	
	musicLinksList.innerHTML = '';
	
	musicLinks.forEach((link, index) => {
		const linkElement = document.createElement('button');
		linkElement.style.cssText = 'background:rgba(0,0,0,0.3);color:#eafffb;border:1px solid rgba(64,224,208,0.6);border-radius:6px;padding:6px 8px;cursor:pointer;font-size:12px;text-align:left;transition:all 0.2s ease;';
		linkElement.textContent = link.title;
		linkElement.title = `Abrir ${link.title} en YouTube Music`;
		
		// Efecto hover
		linkElement.addEventListener('mouseenter', () => {
			linkElement.style.background = 'rgba(64,224,208,0.2)';
			linkElement.style.borderColor = 'rgba(64,224,208,0.8)';
		});
		
		linkElement.addEventListener('mouseleave', () => {
			linkElement.style.background = 'rgba(0,0,0,0.3)';
			linkElement.style.borderColor = 'rgba(64,224,208,0.6)';
		});
		
		// Al hacer clic, abrir YouTube Music
		linkElement.addEventListener('click', () => {
			// Mostrar mensaje temporal
			const message = document.createElement('div');
			message.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(0,20,26,0.9);color:#eafffb;padding:20px;border-radius:12px;border:1px solid rgba(64,224,208,0.6);z-index:1000;font-weight:bold;text-align:center;backdrop-filter:blur(6px);';
			message.textContent = `🎵 Abriendo ${link.title}...`;
			document.body.appendChild(message);
			
			// Abrir YouTube Music en nueva pestaña
			window.open(link.url, '_blank');
			
			// Remover mensaje después de 2 segundos
			setTimeout(() => {
				if (message.parentNode) {
					message.parentNode.removeChild(message);
				}
			}, 2000);
		});
		
		musicLinksList.appendChild(linkElement);
	});
}

function initMusicControls() {
	if (!bgAudio || !musicUI.select) return;
	// Rellenar selector
	musicUI.select.innerHTML = '';
	playlist.forEach((t, i) => {
		const opt = document.createElement('option');
		opt.value = String(i);
		opt.textContent = t.title;
		musicUI.select.appendChild(opt);
	});
	musicUI.select.value = String(trackIndex);
	loadTrack(trackIndex);
	// Eventos
	musicUI.playPause?.addEventListener('click', async () => {
		tryStartAudio();
		if (bgAudio.paused) { await bgAudio.play(); musicUI.playPause.textContent = '⏸️'; }
		else { bgAudio.pause(); musicUI.playPause.textContent = '▶️'; }
	});
	musicUI.prev?.addEventListener('click', () => { changeTrack(-1); });
	musicUI.next?.addEventListener('click', () => { changeTrack(1); });
	musicUI.select?.addEventListener('change', () => { trackIndex = Number(musicUI.select.value)||0; loadTrack(trackIndex, true); });
	musicUI.volume?.addEventListener('input', () => { bgAudio.volume = Number(musicUI.volume.value)||0.35; });
	bgAudio.addEventListener('ended', () => { changeTrack(1, true); });
	// Sincronizar icono con estado real del audio
	bgAudio.addEventListener('play', () => { if (musicUI.playPause) musicUI.playPause.textContent = '⏸️'; });
	bgAudio.addEventListener('pause', () => { if (musicUI.playPause) musicUI.playPause.textContent = '▶️'; });
}

function loadTrack(index, autoplay) {
	const item = playlist[(index % playlist.length + playlist.length) % playlist.length];
	trackIndex = (index % playlist.length + playlist.length) % playlist.length;
	if (musicUI.select) musicUI.select.value = String(trackIndex);
	
	// Para archivos MP3 locales (solo música de fondo)
	bgAudio.src = item.url;
	bgAudio.load();
	if (autoplay) { tryStartAudio(); bgAudio.play().catch(()=>{}); musicUI.playPause && (musicUI.playPause.textContent = '⏸️'); }
	else { musicUI.playPause && (musicUI.playPause.textContent = '▶️'); }
}

function changeTrack(direction, autoplay) {
	loadTrack(trackIndex + direction, autoplay);
}
if (toggleTextBtn) {
	toggleTextBtn.addEventListener('click', () => {
		textsPaused = !textsPaused;
		toggleTextBtn.textContent = textsPaused ? 'Reanudar letras' : 'Pausar letras';
	});
}

	// Zoom y puntero
	let distance = 16;
	let targetDistance = distance;
	const minDistance = 5;
	const maxDistance = 42;

	const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
	window.addEventListener('pointermove', (e) => {
		const halfW = window.innerWidth / 2;
		const halfH = window.innerHeight / 2;
		pointer.targetX = (e.clientX - halfW) / halfW;
		pointer.targetY = (e.clientY - halfH) / halfH;
	});

	// Drag para controlar rotación/parallax
	let isDragging = false;
	let lastX = 0, lastY = 0;
	let velX = 0, velY = 0; // velocidad para distorsión frases
	canvas.addEventListener('pointerdown', (e) => {
		isDragging = true;
		canvas.classList.add('dragging');
		lastX = e.clientX; lastY = e.clientY;
		// Iniciar audio tras gesto del usuario
		tryStartAudio();
	});
	window.addEventListener('pointerup', () => { isDragging = false; canvas.classList.remove('dragging'); });
	window.addEventListener('pointerleave', () => { isDragging = false; canvas.classList.remove('dragging'); });
	window.addEventListener('pointermove', (e) => {
		if (!isDragging) return;
		const dx = e.clientX - lastX;
		const dy = e.clientY - lastY;
		lastX = e.clientX; lastY = e.clientY;
		// aplicar al grupo de cámara para sensación de arrastre
		cameraGroup.rotation.y += dx * 0.0025;
		cameraGroup.rotation.x += dy * 0.0018;
		// acumular velocidad para distorsión
		velX = dx; velY = dy;
	});

	// Zoom con rueda
	window.addEventListener('wheel', (e) => {
		e.preventDefault();
		const zoomDelta = Math.sign(e.deltaY) * 0.9;
		targetDistance += zoomDelta * Math.max(1, targetDistance * 0.08);
		targetDistance = Math.min(maxDistance, Math.max(minDistance, targetDistance));
		tryStartAudio();
	}, { passive: false });

	// Pinch zoom básico
	let lastPinchDist = 0;
	window.addEventListener('touchstart', tryStartAudio, { passive: true });
	window.addEventListener('touchmove', (e) => {
		if (e.touches && e.touches.length === 2) {
			const dx = e.touches[0].clientX - e.touches[1].clientX;
			const dy = e.touches[0].clientY - e.touches[1].clientY;
			const dist = Math.hypot(dx, dy);
			if (lastPinchDist) {
				const delta = (lastPinchDist - dist) / 120;
				targetDistance += delta * Math.max(1, targetDistance * 0.08);
				targetDistance = Math.min(maxDistance, Math.max(minDistance, targetDistance));
			}
			lastPinchDist = dist;
		}
	}, { passive: false });
	window.addEventListener('touchend', () => { lastPinchDist = 0; }, { passive: true });

	window.addEventListener('resize', () => { resize(); layoutPhrases(true); });

// Inicializar controles de música tras la primera interacción (para permitir autoplay al usuario)
initMusicControls();
initMusicLinks();

	// Frases extendidas
	const phrases = [
		"Te amo", "Te quiero", "Te amo mi enojona", "Eres mi universo", "Eres mi estrella",
		"Contigo todo", "Siempre tú", "Mi cielo", "Mi vida", "Mi amor",
		"Gracias por existir", "Tu sonrisa me guía", "Eres luz", "Te pienso", "Te necesito",
		"Tú y yo", "Para siempre", "Mi galaxia", "Mi corazón es tuyo", "Te adoro",
		"Me encantas", "Eres única", "Eres especial", "Aquí estoy", "Vuelve pronto",
		"Nunca te olvido", "Eres mi paz", "Te llevo en mí", "Eres mi hogar", "Mi razón",
		"Te abrazo en la distancia", "Cada día más", "Eres mi sueño", "Contigo aprendo", "Eres mi suerte",
		"Quédate siempre", "Me importas", "Te extraño mucho", "Eres mi sol", "Mi constelación",
		"Te quiero cerca", "Te pienso diario", "Mi corazón late por ti", "Tu risa me salva",
		"Eres hermosa", "Te admiro", "Te respeto", "Mi mejor historia", "Te necesito aquí"
	];
	createPhrases();
	layoutPhrases();

	let lastTime = performance.now();
	let frameCount = 0;
	function animate() {
		const now = performance.now();
		const dt = Math.min(0.05, (now - lastTime) / 1000);
		lastTime = now;
		frameCount++;

		// Parallax suave cuando no se arrastra
		pointer.x += (pointer.targetX - pointer.x) * 0.05;
		pointer.y += (pointer.targetY - pointer.y) * 0.05;
		if (!isDragging) {
			cameraGroup.rotation.y += (pointer.x * 0.25 - cameraGroup.rotation.y) * 0.02;
			cameraGroup.rotation.x += (-pointer.y * 0.15 - cameraGroup.rotation.x) * 0.02;
		}

		// Suavizado de zoom
		distance += (targetDistance - distance) * 0.12; // un poco más rápido
		camera.position.z = distance + pointer.y * 0.5;

		// Rotaciones
		galaxy.points.rotation.y += 0.02 * dt;
		galaxy.points.rotation.x += 0.005 * dt;
		planet.rotation.y += 0.15 * dt;
		ring.rotation.z += 0.05 * dt;

		// Animación de letras (órbitas y leve parpadeo) - optimizada
		if (textGroup && !textsPaused && frameCount % 2 === 0) { // Solo cada 2 frames para mejor rendimiento
			for (let i = 0; i < textGroup.children.length; i++) {
				const sprite = textGroup.children[i];
				const d = sprite.userData;
				if (!d) continue;
				d.theta += d.speed * dt * 60; // normalizar a fps
				sprite.position.x = d.radius * Math.sin(d.phi) * Math.cos(d.theta);
				sprite.position.y = d.radius * Math.cos(d.phi) * 0.85;
				sprite.position.z = d.radius * Math.sin(d.phi) * Math.sin(d.theta);
				const pulse = 0.8 + 0.2 * Math.sin((d.seed + performance.now() * 0.0015));
				sprite.material.opacity = 0.75 * pulse;
			}
		}

		// Ajuste de tamaño de partículas según zoom
		const zoomFactor = Math.max(0.6, Math.min(2.2, 10 / distance));
		galaxy.points.material.size = params.size * zoomFactor;
		planet.material.size = 0.045 * zoomFactor;
		ring.material.size = 0.03 * zoomFactor;

		// Distorsión de frases por velocidad de arrastre
		applyPhraseDistortion();
		// Decaimiento de velocidad
		velX *= 0.9; velY *= 0.9;

		// Overlay visible al acercar
		if (overlay) {
			const shouldZoom = distance < 8.5;
			if (shouldZoom) { overlay.classList.add('zoomed'); revealPhrases(true); }
			else { overlay.classList.remove('zoomed'); revealPhrases(false); }
		}

		renderer.render(scene, camera);
		requestAnimationFrame(animate);
	}
	requestAnimationFrame(animate);

	function createGalaxy(p) {
		const geometry = new THREE.BufferGeometry();
		const positions = new Float32Array(p.particleCount * 3);
		const colors = new Float32Array(p.particleCount * 3);
		const colorInside = p.coreColor; const colorOutside = p.edgeColor;
		for (let i = 0; i < p.particleCount; i++) {
			const i3 = i * 3; const radius = Math.pow(Math.random(), 0.85) * p.radius;
			const branchAngle = ((i % p.branches) / p.branches) * Math.PI * 2; const spinAngle = radius * p.spin;
			const randomX = Math.pow(Math.random(), p.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * p.randomness * radius;
			const randomY = Math.pow(Math.random(), p.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * p.randomness * 0.45 * radius;
			const randomZ = Math.pow(Math.random(), p.randomnessPower) * (Math.random() < 0.5 ? 1 : -1) * p.randomness * radius;
			positions[i3 + 0] = Math.cos(branchAngle + spinAngle) * radius + randomX;
			positions[i3 + 1] = randomY * 0.5;
			positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * radius + randomZ;
			const mixFactor = radius / p.radius; const color = colorInside.clone().lerp(colorOutside, mixFactor);
			colors[i3 + 0] = color.r; colors[i3 + 1] = color.g; colors[i3 + 2] = color.b;
		}
		geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
		const material = new THREE.PointsMaterial({ size: p.size, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xffffff });
		const points = new THREE.Points(geometry, material); points.frustumCulled = false; return { points };
	}

	function createParticleSphere(o) {
		const geometry = new THREE.BufferGeometry(); const positions = new Float32Array(o.count * 3); const colors = new Float32Array(o.count * 3);
		const cIn = new THREE.Color(o.colorInside); const cOut = new THREE.Color(o.colorOutside);
		for (let i = 0; i < o.count; i++) { const i3 = i * 3; const u = Math.random(); const v = Math.random(); const theta = 2 * Math.PI * u; const phi = Math.acos(2 * v - 1);
			const r = o.radius * (0.94 + Math.random() * 0.12); const x = r * Math.sin(phi) * Math.cos(theta); const y = r * Math.cos(phi) * 0.98; const z = r * Math.sin(phi) * Math.sin(theta);
			positions[i3 + 0] = x; positions[i3 + 1] = y; positions[i3 + 2] = z; const mix = Math.random() * 0.9; const c = cIn.clone().lerp(cOut, mix);
			colors[i3 + 0] = c.r; colors[i3 + 1] = c.g; colors[i3 + 2] = c.b; }
		geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
		const material = new THREE.PointsMaterial({ size: 0.045, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
		const sphere = new THREE.Points(geometry, material); sphere.frustumCulled = false; return sphere;
	}

	function createRing(o) {
		const geometry = new THREE.BufferGeometry(); const positions = new Float32Array(o.count * 3); const colors = new Float32Array(o.count * 3); const cA = new THREE.Color(o.colorA); const cB = new THREE.Color(o.colorB);
		for (let i = 0; i < o.count; i++) { const i3 = i * 3; const t = Math.random(); const r = o.inner + (o.outer - o.inner) * Math.pow(t, 0.9); const a = Math.random() * Math.PI * 2; positions[i3 + 0] = Math.cos(a) * r; positions[i3 + 1] = (Math.random() - 0.5) * o.thicknessY; positions[i3 + 2] = Math.sin(a) * r; const mix = Math.random(); const c = cA.clone().lerp(cB, mix); colors[i3 + 0] = c.r; colors[i3 + 1] = c.g; colors[i3 + 2] = c.b; }
		geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
		const material = new THREE.PointsMaterial({ size: 0.03, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }); const ringPoints = new THREE.Points(geometry, material); ringPoints.rotation.x = -Math.PI * 0.15; return ringPoints;
	}

	function createBackgroundStars(count, spread) {
		const geometry = new THREE.BufferGeometry(); const positions = new Float32Array(count * 3); const colors = new Float32Array(count * 3); const color = new THREE.Color('#71f1e6');
		for (let i = 0; i < count; i++) { const i3 = i * 3; positions[i3 + 0] = (Math.random() - 0.5) * spread; positions[i3 + 1] = (Math.random() - 0.5) * spread * 0.7; positions[i3 + 2] = (Math.random() - 0.5) * spread; const twinkle = 0.65 + Math.random() * 0.35; colors[i3 + 0] = color.r * twinkle; colors[i3 + 1] = color.g * twinkle; colors[i3 + 2] = color.b * twinkle; }
		geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
		const material = new THREE.PointsMaterial({ size: 0.018, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }); const stars = new THREE.Points(geometry, material); stars.position.z = -80; return stars;
	}

	// Crea sprites de texto usando canvas para mezclarlos con las estrellas
	function createTextSprites() {
		const group = new THREE.Group();
		// Usamos el arreglo de frases existente como fuente de palabras
		const words = [
			"Te amo","Te quiero","Eres mi universo","Mi cielo","Mi vida","Mi amor","Eres luz","Te necesito",
			"Para siempre","Mi galaxia","Te adoro","Eres única","Mi razón","Mi suerte","Mi sol","Mi constelación",
			"Mi estrella","Siempre juntos","Eres mi paz","Mi hogar","Mi destino","Mi corazón","Mi sonrisa","Mi luna",
			"Mi universo","Mi compañera","Mi inspiración","Mi ternura","Mi alegría","Mi fortuna","Mi ilusión","Mi refugio",
			"Mi esperanza","Mi tesoro","Mi tiempo","Mi canción","Mi latido","Mi orgullo","Mi magia","Mi deseo",
			"Mi sueño","Mi aventura","Mi verdad","Mi calma","Mi locura","Mi motivo","Mi milagro","Mi encanto",
			"Belleza","Ternura","Dulzura","Pasión","Sueños","Magia","Luz","Libertad","Alegría","Fortuna",
			"Amor eterno","Para toda la vida","Nunca te olvido","Estoy contigo","Quédate siempre","Gracias por existir",
			"Tu risa","Tu mirada","Tu voz","Tu luz","Tu esencia","Tu abrazo","Tu calor","Tu paz","Tu magia",
			"Mi flor","Mi sol turquesa","Mi galaxia turquesa","Mi océano","Mi paraíso","Mi constelación turquesa",
			"Mi vida entera","Mi mitad","Mi todo","Mi destino contigo","Mi historia favorita","Mi lugar seguro",
			"Te pienso","Te extraño","Te admiro","Te respeto","Te necesito aquí","Contigo todo","Siempre tú",
			"Eres especial","Eres única","Eres hermosa","Eres luz en mi noche","Eres mi suerte","Eres mi razón",
			"Te extraño más de lo que las palabras pueden expresar.",
			"Siempre te amaré, sin importar la distancia.",
			"Eres todo para mí, mi razón de ser.",
			"Me haces falta en cada latido de mi corazón.",
			"Me duele no saber qué somos, pero sigo queriéndote.",
			"Contigo aprendí lo que es el verdadero amor.",
			"Eres el sueño que nunca quiero dejar de soñar.",
			"No hay un día en que no piense en ti.",
			"Eres mi refugio, mi paz, mi todo.",
			"Te amo más allá del tiempo y el espacio.",
			"Siempre estaré aquí, esperándote.",
			"Cada momento sin ti es un vacío en mi alma.",
			"Mi corazón late solo por ti.",
			"Gracias por existir y hacerme feliz.",
			"Te necesito como el aire que respiro.",
			"El amor que siento por ti no tiene límites.",
			"Eres mi alegría en días grises.",
			"Sin ti, nada tiene sentido.",
			"Te regalo mi corazón para que lo cuides siempre.",
			"Nuestro amor es mi mayor tesoro.",
			"Quiero construir un futuro contigo, paso a paso.",
			"Eres mi todo, desde el amanecer hasta el anochecer.",
			"El tiempo se detiene cuando estoy contigo.",
			"Eres mi luz en la oscuridad.",
			"Siempre serás mi persona favorita.",
			"No importa lo que pase, te amaré incondicionalmente.",
			"Tu amor llena el vacío que había en mí.",
			"Cada segundo lejos de ti es un castigo.",
			"Eres lo más bello que me ha pasado.",
			"Mi amor por ti crece cada día más.",
			"Me haces querer ser mejor persona.",
			"Eres el latido que mantiene vivo mi corazón.",
			"No necesito nada más que tu amor.",
			"Aunque no estemos juntos, sigues en mi corazón.",
			"Te amo con cada fibra de mi ser.",
			"El amor no tiene explicación, solo sabemos que es contigo.",
			"Eres mi inspiración para seguir adelante.",
			"Te extraño incluso antes de despedirme.",
			"Siempre guardaré nuestros recuerdos con amor.",
			"Quiero ser tu hogar y tu lugar seguro.",
			"No importa la distancia, siempre te sentiré cerca.",
			"Eres mi razón para sonreír cada día.",
			"Serás por siempre el dueño de mi corazón.",
			"El perdón existe cuando el amor es verdadero.",
			"Quisiera tenerte aquí, solo para abrazarte.",
			"Siempre te esperaré, porque vales la pena.",
			"Eres mi destino, lo supe desde el primer momento.",
			"Sin ti, la vida es un camino vacío.",
			"Gracias por enseñarme a amar de verdad.",
			"Mi amor por ti es infinito e inmortal.",
			"No puedo imaginar un mundo sin tu sonrisa.",
			"Eres mi sol en los días nublados.",
			"Siempre te cuidaré, como el tesoro que eres.",
			"No hay distancia que apague lo que siento.",
			"Te amo más que a mi propia vida.",
			"Eres mi paz cuando todo está en caos.",
			"En tus ojos encuentro mi hogar.",
			"La espera por ti vale cada segundo.",
			"Quisiera nunca dejar de amarte.",
			"Nuestro amor es la fuerza que me mueve.",
			"Me haces falta incluso cuando estamos juntos.",
			"Te amo como nunca pensé que podría amar.",
			"La vida es mejor porque estás en ella.",
			"Eres mi pasado, presente y futuro.",
			"Gracias por ser mi luz en la oscuridad.",
			"Quiero escribir nuestra historia juntos, para siempre.",
			"Eres el latido que da vida a mi alma.",
			"Contigo descubrí el significado de felicidad.",
			"Te amo con todo lo que soy.",
			"No importa cuántos obstáculos, te amaré siempre.",
			"Extraño tus abrazos y tus palabras.",
			"Contigo todo es posible.",
			"Eres mi alegría y mi dulce locura.",
			"Mi corazón es tuyo, sin condiciones.",
			"Te espero en cada sueño.",
			"Eres mi paz, mi calma después de la tormenta.",
			"Nunca dejaré de amarte, por más difícil que sea.",
			"Tu amor es el mejor regalo que he recibido.",
			"Me haces sentir vivo como nunca antes.",
			"Te amo en silencio y en grito.",
			"Eres mi mayor bendición.",
			"Quisiera detener el tiempo cuando estoy contigo.",
			"Siempre serás mi pensamiento favorito.",
			"Te extraño con cada respiro.",
			"Mi corazón te pertenece para siempre.",
			"No eres solo amor, eres mi familia.",
			"Te amo sin importar el mañana.",
			"Gracias por ser mi compañero de vida.",
			"Eres mi inspiración, mi fuerza y mi verdad.",
			"Contigo aprendí a amar sin miedo.",
			"Tu amor es mi refugio en los días difíciles.",
			"Me haces falta en lo más profundo.",
			"Siempre te llevaré en mi alma.",
			"Te amo más que las estrellas mismas.",
			"Eres mi todo, mi todo azul y turquesa.",
			"La vida sin ti no sería vida.",
			"Te espero siempre, sin importar el tiempo.",
			"Eres el amor que jamás esperé.",
			"Gracias por enseñarme a amar sin condiciones.",
			"Mi corazón es feliz porque te tiene a ti."
		];
		const colors = ['#9ff7ee','#8ff5ea','#71f1e6','#23c9ba','#18a89d','#8ff5ea','#7ef2e6','#9ff7ee'];
		const count = Math.min(200, words.length * 4); // Reducido de 300 para mejor rendimiento
		for (let i = 0; i < count; i++) {
			const text = words[i % words.length];
			const color = colors[i % colors.length];
			const texture = makeTextTexture(text, color);
			const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0.85 });
			const sprite = new THREE.Sprite(material);
			// Escala proporcional al aspecto del canvas de texto para que no se corte
			const aspect = texture.image.width / texture.image.height;
			const baseHeight = 0.9 + Math.random() * 0.8; // altura en unidades del mundo
			sprite.scale.set(baseHeight * aspect, baseHeight, 1);
			const phi = Math.acos(2 * Math.random() - 1);
			const theta = Math.random() * Math.PI * 2;
			const radius = 10 + Math.random() * 26; // dentro del espacio de estrellas
			sprite.userData = { phi, theta, radius, speed: 0.002 + Math.random() * 0.004, seed: Math.random() * Math.PI * 2 };
			group.add(sprite);
		}
		return group;
	}

function makeTextTexture(text, shadowColor) {
    // Medir texto para ajustar el ancho y evitar recortes
    const temp = document.createElement('canvas');
    const tctx = temp.getContext('2d');
    const baseFontPx = 64; // tamaño base legible
    tctx.font = 'bold ' + baseFontPx + 'px Arial';
    const pad = 48; // padding lateral para brillos
    const textWidth = Math.ceil(tctx.measureText(text).width);
    const width = Math.min(4096, textWidth + pad * 2); // limitar por seguridad
    const height = 128; // altura fija acorde al font

    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    ctx.font = 'bold ' + baseFontPx + 'px Arial';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = shadowColor; ctx.shadowBlur = 28;
    ctx.fillText(text, width / 2, height / 2);
    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;
    texture.needsUpdate = true;
    return texture;
}

	function resize() {
		const width = window.innerWidth; const height = window.innerHeight;
		renderer.setSize(width, height, false);
		camera.aspect = width / height; camera.updateProjectionMatrix();
	}

	function createPhrases() {
		if (!phrasesContainer) return; phrasesContainer.innerHTML = '';
		const total = 120; for (let i = 0; i < total; i++) { const el = document.createElement('div'); el.className = 'phrase'; el.textContent = phrases[i % phrases.length]; phrasesContainer.appendChild(el); }
	}

	function layoutPhrases() {
		if (!phrasesContainer) return; const nodes = Array.from(phrasesContainer.querySelectorAll('.phrase'));
		const used = []; const minGapPx = Math.max(18, Math.min(40, Math.floor(window.innerWidth * 0.024))); const avoidCenter = { x: 50, y: 50, r: 18 };
		nodes.forEach((el) => { let attempts = 0; let left, top, ok = false; const size = 15 + Math.random() * 22 * (window.innerWidth < 600 ? 0.95 : 1);
			while (!ok && attempts < 160) { left = 5 + Math.random() * 90; top = 6 + Math.random() * 88; const farFromAll = used.every((p) => Math.hypot(p.x - left, p.y - top) > (minGapPx / Math.min(window.innerWidth, window.innerHeight)) * 100); const farFromCenter = Math.hypot(avoidCenter.x - left, avoidCenter.y - top) > avoidCenter.r; ok = farFromAll && farFromCenter; attempts++; }
			used.push({ x: left, y: top }); const rot = (Math.random() - 0.5) * 6; el.style.left = left + '%'; el.style.top = top + '%'; el.style.transform = 'translate(-50%, -50%) rotate(' + rot + 'deg)'; el.style.fontSize = size + 'px'; });
	}

	function applyPhraseDistortion() {
		if (!phrasesContainer) return; const nodes = phrasesContainer.querySelectorAll('.phrase');
		const skewX = Math.max(-15, Math.min(15, velX * 0.1));
		const skewY = Math.max(-10, Math.min(10, velY * 0.08));
		const scale = Math.max(0.9, Math.min(1.15, 1 + (Math.abs(velX) + Math.abs(velY)) * 0.002));
		nodes.forEach((el) => { el.style.filter = 'saturate(' + (1 + Math.min(0.5, Math.abs(velX) * 0.01)) + ') contrast(1.05)'; el.style.transform += ' skew(' + skewX + 'deg,' + skewY + 'deg) scale(' + scale + ')'; });
	}

	function revealPhrases(visible) {
		if (!phrasesContainer) return; const nodes = phrasesContainer.querySelectorAll('.phrase');
		nodes.forEach((el, idx) => { if (visible) { setTimeout(() => el.classList.add('visible'), (idx % 16) * 35); } else { el.classList.remove('visible'); } });
	}

	function tryStartAudio() {
	if (!bgAudio) return; if (!bgAudio.dataset.started) {
		bgAudio.loop = false; bgAudio.volume = 0.35; const play = bgAudio.play();
			if (play && typeof play.catch === 'function') { play.catch(() => {}); }
			bgAudio.dataset.started = '1';
		}
	}
})();
