const canvas = document.getElementById("gameMap");
const ctx = canvas.getContext("2d");

let gameMode = ""; 
let currentLevel = 1;
let difficultyMult = 1.0;
let startTime = 0;

let player = { 
    oro: 1000, // Partenza facilitata
    forza: 10, 
    reclute: 200, 
    lvlArmi: 1, 
    lvlEco: 1, 
    renditaAttuale: 0 
};

let nemico = { color: "rgba(180, 0, 0, 0.4)" };
let costoArmi = 250;
let costoEco = 400;
let oraGiorno = true;
let mondo = [];

const imgMappa = new Image();
imgMappa.src = 'mappa_background.png'; 

function startMode(mode) {
    gameMode = mode;
    document.getElementById("home-menu").style.display = "none";
    document.getElementById("gameMap").style.display = "block";
    document.getElementById("side-panel").style.display = "flex";
    document.getElementById("ui-top").style.display = "flex";
    
    startTime = Date.now();
    initMappa();
    
    setInterval(aggiornaEconomia, 1000);
    setInterval(() => { oraGiorno = !oraGiorno; }, 25000);
    
    if(mode === 'loop') {
        setInterval(() => { difficultyMult += 0.2; }, 30000);
    }
    
    setInterval(logicaIA, 14000 / difficultyMult);
    gameLoop();
}

function initMappa() {
    const zone = [
        { x: 230, y: 150, r: 45, req: 50 },
        { x: 280, y: 300, r: 40, req: 65 },
        { x: 420, y: 200, r: 45, req: 100 },
        { x: 550, y: 100, r: 50, req: 120 },
        { x: 450, y: 380, r: 35, req: 40 },
        { x: 130, y: 430, r: 45, req: 85 },
        { x: 300, y: 530, r: 55, req: 95 },
        { x: 850, y: 520, r: 40, req: 110 },
        { x: 750, y: 250, r: 75, req: 300 } 
    ];
    
    let baseReqMult = (gameMode === 'levels') ? (1 + (currentLevel * 0.2)) : 1;

    mondo = zone.map(z => ({ 
        ...z, owner: null, progress: 0, siege: false, 
        currentReq: Math.floor(z.req * baseReqMult),
        renditaBase: Math.floor(25 + (z.req / 3)), // Guadagno aumentato
        perdita: Math.floor(z.req / 5)
    }));
    
    mondo[8].owner = "Nemico";
}

function aggiornaEconomia() {
    let tot = 0;
    mondo.forEach(t => { 
        if(t.owner === "Player") {
            tot += Math.floor(t.renditaBase * (1 + (player.lvlEco - 1) * 0.40)); 
        }
    });
    player.oro += tot;
    player.renditaAttuale = tot;
    
    document.getElementById("top-oro").innerText = "💰 " + Math.floor(player.oro).toLocaleString();
    document.getElementById("top-forza").innerText = Math.floor(player.forza).toLocaleString() + " ⚔️";
    document.getElementById("txt-reclute").innerText = Math.floor(player.reclute);
    document.getElementById("txt-rendita").innerText = "+$" + tot + "/s";
    
    if(gameMode === 'levels') checkVittoriaLivello();
}

function checkVittoriaLivello() {
    let posseduti = mondo.filter(t => t.owner === "Player").length;
    if(posseduti >= mondo.length - 1) {
        if(currentLevel < 5) {
            // TASSA DEL 30% SULL'ORO POSSEDUTO
            let tassa = Math.floor(player.oro * 0.30);
            player.oro -= tassa;
            
            currentLevel++;
            alert(`LIVELLO SUPERATO!\nPagati ${tassa} 💰 di tasse (30%) per passare al Livello ${currentLevel}.`);
            
            initMappa();
            aggiornaEconomia();
        } else {
            alert("HAI CONQUISTATO IL MONDO!");
            location.reload();
        }
    }
}

function gameLoop() {
    draw();
    requestAnimationFrame(gameLoop);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (imgMappa.complete) ctx.drawImage(imgMappa, 0, 0, canvas.width, canvas.height);
    if (!oraGiorno) { ctx.fillStyle = "rgba(0, 0, 40, 0.45)"; ctx.fillRect(0, 0, canvas.width, canvas.height); }

    mondo.forEach(t => {
        ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
        if(t.owner === "Player") ctx.fillStyle = "rgba(0, 210, 255, 0.25)";
        else if(t.owner === "Nemico") ctx.fillStyle = nemico.color;
        else ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
        ctx.fill();
        ctx.strokeStyle = t.siege ? "#ffd700" : "rgba(255,255,255,0.15)";
        ctx.lineWidth = t.siege ? 4 : 1;
        ctx.stroke();

        ctx.textAlign = "center"; ctx.font = "bold 13px sans-serif";
        if(t.owner === "Player") {
            let r = Math.floor(t.renditaBase * (1 + (player.lvlEco - 1) * 0.40));
            ctx.fillStyle = "#00ff00"; ctx.fillText("💰 +" + r, t.x, t.y + 5);
        } else if(!t.siege) {
            ctx.fillStyle = t.owner === "Nemico" ? "#ff4444" : "#ffd700";
            ctx.fillText("🛡️ " + Math.floor(t.currentReq), t.x, t.y + 5);
        }

        if (t.siege) {
            ctx.beginPath(); 
            ctx.arc(t.x, t.y, t.r, -Math.PI/2, (-Math.PI/2) + (Math.PI*2 * (t.progress/100)));
            ctx.strokeStyle = "#ffd700"; ctx.lineWidth = 6; ctx.stroke();
        }
    });

    disegnaInfoSotto();
}

function disegnaInfoSotto() {
    ctx.save();
    ctx.font = "bold 17px 'Segoe UI'";
    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.textAlign = "center";
    
    let info = (gameMode === 'loop') ? 
        `⏱️ TEMPO: ${Math.floor((Date.now() - startTime)/1000)}s  |  🔥 DIFFICOLTÀ: x${difficultyMult.toFixed(1)}` : 
        `🏆 LIVELLO: ${currentLevel} / 5  |  🚩 OBIETTIVO: CONQUISTA`;
    
    // Testo in basso al centro
    ctx.fillText(info, canvas.width / 2, canvas.height - 25);
    
    // Giorno/Notte a sinistra
    ctx.font = "20px serif";
    ctx.fillStyle = oraGiorno ? "#ffcc00" : "#4444ff";
    ctx.fillText(oraGiorno ? "☀️ GIORNO" : "🌙 NOTTE", 85, canvas.height - 25);
    ctx.restore();
}

canvas.addEventListener("click", (e) => {
    const r = canvas.getBoundingClientRect();
    const mx = e.clientX - r.left; const my = e.clientY - r.top;
    mondo.forEach(t => {
        const d = Math.sqrt((mx - t.x)**2 + (my - t.y)**2);
        if (d < t.r && player.reclute >= t.currentReq) avviaConquista(t, "Player");
    });
});

function avviaConquista(t, fazione) {
    if(t.siege || t.owner === fazione) return;
    t.siege = true; t.progress = 0;
    let ms = fazione === "Player" ? (50 / player.lvlArmi) : (50 * difficultyMult);
    let timer = setInterval(() => {
        t.progress += 2;
        if(t.progress >= 100) {
            clearInterval(timer);
            t.owner = fazione; t.siege = false;
            if(fazione === "Player") { 
                player.oro += 250; 
                player.reclute -= t.perdita; 
            }
        }
    }, ms);
}

function potenziaArmi() {
    if(player.oro >= costoArmi) {
        player.oro -= costoArmi; player.lvlArmi++; player.forza += 35; costoArmi += 150;
        document.getElementById("costo-armi").innerText = costoArmi;
        document.getElementById("lvl-armi").innerText = player.lvlArmi;
    }
}

function potenziaEconomia() {
    if(player.oro >= costoEco) {
        player.oro -= costoEco; player.lvlEco++; costoEco = Math.floor(costoEco * 1.5);
        document.getElementById("costo-eco").innerText = costoEco;
        document.getElementById("lvl-eco").innerText = player.lvlEco;
        aggiornaEconomia();
    }
}

function addestraTruppe() {
    if(player.oro >= 500) { player.oro -= 500; player.reclute += 5; }
}

function logicaIA() {
    let b = mondo.filter(t => t.owner !== "Nemico" && !t.siege);
    if(b.length > 0) avviaConquista(b[Math.floor(Math.random()*b.length)], "Nemico");
}