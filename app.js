const startBtn = document.getElementById("startBtn");
const countEl = document.getElementById("count");
const statusEl = document.getElementById("status");
const pingAtEl = document.getElementById("pingAt");

let count = 0;
const pingAudio = new Audio("https://raw.githubusercontent.com/TheSauravChandra/SG_Unofficial/refs/heads/main/cache/obsolete/awaz/finish.mp3");

const THRESHOLD = 0.05;          // volume threshold
const REQUIRED_SECONDS = 1;      // continuous chant duration
const RESET_THRESHOLD = 0.01;    // silence threshold

let chantStartTime = null;
let alreadyCounted = false;

function maybePlayPing(currentCount) {
    const pingAtValue = Number(pingAtEl.value);

    if (pingAtValue > 0 && currentCount === pingAtValue) {
        pingAudio.currentTime = 0;
        pingAudio.play().catch(() => {
            // Ignore transient playback errors.
        });
    }
}

startBtn.addEventListener("click", async () => {

    const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
    });
    // Hide button after click
    startBtn.style.display = 'none';

    const audioContext = new AudioContext();

    const source =
        audioContext.createMediaStreamSource(stream);

    const analyser =
        audioContext.createAnalyser();

    analyser.fftSize = 2048;

    source.connect(analyser);

    const data = new Uint8Array(analyser.fftSize);

    function monitor() {

        analyser.getByteTimeDomainData(data);

        let sum = 0;

        for (let i = 0; i < data.length; i++) {
            const normalized =
                (data[i] - 128) / 128;

            sum += normalized * normalized;
        }

        const rms = Math.sqrt(sum / data.length);

        const now = Date.now();

        // Loud enough
        if (rms > THRESHOLD) {

            statusEl.innerText =
                `Chanting... (${rms.toFixed(3)})`;

            if (chantStartTime === null) {
                chantStartTime = now;
            }

            const duration =
                (now - chantStartTime) / 1000;

            if (
                duration >= REQUIRED_SECONDS &&
                !alreadyCounted
            ) {
                count++;

                countEl.innerText = count;
                maybePlayPing(count);

                alreadyCounted = true;

                statusEl.innerText =
                    `AUM Counted ✓`;
            }
        }

        // Silence reset
        else if (rms < RESET_THRESHOLD) {

            chantStartTime = null;
            alreadyCounted = false;

            statusEl.innerText = "Waiting...";
        }

        requestAnimationFrame(monitor);
    }

    monitor();
});