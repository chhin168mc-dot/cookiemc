const menuOpen = document.getElementById('menuOpen');
const sidebarClose = document.getElementById('sidebarClose');
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('overlay');

if (menuOpen) {
    menuOpen.onclick = () => { 
        sidebar.classList.add('active'); 
        overlay.classList.add('active'); 
        document.body.style.overflow = 'hidden';
    };
}

if (sidebarClose) {
    sidebarClose.onclick = () => { 
        sidebar.classList.remove('active'); 
        overlay.classList.remove('active'); 
        document.body.style.overflow = '';
    };
}

if (overlay) {
    overlay.onclick = () => { 
        sidebar.classList.remove('active'); 
        overlay.classList.remove('active'); 
        document.body.style.overflow = '';
    };
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(function() {
        var x = document.getElementById("toast");
        x.className = "show";
        setTimeout(function(){ x.className = x.className.replace("show", ""); }, 3000);
    });
}

document.querySelectorAll('.sidebar a').forEach(link => {
    link.addEventListener('click', (e) => {
        if (!link.classList.contains('rank-btn')) {
            sidebar.classList.remove('active');
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    });
});

document.addEventListener('click', (e) => {
    if (sidebar.classList.contains('active')) {
        if (!sidebar.contains(e.target) && !menuOpen.contains(e.target)) {
            sidebar.classList.remove('active');
            overlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    }
});

// ========== Fetch Minecraft Server Status ==========


// Helper function to escape HTML
function escapeHtml(str) {
    if (!str) return '';
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Fetch status when page loads and refresh every 1 second (INSTANT UPDATE)
document.addEventListener('DOMContentLoaded', () => {
    fetchServerStatus();
    // Refresh every 1 second for instant updates when players join/leave
    setInterval(fetchServerStatus, 0);
});

function goEnchant(btn) {
    btn.classList.add("enchant");

    setTimeout(() => {
        window.location.href = "ranks.html";
    }, 500);
}