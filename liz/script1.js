// Espera que todo o conteúdo da página (HTML) esteja carregado
document.addEventListener('DOMContentLoaded', () => {

    // --- 1. Encontra os elementos principais ---
    const telaEntrada = document.getElementById('tela-entrada');
    const conteudoPrincipal = document.getElementById('conteudo-principal');
    const musicaFundo = document.getElementById('musica-fundo');

    // --- 2. Elementos do Player de Música ---
    const playPauseBtn = document.getElementById('play-pause-btn');
    const playPauseIcon = document.getElementById('play-pause-icon'); 
    const progressBar = document.getElementById('progress-bar');
    
    // --- NOVO: Elemento do Volume ---
    const volumeSlider = document.getElementById('volume-slider');

    // --- 3. Elementos da Galeria ---
    const botaoAbrirGaleria = document.getElementById('botao-abrir-galeria');
    const galeriaContainer = document.getElementById('galeria-container');
    const galeriaImagem = document.getElementById('galeria-imagem');
    const galeriaLegenda = document.querySelector('#galeria-container .legenda');
    const setaPrevBtn = document.getElementById('seta-prev');
    const setaNextBtn = document.getElementById('seta-next');


    // --- 4. Evento de clique na tela de entrada ---
    telaEntrada.addEventListener('click', iniciarSurpresa);

    function iniciarSurpresa() {
        console.log("Surpresa iniciada!");
        
        // --- ATUALIZADO: Define o volume inicial ---
        // Lê o valor padrão que definimos no HTML (value="0.7")
        musicaFundo.volume = volumeSlider.value; 
        
        // Toca a música e define como loop
        musicaFundo.play();
        musicaFundo.loop = true;
        
        playPauseIcon.src = 'pause.png'; 
        telaEntrada.style.opacity = '0';
        setTimeout(() => { telaEntrada.style.display = 'none'; }, 500); 
        conteudoPrincipal.classList.add('visivel');
        calcularTempoDeNamoro();
        criarCoracoes();
    }

    // --- 5. Funções do Player de Música ---
    
    function togglePlayPause() {
        if (musicaFundo.paused) {
            musicaFundo.play();
            playPauseIcon.src = 'pause.png';
        } else {
            musicaFundo.pause();
            playPauseIcon.src = 'play.png';
        }
    }

    function atualizarProgresso() {
        if (musicaFundo.duration) {
            const percentual = (musicaFundo.currentTime / musicaFundo.duration) * 100;
            progressBar.style.width = `${percentual}%`;
        }
    }

    // --- NOVA FUNÇÃO: Mudar o Volume ---
    function mudarVolume() {
        // Atualiza o volume da música com o valor do slider
        musicaFundo.volume = volumeSlider.value;
    }

    // --- 6. Adiciona os "Ouvintes" de Eventos ---
    playPauseBtn.addEventListener('click', togglePlayPause);
    musicaFundo.addEventListener('timeupdate', atualizarProgresso);
    
    // --- NOVO OUVINTE: Para o slider de volume ---
    // 'input' dispara continuamente enquanto arrastas
    volumeSlider.addEventListener('input', mudarVolume);
    
    // Ouvintes da Galeria (sem alterações)
    botaoAbrirGaleria.addEventListener('click', iniciarGaleria);
    setaPrevBtn.addEventListener('click', () => {
        slideAnterior(); 
        resetTimer();    
    });
    setaNextBtn.addEventListener('click', () => {
        proximoSlide();  
        resetTimer();    
    });

    
    // --- 7. Funções da Galeria de Fotos ---
    
    // Edita as tuas fotos e legendas aqui
    const fotosGaleria = [
        { 
            img: "Fredd.jpg", 
            legenda: "Adoro quando estamos nos divertindo com nosso bagunceiro cabeçudo favorito (seu sorriso é sempre tão lindo" 
        },
        { 
            img: "Festa das Cores.jpg", 
            legenda: "Um dia que não podemos esquecer, nos divertimos e rimos muitos e nos sujamos tambem kkkkk" 
        },
        { 
            img: "Hotdog.jpg", 
            legenda: "Eu amo comer em qualquer lugar com você, tudo se torna mais espcial e saboroso ao seu lado <3" 
        }
    ];

    let slideAtualIndex = 0;
    let galeriaIniciada = false;
    let galeriaTimer; 

    function iniciarGaleria() {
        if (galeriaIniciada) return; 
        galeriaIniciada = true;
        galeriaContainer.style.display = 'block';
        botaoAbrirGaleria.style.display = 'none';
        mostrarSlide();
        galeriaTimer = setInterval(proximoSlide, 4000); 
    }
    
    function mostrarSlide() {
        const slide = fotosGaleria[slideAtualIndex];
        galeriaImagem.src = slide.img;
        galeriaLegenda.innerText = slide.legenda;
    }
    
    function proximoSlide() {
        slideAtualIndex++;
        if (slideAtualIndex >= fotosGaleria.length) {
            slideAtualIndex = 0;
        }
        mostrarSlide();
    }

    function slideAnterior() {
        slideAtualIndex--;
        if (slideAtualIndex < 0) {
            slideAtualIndex = fotosGaleria.length - 1;
        }
        mostrarSlide();
    }

function resetTimer() {
        clearInterval(galeriaTimer);
        galeriaTimer = setInterval(proximoSlide, 4000);
    }


    // --- 8. Funções da página (Contador de tempo e Corações) ---
    
    function calcularTempoDeNamoro() {
        // ... (código exatamente igual ao anterior) ...
        const dataInicio = new Date('2025-01-26T00:00:00'); 
        const agora = new Date(); 
        let mesesTotal = (agora.getFullYear() - dataInicio.getFullYear()) * 12;
        mesesTotal -= dataInicio.getMonth();
        mesesTotal += agora.getMonth();
        if (agora.getDate() < dataInicio.getDate()) { mesesTotal--; }
        const anos = Math.floor(mesesTotal / 12);
        const meses = mesesTotal % 12;
        const strAnos = anos > 0 ? `${anos} ${anos > 1 ? 'años' : 'año'}` : '';
        const strMeses = meses > 0 ? `${meses} ${meses > 1 ? 'meses' : 'mês'}` : '';
        const conector = anos > 0 && meses > 0 ? ' e ' : ''; 
        const elementoContador = document.getElementById('contador-tempo');
        if (anos === 0 && meses === 0) {
            elementoContador.innerText = "Estamos comenzando nuestra historia.!";
        } else {
            const textoCompleto = `${strAnos}${conector}${strMeses}`.trim();
            elementoContador.innerText = `${textoCompleto} de mucho amor`;
        }
    }

    function criarCoracoes() {
        // ... (código exatamente igual ao anterior) ...
        const container = document.querySelector('.coracoes-container');
        if (!container) return; 
        const totalCoracoes = 30; 
        for (let i = 0; i < totalCoracoes; i++) {
            const coracao = document.createElement('div');
            coracao.classList.add('coracao');
            coracao.innerText = '❤️'; 
            coracao.style.left = `${Math.random() * 100}vw`; 
            coracao.style.animationDuration = `${(Math.random() * 7) + 8}s`; 
            coracao.style.animationDelay = `${Math.random() * 10}s`;
            coracao.style.fontSize = `${(Math.random() * 15) + 10}px`;
            container.appendChild(coracao);
        }
    }


}); // Fim do DOMContentLoaded
