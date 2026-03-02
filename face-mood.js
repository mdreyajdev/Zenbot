// --- Face Detection & Mood Recognition Logic ---

// AI Models ko load karne ka path (CDN se, download ki zaroorat nahi)
const MODEL_URL = '/static/models/weights';

// HTML elements ko select karo
const video = document.getElementById('webcam-video');
const startButton = document.getElementById('start-camera-btn');
const moodStatus = document.getElementById('detected-mood-status');
const canvas = document.getElementById('webcam-canvas');

let modelsLoaded = false;
let faceApiInterval = null;

// Kadam 1: AI Models ko Load Karna
async function loadModels() {
    // CRITICAL FIX: Check if user opened file directly
    if (window.location.protocol === 'file:') {
        const errorMsg = "⚠️ ERROR: You are opening this file directly!<br>" +
            "Please run the Python server and open: <a href='http://127.0.0.1:5000/dashboard_page'>http://127.0.0.1:5000/dashboard_page</a>";
        moodStatus.innerHTML = errorMsg;
        moodStatus.style.color = 'red';
        console.error("User opened file directly via file:// protocol. CORS will fail.");
        return;
    }

    // Check karo ki saare elements page par hain ya nahi
    if (!video || !startButton || !moodStatus || !canvas) {
        console.log("Face detection elements not found on this page. Skipping model load.");
        return;
    }

    console.log("Loading AI models...");
    moodStatus.textContent = 'Status: Loading AI models... (Checking connection)';

    try {
        // Debug: Check if we can access the files
        const testResponse = await fetch(`${MODEL_URL}/tiny_face_detector_model-weights_manifest.json`);
        if (!testResponse.ok) {
            throw new Error(`Could not access model files at ${MODEL_URL}. Server returned ${testResponse.status}`);
        }

        moodStatus.textContent = 'Status: Loading AI models... (Files found, loading...)';

        await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
            faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
            faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
        ]);
        modelsLoaded = true;
        console.log("AI Models loaded successfully");
        moodStatus.textContent = 'Status: AI Ready. Click "Start Camera"';
        startButton.disabled = false; // Button ko enable karo
    } catch (error) {
        console.error("Error loading AI models:", error);
        // Show the actual error message to the user
        moodStatus.innerHTML = `Error: ${error.message}<br>Please check console for details.`;
        moodStatus.style.color = 'red';
    }
}

// Kadam 2: Webcam Chalu Karna
async function startCamera() {
    if (!modelsLoaded) {
        alert("AI models are still loading, please wait.");
        return;
    }

    try {
        moodStatus.textContent = 'Status: Starting camera...';
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {},
            audio: false
        });
        video.srcObject = stream;
        console.log("Camera started");
    } catch (err) {
        console.error("Error starting camera:", err);
        moodStatus.textContent = 'Error: Could not access camera. Please allow permission.';
    }
}

// Kadam 3: Mood Detect Karna (Real-time)
function startMoodDetection() {
    if (!modelsLoaded || !video.srcObject) {
        console.log("Camera not ready for detection.");
        return;
    }

    console.log("Starting mood detection interval...");

    // Use the actual video stream dimensions
    const displaySize = { width: video.videoWidth, height: video.videoHeight };

    // Canvas ko video ke actual size se match karo
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    faceapi.matchDimensions(canvas, displaySize);

    // Har 500ms (0.5 sec) mein check karo
    faceApiInterval = setInterval(async () => {
        try {
            // AI detection chalao
            const detections = await faceapi.detectAllFaces(
                video,
                new faceapi.TinyFaceDetectorOptions()
            )
                .withFaceLandmarks()
                .withFaceExpressions();

            // Canvas ko clear karo
            const context = canvas.getContext('2d');
            context.clearRect(0, 0, canvas.width, canvas.height);

            if (detections.length > 0) {
                // Chehra mil gaya!
                const resizedDetections = faceapi.resizeResults(detections, displaySize);

                // Chehre par box banao
                faceapi.draw.drawDetections(canvas, resizedDetections);
                // Mood (expressions) dikhao
                faceapi.draw.drawFaceExpressions(canvas, resizedDetections);

                // Sabse strong emotion dhoondo
                const expressions = detections[0].expressions;
                const dominantMood = getDominantMood(expressions);

                // Humein "surprised" ko "anxious" se map karna hai (example)
                const mappedMood = mapMoodToApp(dominantMood);

                moodStatus.textContent = `Status: Detected ${dominantMood} (${(expressions[dominantMood] * 100).toFixed(0)}%)`;

                // Function ko call karo taaki yeh mood app mein log ho jaaye
                // Yeh function 'app.js' mein defined hai
                if (typeof logMoodFromFace === 'function') {
                    logMoodFromFace(mappedMood, dominantMood);
                } else {
                    console.warn("logMoodFromFace function not found in app.js");
                }

            } else {
                // Koi chehra nahi mila
                moodStatus.textContent = 'Status: Scanning... (No face detected)';
            }
        } catch (error) {
            console.error("Error during face detection:", error);
            moodStatus.textContent = "Status: Error: " + error.message;
            // clearInterval(faceApiInterval); // Retry instead of stopping completely
        }
    }, 500); // 500ms (adha second) mein check karo
}

// Helper: Sabse strong emotion nikaalne ke liye
function getDominantMood(expressions) {
    const validEmotions = {
        angry: expressions.angry,
        happy: expressions.happy,
        neutral: expressions.neutral,
        sad: expressions.sad,
        surprised: expressions.surprised
    };

    return Object.keys(validEmotions).reduce((a, b) => validEmotions[a] > validEmotions[b] ? a : b);
}

// Helper: AI ke mood ko humare app ke mood se map karna
function mapMoodToApp(detectedMood) {
    switch (detectedMood) {
        case 'happy':
            return 'Happy';
        case 'sad':
            return 'Sad';
        case 'angry':
            return 'Stressed'; // AI 'angry' ko hum 'Stressed' maan rahe hain
        case 'surprised':
            return 'Anxious'; // AI 'surprised' ko hum 'Anxious' maan rahe hain
        case 'neutral':
            return 'Neutral';
        default:
            return 'Neutral';
    }
}


// --- Event Listeners ---

// 1. Page load hote hi models load karo
document.addEventListener('DOMContentLoaded', () => {
    // Check karo ki hum dashboard page par hain (startButton hai ya nahi)
    if (document.getElementById('start-camera-btn')) {
        startButton.disabled = true; // Button ko disable rakho jab tak models load na hon
        loadModels();
    }
});

// 2. Button click par camera chalu/band karo
if (startButton) {
    startButton.addEventListener('click', async () => {
        if (faceApiInterval) {
            // --- Camera BAND karo ---
            console.log("Stopping camera...");
            clearInterval(faceApiInterval);
            faceApiInterval = null;

            if (video.srcObject) {
                video.srcObject.getTracks().forEach(track => track.stop());
                video.srcObject = null;
            }

            startButton.textContent = "Start Camera & Scan Mood";
            moodStatus.textContent = "Status: Camera off";

            // Canvas ko poori tarah saaf karo
            if (canvas) {
                const context = canvas.getContext('2d');
                context.clearRect(0, 0, canvas.width, canvas.height);
            }

        } else {
            // --- Camera CHALU karo ---
            console.log("Starting camera...");
            await startCamera();
            startButton.textContent = "Scanning... (Click to Stop)";
        }
    });
}


// 3. Jab camera 'play' hone lage, tab detection chalu karo
if (video) {
    video.addEventListener('play', startMoodDetection);
}

