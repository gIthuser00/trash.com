window.addEventListener('DOMContentLoaded', () => {
    fetchLocation();
    renderReports();
});

function fetchLocation() {
    const coordInput = document.getElementById('coordinates');
    const locStatus = document.getElementById('locationStatus');

    const geoOptions = {
        enableHighAccuracy: false,
        timeout: 20000,
        maximumAge: 60000
    };

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude.toFixed(6);
                const lon = position.coords.longitude.toFixed(6);
                coordInput.value = `${lat},${lon}`;
                locStatus.textContent = "📍 Live location locked!";
                locStatus.style.color = "green";
            },
            (error) => {
                locStatus.textContent = `❌ GPS Error (${error.code}): ${error.message}`;
                locStatus.style.color = "red";
                coordInput.removeAttribute('readonly');
                coordInput.placeholder = "Enter manually (e.g., 12.9716, 77.5946)";
            },
            geoOptions
        );
    } else {
        locStatus.textContent = "❌ Geolocation unsupported.";
        coordInput.removeAttribute('readonly');
    }
}

// --- COMPRESS IMAGE SO PHONE STORAGE NEVER CRASHES ---
const cameraInput = document.getElementById('cameraInput');
const preview = document.getElementById('preview');
let compressedImageString = "";

cameraInput.addEventListener('change', function() {
    const file = this.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                // Resize image to max 500px wide so it takes < 50KB of memory
                const canvas = document.createElement('canvas');
                const maxWidth = 500;
                const scale = maxWidth / img.width;
                canvas.width = maxWidth;
                canvas.height = img.height * scale;

                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                compressedImageString = canvas.toDataURL('image/jpeg', 0.7);
                preview.src = compressedImageString;
                preview.style.display = 'block';
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }
});

// --- SUBMIT AND SAVE REPORT ---
document.getElementById('garbageForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const coordinatesValue = document.getElementById('coordinates').value.trim();
    const typeValue = document.getElementById('garbageType').value.trim();

    // Clear pop-up checks instead of silent browser blocks
    if (!compressedImageString) {
        alert("⚠️ Please take or choose a photo first!");
        return;
    }
    if (!coordinatesValue) {
        alert("⚠️ Location is empty! Please wait for GPS or type coordinates manually.");
        return;
    }
    if (!typeValue) {
        alert("⚠️ Please enter the Type of Garbage!");
        return;
    }

    const newReport = {
        id: Date.now(),
        coordinates: coordinatesValue,
        type: typeValue,
        notes: document.getElementById('notes').value.trim() || "No extra notes.",
        image: compressedImageString,
        time: new Date().toLocaleTimeString()
    };

    try {
        let existingReports = JSON.parse(localStorage.getItem('garbageReports')) || [];
        existingReports.unshift(newReport);
        localStorage.setItem('garbageReports', JSON.stringify(existingReports));

        alert("🎉 Report Uploaded Successfully!");
        
        this.reset();
        preview.style.display = 'none';
        compressedImageString = "";
        fetchLocation();
        renderReports();
    } catch (err) {
        alert("❌ Storage error: " + err.message + ". Try clicking 'Clear All Saved Data' first.");
    }
});

// --- RENDER DASHBOARD ---
function renderReports() {
    const reportList = document.getElementById('reportList');
    const existingReports = JSON.parse(localStorage.getItem('garbageReports')) || [];

    if (existingReports.length === 0) {
        reportList.innerHTML = `<p style="text-align: center; color: #777;">No garbage reports uploaded yet.</p>`;
        return;
    }

    reportList.innerHTML = "";
    existingReports.forEach(report => {
        const card = document.createElement('div');
        card.className = 'report-card';
        const googleMapsUrl = `https://google.com{report.coordinates}`;

        card.innerHTML = `
            <img src="${report.image}" alt="Garbage Profile">
            <div><strong>Type:</strong> ${report.type}</div>
            <div><strong>Time Reported:</strong> ${report.time}</div>
            <div><strong>Coordinates:</strong> ${report.coordinates}</div>
            <div style="margin-top:5px; color:#555;"><strong>Notes:</strong> ${report.notes}</div>
            <a href="${googleMapsUrl}" target="_blank" class="maps-link">🗺️ Open in Google Maps</a>
        `;
        reportList.appendChild(card);
    });
}

document.getElementById('clearData').addEventListener('click', () => {
    if(confirm("Are you sure you want to delete all reports?")) {
        localStorage.removeItem('garbageReports');
        renderReports();
    }
});
