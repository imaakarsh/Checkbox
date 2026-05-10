const COLUMNS = 1000;
const ROWS = 1000;
const BOX_SIZE = 24; 

const viewport = document.getElementById('viewport');
const gridContainer = document.getElementById('grid-container');
const checkedCountEl = document.getElementById('checked-count');
const activityLogEl = document.getElementById('activity-log');

// State
let bitState = new Uint8Array(125000); 
let ws;
let renderedBoxes = new Map(); 
let isLoggedIn = false;
let currentUsername = 'Anonymous';

gridContainer.style.width = `${COLUMNS * BOX_SIZE}px`;
gridContainer.style.height = `${ROWS * BOX_SIZE}px`;

// Bitwise Operations
function getBit(index) {
    const byteIndex = Math.floor(index / 8);
    const bitIndex = index % 8;
    return (bitState[byteIndex] & (1 << (7 - bitIndex))) !== 0;
}

function setBitLocal(index, value) {
    const byteIndex = Math.floor(index / 8);
    const bitIndex = index % 8;
    if (value) {
        bitState[byteIndex] |= (1 << (7 - bitIndex));
    } else {
        bitState[byteIndex] &= ~(1 << (7 - bitIndex));
    }
}

// Virtualization Render Logic
let scrollTimeout;
function renderViewport() {
    const scrollTop = viewport.scrollTop;
    const scrollLeft = viewport.scrollLeft;
    const width = viewport.clientWidth;
    const height = viewport.clientHeight;

    const padding = 3; 
    const startRow = Math.max(0, Math.floor(scrollTop / BOX_SIZE) - padding);
    const endRow = Math.min(ROWS - 1, Math.ceil((scrollTop + height) / BOX_SIZE) + padding);
    const startCol = Math.max(0, Math.floor(scrollLeft / BOX_SIZE) - padding);
    const endCol = Math.min(COLUMNS - 1, Math.ceil((scrollLeft + width) / BOX_SIZE) + padding);

    const neededIndices = new Set();

    for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
            const index = r * COLUMNS + c;
            neededIndices.add(index);
            
            if (!renderedBoxes.has(index)) {
                const wrapper = document.createElement('div');
                wrapper.className = 'cb-wrapper';
                wrapper.style.transform = `translate(${c * BOX_SIZE}px, ${r * BOX_SIZE}px)`;
                
                const cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.dataset.index = index;
                cb.checked = getBit(index);
                
                cb.addEventListener('change', (e) => {
                    const newVal = e.target.checked;
                    setBitLocal(index, newVal);
                    if (ws && ws.readyState === WebSocket.OPEN) {
                        ws.send(JSON.stringify({ type: 'toggle', index, value: newVal, username: currentUsername }));
                    }
                });

                wrapper.appendChild(cb);
                gridContainer.appendChild(wrapper);
                renderedBoxes.set(index, wrapper);
            } else {
                const wrapper = renderedBoxes.get(index);
                const cb = wrapper.firstChild;
                if (cb.checked !== getBit(index)) {
                    cb.checked = getBit(index);
                }
            }
        }
    }

    for (const [index, wrapper] of renderedBoxes.entries()) {
        if (!neededIndices.has(index)) {
            wrapper.remove();
            renderedBoxes.delete(index);
        }
    }
}

viewport.addEventListener('scroll', () => {
    if (!scrollTimeout) {
        scrollTimeout = requestAnimationFrame(() => {
            renderViewport();
            scrollTimeout = null;
        });
    }
});

window.addEventListener('resize', () => renderViewport());

// Stats & Activity Log
function updateStats(count) {
    checkedCountEl.textContent = count.toLocaleString();
}

function addLogEntry(username, index, value) {
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    const action = value ? 'checked' : 'unchecked';
    entry.innerHTML = `<strong>${username}</strong> ${action} #${index}`;
    
    activityLogEl.prepend(entry);
    if (activityLogEl.children.length > 5) {
        activityLogEl.removeChild(activityLogEl.lastChild);
    }
}

// Initial Data Fetch & WS Setup
async function fetchState() {
    try {
        const [stateRes, statsRes] = await Promise.all([
            fetch('/api/state'),
            fetch('/api/stats')
        ]);
        
        const arrayBuffer = await stateRes.arrayBuffer();
        bitState = new Uint8Array(arrayBuffer);
        
        const stats = await statsRes.json();
        updateStats(stats.totalChecked);

        renderViewport();
        
        viewport.scrollTo({
            left: (COLUMNS * BOX_SIZE - viewport.clientWidth) / 2,
            top: (ROWS * BOX_SIZE - viewport.clientHeight) / 2,
            behavior: 'auto'
        });
        
        setupWebSocket();
    } catch (err) {
        console.error("Failed to load initial state", err);
    }
}

function setupWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${protocol}//${window.location.host}`);
    
    ws.onopen = () => {
        // Send username immediately after connection
        ws.send(JSON.stringify({ type: 'auth', username: currentUsername }));
    };
    
    ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'update') {
            setBitLocal(data.index, data.value);
            if (renderedBoxes.has(data.index)) {
                const cb = renderedBoxes.get(data.index).firstChild;
                cb.checked = data.value === 1;
            }
            updateStats(data.totalChecked);
            addLogEntry(data.username, data.index, data.value);
        } else if (data.type === 'error') {
            showToast(data.message);
        }
    };

    ws.onclose = () => {
        console.log('WS connection lost, reconnecting in 3s...');
        setTimeout(setupWebSocket, 3000);
    };
}

// Auth Flow
async function checkAuth() {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    isLoggedIn = data.loggedIn;
    currentUsername = data.loggedIn ? data.username : 'Anonymous';
    updateAuthUI(data);
}

function updateAuthUI(data) {
    const container = document.getElementById('auth-container');
    if (data.loggedIn) {
        container.innerHTML = `
            <span style="font-size: 0.85rem; color: #94a3b8;">Signed in as <strong style="color: var(--text-color);">${data.username}</strong></span>
            <button id="logout-btn">Logout</button>
        `;
        document.getElementById('logout-btn').addEventListener('click', async () => {
            await fetch('/api/auth/logout', { method: 'POST' });
            checkAuth();
        });
    } else {
        container.innerHTML = `
            <input type="text" id="username-input" placeholder="Set display name..." />
            <button id="login-btn">Login</button>
        `;
        document.getElementById('login-btn').addEventListener('click', async () => {
            const username = document.getElementById('username-input').value;
            if (username) {
                await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username })
                });
                checkAuth();
            }
        });
    }
}

// Utils
let toastTimeout;
function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}

// Init
checkAuth();
fetchState();
