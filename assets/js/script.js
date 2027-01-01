/* ==========================================
   ELEMENTS
========================================== */

const opening = document.getElementById("opening");
const app = document.getElementById("app");
const music = document.getElementById("bgMusic");
const petals = document.getElementById("petals");

const invitationVideo = document.getElementById("invitationVideo");
const videoTrigger = document.getElementById("videoTrigger");
const videoSection = document.getElementById("invitationVideoSection");
const videoPlaybackIcon = document.getElementById("videoPlaybackIcon");
const scrollAfterVideo = document.getElementById("scrollAfterVideo");

const giftBtn = document.getElementById("giftBtn");
const giftModal = document.getElementById("giftModal");
const closeGift = document.getElementById("closeGift");

const imageViewer = document.getElementById("imageViewer");
const zoomedLocationImage = document.getElementById("zoomedLocationImage");
const closeImageViewer = document.getElementById("closeImageViewer");
const zoomableLocation = document.querySelectorAll(".zoomableLocation");


/* ==========================================
   STATE
========================================== */

let started = false;
let autoScrollStarted = false;

let autoScrollPaused = false;
let userInteracting = false;
let resumeScrollTimer = null;

let videoStarted = false;
let videoEnded = false;
let videoUserPaused = false;

let videoReplayEnabled = false;
let videoReplayScrollUnlocked = false;

let videoObserver = null;
let videoFocusObserver = null;

let prewedInView = false;
let prewedObserver = null;

let petalInterval = null;

let currentScale = 1;
let startDistance = 0;
let startScale = 1;

let currentX = 0;
let currentY = 0;

let startX = 0;
let startY = 0;

let isDragging = false;



/* ==========================================
   SUPABASE - GUEST VERIFICATION
========================================== */

const SUPABASE_URL =
    "https://wkqfzomcttdqbymwaepv.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_BUW1bXdL5OvwCAmN5yBj1g_VYXgou2m";

let guestToken = "";
let guestId = "";
let guestName = "";

const rsvpNameInput =
    document.getElementById("rsvpName");

const submitRsvpButton =
    document.getElementById("submitRsvp");

async function verifyWeddingGuest() {

    submitRsvpButton.disabled = true;
    rsvpNameInput.readOnly = true;

    const params = new URLSearchParams(
        window.location.search
    );

    guestToken = params.get("token") || "";

    if (!guestToken) {
        rsvpNameInput.value = "Undangan tidak valid";
        return;
    }

    rsvpNameInput.value = "Memuat nama undangan...";

    try {

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/rpc/verify_wedding_guest`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_KEY,
                    "Authorization": `Bearer ${SUPABASE_KEY}`
                },
                body: JSON.stringify({
                    p_token: guestToken
                })
            }
        );

        if (!response.ok) {
            throw new Error("Gagal memverifikasi undangan.");
        }

        const result = await response.json();

        if (!result.success) {
            rsvpNameInput.value = "Undangan tidak valid";
            return;
        }

        guestId = result.guestId;
        guestName = result.guestName;

        rsvpNameInput.value = guestName;
        submitRsvpButton.disabled = false;

const openingGuestName =
    document.getElementById("openingGuestName");

if (openingGuestName) {
    openingGuestName.textContent = guestName;
}
      
    } catch (error) {

        console.error("Verifikasi tamu:", error);

        rsvpNameInput.value = "Gagal memuat undangan";
        submitRsvpButton.disabled = true;

    }
}

verifyWeddingGuest();


/* ==========================================
   OPEN INVITATION
========================================== */

function openInvitation(){

    if(started) return;

    started = true;

    music.volume = 0.7;
    music.currentTime = 0;

    music.play().catch(() => {});

    opening.classList.add("hide");

    startPetals();

    // VIDEO LANGSUNG DIMUNCULKAN SAAT TOUCH ANYWHERE
    if(invitationVideo && videoSection){

        videoStarted = true;
        videoEnded = false;
        videoUserPaused = false;

        videoSection.classList.add("videoPlaying");

        autoScrollPaused = true;

        videoSection.scrollIntoView({
            behavior:"smooth",
            block:"center"
        });

        // Play langsung dari interaksi pengguna
        invitationVideo.play().catch(error => {
            console.log("Video gagal diputar:", error);
            autoScrollPaused = false;
            updateVideoIcon();
        });

        updateVideoIcon();
    }

    setupVideoFocusObserver();
    setupPrewedScrollObserver();

    setTimeout(startAutoScroll,1200);
}
opening.addEventListener(
    "click",
    openInvitation,
    {once:true}
);


/* ==========================================
   PETALS
========================================== */

function createPetal(){

    if(!petals) return;

    const img = document.createElement("img");
    const random = Math.floor(Math.random() * 4) + 1;

    img.src = `assets/images/petals/petal${random}.png`;
    img.style.left = (5 + Math.random() * 90) + "vw";
    img.style.top = "-60px";
    img.style.width = (18 + Math.random() * 18) + "px";

    const duration = 12 + Math.random() * 6;
    img.style.animation = `fall ${duration}s linear forwards`;

    petals.appendChild(img);

    img.addEventListener(
        "animationend",
        () => img.remove()
    );
}

function startPetals(){

    setTimeout(createPetal,900);

    if(!petalInterval){

        petalInterval = setInterval(
            createPetal,
            2200
        );
    }
}


/* ==========================================
   AUTO SCROLL
========================================== */

function startAutoScroll(){

    if(autoScrollStarted) return;

    autoScrollStarted = true;

    function scrollPage(){

        if(!started){

            requestAnimationFrame(scrollPage);
            return;
        }

        if(
    !autoScrollPaused &&
    !userInteracting &&
    !prewedInView
){

            const maxScroll =
                app.scrollHeight - app.clientHeight;

            if(app.scrollTop < maxScroll){

                app.scrollTop += 1.25;
            }
        }

        requestAnimationFrame(scrollPage);
    }

    requestAnimationFrame(scrollPage);
}


/* ==========================================
   USER INTERACTION
========================================== */

function pauseAutoScroll(){

    if(!videoStarted) return;

    userInteracting = true;

    clearTimeout(resumeScrollTimer);
}

function scheduleResumeScroll(){

    if(!videoStarted) return;

    clearTimeout(resumeScrollTimer);

    resumeScrollTimer = setTimeout(() => {

        const activeElement = document.activeElement;

        if(
            activeElement &&
            (
                activeElement.tagName === "INPUT" ||
                activeElement.tagName === "TEXTAREA" ||
                activeElement.tagName === "SELECT"
            )
        ){
            return;
        }

        userInteracting = false;

    },1000);
}


/* TAP / SCROLL / TOUCH */

app.addEventListener(
    "pointerdown",
    pauseAutoScroll,
    {passive:true}
);

app.addEventListener(
    "pointerup",
    scheduleResumeScroll,
    {passive:true}
);

app.addEventListener(
    "pointercancel",
    scheduleResumeScroll,
    {passive:true}
);


/* ==========================================
   VIDEO SCROLL CONTROL
========================================== */

function handleVideoScroll(){

    // PEMUTARAN PERTAMA: SCROLL TERKUNCI
    if(!videoReplayEnabled){

        if(videoStarted && !videoEnded){
            return true;
        }

        return false;
    }

    // REPLAY: SCROLL MEMBUKA KUNCI HALAMAN
    if(
    videoReplayEnabled &&
    !videoEnded &&
    !videoReplayScrollUnlocked
){

        videoReplayScrollUnlocked = true;

        // Video otomatis pause saat tamu mulai scroll
        if(!invitationVideo.paused){
            invitationVideo.pause();
        }

        videoUserPaused = true;
        autoScrollPaused = false;
        userInteracting = true;

        updateVideoIcon();
    }

    return false;
}


/* WHEEL */

app.addEventListener(
    "wheel",
    (event) => {

        if(handleVideoScroll()){
            event.preventDefault();
        }

    },
    {passive:false}
);


/* TOUCH MOVE */

app.addEventListener(
    "touchmove",
    (event) => {

        if(handleVideoScroll()){
            event.preventDefault();
        }

    },
    {passive:false}
);

/* ==========================================
   RSVP INPUT
========================================== */

const rsvpInputs = document.querySelectorAll(
    "#rsvpSection input, #rsvpSection textarea, #rsvpSection select"
);

/* ==========================================
   RSVP ATTENDANCE CONTROL
========================================== */

const attendanceYes = document.getElementById("attendanceYes");
const attendanceNo = document.getElementById("attendanceNo");
const rsvpGuestsInput = document.getElementById("rsvpGuests");


attendanceYes.addEventListener("change", () => {

    rsvpGuestsInput.value = 1;
    rsvpGuestsInput.disabled = false;

});


attendanceNo.addEventListener("change", () => {

    rsvpGuestsInput.value = 0;
    rsvpGuestsInput.disabled = true;

});



/* ==========================================
   RSVP SUBMISSION - SUPABASE
========================================== */

const submitRsvp = document.getElementById("submitRsvp");

submitRsvp.addEventListener("click", async () => {

    const attendance = document.querySelector(
        'input[name="attendance"]:checked'
    );

    if (!guestToken || !guestId) {
        alert("Identitas undangan tidak valid.");
        return;
    }

    if (!attendance) {
        alert("Silakan pilih konfirmasi kehadiran.");
        return;
    }

    const guests = Number(rsvpGuestsInput.value);

    if (
        attendance.value === "Hadir" &&
        (!Number.isInteger(guests) || guests < 1 || guests > 10)
    ) {
        alert("Jumlah tamu harus antara 1 sampai 10.");
        return;
    }

    if (
        attendance.value === "Tidak Hadir" &&
        guests !== 0
    ) {
        alert("Jumlah tamu tidak valid.");
        return;
    }

    submitRsvp.disabled = true;
    submitRsvp.textContent = "MENGIRIM...";

    try {

        const response = await fetch(
            `${SUPABASE_URL}/rest/v1/rpc/submit_wedding_rsvp`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "apikey": SUPABASE_KEY,
                    "Authorization": `Bearer ${SUPABASE_KEY}`
                },
                body: JSON.stringify({
                    p_token: guestToken,
                    p_attendance: attendance.value,
                    p_guest_count: guests
                })
            }
        );

        if (!response.ok) {
            throw new Error("Gagal mengirim RSVP.");
        }

        const result = await response.json();

        if (!result.success) {
            throw new Error(
                result.message || "RSVP gagal disimpan."
            );
        }

        alert("RSVP berhasil disimpan. Terima kasih! 🤍");

        submitRsvp.textContent = "TERKIRIM";

    } catch (error) {

        console.error("Pengiriman RSVP:", error);

        alert(error.message || "Gagal mengirim RSVP.");

        submitRsvp.disabled = false;
        submitRsvp.textContent = "KONFIRMASI";

    }

});



rsvpInputs.forEach((input) => {

    input.addEventListener(
        "focus",
        () => {

            if(!videoStarted) return;

            userInteracting = true;

            clearTimeout(resumeScrollTimer);
        }
    );

    input.addEventListener(
        "input",
        () => {

            if(!videoStarted) return;

            userInteracting = true;

            clearTimeout(resumeScrollTimer);
        }
    );

    input.addEventListener(
        "blur",
        scheduleResumeScroll
    );
});


/* ==========================================
   VIDEO TRIGGER
========================================== */

function setupVideoObserver(){

    if(
        !invitationVideo ||
        !videoTrigger ||
        !videoSection
    ){
        return;
    }

    if(videoObserver){
        videoObserver.disconnect();
    }

    videoObserver = new IntersectionObserver(
        (entries) => {

            entries.forEach((entry) => {

                /*
                 * DIVIDER MASIH TERLIHAT
                 */

                if(entry.isIntersecting){

                    if(
    videoStarted &&
    !videoReplayEnabled &&
    !videoEnded &&
    !videoUserPaused &&
    !invitationVideo.paused
){
    invitationVideo.pause();
}

                    return;
                }

                /*
                 * DIVIDER KELUAR
                 * VIDEO PERTAMA KALI MULAI
                 */

                if(!videoStarted){

                    videoStarted = true;

       videoSection.scrollIntoView({
    behavior:"smooth",
    block:"center"
});           
                  
                  videoEnded = false;
                    videoUserPaused = false;

                    videoSection.classList.add(
                        "videoPlaying"
                    );

                    autoScrollPaused = true;

                    invitationVideo
                        .play()
                        .catch(() => {

                            autoScrollPaused = false;
                        });

                    updateVideoIcon();
                }

            });
        },
        {
            root: app,
            threshold: 0
        }
    );

    videoObserver.observe(videoTrigger);
}


/* ==========================================
   VIDEO FOCUS OBSERVER
========================================== */


function setupVideoFocusObserver(){

    if(!invitationVideo || !app) return;

    if(videoFocusObserver){
        videoFocusObserver.disconnect();
    }

    videoFocusObserver = new IntersectionObserver(
        (entries) => {

            entries.forEach((entry) => {

                if(!videoStarted) return;

                // VIDEO SELESAI
                if(videoEnded){

                    autoScrollPaused = false;
                    return;
                }

                // PEMUTARAN PERTAMA
                if(!videoReplayEnabled){

                    autoScrollPaused = true;
                    return;
                }

                // REPLAY BELUM ADA GERAKAN SCROLL
                if(!videoReplayScrollUnlocked){

                    autoScrollPaused = true;
                    return;
                }

                // REPLAY SUDAH DIBUKA DENGAN SCROLL
                autoScrollPaused = false;

            });

        },
        {
            root: app,
            threshold:[0, 0.25, 0.5, 0.75, 0.98, 1]
        }
    );

    videoFocusObserver.observe(invitationVideo);
}

/* ==========================================
   PREWEDDING AUTO SCROLL CONTROL
========================================== */

function setupPrewedScrollObserver(){

    const prewedCounter =
        document.querySelector("#prewedSection .prewedCounter");

    if(!prewedCounter || !app) return;

    if(prewedObserver){
        prewedObserver.disconnect();
    }

    prewedObserver = new IntersectionObserver(
        (entries) => {

            entries.forEach((entry) => {

                prewedInView = entry.isIntersecting;

            });

        },
        {
            root: app,
            threshold: 0.5
        }
    );

    prewedObserver.observe(prewedCounter);
}


/* ==========================================
   VIDEO PAUSE / PLAY
========================================== */

function isVideoCenterClick(event){

    const rect =
        invitationVideo.getBoundingClientRect();

    const centerX =
        rect.left + rect.width / 2;

    const centerY =
        rect.top + rect.height / 2;

    const zoneWidth =
        rect.width * 0.35;

    const zoneHeight =
        rect.height * 0.35;

    return (
        Math.abs(event.clientX - centerX) <= zoneWidth / 2 &&
        Math.abs(event.clientY - centerY) <= zoneHeight / 2
    );
}


function updateVideoIcon(){

    if(!videoPlaybackIcon) return;

    /*
     * VIDEO PAUSE / SELESAI
     * = TAMPILKAN PLAY
     */

    if(
        videoStarted &&
        (
            invitationVideo.paused ||
            videoEnded
        )
    ){

        videoPlaybackIcon.textContent = "▶";

        videoPlaybackIcon.classList.add(
            "show"
        );

        return;
    }

    /*
     * VIDEO PLAY
     */

    videoPlaybackIcon.classList.remove(
        "show"
    );
}


invitationVideo.addEventListener(
    "click",
    (event) => {

        if(!videoStarted) return;

        if(!isVideoCenterClick(event)){
            return;
        }

        // PEMUTARAN PERTAMA TIDAK BISA DI-PAUSE
        if(!videoReplayEnabled){
            return;
        }

        // PAUSE → PLAY
        // PAUSE → PLAY
if(invitationVideo.paused){

    videoEnded = false;
    videoUserPaused = false;

    // KUNCI KEMBALI AUTO SCROLL
    videoReplayScrollUnlocked = false;
    autoScrollPaused = true;

    // KEMBALIKAN VIDEO KE TENGAH
    videoSection.scrollIntoView({
        behavior:"smooth",
        block:"center"
    });

    // LANJUTKAN DARI DETIK TERAKHIR
    invitationVideo
        .play()
        .catch(() => {});

    updateVideoIcon();

    return;
}

        // PLAY → PAUSE
        videoUserPaused = true;

        invitationVideo.pause();

        updateVideoIcon();
    }
);


/* ==========================================
   VIDEO EVENTS
========================================== */

invitationVideo.addEventListener(
    "play",
    () => {

        updateVideoIcon();
    }
);

invitationVideo.addEventListener(
    "pause",
    () => {

        updateVideoIcon();
    }
);

invitationVideo.addEventListener(
    "ended",
    () => {

        videoEnded = true;
        videoReplayEnabled = true;
        videoUserPaused = false;

        autoScrollPaused = false;
        userInteracting = false;

        if (scrollAfterVideo) {
            scrollAfterVideo.classList.add("show");
            scrollAfterVideo.setAttribute("aria-hidden", "false");
        }

        updateVideoIcon();
    }
);

// Hide the warning only after the guest starts a manual scroll.
// These input events avoid hiding it because of the page's automatic scrolling.
function hideScrollAfterVideoWarning() {
    if (scrollAfterVideo && scrollAfterVideo.classList.contains("show")) {
        scrollAfterVideo.classList.remove("show");
        scrollAfterVideo.setAttribute("aria-hidden", "true");
    }
}

app.addEventListener("wheel", hideScrollAfterVideoWarning, {passive:true});
app.addEventListener("touchmove", hideScrollAfterVideoWarning, {passive:true});


/* ==========================================
   GIFT MODAL
========================================== */

giftBtn.addEventListener(
    "click",
    (event) => {

        event.stopPropagation();

        autoScrollPaused = true;

        giftModal.classList.add(
            "active"
        );

        giftModal.setAttribute(
            "aria-hidden",
            "false"
        );
    }
);


function closeGiftModal(){

    giftModal.classList.remove(
        "active"
    );

    giftModal.setAttribute(
        "aria-hidden",
        "true"
    );

    scheduleResumeScroll();
}

closeGift.addEventListener(
    "click",
    closeGiftModal
);

giftModal.addEventListener(
    "click",
    (event) => {

        if(event.target === giftModal){

            closeGiftModal();
        }
    }
);


/* ==========================================
   LOCATION VIEWER
========================================== */

zoomableLocation.forEach((image) => {

    image.addEventListener(
        "click",
        () => {

            zoomedLocationImage.src =
                image.src;

            zoomedLocationImage.alt =
                image.alt || "Location";

            currentScale = 1;
            currentX = 0;
            currentY = 0;

            updateImageTransform();

            imageViewer.classList.add(
                "active"
            );

            pauseAutoScroll();
        }
    );
});


/* ==========================================
   PINCH ZOOM — DENAH ONLY
========================================== */

zoomedLocationImage.addEventListener(
    "touchstart",
    (event) => {

        if(
            zoomedLocationImage.src.includes(
                "scanqr"
            )
        ){
            return;
        }

        pauseAutoScroll();

        if(event.touches.length === 2){

            event.preventDefault();

            startDistance =
                getTouchDistance(
                    event.touches[0],
                    event.touches[1]
                );

            startScale =
                currentScale;

        }else if(
            event.touches.length === 1 &&
            currentScale > 1
        ){

            startX =
                event.touches[0].clientX -
                currentX;

            startY =
                event.touches[0].clientY -
                currentY;

            isDragging = true;
        }
    },
    {passive:false}
);


/* ==========================================
   TOUCH MOVE
========================================== */

zoomedLocationImage.addEventListener(
    "touchmove",
    (event) => {

        if(
            zoomedLocationImage.src.includes(
                "scanqr"
            )
        ){
            return;
        }

        pauseAutoScroll();

        if(event.touches.length === 2){

            event.preventDefault();

            const distance =
                getTouchDistance(
                    event.touches[0],
                    event.touches[1]
                );

            const scaleChange =
                distance / startDistance;

            currentScale =
                Math.min(
                    Math.max(
                        startScale * scaleChange,
                        1
                    ),
                    4
                );

            if(currentScale <= 1.02){

                currentScale = 1;
                currentX = 0;
                currentY = 0;
            }

            updateImageTransform();

        }else if(
            event.touches.length === 1 &&
            currentScale > 1 &&
            isDragging
        ){

            event.preventDefault();

            currentX =
                event.touches[0].clientX -
                startX;

            currentY =
                event.touches[0].clientY -
                startY;

            updateImageTransform();
        }
    },
    {passive:false}
);


/* ==========================================
   TOUCH END
========================================== */

zoomedLocationImage.addEventListener(
    "touchend",
    () => {

        isDragging = false;

        scheduleResumeScroll();
    }
);


/* ==========================================
   DISTANCE
========================================== */

function getTouchDistance(
    touch1,
    touch2
){

    const dx =
        touch1.clientX -
        touch2.clientX;

    const dy =
        touch1.clientY -
        touch2.clientY;

    return Math.sqrt(
        dx * dx +
        dy * dy
    );
}


/* ==========================================
   UPDATE TRANSFORM
========================================== */

function updateImageTransform(){

    zoomedLocationImage.style.transform =
        `translate(${currentX}px,${currentY}px) ` +
        `scale(${currentScale})`;
}


/* ==========================================
   CLOSE LOCATION VIEWER
========================================== */

function closeLocationViewer(){

    imageViewer.classList.remove(
        "active"
    );

    zoomedLocationImage.src = "";

    currentScale = 1;
    currentX = 0;
    currentY = 0;

    updateImageTransform();

    scheduleResumeScroll();
}


closeImageViewer.addEventListener(
    "click",
    closeLocationViewer
);

imageViewer.addEventListener(
    "click",
    (event) => {

        if(event.target === imageViewer){

            closeLocationViewer();
        }
    }
);


/* ==========================================
   WEDDING COUNTDOWN TITA & EVAN
========================================== */

function updateWeddingCountdown(){

    const weddingDate = new Date(2027, 0, 30, 9, 0, 0);
    const now = new Date();

    let distance = weddingDate.getTime() - now.getTime();

    if(distance < 0){
        distance = 0;
    }

    const days = Math.floor(
        distance / (1000 * 60 * 60 * 24)
    );

    const hours = Math.floor(
        (distance / (1000 * 60 * 60)) % 24
    );

    const minutes = Math.floor(
        (distance / (1000 * 60)) % 60
    );

    const seconds = Math.floor(
        (distance / 1000) % 60
    );

    document.getElementById("countDays").textContent =
        String(days).padStart(2, "0");

    document.getElementById("countHours").textContent =
        String(hours).padStart(2, "0");

    document.getElementById("countMinutes").textContent =
        String(minutes).padStart(2, "0");

    document.getElementById("countSeconds").textContent =
        String(seconds).padStart(2, "0");
}

updateWeddingCountdown();

setInterval(updateWeddingCountdown, 1000);


/* ==========================================
   PREWEDDING SLIDER - INFINITE LOOP
========================================== */

(function(){

    const slider = document.getElementById("prewedSlider");
    const track = document.getElementById("prewedTrack");
    const current = document.getElementById("prewedCurrent");

    if(!slider || !track || !current) return;

    const originalSlides = Array.from(
        track.querySelectorAll(".prewedSlide")
    );

    const totalSlides = originalSlides.length;

    if(totalSlides < 2) return;

    // BUAT CLONE SLIDE PERTAMA DAN TERAKHIR
    const firstClone = originalSlides[0].cloneNode(true);
    const lastClone = originalSlides[totalSlides - 1].cloneNode(true);

    track.appendChild(firstClone);
    track.insertBefore(lastClone, originalSlides[0]);

    let currentSlide = 1;
    let startX = 0;
    let isAnimating = false;

    function updateCounter(){

        const displaySlide =
            (currentSlide - 1 + totalSlides) % totalSlides + 1;

        current.textContent = displaySlide;
    }

    function showPrewedSlide(animate = true){

        track.style.transition = animate
            ? "transform .65s cubic-bezier(0.22, 0.61, 0.36, 1)"
            : "none";

        track.style.transform =
            `translateX(-${currentSlide * 100}%)`;

        updateCounter();
    }

    // POSISI AWAL
    showPrewedSlide(false);

    // SWIPE
    slider.addEventListener("touchstart", function(e){

        if(isAnimating) return;

        startX = e.touches[0].clientX;

    }, {passive:true});

    slider.addEventListener("touchend", function(e){

        if(isAnimating) return;

        const endX = e.changedTouches[0].clientX;
        const distance = startX - endX;

        if(Math.abs(distance) < 60) return;

        isAnimating = true;

        if(distance > 0){
            currentSlide++;
        }else{
            currentSlide--;
        }

        showPrewedSlide(true);

    }, {passive:true});

    // INFINITE LOOP
    track.addEventListener("transitionend", function(){

        if(currentSlide === totalSlides + 1){

            currentSlide = 1;
            showPrewedSlide(false);

        }else if(currentSlide === 0){

            currentSlide = totalSlides;
            showPrewedSlide(false);

        }

        isAnimating = false;

    });

})();