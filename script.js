// --- CẤU HÌNH ---
const modes = {
    focus: 0.05,
    short: 0.05,
    long: 15
};

let currentMode = 'focus';
let timeLeft = modes.focus * 60;
let timerId = null;
let sessionsCount = 0; // Đếm số phiên để biết khi nào Long Break

var alarmSound = new Audio("./small_break.mp3");
// Lấy dữ liệu
let activityLog = JSON.parse(localStorage.getItem('piFocusLogs')) || {};

// DOM Elements
const timerDisplay = document.getElementById('timer');
const btnToggle = document.getElementById('btn-toggle');
const root = document.documentElement;

// --- HÀM HỖ TRỢ ---

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function formatDuration(totalMinutes) {
    if (totalMinutes === 0) return "0m";
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// Cập nhật giao diện
function updateDisplay() {
    timerDisplay.innerText = formatTime(timeLeft);
    document.title = `${formatTime(timeLeft)} - Pi Focus`;

    // Cập nhật số phiên (1/4, 2/4...) vào đúng chỗ
    const elSession = document.getElementById('val-session-count');
    if (elSession) {
        // Logic: Lấy số dư chia 4. Nếu dư 0 mà count > 0 thì là phiên thứ 4
        let current = sessionsCount % 4;
        if (current === 0 && sessionsCount > 0) current = 4;
        // Nếu vừa reset chu trình thì hiện 0/4 hoặc 4/4 tùy ý, ở đây để 0/4 khi mới bắt đầu
        if (sessionsCount === 0) current = 0;
        
        elSession.innerText = `${current} / 4`;
    }
}

function fireWork(){
    // 2. Bắn pháo giấy (Confetti)
    // Bắn đợt 1
    confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 }
    });
    
    // Bắn đợt 2 sau 0.5s
    setTimeout(() => {
        confetti({
            particleCount: 100,
            angle: 120,
            spread: 55,
            origin: { x: 1 }
        });
        confetti({
            particleCount: 100,
            angle: 60,
            spread: 55,
            origin: { x: 0 }
        });
    }, 500);
}
function popUp1(){
    Swal.fire({
        background: '#19191a',  
        color: '#ffffff',
        title: 'You done.',
        text: 'Time for water, dude !',
        icon: 'success', 
        confirmButtonText: 'OK',
        confirmButtonColor: '#6730d6ff', 
    })
}
function popUp2(){
        Swal.fire({
        background: '#19191a',  
        color: '#ffffff',
        title: 'You done.',
        text: 'Have a walk bae, you tried !',
        icon: 'success', 
        confirmButtonText: 'OK',
        confirmButtonColor: '#6730d6ff', 
    })
}
function popUpback(){
        Swal.fire({
        background: '#19191a',  
        color: '#ffffff',
        title: 'FOCUS',
        text: 'Back to work, man!!!',
        confirmButtonText: 'OK',
        confirmButtonColor: '#6730d6ff', 
        })
}



// --- LOGIC CHÍNH ---

function switchMode(mode) {
    clearInterval(timerId);
    timerId = null;
    currentMode = mode;
    timeLeft = modes[mode] * 60;

    // Active Tabs
    ['focus', 'short', 'long'].forEach(m => {
        document.getElementById(`btn-${m}`).classList.toggle('active', m === mode);
    });

    // Đổi màu
    if (mode === 'focus') root.style.setProperty('--primary-color', 'var(--color-focus)');
    if (mode === 'short') root.style.setProperty('--primary-color', 'var(--color-short)');
    if (mode === 'long') root.style.setProperty('--primary-color', 'var(--color-long)');

    btnToggle.innerText = "START";
    updateDisplay();
}

function toggleTimer() {
    if (timerId) {
        clearInterval(timerId);
        timerId = null;
        btnToggle.innerText = "START";
    } else {
        btnToggle.innerText = "PAUSE";
        timerId = setInterval(() => {
            timeLeft--;
            if (timeLeft < 0) timeLeft = 0;
            updateDisplay();

            if (timeLeft <= 0) {
                finishSession();
            }
        }, 1000);
    }
}


// TỰ ĐỘNG CHUYỂN CHẾ ĐỘ
function finishSession() {
    clearInterval(timerId);
    timerId = null;

    // 1. Nếu xong phiên làm việc (Focus)
    if (currentMode === 'focus') {
        saveLog(); 
        sessionsCount++; 
        updateDisplay(); 

        if (sessionsCount % 4 === 0) {
            switchMode('long');
            setTimeout(() => {
                alarmSound.play().catch(() => {});
                popUp2();
                fireWork();
                toggleTimer(); 
            }, 50);
        } else {
            switchMode('short');
            setTimeout(() => {
                alarmSound.play().catch(() => {});
                popUp1();
                fireWork();
                toggleTimer(); 
            }, 50);
        }
    } 
    // 2. Nếu xong giờ nghỉ 
    else {
        switchMode('focus');
        setTimeout(() => {
            alarmSound.play().catch(() => {});
            popUpback();
            toggleTimer(); 
        }, 50);
    }
}



// --- LOGIC DATA & HEATMAP ---

function saveLog() {
    const today = new Date().toISOString().split('T')[0];
    activityLog[today] = (activityLog[today] || 0) + 1;
    localStorage.setItem('piFocusLogs', JSON.stringify(activityLog));
    renderStats();
}

function renderStats() {
    // 1. Tính toán
    const today = new Date().toISOString().split('T')[0];
    const sessionsToday = activityLog[today] || 0;
    const totalMinutes = sessionsToday * modes.focus;

    // Hiển thị Today
    document.getElementById('val-today').innerText = formatDuration(totalMinutes);
    
    // Tính Streak Ngày 
    let streak = 0;
    for(let i=0; i<365; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        if (activityLog[dateStr] > 0) streak++;
        else if (i > 0) break; 
    }
    document.getElementById('val-curr-streak').innerText = streak;

    // 2. Vẽ Heatmap
    const grid = document.getElementById('heatmap');
    grid.innerHTML = '';
    for (let i = 0; i < 105; i++) {
        const d = new Date();
        d.setDate(new Date().getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const count = activityLog[dateStr] || 0;

        const cell = document.createElement('div');
        cell.className = 'heatmap-cell';
        if (count > 0) cell.classList.add('level-1');
        if (count > 4) cell.classList.add('level-2');
        if (count > 8) cell.classList.add('level-3');
        cell.title = `${dateStr}: ${count} phiên`;
        grid.appendChild(cell);
    }
}

updateDisplay();
renderStats();