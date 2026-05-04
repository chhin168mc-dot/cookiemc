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

// ================= CONFIG =================
const TOKEN = "8758022167:AAG-GELkVdzFJZCgWjHNauFelGgb8tmRfEw";
const CHAT_ID = "-1003394117894";

let selectedRank = "";

// ================= OPEN MENU =================
function openMenu(rank){
    selectedRank = rank;

    document.getElementById("tgMenu").style.display = "flex";
    document.getElementById("selectedRank").innerText = "Rank: " + rank;
}

// ================= CLOSE MENU =================
function closeTelegramMenu(){
    document.getElementById("tgMenu").style.display = "none";
}

// ================= VALIDATION =================
function isValidUsername(username){

    username = username.replace("@","").trim();

    const regex = /^[a-zA-Z0-9_]{5,32}$/;

    return regex.test(username);
}

// ================= CHECK USER EXISTS (NODE API) =================
async function checkUsernameExists(username){

    username = username.replace("@","");

    try{
        let res = await fetch(`/api/check/${username}`);
        let data = await res.json();
        return data;
    }catch(err){
        return { exists:false, error:true };
    }
}

// ================= SEND TO TELEGRAM =================
async function sendToTelegram(){

    let username = document.getElementById("username").value.trim();
    let admin = document.getElementById("admin").value;

    username = username.replace("@","");

    // ❗ empty check
    if(username === ""){
        alert("Please enter Telegram username");
        return;
    }

    // ❗ format check
    if(!isValidUsername(username)){
        alert("Invalid username format!");
        return;
    }



    // ================= BUILD DATA =================
    let tgUser = "https://t.me/" + username;

    let text = encodeURIComponent(
`📩 NEW ORDER

🎮 Rank: ${selectedRank}
👤 អ្នកឆាតមក: ${tgUser}
🎯 អ្នកដែលត្រូវគេឆាតមក: @${admin}`
    );

    // ================= SEND BOT =================
    fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage?chat_id=${CHAT_ID}&text=${text}`);

    // ================= OPEN CHAT =================
    let userMsg = encodeURIComponent(
`Hello @${admin}
I want to buy ${selectedRank}
My Telegram: @${username}`
    );

    window.open(`https://t.me/${admin}?text=${userMsg}`, "_blank");

    alert("Redirecting...");
    closeTelegramMenu();
}

// ================= LIVE UI VALIDATION =================
document.addEventListener("DOMContentLoaded", function(){

    let input = document.getElementById("username");

    if(input){
        input.addEventListener("input", function(){

            let val = this.value.replace("@","");

            if(val === ""){
                this.style.border = "1px solid #ddd";
                return;
            }

            if(isValidUsername(val)){
                this.style.border = "2px solid #4caf50";
            }else{
                this.style.border = "2px solid #e74c3c";
            }
        });
    }

});
document.getElementById("username").addEventListener("input", function(){

    let val = this.value.replace("@","");

    let status = document.getElementById("usernameStatus");

    if(val.length === 0){
        status.innerText = "";
        return;
    }

    if(/^[a-zA-Z0-9_]{5,32}$/.test(val)){
        status.innerText = "✔ Valid format";
        status.style.color = "#4caf50";
    }else{
        status.innerText = "❌ Invalid username";
        status.style.color = "#e74c3c";
    }
});