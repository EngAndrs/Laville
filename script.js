/**
 * ================================================================
 * LAVille Lavanderia Blue – script.js
 * ----------------------------------------------------------------
 * Funcionalidades implementadas:
 *  1. UTILITÁRIO – observeElements (Intersection Observer genérico)
 *  2. HEADER     – sombra ao rolar + highlight do link ativo
 *  3. MENU MOBILE – hambúrguer: abrir/fechar + fechar ao clicar fora
 *  4. CARROSSEL  – depoimentos com autoplay, drag, swipe e dots
 *  5. FAQ        – acordeão acessível (ARIA) com teclado
 *  6. FORMULÁRIO – máscara de telefone, validação e feedback
 *  7. ANIMAÇÕES  – fade-in por scroll via IntersectionObserver
 *  8. BACK TO TOP – botão de voltar ao topo com transição suave
 *  9. ANO DO RODAPÉ – insere o ano atual dinamicamente
 * 10. KEYFRAME DINÂMICO – animação "spin" injetada no <head>
 * 11. SMOOTH SCROLL – rolagem suave para links âncora (#secao)
 * ================================================================
 */


/* ================================================================
   1. UTILITÁRIO – observeElements
   ----------------------------------------------------------------
   Função reutilizável que usa a API IntersectionObserver para
   adicionar uma classe CSS a elementos quando eles entram no viewport.
   Usada para animar cards, steps e outros elementos ao rolar.
   ================================================================ */

/**
 * Observa um conjunto de elementos e adiciona uma classe quando
 * cada um deles entra na área visível da tela (viewport).
 *
 * @param {string} selector  - Seletor CSS dos elementos a observar
 * @param {string} className - Classe CSS a adicionar quando visível
 * @param {object} options   - Configurações do IntersectionObserver
 */
function observeElements(selector, className, options = {}) {

  // Mescla as opções padrão com as opções fornecidas pelo chamador
  const defaults = {
    threshold: 0.15,               // Dispara quando 15% do elemento está visível
    rootMargin: '0px 0px -40px 0px' // Reduz 40px na borda inferior da viewport (antecipa a saída)
  };
  const opts = Object.assign(defaults, options); // Object.assign: mescla dois objetos

  // Seleciona todos os elementos que correspondem ao seletor CSS
  const elements = document.querySelectorAll(selector);

  // Se nenhum elemento for encontrado, encerra a função sem erros
  if (!elements.length) return;

  // Cria o IntersectionObserver: uma API nativa do browser que observa
  // quando elementos entram ou saem do viewport sem usar eventos de scroll
  const observer = new IntersectionObserver((entries) => {
    // "entries" é um array de objetos IntersectionObserverEntry
    entries.forEach(entry => {
      // entry.isIntersecting: true quando o elemento está visível no viewport
      if (entry.isIntersecting) {
        // Adiciona a(s) classe(s) CSS ao elemento (ex: "visible", "fade-in visible")
        // classList.add() não aceita uma única string com espaço, então
        // dividimos em tokens individuais e passamos cada um separadamente
        className.split(' ').forEach(cls => entry.target.classList.add(cls));
        // Nota: não chamamos observer.unobserve() aqui intencionalmente,
        // pois alguns elementos precisam re-animar ao voltar ao viewport
      }
    });
  }, opts);

  // Registra cada elemento para ser observado pelo IntersectionObserver
  elements.forEach(el => observer.observe(el));
}


/* ================================================================
   2. HEADER – Sombra ao rolar + Highlight do link ativo
   ----------------------------------------------------------------
   IIFE (Immediately Invoked Function Expression): função que se
   auto-executa ao carregar o script. Usada para encapsular as
   variáveis e evitar poluir o escopo global do JavaScript.
   ================================================================ */
(function initHeader() {

  // Busca o elemento header pelo id; retorna null se não existir
  const header = document.getElementById('header');

  // Guarda de segurança: encerra se o header não for encontrado no DOM
  if (!header) return;

  // Adiciona listener de scroll na janela
  // { passive: true } melhora a performance: indica ao browser que
  // não chamaremos preventDefault() neste handler
  window.addEventListener('scroll', () => {

    // ── Sombra ao rolar ──────────────────────────────────────────
    // window.scrollY: quantos pixels o usuário rolou verticalmente
    if (window.scrollY > 24) {
      header.classList.add('scrolled');    // Adiciona sombra (CSS: .header.scrolled)
    } else {
      header.classList.remove('scrolled'); // Remove sombra quando volta ao topo
    }

    // Atualiza o link ativo na navegação e a visibilidade do botão de topo
    updateActiveLink();  // Função definida abaixo
    toggleBackToTop();   // Função definida na seção 8

  }, { passive: true });


  /* ── Função: Atualiza o link de navegação ativo ────────────────
     Compara a posição de scroll atual com o offsetTop de cada seção
     e marca o link correspondente com a classe .active             */
  function updateActiveLink() {

    // Seleciona todas as seções com id (as âncoras do menu)
    const sections = document.querySelectorAll('section[id], main > section');

    // Seleciona todos os links do menu de navegação
    const links = document.querySelectorAll('.nav-link');

    // Variável que armazenará o id da seção atualmente visível
    let current = '';

    sections.forEach(section => {
      // offsetTop: distância do topo do elemento até o topo do documento
      // Subtrai 100px para antecipar a marcação (header fixo + margem)
      const top = section.offsetTop - 100;

      // Se o usuário rolou além do topo desta seção, ela é a "atual"
      // (O laço continua, então ao final "current" terá a última seção visível)
      if (window.scrollY >= top) {
        current = section.getAttribute('id') || '';
      }
    });

    // Remove .active de todos os links e adiciona apenas ao link atual
    links.forEach(link => {
      link.classList.remove('active'); // Remove de todos

      // Compara o href do link com "#id-da-secao-atual"
      if (link.getAttribute('href') === `#${current}`) {
        link.classList.add('active'); // Marca o link ativo
      }
    });
  }

// Fecha o IIFE do header – a função se auto-executa imediatamente
})();


/* ================================================================
   3. MENU MOBILE (Hambúrguer)
   ----------------------------------------------------------------
   Controla o painel de navegação em dispositivos móveis.
   Comportamentos:
     - Clicar no hambúrguer: abre/fecha o menu
     - Clicar em um link: fecha o menu
     - Clicar fora do menu: fecha o menu
     - Quando aberto: bloqueia o scroll do body
   ================================================================ */
(function initMobileMenu() {

  // Referências aos elementos do DOM
  const hamburger = document.getElementById('hamburger'); // Botão hambúrguer
  const nav = document.getElementById('nav');             // Container do menu

  // Guarda de segurança: encerra se algum elemento não for encontrado
  if (!hamburger || !nav) return;


  /* ── Evento: Clique no botão hambúrguer ─────────────────────── */
  hamburger.addEventListener('click', () => {

    // classList.toggle('open'): adiciona se não tem, remove se tem
    // Retorna true se a classe foi adicionada (menu aberto)
    const isOpen = nav.classList.toggle('open');

    // Sincroniza as classes visuais do hambúrguer (anima as 3 linhas em X)
    hamburger.classList.toggle('open', isOpen);

    // Atualiza o atributo ARIA para leitores de tela
    // aria-expanded informa se o menu controlado está aberto ou fechado
    hamburger.setAttribute('aria-expanded', isOpen);

    // Bloqueia o scroll da página quando o menu está aberto
    // (evita rolagem acidental no fundo enquanto o menu está visível)
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });


  /* ── Evento: Fechar menu ao clicar em um link ───────────────── */
  // Itera sobre cada link de navegação dentro do menu
  nav.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      nav.classList.remove('open');                       // Fecha o menu
      hamburger.classList.remove('open');                 // Volta o hambúrguer ao estado normal
      hamburger.setAttribute('aria-expanded', 'false');  // Atualiza ARIA
      document.body.style.overflow = '';                 // Libera o scroll
    });
  });


  /* ── Evento: Fechar menu ao clicar fora dele ────────────────── */
  document.addEventListener('click', (e) => {
    // e.target: o elemento exato que foi clicado
    // nav.contains(e.target): true se o clique foi dentro do menu
    // hamburger.contains(e.target): true se o clique foi no hambúrguer
    if (!nav.contains(e.target) && !hamburger.contains(e.target)) {
      // Clique foi fora do menu e do hambúrguer: fecha o menu
      nav.classList.remove('open');
      hamburger.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  });

})();


/* ================================================================
   4. CARROSSEL DE DEPOIMENTOS
   ----------------------------------------------------------------
   Funcionalidades:
     - Navegação por botões (anterior/próximo)
     - Dots de navegação direta (gerados dinamicamente)
     - Autoplay: avança automaticamente a cada 5 segundos
     - Pausa ao passar o mouse (mouseenter/mouseleave)
     - Drag com mouse (mousedown + mousemove + mouseup)
     - Swipe em touch (touchstart + touchend)
     - Suporte a teclado (Enter e Espaço nos botões)
     - Acessibilidade: aria-live, aria-selected, aria-label
   ================================================================ */
(function initCarousel() {

  // ── Referências aos elementos do carrossel ──────────────────────
  const carousel      = document.getElementById('carousel');       // Trilha deslizante
  const prevBtn       = document.getElementById('carousel-prev'); // Botão anterior
  const nextBtn       = document.getElementById('carousel-next'); // Botão próximo
  const dotsContainer = document.getElementById('carousel-dots'); // Container dos dots

  // Guarda de segurança: encerra se qualquer elemento não existir
  if (!carousel || !prevBtn || !nextBtn || !dotsContainer) return;

  // Seleciona todos os cards de depoimento dentro do carrossel
  const cards = carousel.querySelectorAll('.dep-card');

  // Total de cards (slides)
  const total = cards.length;

  // ── Variáveis de estado ─────────────────────────────────────────
  let current    = 0;     // Índice do slide atualmente visível (começa em 0)
  let autoInterval;       // Referência ao intervalo do autoplay (para pausar/resetar)
  let isDragging = false; // Flag: true enquanto o usuário está arrastando com o mouse
  let startX     = 0;     // Posição X do mouse/touch no início do drag/swipe
  let dragDelta  = 0;     // Diferença entre posição inicial e atual do drag


  /* ── Gera os dots de navegação dinamicamente ───────────────────
     Um dot é criado para cada card, com atributos ARIA corretos   */
  cards.forEach((_, i) => {
    const dot = document.createElement('button'); // Cria um botão HTML
    // Classe base + classe "active" apenas no primeiro dot
    dot.className = 'dot' + (i === 0 ? ' active' : '');
    dot.setAttribute('role', 'tab');                              // Role ARIA de aba
    dot.setAttribute('aria-label', `Depoimento ${i + 1}`);       // Label descritivo
    dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false'); // Selecionado ou não
    // Ao clicar no dot, vai para o slide correspondente
    dot.addEventListener('click', () => goTo(i));
    dotsContainer.appendChild(dot); // Insere o dot no container
  });


  /* ── Função: calcula a largura de um card + gap ─────────────────
     Necessário para calcular o deslocamento exato do translateX   */
  function getCardWidth() {
    if (!cards[0]) return 0;
    const style = window.getComputedStyle(cards[0]); // Estilos calculados do 1º card
    // offsetWidth: largura do card; marginRight: gap entre cards (fallback 24px)
    return cards[0].offsetWidth + parseInt(style.marginRight || 24);
  }


  /* ── Função principal: navega para um slide específico ─────────
     @param {number} index - Índice do slide de destino           */
  function goTo(index) {

    // ── Clamp circular: garante que o índice fique entre 0 e total-1 ──
    if (index < 0)      index = total - 1; // Antes do primeiro: vai para o último
    if (index >= total) index = 0;         // Depois do último: volta ao primeiro
    current = index;                        // Atualiza o estado atual

    // ── Move a trilha do carrossel ──────────────────────────────────
    // Offset negativo: multiplica o índice pela largura de um card
    // Exemplo: índice 2 → translateX(-2 * cardWidth) → mostra o 3º card
    const offset = -(getCardWidth() * current);
    carousel.style.transform = `translateX(${offset}px)`;


    // ── Atualiza os dots de navegação ──────────────────────────────
    dotsContainer.querySelectorAll('.dot').forEach((dot, i) => {
      // Ativa o dot correspondente ao slide atual; desativa os demais
      dot.classList.toggle('active', i === current);
      // Atualiza aria-selected para acessibilidade
      dot.setAttribute('aria-selected', i === current ? 'true' : 'false');
    });

    // ── Atualiza aria-label do carrossel para leitores de tela ─────
    // Anuncia "Depoimento X de Y" ao mudar de slide
    carousel.setAttribute('aria-label', `Depoimento ${current + 1} de ${total}`);
  }


  /* ── Funções de atalho para próximo e anterior ────────────────── */
  function next() { goTo(current + 1); } // Avança um slide
  function prev() { goTo(current - 1); } // Recua um slide


  /* ── Botões de controle: anterior e próximo ─────────────────── */
  // resetAuto() é chamado ao clicar para reiniciar o timer do autoplay
  prevBtn.addEventListener('click', () => { resetAuto(); prev(); });
  nextBtn.addEventListener('click', () => { resetAuto(); next(); });


  /* ── Autoplay: avança automaticamente a cada 5 segundos ───────── */
  function startAuto() {
    // setInterval: executa a função next() a cada 5000ms (5 segundos)
    autoInterval = setInterval(next, 5000);
  }

  function resetAuto() {
    clearInterval(autoInterval); // Para o timer atual
    startAuto();                 // Reinicia um novo timer do zero
  }


  /* ── Suporte a teclado nos botões de controle ─────────────────── */
  // Garante que Enter e Espaço funcionem como clique (alguns browsers não fazem isso automaticamente)
  prevBtn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault(); // Evita scroll da página ao pressionar Espaço
      prev();
    }
  });

  nextBtn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      next();
    }
  });


  /* ── Drag com mouse (desktop) ──────────────────────────────────── */

  // Início do drag: registra posição e desativa a transição CSS
  carousel.addEventListener('mousedown', e => {
    isDragging = true;
    startX = e.clientX;               // Posição X do mouse no início
    carousel.style.transition = 'none'; // Desativa transição para movimento em tempo real
  });

  // Durante o drag: calcula o quanto o mouse se moveu
  document.addEventListener('mousemove', e => {
    if (!isDragging) return; // Ignora se não estiver em modo drag
    dragDelta = e.clientX - startX; // Positivo = arrastou para direita; Negativo = esquerda
  });

  // Fim do drag: decide se muda de slide ou volta ao atual (snap)
  document.addEventListener('mouseup', () => {
    if (!isDragging) return;
    isDragging = false;
    carousel.style.transition = ''; // Reativa a transição CSS

    if (dragDelta < -50) {
      next(); // Arrastou mais de 50px para a esquerda: próximo slide
    } else if (dragDelta > 50) {
      prev(); // Arrastou mais de 50px para a direita: slide anterior
    } else {
      goTo(current); // Drag insuficiente: snap de volta ao slide atual
    }

    dragDelta = 0; // Reseta o delta para o próximo drag
  });


  /* ── Swipe em touch (mobile/tablet) ─────────────────────────── */

  // Início do toque: registra a posição X inicial do dedo
  // { passive: true }: melhora performance no scroll de páginas mobile
  carousel.addEventListener('touchstart', e => {
    startX = e.touches[0].clientX; // Posição X do primeiro dedo
  }, { passive: true });

  // Fim do toque: calcula a diferença e decide a ação
  carousel.addEventListener('touchend', e => {
    // changedTouches[0]: o dedo que foi levantado
    const delta = e.changedTouches[0].clientX - startX;

    if (delta < -50) {
      next(); // Deslizou para a esquerda: próximo slide
    } else if (delta > 50) {
      prev(); // Deslizou para a direita: slide anterior
    }
    // Se delta < 50px: movimento pequeno demais, ignora (sem snap necessário)
  }, { passive: true });


  /* ── Pausa o autoplay ao passar o mouse ─────────────────────── */
  // Usa o parentElement do carousel (carousel-wrap) para área maior de detecção
  carousel.parentElement.addEventListener('mouseenter', () => {
    clearInterval(autoInterval); // Para o autoplay enquanto o mouse está sobre o carrossel
  });

  carousel.parentElement.addEventListener('mouseleave', startAuto); // Retoma ao sair


  /* ── Inicialização ──────────────────────────────────────────── */
  startAuto(); // Inicia o autoplay
  goTo(0);     // Posiciona no primeiro slide e configura o estado inicial

})();


/* ================================================================
   5. FAQ – ACORDEÃO ACESSÍVEL
   ----------------------------------------------------------------
   Comportamentos:
     - Clicar em uma pergunta: abre a resposta (e fecha as demais)
     - Clicar novamente: fecha a resposta aberta
     - Enter ou Espaço no teclado: mesmo comportamento do clique
     - Atributos ARIA: aria-expanded e hidden são atualizados
   ================================================================ */
(function initFaq() {

  // Seleciona todos os itens do FAQ
  const faqItems = document.querySelectorAll('.faq-item');

  // Itera sobre cada item do FAQ para adicionar comportamento
  faqItems.forEach(item => {

    // Busca o botão da pergunta e o container da resposta dentro do item
    const btn    = item.querySelector('.faq-q');  // <button class="faq-q">
    const answer = item.querySelector('.faq-a');  // <div class="faq-a">

    // Guarda de segurança: pula este item se botão ou resposta não forem encontrados
    if (!btn || !answer) return;


    /* ── Evento: Clique no botão da pergunta ──────────────────── */
    btn.addEventListener('click', () => {

      // Verifica o estado atual: aria-expanded é uma string "true" ou "false"
      const isOpen = btn.getAttribute('aria-expanded') === 'true';


      // ── Fecha todos os outros itens do FAQ (acordeão exclusivo) ──
      // Garante que só uma resposta fique aberta por vez
      faqItems.forEach(other => {
        const otherBtn = other.querySelector('.faq-q');
        const otherAns = other.querySelector('.faq-a');

        // Pula o item atual (só fecha os OUTROS)
        if (otherBtn && otherAns && otherBtn !== btn) {
          otherBtn.setAttribute('aria-expanded', 'false'); // Marca como fechado
          otherAns.hidden = true;                          // Oculta com atributo HTML hidden
        }
      });


      // ── Alterna o estado do item clicado ────────────────────────
      // Se estava aberto, fecha; se estava fechado, abre
      btn.setAttribute('aria-expanded', (!isOpen).toString()); // "true" → "false" ou vice-versa
      answer.hidden = isOpen; // Se isOpen=true (estava aberto), hidden=true (fecha); e vice-versa
    });


    /* ── Suporte a teclado: Enter e Espaço ───────────────────── */
    btn.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault(); // Evita comportamento padrão (ex: scroll com Espaço)
        btn.click();         // Simula um clique para reutilizar a lógica acima
      }
    });

  });

})();


/* ================================================================
   6. FORMULÁRIO DE CONTATO – Validação + Máscara + Feedback
   ----------------------------------------------------------------
   Funcionalidades:
     - Máscara automática no campo de telefone: (00) 00000-0000
     - Validação dos campos obrigatórios (required)
     - Validação do formato de e-mail via regex
     - Feedback visual: borda vermelha em campos inválidos
     - Foco automático no primeiro campo inválido
     - Estado de carregamento no botão ao enviar
     - Mensagem de sucesso após envio (simulado)
   ================================================================ */
(function initForm() {

  // Referências ao formulário e à mensagem de sucesso
  const form       = document.getElementById('contato-form');
  const successMsg = document.getElementById('form-success');

  // Guarda de segurança: encerra se o formulário não existir na página
  if (!form) return;


  /* ── Máscara de Telefone ─────────────────────────────────────── */
  const telInput = form.querySelector('#telefone');

  if (telInput) {
    // Executa a formatação a cada caractere digitado no campo de telefone
    telInput.addEventListener('input', () => {

      // Remove tudo que não for dígito (0-9) e limita a 11 dígitos
      // \D = qualquer caractere que não seja dígito
      let v = telInput.value.replace(/\D/g, '').slice(0, 11);

      // Aplica a máscara progressivamente conforme o número de dígitos:
      if (v.length > 6) {
        // 7+ dígitos: formato completo (00) 00000-0000
        v = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
      } else if (v.length > 2) {
        // 3–6 dígitos: formato parcial (00) 000...
        v = `(${v.slice(0,2)}) ${v.slice(2)}`;
      } else if (v.length > 0) {
        // 1–2 dígitos: apenas o parêntese aberto (00
        v = `(${v}`;
      }

      // Atualiza o valor do campo com a máscara aplicada
      telInput.value = v;
    });
  }


  /* ── Evento: Submit do Formulário ────────────────────────────── */
  form.addEventListener('submit', (e) => {

    // Previne o comportamento padrão do form (que causaria reload da página)
    e.preventDefault();


    // ── Validação dos campos obrigatórios ──────────────────────────
    // Seleciona todos os campos com atributo "required"
    const required = form.querySelectorAll('[required]');
    let valid = true; // Flag: false se qualquer campo for inválido

    required.forEach(field => {
      field.style.borderColor = ''; // Limpa qualquer borda vermelha anterior

      if (!field.value.trim()) {
        // Campo vazio: aplica borda vermelha e marca como inválido
        field.style.borderColor = '#e53935'; // Vermelho Material Design
        valid = false;
      }
    });


    // ── Validação de formato do e-mail ──────────────────────────────
    const emailInput = form.querySelector('#email');

    if (emailInput && emailInput.value) {
      // Regex para validar e-mail: qualquer_coisa @ qualquer_coisa . qualquer_coisa
      // ^ = início; $ = fim; [^\s@] = qualquer char exceto espaço e @
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(emailInput.value)) {
        // E-mail com formato inválido: borda vermelha
        emailInput.style.borderColor = '#e53935';
        valid = false;
      }
    }


    // ── Se houver campos inválidos: foca o primeiro e interrompe ────
    if (!valid) {
      // Busca o primeiro campo com borda vermelha
      const firstInvalid = form.querySelector('[style*="e53935"]');
      if (firstInvalid) firstInvalid.focus(); // Move o foco para ele (acessibilidade)
      return; // Interrompe o submit sem enviar nada
    }


    // ── Todos os campos válidos: simula envio ──────────────────────

    // Referência ao botão de submit
    const submitBtn = form.querySelector('[type="submit"]');

    // Desabilita o botão para evitar duplo envio
    submitBtn.disabled = true;

    // Muda o conteúdo do botão para estado de "carregando"
    // Usa um SVG de spinner com animação "spin" definida dinamicamente no JS
    submitBtn.innerHTML = `
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
           stroke-width="2" aria-hidden="true" style="animation:spin .8s linear infinite">
        <circle cx="12" cy="12" r="10" stroke-dasharray="32" stroke-dashoffset="10"/>
      </svg>
      Enviando...
    `;

    // Simula um delay de rede de 1.4 segundos antes de confirmar o "envio"
    // Em produção, substitua este setTimeout por uma chamada fetch() ao seu backend
    setTimeout(() => {

      form.reset(); // Limpa todos os campos do formulário

      // Restaura o botão ao estado original
      submitBtn.disabled = false;
      submitBtn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2" aria-hidden="true">
          <line x1="22" y1="2" x2="11" y2="13"/>
          <polygon points="22 2 15 22 11 13 2 9 22 2"/>
        </svg>
        Enviar Solicitação
      `;

      // Exibe a mensagem de sucesso verde abaixo do botão
      if (successMsg) {
        successMsg.hidden = false; // Remove o atributo hidden (torna visível)

        // Oculta a mensagem automaticamente após 5 segundos
        setTimeout(() => {
          successMsg.hidden = true;
        }, 5000); // 5000ms = 5 segundos
      }

    }, 1400); // Delay simulado de 1.4 segundos
  });

})();


/* ================================================================
   7. ANIMAÇÕES DE ENTRADA POR SCROLL (Intersection Observer)
   ----------------------------------------------------------------
   Usa a função utilitária observeElements para animar elementos
   quando eles entram no viewport ao rolar a página.
   ================================================================ */
(function initScrollAnimations() {

  // ── Fade-in geral (cards, itens de lista, blocos de info) ───────
  // A string do seletor seleciona múltiplos tipos de elementos de uma vez
  observeElements(
    '.service-card, .dep-card, .ci-block, .plano-card, .diff-list li, .faq-item',
    'fade-in visible', // Adiciona AMBAS as classes: fade-in (define o CSS) + visible (ativa)
    { threshold: 0.1 } // Dispara quando 10% do elemento está visível
  );

  // ── Animação dos passos "Como Funciona" ─────────────────────────
  // Cada .step começa com opacity:0 no CSS e recebe .visible ao entrar no viewport
  observeElements(
    '.step',
    'visible',          // Apenas .visible (o CSS da etapa já define o estado inicial)
    { threshold: 0.2 }  // Dispara com 20% do elemento visível (um pouco mais tarde)
  );

  // ── Adiciona a classe .fade-in (estado inicial invisível) ────────
  // Isso precisa acontecer ANTES do observer disparar, para evitar
  // um flash do elemento visível antes de ser animado
  const fadeTargets = document.querySelectorAll(
    '.service-card, .dep-card, .ci-block, .plano-card, .diff-list li, .faq-item'
  );
  fadeTargets.forEach(el => el.classList.add('fade-in'));
  // Nota: o observer adicionará 'fade-in visible' quando o elemento entrar no viewport.
  // Como 'fade-in' já existe, o classList.add não duplica a classe.

})();


/* ================================================================
   8. BOTÃO VOLTAR AO TOPO
   ----------------------------------------------------------------
   O botão aparece com transição suave após 400px de scroll.
   A função toggleBackToTop() é chamada pelo handler de scroll
   do header (seção 2), centralizando o controle de scroll.
   ================================================================ */

/* ── Função: Controla a visibilidade do botão ─────────────────── */
function toggleBackToTop() {
  const btn = document.getElementById('back-to-top');

  // Guarda de segurança: encerra se o botão não existir
  if (!btn) return;

  if (window.scrollY > 400) {
    // Usuário rolou mais de 400px: exibe o botão

    btn.hidden = false; // Remove hidden para tornar o elemento renderizável

    // Pequeno delay de 10ms antes de adicionar .visible:
    // Necessário para o browser processar a remoção do "hidden" antes de
    // iniciar a transição CSS (caso contrário a transição não ocorre)
    setTimeout(() => btn.classList.add('visible'), 10);

  } else {
    // Usuário está próximo do topo: oculta o botão

    btn.classList.remove('visible'); // Remove a classe: inicia transição de saída (opacity → 0)

    // Aguarda o fim da transição CSS (300ms = var(--transition)) antes de
    // adicionar hidden novamente (evita que o botão seja "pulado" pelo teclado)
    setTimeout(() => {
      if (!btn.classList.contains('visible')) btn.hidden = true;
    }, 300);
  }
}

/* ── IIFE: Adiciona evento de clique no botão ─────────────────── */
(function initBackToTop() {
  const btn = document.getElementById('back-to-top');
  if (!btn) return;

  btn.addEventListener('click', () => {
    // Rola a página suavemente de volta ao topo
    // behavior: 'smooth' usa a animação CSS scroll-behavior do html {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();


/* ================================================================
   9. ANO DO RODAPÉ
   ----------------------------------------------------------------
   Insere o ano atual no elemento com id="year" no rodapé.
   Isso evita precisar atualizar manualmente o copyright todo ano.
   ================================================================ */
(function setFooterYear() {
  const el = document.getElementById('year');

  if (el) {
    // new Date(): cria um objeto Date com a data/hora atual
    // .getFullYear(): retorna o ano com 4 dígitos (ex: 2025)
    el.textContent = new Date().getFullYear();
  }
})();


/* ================================================================
   10. KEYFRAME DINÂMICO – Animação "spin"
   ----------------------------------------------------------------
   Injeta a definição do @keyframes "spin" diretamente no <head>
   via JavaScript. Isso é necessário porque o CSS externo (style.css)
   não pode referenciar animações criadas inline no JS.
   O "spin" é usado no ícone de carregamento do botão de envio.
   ================================================================ */
(function addSpinKeyframe() {
  const style = document.createElement('style'); // Cria um elemento <style>

  // Define o keyframe: rotaciona 360° do início ao fim
  style.textContent = `@keyframes spin { to { transform: rotate(360deg); } }`;

  document.head.appendChild(style); // Insere o <style> no <head> do documento
})();


/* ================================================================
   11. SMOOTH SCROLL para Links Âncora
   ----------------------------------------------------------------
   Complementa o scroll-behavior: smooth do CSS com controle
   preciso do offset, compensando a altura do header fixo (72px).
   Também serve como fallback para browsers mais antigos.
   ================================================================ */
(function initSmoothScroll() {

  // Seleciona todos os links que apontam para uma âncora interna (#...)
  // [href^="#"] = atributo href que começa com "#"
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {

    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');

      // Pula links com href="#" (sem destino real, ex: links placeholder)
      if (href === '#') return;

      // Busca o elemento de destino no DOM pelo id
      const target = document.querySelector(href);

      if (target) {
        e.preventDefault(); // Cancela o comportamento padrão do browser (jump instantâneo)

        // Calcula a altura do header fixo para compensar no offset
        // ?. (optional chaining): evita erro se #header não existir
        const headerHeight = document.getElementById('header')?.offsetHeight || 72;

        // getBoundingClientRect().top: distância do elemento ao topo do viewport atual
        // + window.scrollY: converte para distância absoluta no documento
        // - headerHeight: recua o suficiente para não ficar escondido atrás do header
        const top = target.getBoundingClientRect().top + window.scrollY - headerHeight;

        // Rola suavemente até a posição calculada
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

})();
