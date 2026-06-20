const video = document.getElementById('videoElement');
const canvas = document.getElementById('overlay');
const ctx = canvas.getContext('2d');

let lastSpoken = {};
const speakCooldown = 3000; // 3 seconds

async function setupCamera() {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: {
            width: window.innerWidth,
            height: window.innerHeight
        },
        audio: false
    });

    video.srcObject = stream;

    return new Promise((resolve) => {
        video.onloadedmetadata = () => resolve(video);
    });
}

function speak(text) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';

        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
    }
}

async function main() {
    await setupCamera();
    video.play();

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const model = await cocoSsd.load();
    detectFrame(video, model);
}

async function detectFrame(video, model) {
    const predictions = await model.detect(video);

    renderPredictions(predictions);

    requestAnimationFrame(() => {
        detectFrame(video, model);
    });
}

function renderPredictions(predictions) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const now = Date.now();

    predictions.forEach((pred) => {
        const [x, y, width, height] = pred.bbox;

        // Bounding box
        ctx.beginPath();
        ctx.rect(x, y, width, height);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#00fff7';
        ctx.stroke();

        // Label
        ctx.font = 'bold 20px Orbitron';
        ctx.fillStyle = '#00fff7';
        ctx.fillText(
            `${pred.class} - ${Math.round(pred.score * 100)}%`,
            x + 5,
            y - 10
        );

        // Voice announcement
        if (
            !lastSpoken[pred.class] ||
            now - lastSpoken[pred.class] > speakCooldown
        ) {
            speak(pred.class);
            lastSpoken[pred.class] = now;
        }
    });
}

main();