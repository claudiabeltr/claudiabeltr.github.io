/* ============================================================================
   desktop.js - Pixel Desktop
   ============================================================================
   Toda la lógica del escritorio. WordPress lo carga al final de la página
   (desde functions.php), cuando el HTML ya existe.

   ÍNDICE
    1. PANTALLA DE CARGA
    2. IDIOMA
    3. ESTADO COMPARTIDO Y UTILIDADES
    4. ESCRITORIO (iconos, ventanas y selección)
    5. MENÚ CONTEXTUAL
    6. MENÚ INICIO
    7. BARRA DE TAREAS Y RELOJ
    8. MASCOTA
    9. DIÁLOGOS
   10. APP: POST-ITS
   11. APP: TIMER
   12. APP: MOON PHASES
   13. APP: BUSCAMINAS
   14. EFECTO GLITCH
   15. TECLADO
   16. ARRANQUE

   ELEMENTOS DEL HTML QUE USA (por id; si se cambian en header.php,
   index.php o footer.php, hay que cambiarlos aquí también):
     boot, boot-fill, lang-btn, lang-code, clock, context-menu,
     mascot-bubble, mascot-sprite, start-menu, task-area, mines-btn
   ============================================================================ */


/* ============================================================================
   ==== 1. PANTALLA DE CARGA ====
   Rellena la barra de la pantalla negra inicial a saltos de bloque. Tarda al
   menos 1,8 s; si la página aún no ha cargado del todo, se detiene en el 90%
   y espera. Al terminar, desvanece la pantalla y la elimina.
   Estilo: style.css, sección de pantalla de carga.
   ============================================================================ */

(function () {
    var boot = document.getElementById('boot');
    var fill = document.getElementById('boot-fill');
    if (!boot || !fill) return;

    var MIN_MS = 1800;      // tiempo mínimo que se ve la pantalla
    var BLOCKS = 21;        // bloques de la barra (10px + 2px de separación)
    var start = Date.now();
    var loaded = document.readyState === 'complete';
    window.addEventListener('load', function () { loaded = true; });

    var timer = setInterval(function () {
        var p = Math.min((Date.now() - start) / MIN_MS, 1);
        if (!loaded) p = Math.min(p, 0.9);
        fill.style.width = (Math.floor(p * BLOCKS) * 12) + 'px';
        if (p >= 1) {
            clearInterval(timer);
            setTimeout(function () {
                boot.classList.add('done');
                setTimeout(function () { boot.remove(); }, 500);
            }, 200);
        }
    }, 80);
})();


/* ============================================================================
   ==== 2. IDIOMA ====
   Cambio español / inglés de todo el "sistema" (menús, avisos, errores).
   Las apps (post-its, timer, luna...) se quedan siempre en inglés.

   - I18N: diccionario con los textos de cada idioma. Las dos lenguas deben
     tener las mismas claves.
   - En el HTML, data-i18n="clave" marca un texto a traducir, y
     data-i18n-title="clave" un tooltip.
   - t('clave') devuelve el texto actual; tf('clave', valor) lo mismo,
     sustituyendo el %s por un valor.
   - El idioma elegido se guarda en localStorage. La primera vez se usa el
     del navegador (español si es español, inglés para el resto).
   ============================================================================ */

var I18N = {
    es: {
        loading: 'Cargando…',
        start: 'Inicio',
        menu_open: 'Abrir',
        menu_admin: 'Ejecutar como administrador',
        menu_delete: 'Eliminar',
        cv: 'Curriculum Vitae',
        about_label: 'Sobre mí',
        about_text: 'Desarrolladora de aplicaciones Web. Trabajo con HTML, CSS y JavaScript y construyo aplicaciones de escritorio con Electron, estilo pixel art.',
        mascot_hint: 'Psst... Una pista: ejecuta las apps como administrador.',
        lang_title: 'Idioma',
        ok: 'Aceptar',
        yes: 'Sí',
        no: 'No',
        confirm_title: 'Confirmar eliminación',
        confirm_text: '¿Seguro que quieres eliminar "%s"?',
        error_title: 'Error',
        restored_title: 'Sistema restaurado',
        restored_text: 'Todo ha vuelto a la normalidad. No intentes eliminar trabajos ajenos...',
        errors: [
            'Error grave 0E en 0028:C0011E36. El sistema se ha vuelto inestable.',
            'No se pudo eliminar el archivo. Acceso denegado.',
            'Memoria insuficiente para completar la operación.',
            'Se ha detectado actividad sospechosa en este equipo.',
            'La aplicación ha dejado de responder.',
            'Error desconocido. Inténtalo de nuevo (o mejor no).',
            'Todos tus archivos han sido cifrados. Pulsa Esc para restaurar el sistema.',
            'Accediendo a la IP del tu ordenador...',
            'ADVERTENCIA: se han cerrado 0 de ??? procesos. Pulsa Esc.',
            '¡PULSA ESC AHORA!'
        ],
        mines_title: 'Buscaminas',
        mines_info: '%s minas',
        mines_win: '¡Has ganado!',
        mines_lose: '¡Has pisado una mina!',

        mascot_hint_touch: 'Psst... Una pista: mantén pulsado un icono y elige "Ejecutar como administrador".',
    },
    en: {
        loading: 'Loading…',
        start: 'Start',
        menu_open: 'Open',
        menu_admin: 'Run as administrator',
        menu_delete: 'Delete',
        cv: 'Resume',
        about_label: 'About me',
        about_text: 'Web applications developer. I work with HTML, CSS and JavaScript and build desktop apps with Electron, pixel art style.',
        mascot_hint: 'Psst... A hint: run the apps as administrator.',
        lang_title: 'Language',
        ok: 'OK',
        yes: 'Yes',
        no: 'No',
        confirm_title: 'Confirm deletion',
        confirm_text: 'Are you sure you want to delete "%s"?',
        error_title: 'Error',
        restored_title: 'System restored',
        restored_text: 'Everything is back to normal. Don`t try to delete others work...',
        errors: [
            "Fatal exception 0E at 0028:C0011E36. The system has become unstable.",
            "The file could not be deleted. Access denied.",
            "Not enough memory to complete the operation.",
            "Suspicious activity has been detected on this computer.",
            "The application has stopped responding.",
            "Unknown error. Try again (better not).",
            "All your files have been encrypted. Press Esc to restore the system.",
            "WARNING: 0 of 47 processes have been closed. Press Esc.",
            "PRESS ESC NOW!"
        ],
        mines_title: 'Minesweeper',
        mines_info: '%s mines',
        mines_win: 'You won!',
        mines_lose: 'You stepped on a mine!',

        mascot_hint_touch: 'Psst... A hint: press and hold an icon and choose "Run as administrator".',
    }
};

/* -- Idioma inicial: el guardado o, si no hay, el del navegador.
      Va dentro de try porque localStorage puede fallar (navegación privada). -- */
var lang = 'es';
try {
    var savedLang = localStorage.getItem('lang');
    if (savedLang === 'es' || savedLang === 'en') {
        lang = savedLang;
    } else if (!navigator.language.toLowerCase().startsWith('es')) {
        lang = 'en';
    }
} catch (err) { }

function t(key) { return I18N[lang][key]; }
function tf(key, value) { return t(key).replace('%s', value); }

/* -- Aplica el idioma actual a todos los elementos marcados del HTML -- */
function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);   // lo usa el CSS (.lang-es / .lang-en)
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
        el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
        el.title = t(el.dataset.i18nTitle);
    });
    document.getElementById('lang-code').textContent = lang.toUpperCase();
    updateClock();
}

/* -- Botón del globo: alterna el idioma y lo guarda -- */
document.getElementById('lang-btn').addEventListener('click', function () {
    lang = lang === 'es' ? 'en' : 'es';
    try { localStorage.setItem('lang', lang); } catch (err) { }
    applyLang();
});


/* ============================================================================
   ==== 3. ESTADO COMPARTIDO Y UTILIDADES ====
   Cosas que usan varias partes del archivo.
   ============================================================================ */

var desktopEl = document.querySelector('.desktop');    // contenedor de todas las ventanas y apps
var topZ = 10;                                         // z-index más alto: la última ventana pulsada queda encima
var launchers = {};                                    // slug del proyecto -> función que abre su demo

/* -- Trae una ventana al frente -- */
function bringToFront(el) {
    el.style.zIndex = ++topZ;
}

/* -- Hace que un elemento se pueda arrastrar.
      el:     lo que se mueve
      handle: la zona por la que se agarra (puede ser el propio el)
      ignore: selector opcional; si se pulsa algo que lo cumpla, no se arrastra
              (por ejemplo, el botón de cerrar)
      Además, pulsar en cualquier parte del elemento lo trae al frente.
      Usa pointer events: funciona igual con ratón y con dedo. -- */
function makeDraggable(el, handle, ignore) {
    var startX, startY, startLeft, startTop;

    function onMove(e) {
        el.style.left = (startLeft + e.clientX - startX) + 'px';
        el.style.top = (startTop + e.clientY - startY) + 'px';
    }

    function stop() {
        handle.removeEventListener('pointermove', onMove);
    }

    el.addEventListener('pointerdown', function () { bringToFront(el); });

    handle.addEventListener('pointerdown', function (e) {
        if (ignore && e.target.closest(ignore)) return;
        startX = e.clientX;
        startY = e.clientY;
        startLeft = el.offsetLeft;
        startTop = el.offsetTop;
        handle.setPointerCapture(e.pointerId);     // sigue recibiendo el movimiento aunque el cursor salga
        handle.addEventListener('pointermove', onMove);
    });

    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
}

/* -- Coloca un elemento en (left, top) sin que se salga de la pantalla.
      Se llama justo después de añadirlo al escritorio, para poder medirlo.
      Los 32px de abajo son la barra de tareas. -- */
function placeInView(el, left, top) {
    var r = el.getBoundingClientRect();
    var maxLeft = Math.max(8, window.innerWidth - r.width - 8);
    var maxTop = Math.max(8, window.innerHeight - 32 - r.height - 8);
    el.style.left = Math.min(Math.max(left, 8), maxLeft) + 'px';
    el.style.top = Math.min(Math.max(top, 8), maxTop) + 'px';
}


/* ============================================================================
   ==== 4. ESCRITORIO ====
   Iconos de los proyectos, sus ventanas de descripción y la selección
   (al pulsar un icono, o con el rectángulo azul).
   Los iconos y las ventanas los genera index.php desde WordPress.
   Estilo: style.css, secciones de iconos, ventanas y selección.
   ============================================================================ */

/* -- Pulsar un icono abre la ventana con la descripción del proyecto
      (data-window del icono = id de la ventana) -- */
document.querySelectorAll('.icon').forEach(function (icon) {
    icon.addEventListener('click', function () {
        document.getElementById(icon.dataset.window).hidden = false;
    });
});

/* -- Ventanas de los proyectos: se cierran con la x y se arrastran por la barra -- */
document.querySelectorAll('.window-close').forEach(function (btn) {
    btn.addEventListener('click', function () {
        btn.closest('.window').hidden = true;
    });
});

document.querySelectorAll('.window').forEach(function (win) {
    makeDraggable(win, win.querySelector('.window-bar'), '.window-close');
});

/* -- Selección de iconos: pulsar un icono lo marca y desmarca el anterior;
      pulsar fuera (salvo en el menú contextual) los desmarca todos -- */
function selectIcon(icon) {
    document.querySelectorAll('.icon.selected').forEach(function (i) { i.classList.remove('selected'); });
    if (icon) icon.classList.add('selected');
}

document.querySelectorAll('.icon').forEach(function (icon) {
    icon.addEventListener('pointerdown', function () { selectIcon(icon); });
});

document.addEventListener('pointerdown', function (e) {
    if (!e.target.closest('.icon, .context-menu')) selectIcon(null);
});

/* -- Rectángulo de selección: mantener el clic en un hueco del fondo y
      arrastrar. Los iconos que toca quedan seleccionados.
      No se activa sobre ventanas, apps, barra, menús ni mascota, ni con el dedo. -- */
var rubber = null;
var rbX = 0;
var rbY = 0;

document.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.pointerType === 'touch') return;
    if (e.target.closest('.icon, .window, .postit-wrap, .timer-wrap, .moon-wrap, .mascot, .taskbar, .start-menu, .context-menu')) return;
    rbX = e.clientX;
    rbY = e.clientY;
    rubber = document.createElement('div');
    rubber.className = 'select-box';
    document.body.appendChild(rubber);
    document.body.classList.add('rubbing');
});

document.addEventListener('pointermove', function (e) {
    if (!rubber) return;
    var x = Math.min(e.clientX, rbX);
    var y = Math.min(e.clientY, rbY);
    var w = Math.abs(e.clientX - rbX);
    var h = Math.abs(e.clientY - rbY);
    rubber.style.left = x + 'px';
    rubber.style.top = y + 'px';
    rubber.style.width = w + 'px';
    rubber.style.height = h + 'px';
    document.querySelectorAll('.icon').forEach(function (icon) {
        var r = icon.getBoundingClientRect();
        var hit = r.left < x + w && r.right > x && r.top < y + h && r.bottom > y;
        icon.classList.toggle('selected', hit);
    });
});

function endRubber() {
    if (!rubber) return;
    rubber.remove();
    rubber = null;
    document.body.classList.remove('rubbing');
}
document.addEventListener('pointerup', endRubber);
document.addEventListener('pointercancel', endRubber);


/* ============================================================================
   ==== 5. MENÚ CONTEXTUAL ====
   Menú del clic derecho sobre un icono. Cada <li> tiene un data-action:
     open   -> abre la ventana de descripción
     admin  -> ejecuta la demo de la app (launchers[slug]); si el proyecto no
               tiene demo, abre su ventana "-demo" (id de la ventana + "-demo")
     delete -> pide confirmación y lanza el efecto glitch (sección 14)
   Estilo: style.css, sección de menú contextual.
   ============================================================================ */

var menu = document.getElementById('context-menu');
var menuTarget = null;      // icono sobre el que se abrió el menú

/* -- Abre el menú en (x, y), sin salirse de la pantalla -- */
function openMenu(icon, x, y) {
    menuTarget = icon;
    menu.hidden = false;
    menu.style.left = Math.max(4, Math.min(x, window.innerWidth - menu.offsetWidth - 4)) + 'px';
    menu.style.top = Math.max(4, Math.min(y, window.innerHeight - menu.offsetHeight - 4)) + 'px';
}

var pressTimer = null;
var longPressed = false;

document.querySelectorAll('.icon').forEach(function (icon) {
    /* Ratón: clic derecho */
    icon.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        openMenu(icon, e.clientX, e.clientY);
    });

    /* Dedo: mantener pulsado medio segundo (iOS no tiene el evento contextmenu) */
    icon.addEventListener('pointerdown', function (e) {
        longPressed = false;
        if (e.pointerType !== 'touch') return;
        var x = e.clientX;
        var y = e.clientY;
        pressTimer = setTimeout(function () {
            longPressed = true;
            openMenu(icon, x, y);
        }, 500);
    });

    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (type) {
        icon.addEventListener(type, function () { clearTimeout(pressTimer); });
    });
});

/* -- Al soltar el dedo tras una pulsación larga llega un "clic" que cerraría el
      menú y abriría la ventana: se descarta (se captura antes que los demás) -- */
document.addEventListener('click', function (e) {
    if (!longPressed) return;
    longPressed = false;
    e.stopPropagation();
}, true);

menu.addEventListener('click', function (e) {
    var item = e.target.closest('li');
    if (!item || !menuTarget) return;

    if (item.dataset.action === 'delete') {
        menu.hidden = true;
        askDelete(menuTarget);
        return;
    }

    var id = menuTarget.dataset.window;
    if (item.dataset.action === 'admin') {
        var launch = launchers[menuTarget.dataset.slug];
        if (launch) { launch(); menu.hidden = true; return; }
        id = id + '-demo';
    }
    var win = document.getElementById(id);
    win.hidden = false;
    bringToFront(win);
    menu.hidden = true;
});

/* -- Un clic en cualquier sitio cierra el menú (Esc, en la sección 15) -- */
document.addEventListener('click', function () { menu.hidden = true; });


/* ============================================================================
   ==== 6. MENÚ INICIO ====
   Se abre y se cierra con el botón Inicio; también se cierra al pulsar fuera.
   Tocar "Sobre mí" (que abre un submenú) no lo cierra.
   Estilo: style.css, sección de menú Inicio.
   ============================================================================ */

var startBtn = document.querySelector('.start-btn');
var startMenu = document.getElementById('start-menu');

function closeStart() {
    startMenu.hidden = true;
    startBtn.classList.remove('active');
}

startBtn.addEventListener('click', function (e) {
    e.stopPropagation();    // evita que este mismo clic llegue al document y lo cierre al abrirlo
    startMenu.hidden = !startMenu.hidden;
    startBtn.classList.toggle('active', !startMenu.hidden);
});

document.addEventListener('click', function (e) {
    if (e.target.closest('.has-sub')) return;
    closeStart();
});


/* ============================================================================
   ==== 7. BARRA DE TAREAS Y RELOJ ====
   - Botones de las apps abiertas: un "vigilante" (MutationObserver) detecta
     cuándo se añade, se quita o se oculta una ventana, y crea o borra su
     botón. Así no hay que tocar el código de cada app.
   - Reloj: se actualiza cada 30 segundos (siempre en formato 24 h, es-ES).
   Estilo: style.css, sección de barra de tareas.
   ============================================================================ */

var taskArea = document.getElementById('task-area');
var taskItems = new Map();      // ventana -> su botón en la barra
var TRACKED = '.window:not(.error-window), .postit-wrap, .timer-wrap, .moon-wrap';    // lo que cuenta como "app abierta"

function taskLabel(el) {
    if (el.matches('.window')) return el.querySelector('.window-title').textContent;
    if (el.matches('.postit-wrap')) return 'Post-it';
    if (el.matches('.timer-wrap')) return 'Timer';
    return 'm00n-phases';
}

/* -- Marca como activo (hundido y en negrita) el botón de la ventana indicada -- */
function taskActivate(el) {
    taskItems.forEach(function (btn, item) { btn.classList.toggle('active', item === el); });
}

/* -- Crea o borra el botón de una ventana según esté abierta o no -- */
function taskSync(el) {
    var open = document.body.contains(el) && !el.hidden;
    var btn = taskItems.get(el);
    if (open && !btn) {
        btn = document.createElement('button');
        btn.className = 'task-btn';
        btn.textContent = taskLabel(el);
        btn.addEventListener('click', function () {
            bringToFront(el);
            taskActivate(el);
        });
        taskArea.appendChild(btn);
        taskItems.set(el, btn);
        taskActivate(el);
    } else if (!open && btn) {
        btn.remove();
        taskItems.delete(el);
    }
}

new MutationObserver(function (list) {
    list.forEach(function (m) {
        if (m.type === 'attributes') {
            if (m.target.matches(TRACKED)) taskSync(m.target);
            return;
        }
        m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && n.matches(TRACKED)) taskSync(n); });
        m.removedNodes.forEach(function (n) { if (n.nodeType === 1 && taskItems.has(n)) taskSync(n); });
    });
}).observe(desktopEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });

document.querySelectorAll(TRACKED).forEach(taskSync);    // ventanas que ya existían al cargar

/* -- Pulsar una ventana la marca como activa en la barra -- */
document.addEventListener('pointerdown', function (e) {
    var w = e.target.closest(TRACKED);
    if (w) taskActivate(w);
});

/* -- Reloj -- */
function updateClock() {
    var d = new Date();
    document.getElementById('clock').textContent =
        d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}
updateClock();
setInterval(updateClock, 30000);


/* ============================================================================
   ==== 8. MASCOTA ====
   Perrita en ASCII que parpadea cada 1,5 a 4 segundos. A los 3 segundos sale
   el globo con la pista; al pulsar a la perrita, se muestra o se esconde.
   El dibujo es MASCOT_BASE: la "O" son los ojos abiertos y, al parpadear, se
   cambian por "-".
   Estilo: style.css, sección de mascota.
   ============================================================================ */

var bubble = document.getElementById('mascot-bubble');
var sprite = document.getElementById('mascot-sprite');

/* -- En pantallas táctiles: la pista explica la pulsación larga -- */
if (window.matchMedia('(hover: none)').matches) {
    bubble.dataset.i18n = 'mascot_hint_touch';
}

setTimeout(function () { bubble.hidden = false; }, 3000);

sprite.addEventListener('click', function () {
    bubble.hidden = !bubble.hidden;
});

var MASCOT_BASE = [
    "  +++",
    " *= =+             *++",
    " *-:-*+          *+=-=",
    "+*-.:=*#        #+=:.=",
    " +:..=*=      *#+-:.:+",
    " +:..-- .:=-:--*=...-*",
    "  #*=++*++++--:.-:.:+",
    "   *#O%%*++#%#O--**",
    "   ##***=--+##%+=",
    "    #*+#@%#=++**",
    "    ###@@@@*+-*=",
    "      =*####*=",
    "     +*#.::.#*+",
    "    *##:....:##*",
    "    *##=:..:=##*",
    "   +*##=:..:=##*+",
    "   +*#=#*.:*#=#*+",
    "   +*#=#*  *#=#*+",
    "   +*#=#*  *#=#*+",
    "  *###*#=  =#*###*",
    "  %####*#  #*####%"
];

var mascotFrames = {};
mascotFrames.open = MASCOT_BASE.join('\n');
mascotFrames.blink = mascotFrames.open.replace(/O/g, '-');

/* -- Muestra un fotograma; si se indican ms, vuelve al normal pasado ese tiempo -- */
function mascotShow(name, ms) {
    sprite.textContent = mascotFrames[name];
    if (ms) {
        setTimeout(function () { sprite.textContent = mascotFrames.open; }, ms);
    }
}

/* -- Parpadeo: espera un tiempo al azar, parpadea 160 ms y se vuelve a programar -- */
function mascotLoop() {
    var wait = 1500 + Math.random() * 2500;
    setTimeout(function () {
        mascotShow('blink', 160);
        mascotLoop();
    }, wait);
}

mascotShow('open');
mascotLoop();


/* ============================================================================
   ==== 9. DIÁLOGOS ====
   Ventana de aviso reutilizable: confirmar eliminación, mensaje final del
   glitch, resultado del buscaminas y las ventanas de error.
     title:   texto de la barra de título
     text:    mensaje
     buttons: lista de { label, onClick } (onClick es opcional); todos cierran
              el diálogo al pulsarse
     random:  true = aparece en una posición al azar; false = centrada
   Los diálogos no se arrastran ni salen en la barra de tareas.
   Estilo: style.css, sección de diálogos.
   ============================================================================ */

function openDialog(title, text, buttons, random) {
    var w = document.createElement('section');
    w.className = 'window error-window';
    bringToFront(w);
    w.style.left = (random ? Math.random() * Math.max(0, window.innerWidth - 320) : (window.innerWidth - 300) / 2) + 'px';
    w.style.top = (random ? Math.random() * Math.max(0, window.innerHeight - 200) : (window.innerHeight - 140) / 2) + 'px';
    w.innerHTML =
        '<header class="window-bar"><span class="window-title"></span><button class="window-close">x</button></header>' +
        '<div class="window-body"><p class="dialog-text"></p><div class="dialog-actions"></div></div>';
    w.querySelector('.window-title').textContent = title;       // textContent y no HTML: es lo seguro
    w.querySelector('.dialog-text').textContent = text;

    var actions = w.querySelector('.dialog-actions');
    buttons.forEach(function (b) {
        var btn = document.createElement('button');
        btn.className = 'win-btn';
        btn.textContent = b.label;
        btn.addEventListener('click', function () {
            w.remove();
            if (b.onClick) b.onClick();
        });
        actions.appendChild(btn);
    });
    w.querySelector('.window-close').addEventListener('click', function () { w.remove(); });
    desktopEl.appendChild(w);
}


/* ============================================================================
   ==== 10. APP: POST-ITS ====
   Demo de la app tidy-desktop (notas adhesivas), con toda su funcionalidad:
   escribir, cambiar de color, crear más notas (+) y cerrarlas (x).
   El aspecto sale de un tileset de 5 cuadros (uno por color): setTile elige
   el cuadro con background-position.
   Estilo: style.css, sección de post-its.
   ============================================================================ */

var POSTIT_COLS = 5;
var POSTIT_ROWS = 1;
var postitCount = 0;        // para colocar cada nota nueva en cascada

/* -- Muestra el cuadro (col, row) del tileset en el elemento -- */
function setTile(el, col, row) {
    var x = (col / (POSTIT_COLS - 1)) * 100;
    var y = POSTIT_ROWS > 1 ? (row / (POSTIT_ROWS - 1)) * 100 : 0;    // con una sola fila, evita dividir entre cero
    el.style.backgroundPosition = x + '% ' + y + '%';
}

function createPostit() {
    var wrap = document.createElement('div');
    wrap.className = 'postit-wrap';
    var step = (postitCount % 8) * 30;      // cada nota sale 30px más abajo y a la derecha
    wrap.style.left = (220 + step) + 'px';
    wrap.style.top = (100 + step) + 'px';
    bringToFront(wrap);
    postitCount++;

    wrap.innerHTML =
        '<div class="postit">' +
        '<div class="postit-header">' +
        '<div class="color-dots">' +
        '<span class="dot" data-col="0"></span>' +
        '<span class="dot" data-col="1"></span>' +
        '<span class="dot" data-col="2"></span>' +
        '<span class="dot" data-col="3"></span>' +
        '<span class="dot" data-col="4"></span>' +
        '</div>' +
        '<div class="header-buttons">' +
        '<button class="add-btn">+</button>' +
        '<button class="close-btn">✕</button>' +
        '</div>' +
        '</div>' +
        '<textarea class="postit-text" placeholder="Write here..." spellcheck="false"></textarea>' +
        '</div>';
    desktopEl.appendChild(wrap);
    /* Dispositivo móvil */
    placeInView(wrap, 220 + step, 100 + step);

    var postit = wrap.querySelector('.postit');
    var dots = wrap.querySelectorAll('.dot');
    var col = 0;        // color elegido
    var row = 0;

    /* -- Pinta la nota y los puntos con el color actual -- */
    function paint() {
        setTile(postit, col, row);
        dots.forEach(function (dot) {
            setTile(dot, parseInt(dot.dataset.col), row);
        });
    }
    paint();

    dots.forEach(function (dot) {
        dot.addEventListener('click', function () {
            col = parseInt(dot.dataset.col);
            paint();
        });
    });

    wrap.querySelector('.add-btn').addEventListener('click', createPostit);
    wrap.querySelector('.close-btn').addEventListener('click', function () {
        wrap.remove();
    });

    makeDraggable(wrap, wrap.querySelector('.postit-header'), 'button, .dot');
}

launchers['tidy-desktop'] = createPostit;


/* ============================================================================
   ==== 11. APP: TIMER ====
   Demo de la app time4a-timer: cuenta atrás con un dibujo animado.
   Estados (clase del dibujo): idle, running, alarm. "paused" se muestra
   como idle. Los botones - y + cambian el tiempo de 10 en 10 segundos.
   Se arrastra agarrando el dibujo.
   Estilo: style.css, sección del timer.
   ============================================================================ */

var TIMER_STEP = 10;            // segundos que suma o resta cada pulsación
var TIMER_MAX = 99 * 3600;      // límite: 99 horas
var TIMER_SKINS = 3;            // dibujos disponibles (data-skin 0 a 2)
var timerCount = 0;             // para colocar cada timer nuevo en cascada

/* -- Segundos -> "HH:MM:SS" -- */
function timerFormat(total) {
    var h = Math.floor(total / 3600).toString().padStart(2, '0');
    var m = Math.floor((total % 3600) / 60).toString().padStart(2, '0');
    var s = (total % 60).toString().padStart(2, '0');
    return h + ':' + m + ':' + s;
}

function createTimer() {
    var wrap = document.createElement('div');
    wrap.className = 'timer-wrap';
    var step = (timerCount % 8) * 30;
    wrap.style.left = (260 + step) + 'px';
    wrap.style.top = (60 + step) + 'px';
    bringToFront(wrap);
    timerCount++;

    wrap.innerHTML =
        '<button class="timer-close" title="Close">✕</button>' +
        '<div class="timer-row">' +
        '<button class="timer-skin" data-dir="-1">◀</button>' +
        '<div class="timer-sprite idle" data-skin="0"></div>' +
        '<button class="timer-skin" data-dir="1">▶</button>' +
        '</div>' +
        '<div class="timer-row">' +
        '<button class="timer-minus">-</button>' +
        '<span class="timer-display">00:00:00</span>' +
        '<button class="timer-plus">+</button>' +
        '</div>' +
        '<div class="timer-row">' +
        '<button class="timer-play">▶</button>' +
        '<button class="timer-stop">■</button>' +
        '</div>';
    desktopEl.appendChild(wrap);

    /* Dispositivo móvil */
    placeInView(wrap, 260 + step, 60 + step);

    var face = wrap.querySelector('.timer-sprite');
    var display = wrap.querySelector('.timer-display');
    var playBtn = wrap.querySelector('.timer-play');
    var seconds = 0;            // tiempo restante
    var state = 'idle';         // idle | running | paused | alarm
    var intervalId = null;
    var skin = 0;

    /* -- Actualiza la hora, el dibujo y el botón play/pausa -- */
    function render() {
        display.textContent = timerFormat(seconds);
        face.className = 'timer-sprite ' + (state === 'paused' ? 'idle' : state);
        playBtn.textContent = state === 'running' ? '⏸' : '▶';
    }

    /* -- Cada segundo: resta uno y, al llegar a 0, suena la "alarma" (el dibujo) -- */
    function tick() {
        seconds--;
        if (seconds <= 0) {
            seconds = 0;
            clearInterval(intervalId);
            intervalId = null;
            state = 'alarm';
        }
        render();
    }

    playBtn.addEventListener('click', function () {
        if (state === 'running') {
            clearInterval(intervalId);
            intervalId = null;
            state = 'paused';
            render();
            return;
        }
        if (seconds <= 0) return;
        state = 'running';
        render();
        intervalId = setInterval(tick, 1000);
    });

    wrap.querySelector('.timer-stop').addEventListener('click', function () {
        clearInterval(intervalId);
        intervalId = null;
        seconds = 0;
        state = 'idle';
        render();
    });

    wrap.querySelector('.timer-minus').addEventListener('click', function () {
        seconds = Math.max(0, seconds - TIMER_STEP);
        render();
    });
    wrap.querySelector('.timer-plus').addEventListener('click', function () {
        seconds = Math.min(TIMER_MAX, seconds + TIMER_STEP);
        render();
    });

    /* -- Flechas: cambian de dibujo (el CSS elige la imagen según data-skin) -- */
    wrap.querySelectorAll('.timer-skin').forEach(function (btn) {
        btn.addEventListener('click', function () {
            skin = (skin + parseInt(btn.dataset.dir) + TIMER_SKINS) % TIMER_SKINS;
            face.dataset.skin = skin;
        });
    });

    /* -- Al cerrar, para la cuenta (si no, seguiría contando en segundo plano) -- */
    wrap.querySelector('.timer-close').addEventListener('click', function () {
        clearInterval(intervalId);
        wrap.remove();
    });

    makeDraggable(wrap, face);

    render();
}

launchers['time4a-timer'] = createTimer;


/* ============================================================================
   ==== 12. APP: MOON PHASES ====
   Demo de la app m00n-phases: de noche (18:00 a 05:59) muestra la fase de la
   luna con su descripción; de día, un mensaje. La fase se calcula con una
   fórmula (no hay API externa). Al abrirla se ve primero una pantalla de
   carga de 1,2 segundos. Solo puede haber una luna abierta.
   Estilo: style.css, sección de moon phases.
   ============================================================================ */

/* -- Las 8 fases, en el orden del sprite (assets/moon-phases.png) -- */
var MOON_PHASES = [
    { name: 'New Moon', desc: 'Hidden with Selene in the darkest sky, this phase was said to hold the power of new beginnings, inviting quiet reflection before anything is set in motion.' },
    { name: 'Waxing Crescent', desc: 'Diana\'s young light was believed to fuel the first spark of growth and courage, urging seeds planted in darkness to finally reach toward the sun.' },
    { name: 'First Quarter', desc: 'The half-lit moon carried the strength to push through obstacles, a turning point said to demand decisive action and the will to keep moving forward.' },
    { name: 'Waxing Gibbous', desc: 'Selene\'s chariot grew ever brighter across the heavens, said to sharpen focus and patience in the final stretch before the moon\'s light peaks.' },
    { name: 'Full Moon', desc: 'Luna rode the night sky at her fullest, granting clarity, power, and revelation, a moment the ancients believed could illuminate truths kept hidden by daylight.' },
    { name: 'Waning Gibbous', desc: 'Hecate\'s fading light was thought to bring gratitude and quiet release, a gentle call to honor what has been accomplished before letting it go.' },
    { name: 'Last Quarter', desc: 'The half-dark moon held the strength to let go and forgive old wounds, said to clear space within the spirit for whatever comes next.' },
    { name: 'Waning Crescent', desc: 'Hecate\'s last sliver offered rest, surrender, and quiet inner wisdom, guiding the soul gently back toward the stillness of the dark moon.' }
];

/* -- Fase de la luna (0 a 7) para una fecha: días desde una luna nueva conocida
      (6 de enero de 2000, 18:14 UTC) dentro del ciclo de 29,53 días -- */
function moonPhaseIndex(date) {
    var SYNODIC = 29.530588853;
    var REF = Date.UTC(2000, 0, 6, 18, 14);
    var days = (date.getTime() - REF) / 86400000;
    var age = ((days % SYNODIC) + SYNODIC) % SYNODIC;
    return Math.floor((age / SYNODIC) * 8 + 0.5) % 8;
}

function moonIsNight() {
    var h = new Date().getHours();
    return h >= 18 || h < 6;
}

/* -- "Esta noche": entre las 00:00 y las 05:59 todavía cuenta como la noche anterior -- */
function moonTonight() {
    var d = new Date();
    if (d.getHours() < 6) d.setDate(d.getDate() - 1);
    return d;
}

var moonEl = null;          // la ventana de la luna, si está abierta
var moonLoading = false;    // true mientras se ve la pantalla de carga

/* -- Construye la ventana de la luna -- */
function buildMoon() {
    if (moonEl && document.body.contains(moonEl)) {
        bringToFront(moonEl);
        return;
    }

    var night = moonIsNight();
    var wrap = document.createElement('div');
    wrap.className = 'moon-wrap ' + (night ? 'moon-night' : 'moon-day');
    wrap.style.left = '260px';
    wrap.style.top = '40px';

    /* -- Escala: 75% en pantallas grandes; en el móvil se reduce hasta que quepa a lo ancho -- */
    var scale = Math.min(0.75, (window.innerWidth - 16) / 768);
    wrap.style.transform = 'scale(' + scale + ')';
    if (scale < 0.6) wrap.classList.add('moon-compact');

    bringToFront(wrap);

    var html = '<button class="moon-close" title="Close">✕</button>' +
        '<div class="moon-title">Moon of the day</div>';

    if (night) {
        var tonight = moonTonight();
        tonight.setHours(21, 0, 0, 0);      // hora de referencia para calcular la fase
        var index = moonPhaseIndex(tonight);
        var phase = MOON_PHASES[index];
        var dateText = tonight.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });

        html += '<div class="moon-sprite" style="background-position: -' + (index * 80) + 'px 0"></div>' +
            '<div class="moon-text">' +
            '<p class="moon-name">' + phase.name + '</p>' +
            '<p class="moon-date">' + dateText + '</p>' +
            '<p class="moon-desc">' + phase.desc + '</p>' +
            '</div>';
    } else {
        html += '<p class="moon-msg">The moon is not visible yet, come back tonight! Want to see the upcoming moons? Download the app!</p>';
    }

    wrap.innerHTML = html;
    desktopEl.appendChild(wrap);

    /* Dispositivo móvil */
    placeInView(wrap, 260, 40);
    moonEl = wrap;

    wrap.querySelector('.moon-close').addEventListener('click', function () {
        wrap.remove();
    });

    makeDraggable(wrap, wrap, 'button');    // se agarra por cualquier parte, menos el botón
}

/* -- Lanzador: muestra la pantalla de carga 1,2 s y luego abre la ventana.
      Si ya hay una luna abierta, solo la trae al frente. -- */
function createMoon() {
    if (moonLoading) return;
    if (moonEl && document.body.contains(moonEl)) {
        bringToFront(moonEl);
        return;
    }
    moonLoading = true;

    var splash = document.createElement('div');
    splash.className = 'moon-loading';
    bringToFront(splash);
    desktopEl.appendChild(splash);

    setTimeout(function () {
        splash.remove();
        moonLoading = false;
        buildMoon();
    }, 1200);
}

launchers['m00n-phases'] = createMoon;


/* ============================================================================
   ==== 13. APP: BUSCAMINAS ====
   Juego en una ventana propia (botón junto a Inicio). 9x9 con 10 minas, solo
   con números (sin banderas). La primera casilla que se pulsa y sus vecinas
   nunca tienen mina. El botón :) empieza otra partida.
   Estilo: style.css, sección de buscaminas.
   ============================================================================ */

var MINES_ROWS = 9;
var MINES_COLS = 9;
var MINES_COUNT = 10;
var minesEl = null;     // la ventana, si está abierta

function createMines() {
    if (minesEl && document.body.contains(minesEl)) {
        bringToFront(minesEl);
        return;
    }
    var win = document.createElement('section');
    win.className = 'window mines-window';
    win.style.left = '200px';
    win.style.top = '80px';
    bringToFront(win);
    win.innerHTML =
        '<header class="window-bar"><span class="window-title"></span><button class="window-close">x</button></header>' +
        '<div class="window-body mines-body">' +
        '<div class="mines-head"><span class="mines-info"></span><button class="win-btn mines-reset" title="Reset"><span class="mines-face"></span></button></div>' +
        '<div class="mines-grid"></div>' +
        '</div>';
    win.querySelector('.window-title').textContent = t('mines_title');
    win.querySelector('.mines-info').textContent = tf('mines_info', MINES_COUNT);
    desktopEl.appendChild(win);

    /* Dispositivo móvil */
    placeInView(win, 200, 80);
    minesEl = win;

    var grid = win.querySelector('.mines-grid');
    grid.style.gridTemplateColumns = 'repeat(' + MINES_COLS + ', 24px)';

    /* -- Estado de la partida -- */
    var cells = [];         // cada casilla: { el, mine, count, open }
    var started = false;    // false hasta el primer clic (las minas se colocan entonces)
    var over = false;       // true cuando se gana o se pierde
    var opened = 0;         // casillas abiertas

    /* -- Crea (o reinicia) el tablero vacío -- */
    function build() {
        grid.innerHTML = '';
        cells = [];
        started = false;
        over = false;
        opened = 0;
        for (var i = 0; i < MINES_ROWS * MINES_COLS; i++) {
            var btn = document.createElement('button');
            btn.className = 'mines-cell';
            btn.dataset.index = i;
            grid.appendChild(btn);
            cells.push({ el: btn, mine: false, count: 0, open: false });
        }
    }

    /* -- Índices de las casillas de alrededor (hasta 8), respetando los bordes -- */
    function neighbors(i) {
        var r = Math.floor(i / MINES_COLS);
        var c = i % MINES_COLS;
        var out = [];
        for (var dr = -1; dr <= 1; dr++) {
            for (var dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                var nr = r + dr;
                var nc = c + dc;
                if (nr >= 0 && nr < MINES_ROWS && nc >= 0 && nc < MINES_COLS) out.push(nr * MINES_COLS + nc);
            }
        }
        return out;
    }

    /* -- Coloca las minas al azar, dejando libre la casilla pulsada y sus vecinas,
          y calcula cuántas minas tiene cada casilla alrededor.
          Mezcla las posibles con Fisher-Yates y coge las primeras. -- */
    function placeMines(first) {
        var safe = [first].concat(neighbors(first));
        var pool = [];
        for (var i = 0; i < cells.length; i++) {
            if (safe.indexOf(i) === -1) pool.push(i);
        }
        for (var k = pool.length - 1; k > 0; k--) {
            var j = Math.floor(Math.random() * (k + 1));
            var tmp = pool[k]; pool[k] = pool[j]; pool[j] = tmp;
        }
        for (var m = 0; m < MINES_COUNT; m++) cells[pool[m]].mine = true;
        cells.forEach(function (cell, idx) {
            cell.count = neighbors(idx).filter(function (n) { return cells[n].mine; }).length;
        });
    }

    /* -- Abre una casilla. Si tiene 0 minas alrededor, abre también las vecinas
          (con una pila, no con una función que se llama a sí misma) -- */
    function reveal(i) {
        var stack = [i];
        while (stack.length) {
            var k = stack.pop();
            var cell = cells[k];
            if (cell.open) continue;
            cell.open = true;
            opened++;
            cell.el.classList.add('open');
            if (cell.count > 0) {
                cell.el.textContent = cell.count;
                cell.el.classList.add('n' + cell.count);
            } else {
                neighbors(k).forEach(function (n) {
                    if (!cells[n].open) stack.push(n);
                });
            }
        }
    }

    /* -- Fin de partida -- */
    function lose(hit) {
        over = true;
        cells.forEach(function (cell) {
            if (cell.mine) {
                cell.el.classList.add('open', 'mine');
            }
        });
        cells[hit].el.classList.add('boom');        // la que has pisado, en rojo
        openDialog(t('mines_title'), t('mines_lose'), [{ label: t('ok') }], false);
    }

    function winGame() {
        over = true;
        openDialog(t('mines_title'), t('mines_win'), [{ label: t('ok') }], false);
    }

    /* -- Un solo manejador de clic para todo el tablero -- */
    grid.addEventListener('click', function (e) {
        var el = e.target.closest('.mines-cell');
        if (!el || over) return;
        var i = parseInt(el.dataset.index, 10);
        if (cells[i].open) return;
        if (!started) { placeMines(i); started = true; }
        if (cells[i].mine) { lose(i); return; }
        reveal(i);
        if (opened === MINES_ROWS * MINES_COLS - MINES_COUNT) winGame();    // ganas al abrir todas las que no tienen mina
    });

    win.querySelector('.mines-reset').addEventListener('click', build);
    win.querySelector('.window-close').addEventListener('click', function () {
        win.remove();
        minesEl = null;
    });

    makeDraggable(win, win.querySelector('.window-bar'), '.window-close');

    build();
}

document.getElementById('mines-btn').addEventListener('click', createMines);


/* ============================================================================
   ==== 14. EFECTO GLITCH ====
   "Hackeo" de broma al elegir Eliminar en un icono y confirmar. Dura 20
   segundos y se corta con Esc. Mientras dura:
     - el icono desaparece (vuelve al terminar)
     - la capa .glitch-overlay cambia el color de la pantalla a saltos
     - las franjas .glitch-band son bloques de color corrupto
     - iconos y ventanas dan saltos de lado a lado, a cuadrícula de 16px
     - salen ventanas de error sin parar (hasta GLITCH_MAX a la vez)
   Se respeta "reducir movimiento" del sistema (sin saltos de posición).
   Estilo: style.css, sección de glitch.
   ============================================================================ */

var GLITCH_MS = 20000;                                        // duración total
var GLITCH_BURST = 10;                                        // errores que salen de golpe al empezar
var GLITCH_EVERY = 400;                                       // cada cuántos ms salen más...
var GLITCH_PER_TICK = 3;                                      // ...y cuántos salen cada vez
var GLITCH_MAX = window.innerWidth < 600 ? 15 : 40;           // tope de errores abiertos a la vez

var glitchTimer = null;         // temporizador del final; sirve también para saber si el glitch está activo
var glitchInterval = null;      // ventanas de error
var glitchBandTimer = null;     // franjas de color
var glitchJitterTimer = null;   // saltos de posición
var glitchIcon = null;          // el icono "eliminado"
var glitchOverlay = null;       // la capa de color

/* -- Aviso de confirmación; si se acepta, empieza el glitch -- */
function askDelete(icon) {
    if (glitchTimer) return;
    var name = icon.querySelector('.icon-label').textContent;
    openDialog(t('confirm_title'), tf('confirm_text', name), [
        { label: t('yes'), onClick: function () { startGlitch(icon); } },
        { label: t('no') }
    ], false);
}

/* -- Una ventana de error con un texto al azar (no sale si ya hay GLITCH_MAX) -- */
function spawnError() {
    if (!glitchTimer) return;
    if (document.querySelectorAll('.error-window').length >= GLITCH_MAX) return;
    var list = I18N[lang].errors;
    var text = list[Math.floor(Math.random() * list.length)];
    openDialog(t('error_title'), text, [{ label: t('ok') }], true);
}

/* -- Recoloca las franjas de color: bloques alineados a una cuadrícula de 16px.
      Las dos primeras, además, en negativo. -- */
function shuffleBands() {
    if (!glitchOverlay) return;
    var G = 16;
    var cols = Math.floor(window.innerWidth / G);
    var rows = Math.floor(window.innerHeight / G);
    glitchOverlay.querySelectorAll('.glitch-band').forEach(function (band, i) {
        var h = 1 + Math.floor(Math.random() * 4);
        var w = 4 + Math.floor(Math.random() * 20);
        band.style.top = (Math.floor(Math.random() * Math.max(1, rows - h)) * G) + 'px';
        band.style.height = (h * G) + 'px';
        band.style.left = (Math.floor(Math.random() * Math.max(1, cols - w)) * G) + 'px';
        band.style.width = (w * G) + 'px';
        var hue = Math.floor(Math.random() * 360);
        var filter = (i < 2 ? 'invert(1) ' : '') + 'hue-rotate(' + hue + 'deg) saturate(3)';
        band.style.backdropFilter = filter;
        band.style.webkitBackdropFilter = filter;
    });
}

/* -- Desplaza al azar (en saltos de 16px) el 40% de los iconos y ventanas.
      Usa la propiedad translate, separada de left/top, para no estropear el arrastre. -- */
function jitterElements() {
    if (!glitchTimer) return;
    var G = 16;
    document.querySelectorAll('.icon, .window:not([hidden]), .postit-wrap, .timer-wrap, .moon-wrap').forEach(function (el) {
        if (Math.random() < 0.4) {
            var dx = (Math.floor(Math.random() * 5) - 2) * G;
            var dy = Math.random() < 0.25 ? (Math.random() < 0.5 ? -G : G) : 0;
            el.style.translate = dx + 'px ' + dy + 'px';
        } else {
            el.style.translate = '';
        }
    });
}

function startGlitch(icon) {
    if (glitchTimer) return;
    glitchIcon = icon;
    icon.style.display = 'none';
    document.body.classList.add('glitching');

    /* -- Capa de color y franjas -- */
    glitchOverlay = document.createElement('div');
    glitchOverlay.className = 'glitch-overlay';
    document.body.appendChild(glitchOverlay);
    for (var b = 0; b < 6; b++) {
        var band = document.createElement('div');
        band.className = 'glitch-band';
        glitchOverlay.appendChild(band);
    }
    shuffleBands();
    glitchBandTimer = setInterval(shuffleBands, 350);

    /* -- Saltos de posición (no con "reducir movimiento") -- */
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        glitchJitterTimer = setInterval(jitterElements, 220);
    }

    /* -- Final programado y ventanas de error: una ráfaga y luego goteo -- */
    glitchTimer = setTimeout(endGlitch, GLITCH_MS);
    for (var i = 0; i < GLITCH_BURST; i++) { setTimeout(spawnError, i * 60); }
    glitchInterval = setInterval(function () {
        for (var j = 0; j < GLITCH_PER_TICK; j++) spawnError();
    }, GLITCH_EVERY);
}

/* -- Lo deja todo como estaba y avisa de que era una broma -- */
function endGlitch() {
    clearInterval(glitchInterval);
    clearInterval(glitchBandTimer);
    clearInterval(glitchJitterTimer);
    clearTimeout(glitchTimer);
    glitchInterval = null;
    glitchBandTimer = null;
    glitchJitterTimer = null;
    glitchTimer = null;

    document.querySelectorAll('.icon, .window, .postit-wrap, .timer-wrap, .moon-wrap').forEach(function (el) {
        el.style.translate = '';
    });
    document.body.classList.remove('glitching');
    if (glitchOverlay) { glitchOverlay.remove(); glitchOverlay = null; }
    document.querySelectorAll('.error-window').forEach(function (w) { w.remove(); });
    if (glitchIcon) { glitchIcon.style.display = ''; glitchIcon = null; }
    openDialog(t('restored_title'), t('restored_text'), [{ label: t('ok') }], false);
}


/* ============================================================================
   ==== 15. TECLADO ====
   Esc cierra el menú contextual y el menú Inicio, y corta el glitch si está
   activo.
   ============================================================================ */

document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    menu.hidden = true;
    closeStart();
    if (glitchTimer) endGlitch();
});


/* ============================================================================
   ==== 16. ARRANQUE ====
   Lo último que se ejecuta: aplica el idioma a todos los textos de la página.
   ============================================================================ */

applyLang();