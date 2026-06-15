// script.js
let currentScore = 0, qIndex = 0, currentQuestions = [], isExamMode = false;
let timerInterval, startTime, panicTimer, panicTimeLeft, combo = 0;
let duelChallengerInfo = null; 
let roundPool = []; 
let nextQuestionTimeout = null; 
let isQcmMode = false;

let isMuted = localStorage.getItem('hvg_muted') === 'true'; 
let sessionXpEarned = 0; 

const initialGameZoneHtml = document.getElementById('game-zone').innerHTML;

function getSafeLocalStorage(key, defaultVal) {
    try {
        const item = localStorage.getItem(key);
        if (!item) return defaultVal;
        const parsed = JSON.parse(item);
        if (Array.isArray(defaultVal) && !Array.isArray(parsed)) return defaultVal;
        if (typeof defaultVal === 'object' && defaultVal !== null && !Array.isArray(defaultVal) && (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))) return defaultVal;
        return parsed;
    } catch (e) {
        return defaultVal;
    }
}

let totalXp = parseInt(localStorage.getItem('hvg_xp')) || 0;
let errorBook = getSafeLocalStorage('hvg_errors', []);
let gamesPlayed = parseInt(localStorage.getItem('hvg_games')) || 0;
let perfectStreaks = parseInt(localStorage.getItem('hvg_perfect')) || 0;
let mistakesByCat = getSafeLocalStorage('hvg_mistakes_cat', { affirmative: 0, negative: 0, interrogative: 0, short: 0, protocol_clash_count: 0 });

const themes = {
    "dualsync": { primary: "#FF5E00", secondary: "#00E5FF", accent: "#AA00FF" },    // Lvl 1 (Corail/Cyan)
    "binarysplit": { primary: "#00FF66", secondary: "#FF007F", accent: "#00FFFF" },  // Lvl 5
    "hybridcore": { primary: "#FFEA00", secondary: "#76FF03", accent: "#D500F9" },   // Lvl 10
    "codemerge": { primary: "#00E5FF", secondary: "#3F51B5", accent: "#FF1744" },    // Lvl 15
    "overclock": { primary: "#FF1744", secondary: "#FFFFFF", accent: "#AA00FF" },    // Lvl 20
    "singularity": { primary: "#FFFFFF", secondary: "#000000", accent: "#FF5E00" }   // Lvl 25
};

const avatarList = [
    { icon: "🧬", name: "Dual Node", lvl: 1 },
    { icon: "🌗", name: "Binary Entity", lvl: 3 },
    { icon: "💾", name: "Protocol Splitter", lvl: 6 },
    { icon: "⚙️", name: "Core Hybrid", lvl: 9 },
    { icon: "🎭", name: "Doppelgänger", lvl: 12 },
    { icon: "🧠", name: "Twin Mind", lvl: 15 },
    { icon: "🎛️", name: "Syntax Bridge", lvl: 18 },
    { icon: "🥷", name: "Code Smuggler", lvl: 21 },
    { icon: "🛰️", name: "Orbit Linker", lvl: 24 },
    { icon: "🤖", name: "Dual Core Android", lvl: 27 },
    { icon: "👑", name: "Master of Duality", lvl: 30 }
];

const menuBaseTexts = {
    "affirmative": "Formes Affirmatives", "negative": "Formes Négatives", "interrogative": "Formes Interrogatives",
    "short": "Réponses brèves", "qcm": "Mode QCM Mixte", "dictation": "🎧 Mode Dictée",
    "daily": "📅 Le Défi du Jour", "random": "Tout mélangé", "revenge": "👿 Revenge Mode", "duel": "⚔️ Mode Défi",
    "lab": "🧪 Dual Core Syntax Lab"
};

const vocabTranslations = {
    "car": "voiture 🚗", "drones": "drones 🛸", "smartphone": "smartphone 📱", "headsets": "casques de réalité virtuelle 🥽",
    "arm": "bras cybernétique 🦾", "tools": "outils laser ⚡", "pass": "carte d'accès/pass 💳", "keys": "clés cryptographiques 🔐",
    "backpack": "sac à dos 🎒", "jackets": "vestes néon 🧥", "laptop": "ordinateur portable 💻", "drives": "disques de sauvegarde 💾",
    "idea": "idée lumineuse 💡", "plans": "plans tactiques 🗺️", "terminal": "terminal informatique 🖥️", "codes": "codes d'accès 🔑",
    "recently": "récemment 📅", "already": "déjà ⏰", "before": "auparavant 🕰️"
};

function verifyStreakOnLoad() {
    let today = new Date().toDateString(); let lastPlayed = localStorage.getItem('hvg_last_played');
    if (lastPlayed && lastPlayed !== today) {
        let yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        if (lastPlayed !== yesterday.toDateString()) localStorage.setItem('hvg_streak', 0);
    }
}
verifyStreakOnLoad();

function openModal(id) { 
    let el = document.getElementById(id); if(el) el.style.display = "block"; 
    if(id === 'stat-modal') renderStats(); 
}
function closeModal(id) { let el = document.getElementById(id); if(el) el.style.display = "none"; }

function toggleExamMode() {
    if(!isExamMode) {
        let pw = prompt("Entrez le mot de passe Professeur (online123) :");
        if(pw === "online123") { isExamMode = true; closeModal('stat-modal'); alert("Mode EXAMEN activé."); resetGame(); }
        else alert("Accès refusé.");
    } else { isExamMode = false; closeModal('stat-modal'); alert("Mode EXAMEN désactivé."); resetGame(); }
}

function applyTheme(themeName) {
    let t = themes[themeName] || themes["dualsync"];
    document.documentElement.style.setProperty('--primary', t.primary);
    document.documentElement.style.setProperty('--secondary', t.secondary);
    document.documentElement.style.setProperty('--accent', t.accent);
}

function syncThemeDropdown() {
    const select = document.getElementById('theme-select'); if(!select) return;
    let currentLvl = calculateCurrentLevel(); let savedTheme = localStorage.getItem('hvg_theme') || "dualsync";
    if (!themes[savedTheme]) savedTheme = "dualsync";

    const themeList = [
        { id: "dualsync", name: "⚡ Dual Sync Core (Base)", lvl: 1 },
        { id: "binarysplit", name: "🌸 Binary Split Matrix", lvl: 5 },
        { id: "hybridcore", name: "🌆 Hybrid Fusion Core", lvl: 10 },
        { id: "codemerge", name: "📟 Code Merge Network", lvl: 15 },
        { id: "overclock", name: "🚨 Core Overclock", lvl: 20 },
        { id: "singularity", name: "👑 Quantum Singularity", lvl: 25 }
    ];
    select.innerHTML = themeList.map(t => {
        let isLocked = currentLvl < t.lvl;
        return `<option value="${t.id}" ${isLocked ? 'disabled' : ''}>${t.name} ${isLocked ? `(🔒 Lvl ${t.lvl})` : ''}</option>`;
    }).join('');
    select.value = savedTheme; applyTheme(savedTheme);
}

function saveTheme() { const select = document.getElementById('theme-select'); if(select) { localStorage.setItem('hvg_theme', select.value); applyTheme(select.value); } }

function playSound(type) {
    if (isMuted || isExamMode) return; 
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator(); const gain = ctx.createGain(); osc.connect(gain); gain.connect(ctx.destination);
        if (type === 'correct') {
            osc.frequency.setValueAtTime(587.33, ctx.currentTime); osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1);
            gain.gain.setValueAtTime(0.08, ctx.currentTime); osc.start(); osc.stop(ctx.currentTime + 0.25);
        } else if (type === 'wrong') {
            osc.frequency.setValueAtTime(220, ctx.currentTime); osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.3);
            gain.gain.setValueAtTime(0.12, ctx.currentTime); osc.start(); osc.stop(ctx.currentTime + 0.3);
        } else if (type === 'levelup') {
            let notes = [261.63, 329.63, 392.00, 523.25];
            notes.forEach((freq, index) => {
                let oscL = ctx.createOscillator(); oscL.connect(gain); oscL.frequency.setValueAtTime(freq, ctx.currentTime + (index * 0.1));
                gain.gain.setValueAtTime(0.08, ctx.currentTime + (index * 0.1)); oscL.start(ctx.currentTime + (index * 0.1)); oscL.stop(ctx.currentTime + (index * 0.1) + 0.2);
            });
        }
    } catch(e) {}
}

function triggerConfetti() { if (typeof confetti === 'function' && !isExamMode) confetti({ particleCount: 25, spread: 35, origin: { y: 0.85 } }); }
function triggerEndConfetti() { if (typeof confetti === 'function' && !isExamMode) confetti({ particleCount: 100, spread: 60, origin: { y: 0.6 } }); }

function getReconstructedSentence(q) {
    if (q.text.includes('[')) {
        return q.text.replace(/\[[^\]]*\]/, q.answer).replace(/\.\.\.\s*/, "");
    }
    return q.text.replace('...', q.answer);
}

function listenSentence() {
    if (!currentQuestions[qIndex]) return;
    try {
        let isDict = (document.getElementById('mode-select').value === 'dictation');
        let textToSpeak = isDict ? getReconstructedSentence(currentQuestions[qIndex]) : currentQuestions[qIndex].text.replace(/\.\.\./g, " blank ").replace(/\[[^\]]*\]/g, " protocol ");
        let msg = new SpeechSynthesisUtterance(textToSpeak); msg.lang = 'en-US'; window.speechSynthesis.speak(msg);
    } catch(e) {}
}

function normalize(str) { return str.toLowerCase().trim().replace(/’/g, "'").replace(/\bdon't\b/g, "don't").replace(/\bdoesn't\b/g, "doesn't").replace(/\bhaven't\b/g, "haven't").replace(/\bhasn't\b/g, "hasn't"); }
function cleanPunctuation(str) { return str.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g,"").replace(/\s{2,}/g," "); }

function getErrorMarkup(userInput, correctAnswer) {
    let html = `<div>Saisie : `;
    for(let i=0; i < userInput.length; i++) {
        if(correctAnswer[i] && userInput[i].toLowerCase() === correctAnswer[i].toLowerCase()) { html += `<span style="color:white">${userInput[i]}</span>`; }
        else { html += `<del>${userInput.substr(i)}</del>`; break; }
    }
    html += ` ➔ Attendu : <ins>${correctAnswer}</ins></div>`; return html;
}

function calculateCurrentLevel() {
    let completedModes = getSafeLocalStorage('hvg_completed_modes', []);
    if (completedModes.length < 6) return 1; 
    return Math.min(30, Math.floor(totalXp / 500) + 1);
}

function triggerLevelUp(lvl) {
    playSound('levelup'); let card = document.getElementById('main-card'); if(card) card.classList.add('level-up-flash');
    triggerConfetti();
    let fb = document.getElementById('feedback'); if(fb) fb.innerHTML = `<h2 style="color:gold; animation:shake 0.5s; font-family:'Orbitron';">⭐ LEVEL UP ! NOYAU ${lvl} ⭐</h2>`;
    setTimeout(() => { if(card) card.classList.remove('level-up-flash'); }, 1500);
}

function updateMenuStateAndColors() {
    let completedModes = getSafeLocalStorage('hvg_completed_modes', []);
    const selectElem = document.getElementById('mode-select'); if (!selectElem) return;
    for (let i = 0; i < selectElem.options.length; i++) {
        let opt = selectElem.options[i]; let val = opt.value;
        if (val === 'revenge' || val === 'duel' || val === 'lab') { opt.style.color = (val === 'revenge' && errorBook.length > 0) ? "#FF4D4D" : "#888888"; continue; }
        if (completedModes.includes(val)) { opt.style.color = "#00FF85"; opt.text = `${menuBaseTexts[val]} (10 Qs) 🟢`; }
        else { opt.style.color = "#FF4D4D"; opt.text = `${menuBaseTexts[val]} (10 Qs) 🔴`; }
    }
}

function syncAvatarDropdown() {
    const select = document.getElementById('avatar-select'); if(!select) return;
    let currentLvl = calculateCurrentLevel(); let savedAv = localStorage.getItem('hvg_selected_avatar') || "🧬";
    if (!avatarList.some(av => av.icon === savedAv)) savedAv = "🧬";

    select.innerHTML = avatarList.map(av => {
        let isLocked = currentLvl < av.lvl;
        return `<option value="${av.icon}" ${isLocked ? 'disabled' : ''}>${av.icon} ${av.name} ${isLocked ? `(🔒 Lvl ${av.lvl})` : ''}</option>`;
    }).join('');
    select.value = savedAv;
}
function saveAvatar() { const select = document.getElementById('avatar-select'); if(select) localStorage.setItem('hvg_selected_avatar', select.value); }

function getAdaptiveQuestion(pool) {
    if (pool.length === 0) return null;
    let hardPattern = /doesn't|haven't|hasn't|does \w+ have|has \w+ got/;
    let filtered = [];
    if (combo >= 3 && !isExamMode) {
        filtered = pool.filter(q => hardPattern.test(normalize(q.answer)));
    } else if (combo === 0 && !isExamMode) {
        filtered = pool.filter(q => !hardPattern.test(normalize(q.answer)));
    }
    let selectionList = (filtered.length > 0) ? filtered : pool;
    let randomIdx = Math.floor(Math.random() * selectionList.length);
    let selectedQ = selectionList[randomIdx];
    let indexInPool = pool.indexOf(selectedQ);
    if (indexInPool > -1) pool.splice(indexInPool, 1);
    return selectedQ;
}

function displaySentenceWithHints(q, isDictMode) {
    let sentElem = document.getElementById('sentence'); if (!sentElem) return;
    document.getElementById('vocab-hint-bar').innerText = ""; 
    if (isDictMode || isExamMode) {
        sentElem.innerText = isDictMode ? "🎧 Écoutez le signal de code et alignez l'énoncé de possession complet !" : q.text;
        return;
    }
    let words = q.text.split(" "); sentElem.innerHTML = ""; 
    words.forEach(w => {
        let cleanWord = w.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?\[\]]/g,"");
        if (vocabTranslations[cleanWord]) {
            let span = document.createElement("span"); span.className = "hint-word"; span.innerText = w + " ";
            span.addEventListener("mouseenter", () => showVocabHint(vocabTranslations[cleanWord]));
            span.addEventListener("click", () => showVocabHint(vocabTranslations[cleanWord]));
            sentElem.appendChild(span);
        } else { sentElem.appendChild(document.createTextNode(w + " ")); }
    });
}
function showVocabHint(translation) { document.getElementById('vocab-hint-bar').innerText = `💡 Matrice de code : ${translation}`; }

function resetGame() {
    if (nextQuestionTimeout) clearTimeout(nextQuestionTimeout); 
    clearInterval(timerInterval); clearInterval(panicTimer);
    let gz = document.getElementById('game-zone'); if(gz) gz.innerHTML = initialGameZoneHtml;
    qIndex = 0; currentScore = 0; combo = 0; duelChallengerInfo = null; sessionXpEarned = 0; 
    const modeSelect = document.getElementById('mode-select'); const mode = modeSelect ? modeSelect.value : 'affirmative';
    let pToggle = document.getElementById('panic-toggle-zone'); let qCounter = document.getElementById('q-counter-zone');
    let timerDisp = document.getElementById('timer'); let audioBtn = document.getElementById('audio-listen-btn');

    if (mode === 'lab') {
        if(pToggle) pToggle.style.display = 'none'; if(qCounter) qCounter.style.display = 'none';
        if(timerDisp) timerDisp.style.display = 'none'; if(audioBtn) audioBtn.style.display = 'none';
        updateProfileUI(); initMorphologyLab(); return;
    } else {
        if(pToggle) pToggle.style.setProperty('display', 'block', 'important');
        if(qCounter) qCounter.style.setProperty('display', 'flex', 'important');
        if(timerDisp) timerDisp.style.setProperty('display', 'block', 'important');
        if(audioBtn) audioBtn.style.setProperty('display', 'inline-block', 'important');
    }

    const isPanicActive = document.getElementById('panic-toggle') ? document.getElementById('panic-toggle').checked : false;
    isQcmMode = (mode === 'qcm');

    let pool = [];
    if (mode === 'duel') {
        let code = prompt("⚔️ Saisissez le jeton réseau de duel de votre partenaire :");
        if (!code) { modeSelect.value = "affirmative"; resetGame(); return; }
        try {
            let decoded = JSON.parse(decodeURIComponent(escape(atob(code)))); duelChallengerInfo = decoded;
            pool = [].concat(...Object.values(questionsData)).filter(q => decoded.qTexts.includes(q.text));
        } catch(e) { alert("Jeton binaire invalide."); modeSelect.value = "affirmative"; resetGame(); return; }
    } else if (mode === 'revenge') {
        pool = [...errorBook]; if(pool.length === 0) { gz.innerHTML = `<p style='padding:20px; font-weight:bold;'>Vos noyaux de code sont synchronisés ! 0 erreur.</p>`; updateProfileUI(); return; }
    } else if (mode === 'random' || mode === 'qcm' || mode === 'dictation') {
        pool = [].concat(...Object.values(questionsData));
    } else if (mode === 'daily') {
        pool = [].concat(...Object.values(questionsData)).sort(() => (new Date().getDate() % 3) - 1.5);
    } else { pool = [...(questionsData[mode] || [])]; }

    roundPool = [...pool]; currentQuestions = [];
    updateProfileUI(); if (!isPanicActive) startNormalTimer();
    loadQuestion();
}

function initMorphologyLab() {
    let sentElem = document.getElementById('sentence'); let intZone = document.getElementById('interaction-zone');
    if(!sentElem || !intZone) return;
    sentElem.innerHTML = `🔬 <span style="color:var(--accent)">Dual Core Syntax Lab</span> : Comparez l'assemblage syntaxique des structures pour un pronom ciblé !`;
    intZone.innerHTML = `
        <select id="lab-pronoun-select" style="margin-bottom:10px;">
            <option value="singular">Singular (He / She / It)</option>
            <option value="plural">Plural / I / You (I / We / They)</option>
        </select>
        <select id="lab-protocol-select" style="margin-bottom:10px;">
            <option value="have">Core A : Protocole [HAVE] standard</option>
            <option value="havegot">Core B : Protocole [HAVE GOT] étendu</option>
        </select>
        <select id="lab-form-select" style="margin-bottom:10px;">
            <option value="aff">Affirmative</option>
            <option value="neg">Negative (Contractée)</option>
        </select>
        <input type="text" id="lab-output-input" placeholder="Compilation de la structure verbale..." autocomplete="off">
        <button class="btn-main" onclick="checkLabDualCore()">Vérifier le Sync <i class="fas fa-flask"></i></button>
    `;
    let inputField = document.getElementById('lab-output-input'); if(inputField) inputField.focus();
}

function checkLabDualCore() {
    let sub = document.getElementById('lab-pronoun-select').value;
    let protocol = document.getElementById('lab-protocol-select').value;
    let form = document.getElementById('lab-form-select').value;
    let userInput = document.getElementById('lab-output-input').value.trim().toLowerCase().replace(/’/g, "'");
    let fb = document.getElementById('feedback');
    if(!userInput || !fb) return;

    let correct = ""; let explanation = "";

    if (protocol === "have") {
        if (sub === "singular") {
            correct = form === "aff" ? "has" : "doesn't have";
            explanation = form === "aff" ? "HAVE standard singulier ➔ has." : "HAVE standard singulier négatif ➔ doesn't + have.";
        } else {
            correct = form === "aff" ? "have" : "don't have";
            explanation = form === "aff" ? "HAVE standard pluriel/I/You ➔ have." : "HAVE standard pluriel négatif ➔ don't + have.";
        }
    } else {
        if (sub === "singular") {
            correct = form === "aff" ? "has got" : "hasn't got";
            explanation = form === "aff" ? "HAVE GOT singulier ➔ has got." : "HAVE GOT singulier négatif ➔ hasn't got.";
        } else {
            correct = form === "aff" ? "have got" : "haven't got";
            explanation = form === "aff" ? "HAVE GOT pluriel/I/You ➔ have got." : "HAVE GOT pluriel négatif ➔ haven't got.";
        }
    }

    if (userInput === correct) {
        fb.innerHTML = `<div class="error-highlight" style="border-left-color:var(--primary); background:rgba(0,255,133,0.04);"><span style="color:var(--primary); font-weight:bold; font-family:'Orbitron'; font-size:1.2rem;">🔬 SYNCHRONISATION REUSSIE !</span><p style="margin:5px 0; font-size:1.1rem;">Structure : <b style="color:var(--primary); text-transform:uppercase;">${correct}</b></p><span style="color:#aaa; font-size:13px;">💡 ${explanation}</span></div>`;
        playSound('correct'); triggerConfetti();
    } else {
        fb.innerHTML = `<div class="error-highlight"><span style="color:var(--error); font-weight:bold; font-family:'Orbitron'; font-size:1.2rem;">💥 PROTOCOLE CORROMPU !</span><p style="margin:5px 0; font-size:1.1rem;">Erreur de routage syntaxique.</p><span style="color:#bbb; font-size:13px;">➔ Attendu : <b>${correct}</b><br>💡 ${explanation}</span></div>`;
        playSound('wrong'); let mainCard = document.querySelector('.container'); if(mainCard) { mainCard.style.animation = "shake 0.4s"; setTimeout(() => mainCard.style.animation = "", 400); }
    }
}

function startNormalTimer() {
    startTime = Date.now();
    timerInterval = setInterval(() => {
        let elapsed = Math.floor((Date.now() - startTime) / 1000);
        let mins = Math.floor(elapsed / 60).toString().padStart(2, '0'); let secs = (elapsed % 60).toString().padStart(2, '0');
        let timerDisp = document.getElementById('timer'); if(timerDisp) timerDisp.innerText = `${mins}:${secs}`;
    }, 1000);
}

function startPanicCountdown() {
    clearInterval(panicTimer); panicTimeLeft = 8;
    const timerDisplay = document.getElementById('timer'); const pBar = document.getElementById('progress');
    if(timerDisplay) { timerDisplay.innerText = "00:08"; timerDisplay.classList.add('panic-text'); }
    if(pBar) pBar.classList.add('panic');
    panicTimer = setInterval(() => {
        panicTimeLeft--; if(timerDisplay) timerDisplay.innerText = `00:0${panicTimeLeft}`; if(pBar) pBar.style.width = `${(panicTimeLeft / 8) * 100}%`;
        if (panicTimeLeft <= 0) { clearInterval(panicTimer); handleCheck(""); }
    }, 1000);
}

function generateQcmOptions(correctAnswer) {
    let fakes = new Set(); fakes.add(correctAnswer);
    let norm = correctAnswer.toLowerCase();
    
    if (norm === "have" || norm === "has") { fakes.add("have got"); fakes.add("has got"); fakes.add("do"); fakes.add("does"); }
    else if (norm === "have got" || norm === "has got") { fakes.add("have"); fakes.add("has"); fakes.add("got"); fakes.add("is got"); }
    else if (norm === "don't have" || norm === "doesn't have") { fakes.add("haven't got"); fakes.add("hasn't got"); fakes.add("haven't"); }
    else if (norm === "haven't got" || norm === "hasn't got") { fakes.add("don't have"); fakes.add("doesn't have"); fakes.add("don't got"); }
    else if (norm === "do" || norm === "does") { fakes.add("have"); fakes.add("has"); fakes.add("haven't"); fakes.add("hasn't"); }
    else if (norm === "don't" || norm === "doesn't") { fakes.add("haven't"); fakes.add("hasn't"); fakes.add("haven't got"); }
    else if (norm.includes("have")) { fakes.add(correctAnswer.replace(/have/i, "have got")); fakes.add(correctAnswer.replace(/have/i, "has")); }
    else if (norm.includes("has")) { fakes.add(correctAnswer.replace(/has/i, "has got")); fakes.add(correctAnswer.replace(/has/i, "have")); }

    while(fakes.size < 4) { fakes.add("had"); fakes.add("having"); }
    return Array.from(fakes).sort(() => Math.random() - 0.5);
}

function loadQuestion() {
    if (qIndex >= 10 || (qIndex > 0 && roundPool.length === 0 && !currentQuestions[qIndex])) { endGame(); return; }
    const isPanicActive = document.getElementById('panic-toggle') ? document.getElementById('panic-toggle').checked : false;
    let pBar = document.getElementById('progress'); let timerDisp = document.getElementById('timer');
    if(pBar) pBar.classList.remove('panic'); if(timerDisp) timerDisp.classList.remove('panic-text');
    if (!isPanicActive && pBar) pBar.style.width = `${(qIndex / 10) * 100}%`;
    else if(isPanicActive) startPanicCountdown();
    
    if (!currentQuestions[qIndex]) {
        let matchedQ = getAdaptiveQuestion(roundPool);
        if (!matchedQ) { endGame(); return; }
        currentQuestions.push(matchedQ);
    }
    const q = currentQuestions[qIndex];
    let curQElem = document.getElementById('current-q'); let fbElem = document.getElementById('feedback'); let comboElem = document.getElementById('combo-display');
    if(curQElem) curQElem.innerText = qIndex + 1; if(fbElem) fbElem.innerHTML = "";
    if(comboElem) comboElem.innerText = (combo > 2 && !isExamMode) ? `x${combo >= 5 ? 3 : 2} 🔥` : "";

    const mode = document.getElementById('mode-select').value; displaySentenceWithHints(q, mode === 'dictation');
    if (mode === 'dictation') setTimeout(listenSentence, 400);
    const intZone = document.getElementById('interaction-zone'); if(!intZone) return;

    if (isQcmMode) {
        let options = generateQcmOptions(q.answer); intZone.innerHTML = `<div class="options-grid"></div>`;
        let grid = intZone.querySelector('.options-grid');
        options.forEach(opt => { 
            let btn = document.createElement('button'); btn.innerText = opt; btn.addEventListener('click', () => handleCheck(opt)); grid.appendChild(btn);
        });
    } else {
        intZone.innerHTML = `<input type="text" id="answer-input" placeholder="${mode==='dictation'?'Compilez l\'énoncé binaire complet...':'Réponse...'}" autocomplete="off"><button class="btn-main" id="btn-validate-text">Vérifier <i class="fas fa-bolt"></i></button>`;
        let inputField = document.getElementById('answer-input'); let valBtn = document.getElementById('btn-validate-text');
        if(valBtn) valBtn.addEventListener('click', () => handleCheck());
        if(inputField) { inputField.focus(); inputField.addEventListener("keypress", (e) => { if(e.key === "Enter") handleCheck(); }); }
    }
}

function handleCheck(qcmValue = null) {
    clearInterval(panicTimer); if (!currentQuestions[qIndex]) return;
    const q = currentQuestions[qIndex]; const fb = document.getElementById('feedback'); const inputField = document.getElementById('answer-input');
    const rawInput = qcmValue !== null ? qcmValue : (inputField ? inputField.value : ""); const mode = document.getElementById('mode-select').value;
    
    let cleanInput = normalize(rawInput); let cleanAnswer = normalize(q.answer);
    if (mode === 'dictation') { cleanInput = cleanPunctuation(normalize(rawInput)); cleanAnswer = cleanPunctuation(normalize(getReconstructedSentence(q))); }
    const oldLvl = calculateCurrentLevel();

    if (cleanInput === cleanAnswer) {
        combo++; currentScore++; let mult = (combo >= 5) ? 3 : (combo >= 3) ? 2 : 1; if (isExamMode) mult = 1; totalXp += (10 * mult); sessionXpEarned += (10 * mult); 
        if(!isExamMode && fb) { fb.innerHTML = `<span style="color:var(--primary); font-weight:bold;">🔥 SYNC ETABLI ! ${mult > 1 ? '(COMBO x'+mult+')' : '(+10 XP)'}</span>`; playSound('correct'); triggerConfetti(); }
        errorBook = errorBook.filter(item => item.text !== q.text);
    } else {
        combo = 0; let catKey = (mode === 'random' || mode === 'qcm' || mode === 'daily' || mode === 'dictation') ? 'affirmative' : mode;
        if(mistakesByCat[catKey] !== undefined) mistakesByCat[catKey]++;
        if ((q.text.includes("[HAVE]") && (cleanInput.includes("got"))) || (q.text.includes("[HAVE GOT]") && !cleanInput.includes("got") && mode !== "short")) mistakesByCat.protocol_clash_count++;
        if(!isExamMode && fb) {
            let targetAnswer = (mode === 'dictation') ? getReconstructedSentence(q) : q.answer;
            let errorMarkup = isQcmMode ? `Sélection : <span style="color:var(--error)">${rawInput || "Chrono expiré"}</span> ➔ Attendu : <b style="color:var(--primary)">${q.answer}</b>` : getErrorMarkup(rawInput, targetAnswer);
            fb.innerHTML = `<div class="error-highlight">${errorMarkup}</div><div style="color:#aaa; font-size:13px; margin-top:4px;">💡 ${q.rule}</div>`;
            playSound('wrong'); let mainCard = document.querySelector('.container'); if(mainCard) { mainCard.style.animation = "shake 0.4s"; setTimeout(() => mainCard.style.animation = "", 400); }
        } else if(fb) fb.innerHTML = `<span style="color:var(--secondary)">Rapport compilé.</span>`;
        if (!errorBook.some(item => item.text === q.text)) errorBook.push(q);
    }
    localStorage.setItem('hvg_xp', totalXp); localStorage.setItem('hvg_errors', JSON.stringify(errorBook)); localStorage.setItem('hvg_mistakes_cat', JSON.stringify(mistakesByCat));
    const newLvl = calculateCurrentLevel(); if(newLvl > oldLvl && !isExamMode) setTimeout(() => { triggerLevelUp(newLvl); }, 400);
    updateProfileUI(); qIndex++; 
    nextQuestionTimeout = setTimeout(loadQuestion, isExamMode ? 600 : (cleanInput === cleanAnswer ? 1200 : 4500));
}

function updateProfileUI() {
    let currentLvl = calculateCurrentLevel(); let completedModes = getSafeLocalStorage('hvg_completed_modes', []);
    let xpInCurrentLvl = totalXp % 500; let currentStreak = localStorage.getItem('hvg_streak') || 0;
    let lvlElem = document.getElementById('player-lvl'); if(lvlElem) lvlElem.innerText = `LVL ${currentLvl}`;
    let streakElem = document.getElementById('streak-display'); if(streakElem) streakElem.innerText = `${currentStreak} 🔥`;
    const xpTextElem = document.getElementById('player-xp-text');
    if (xpTextElem) {
        if (completedModes.length < 6) { xpTextElem.innerText = `${totalXp} XP (Bloqué Lvl 1 : Stabilisez ${6 - completedModes.length} flux de données binaires 🔴)`; xpTextElem.style.color = "var(--error)"; }
        else { xpTextElem.innerText = currentLvl === 30 ? `${totalXp} XP (MAX)` : `${xpInCurrentLvl} / 500 XP`; xpTextElem.style.color = "var(--primary)"; }
    }
    syncAvatarDropdown(); syncThemeDropdown(); updateMenuStateAndColors(); renderBadgesAndLeaderboard();
}

function renderBadgesAndLeaderboard() {
    let currentLvl = calculateCurrentLevel(); let totalUnlockedBadges = 0;
    for (let l = 1; l <= 30; l++) { if (currentLvl >= l) totalUnlockedBadges++; if (currentLvl >= l && perfectStreaks >= l) totalUnlockedBadges++; if (currentLvl >= l && gamesPlayed >= l * 2) totalUnlockedBadges++; }
    const bZone = document.getElementById('badges');
    if(bZone) bZone.innerHTML = `<div style="width:100%; margin-bottom:5px; font-weight:bold; color:var(--primary); font-family:'Orbitron'; font-size:0.85rem;">Matrices stabilisées : ${totalUnlockedBadges} / 90</div><span class="badge-item unlocked">Sync: Lvl ${currentLvl} 🥉</span><span class="badge-item ${perfectStreaks >= currentLvl ? 'unlocked' : ''}">Binaire (${perfectStreaks}/${currentLvl}) 🥈</span><span class="badge-item ${gamesPlayed >= currentLvl * 2 ? 'unlocked' : ''}">Operator (${gamesPlayed}/${currentLvl * 2}) 🥇</span>`;
    let highscores = getSafeLocalStorage('hvg_lb', []); const lbZone = document.getElementById('leaderboard');
    if(lbZone) lbZone.innerHTML = highscores.slice(0, 10).map((s, idx) => `<li><span>#${idx+1} ${s.mode}</span><b style="color:var(--primary)">${s.score}/10 (${s.time})</b></li>`).join('') || `<li><span style="opacity:0.5">Aucune signature de synchronisation trouvée.</span></li>`;
}

function renderStats() {
    const container = document.getElementById('stats-container'); if (!container) return;
    let diag = (mistakesByCat.protocol_clash_count > 4) ? "⚠️ Collision de protocole ! Vous confondez le noyau HAVE (qui requiert do/does/don't) et le noyau HAVE GOT (qui requiert have/has/haven't)." : (mistakesByCat.short > 4) ? "⚠️ Interférences sur les réponses brèves. Rappel absolu : pas de 'got' après Yes ou No !" : (gamesPlayed === 0) ? "Spectre binaire vide. Initialisez une session d'analyse !" : "✅ Indice de synchronisation harmonieux. Routage des deux noyaux parfait.";
    let xpHistory = getSafeLocalStorage('hvg_xp_history', []); let displayHistory = [...xpHistory];
    while(displayHistory.length < 7) displayHistory.unshift(0);
    let maxXp = Math.max(...displayHistory, 100); 
    let chartHtml = `<h3 style="color:white; font-family:'Orbitron'; margin-top:25px; font-size:1rem; border-bottom:1px solid #222230; padding-bottom:6px; letter-spacing:0.5px;">📈 Intensité de routage asynchrone (7 Sessions)</h3><div style="display:flex; align-items:flex-end; justify-content:space-between; height:100px; background:var(--surface-input); padding:20px 10px 5px 10px; border-radius:14px; border:1px solid #222230; margin-top:12px; gap:6px;">`;
    displayHistory.forEach((xp, idx) => {
        let heightPercent = (xp / maxXp) * 100;
        chartHtml += `<div style="display:flex; flex-direction:column; align-items:center; height:100%; justify-content:flex-end; flex:1;"><span style="font-size:10px; font-family:'Orbitron'; color:var(--primary); margin-bottom:2px; font-weight:700;">${xp}</span><div style="width:100%; height:${heightPercent}%; background:linear-gradient(to top, var(--secondary), var(--primary)); border-radius:4px 4px 0 0; box-shadow: 0 0 8px rgba(255,94,0,0.15); min-height:2px;"></div><span style="font-size:9px; color:#555566; margin-top:3px; font-weight:700;">S${idx+1}</span></div>`;
    });
    chartHtml += `</div>`;
    container.innerHTML = `<div class="rule-card" style="border-color:var(--accent); margin-top:10px;"><h3>🩺 Analyse de Conduite Binaire (Prof)</h3><p>${diag}</p></div><div class="stat-line"><span>Erreurs - Profils Affirmatifs</span><span style="color:var(--error)">${mistakesByCat.affirmative}</span></div><div class="stat-line"><span>Erreurs - Profils Négatifs</span><span style="color:var(--error)">${mistakesByCat.negative}</span></div><div class="stat-line"><span>Erreurs - Profils Interrogatifs</span><span style="color:var(--error)">${mistakesByCat.interrogative}</span></div><div class="stat-line"><span>Collisions directes HAVE / GOT</span><span style="color:var(--accent)">${mistakesByCat.protocol_clash_count}</span></div><div class="stat-line"><span>Total d'alignements accomplis</span><span style="color:var(--secondary)">${gamesPlayed}</span></div>${chartHtml}`;
}

function copyScoreToClipboard(textToCopy) { navigator.clipboard.writeText(textToCopy).then(() => { alert("Données dupliquées dans le terminal !"); }); }
function checkDailyStreak() { let today = new Date().toDateString(); let lastPlayed = localStorage.getItem('hvg_last_played'); let streak = parseInt(localStorage.getItem('hvg_streak')) || 0; if (lastPlayed) { if (lastPlayed === today) return; let yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1); if (lastPlayed === yesterday.toDateString()) streak++; else streak = 1; } else { streak = 1; } localStorage.setItem('hvg_streak', streak); localStorage.setItem('hvg_last_played', today); }
function exportSave() { let keys = ['hvg_xp', 'hvg_errors', 'hvg_games', 'hvg_perfect', 'hvg_mistakes_cat', 'hvg_completed_modes', 'hvg_streak', 'hvg_last_played', 'hvg_theme', 'hvg_selected_avatar', 'hvg_lb', 'hvg_xp_history', 'hvg_muted']; let data = {}; keys.forEach(k => { data[k] = localStorage.getItem(k); }); let base64Code = btoa(unescape(encodeURIComponent(JSON.stringify(data)))); prompt("Copiez ce code de synchronisation externe Cloud :", base64Code); }

function importSave() { 
    let code = prompt("Collez votre code de synchronisation externe Cloud :"); if (!code) return; 
    try { 
        let jsonStr = decodeURIComponent(escape(atob(code))); let data = JSON.parse(jsonStr); 
        Object.keys(data).forEach(k => { if (data[k] !== null && data[k] !== undefined) localStorage.setItem(k, data[k]); }); 
        alert("Noyaux de sauvegarde synchronisés !"); location.reload(); 
    } catch(e) { alert("Code de maillage invalide."); } 
}

function resetAllStats() { 
    if(confirm("Émonder l'entièreté des structures mémorielles de l'élève ? Cette action est irréversible.")) { 
        let keys = ['hvg_xp', 'hvg_errors', 'hvg_games', 'hvg_perfect', 'hvg_mistakes_cat', 'hvg_completed_modes', 'hvg_streak', 'hvg_last_played', 'hvg_theme', 'hvg_selected_avatar', 'hvg_lb', 'hvg_xp_history', 'hvg_muted']; 
        keys.forEach(k => localStorage.removeItem(k)); alert("Matrices mémorielles entièrement purgées !"); location.reload(); 
    } 
}

function toggleMute() { isMuted = !isMuted; localStorage.setItem('hvg_muted', isMuted); updateAudioButtonUI(); }
function updateAudioButtonUI() { const btn = document.getElementById('audio-toggle-btn'); if (!btn) return; if (isMuted) { btn.innerHTML = `<i class="fas fa-volume-mute" style="color: var(--error);"></i>`; btn.style.borderColor = 'var(--error)'; } else { btn.innerHTML = `<i class="fas fa-volume-up" style="color: var(--primary);"></i>`; btn.style.borderColor = '#2a2a38'; } }

function endGame() {
    if (nextQuestionTimeout) clearTimeout(nextQuestionTimeout); clearInterval(timerInterval); clearInterval(panicTimer);
    let pBar = document.getElementById('progress'); if(pBar) pBar.style.width = "100%";
    let timerDisp = document.getElementById('timer'); const finalTime = timerDisp ? timerDisp.innerText : "00:00";
    const selectElem = document.getElementById('mode-select'); const mode = selectElem ? selectElem.value : 'affirmative';
    let modeName = selectElem ? selectElem.options[selectElem.selectedIndex].text.split('(')[0].trim() : 'Alignement';
    const isPanicActive = document.getElementById('panic-toggle') ? document.getElementById('panic-toggle').checked : false;
    
    gamesPlayed++; localStorage.setItem('hvg_games', gamesPlayed);
    if (currentScore === 10) { perfectStreaks++; localStorage.setItem('hvg_perfect', perfectStreaks); if(!isExamMode) triggerEndConfetti(); }
    const oldLvl = calculateCurrentLevel();
    if (mode !== 'revenge' && mode !== 'duel') {
        let done = getSafeLocalStorage('hvg_completed_modes', []);
        if (!done.includes(mode)) { done.push(mode); localStorage.setItem('hvg_completed_modes', JSON.stringify(done)); }
    }
    checkDailyStreak();
    let xpHistory = getSafeLocalStorage('hvg_xp_history', []); xpHistory.push(sessionXpEarned); if (xpHistory.length > 7) xpHistory.shift();
    localStorage.setItem('hvg_xp_history', JSON.stringify(xpHistory));

    let highscores = getSafeLocalStorage('hvg_lb', []);
    highscores.push({ mode: modeName + (isPanicActive ? " 🚨" : ""), score: currentScore, time: finalTime, timestamp: Date.now() });
    highscores.sort((a, b) => b.score - a.score || a.time.localeCompare(b.time)); localStorage.setItem('hvg_lb', JSON.stringify(highscores));
    const newLvl = calculateCurrentLevel(); if(newLvl > oldLvl && !isExamMode) setTimeout(() => { triggerLevelUp(newLvl); }, 400);
    
    let diagMsg = mistakesByCat.protocol_clash_count > 3 ? "Axe:ClashHaveGot" : mistakesByCat.short > 3 ? "Axe:GotShortAnswer" : "Homogène";
    let shareText = `[HAVE VS HAVE GOT SYNTAX SPLIT] EXAM:${isExamMode?'OUI':'NON'} | Échelon Opérateur Lvl:${newLvl} | Segment: ${modeName} | Résonance: ${currentScore}/10 | Horloge: ${finalTime} | Profil:${diagMsg} | Clé: HVG-${totalXp}X`;
    let duelCode = btoa(unescape(encodeURIComponent(JSON.stringify({ challenger: localStorage.getItem('hvg_selected_avatar') || "🧬", score: currentScore, time: finalTime, qTexts: currentQuestions.map(q => q.text) }))));

    let gz = document.getElementById('game-zone');
    if(gz) {
        let endHtml = ``;
        if (mode === 'duel' && duelChallengerInfo) {
            let isWinner = (currentScore > duelChallengerInfo.score) || (currentScore === duelChallengerInfo.score && finalTime <= duelChallengerInfo.time);
            endHtml += `<h2 style="color:${isWinner?'var(--primary)':'var(--error)'}; font-family:'Orbitron'; margin-top:20px;">⚔️ ${isWinner ? 'DOUBLE ROUTAGE PARFAIT ! 🎉' : 'DÉCONNEXION SYNTAXIQUE 💀'}</h2><p style="font-size:1.15rem;">Votre signature : <b>${currentScore}/10</b> (${finalTime})</p><p style="font-size:1.15rem; color:#888;">Adversaire ${duelChallengerInfo.challenger} : <b>${duelChallengerInfo.score}/10</b> (${duelChallengerInfo.time})</p>`;
        } else {
            endHtml += `<h2 style="color:var(--primary); font-family:'Orbitron'; margin-top:20px;">🎮 ${isExamMode ? 'EXAMEN BINAISÉ SÉCURISÉ' : 'CYCLE DE SYNCHRONISATION'} TERMINÉ !</h2><p style="font-size:1.2rem;">Matrices validées : <b style="color:var(--primary)">${currentScore} / 10</b></p><p>Temps de traitement : <b style="color:var(--secondary)">${finalTime}</b></p>`;
        }
        endHtml += `<button class="btn-main" id="btn-restart-game">REINITIALISER LES NOYAUX</button><button class="btn-main btn-share" style="background:#1c1a24; border-color:var(--accent); color:var(--accent);" onclick="copyScoreToClipboard('${duelCode}')"><i class="fas fa-hand-fist"></i> SYNCHRONISER UN DUEL RÉSEAU (Ami)</button><button class="btn-main btn-share" onclick="copyScoreToClipboard('${shareText}')"><i class="fas fa-copy"></i> COPIER LE MANIFESTE EVALUATEUR (Prof)</button>`;
        gz.innerHTML = endHtml; let rBtn = document.getElementById('btn-restart-game'); if(rBtn) rBtn.addEventListener('click', () => resetGame());
    }
    updateProfileUI();
}

updateAudioButtonUI();
resetGame();