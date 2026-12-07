/**
 * Dual-Mode QR Scanner Helper (Live Camera + File Upload Scan)
 * Supports scanning QR codes via webcam or by uploading a saved image file (.png, .jpg, .svg)
 */
function initDualModeQRScanner(options) {
    options = options || {};
    var targetInputId = options.targetInputId || "productSN";
    var resultContainerId = options.resultContainerId || "qr-scan-results";
    var cameraContainerId = options.cameraContainerId || "qr-reader";
    var fileInputId = options.fileInputId || "qr-input-file";
    var cameraSectionId = options.cameraSectionId || "camera-scan-section";
    var fileSectionId = options.fileSectionId || "file-scan-section";
    var btnCameraModeId = options.btnCameraModeId || "btn-mode-camera";
    var btnFileModeId = options.btnFileModeId || "btn-mode-file";

    var html5QrCodeScanner = null;
    var html5FileQrCode = null;
    var isCameraRunning = false;

    function playBeep() {
        try {
            var audio = new Audio('beep.wav');
            audio.play().catch(function() {});
        } catch(e) {}
    }

    function onScanSuccess(decodedText) {
        if (!decodedText) return;
        playBeep();

        var targetInput = document.getElementById(targetInputId);
        if (targetInput) {
            targetInput.value = decodedText;
            targetInput.dispatchEvent(new Event('input'));
            targetInput.dispatchEvent(new Event('change'));
        }

        var resultEl = document.getElementById(resultContainerId);
        if (resultEl) {
            resultEl.innerHTML = "<div class='alert alert-success p-2 mt-2 mb-0 d-inline-block' style='background: rgba(34, 197, 94, 0.2); border: 1px solid #22c55e; color: #4ade80;'><i class='fa fa-check-circle mr-1'></i> Scanned Code: <strong>" + decodedText + "</strong></div>";
        }
    }

    // File Upload Handler
    var fileInput = document.getElementById(fileInputId);
    if (fileInput) {
        fileInput.addEventListener('change', function(e) {
            if (!e.target.files || e.target.files.length === 0) return;
            var file = e.target.files[0];

            var resultEl = document.getElementById(resultContainerId);
            if (resultEl) {
                resultEl.innerHTML = "<span class='text-info'><i class='fa fa-spinner fa-spin mr-1'></i> Decoding uploaded QR image...</span>";
            }

            if (!html5FileQrCode) {
                // Hidden or placeholder container for file scanner
                var hiddenContainer = document.getElementById('qr-hidden-file-target');
                if (!hiddenContainer) {
                    hiddenContainer = document.createElement('div');
                    hiddenContainer.id = 'qr-hidden-file-target';
                    hiddenContainer.style.display = 'none';
                    document.body.appendChild(hiddenContainer);
                }
                html5FileQrCode = new Html5Qrcode('qr-hidden-file-target');
            }

            html5FileQrCode.scanFile(file, true)
                .then(function(decodedText) {
                    onScanSuccess(decodedText);
                })
                .catch(function(err) {
                    console.error('File scan error:', err);
                    if (resultEl) {
                        resultEl.innerHTML = "<div class='alert alert-danger p-2 mt-2 mb-0 d-inline-block' style='background: rgba(239, 68, 68, 0.2); border: 1px solid #ef4444; color: #f87171;'><i class='fa fa-exclamation-triangle mr-1'></i> Could not decode QR from image. Please ensure the QR code is clear.</div>";
                    }
                });
        });
    }

    // Mode Toggle Buttons
    var btnCamera = document.getElementById(btnCameraModeId);
    var btnFile = document.getElementById(btnFileModeId);
    var cameraSection = document.getElementById(cameraSectionId);
    var fileSection = document.getElementById(fileSectionId);

    if (btnCamera && btnFile) {
        btnFile.addEventListener('click', function() {
            btnFile.className = "btn btn-sm btn-theme active";
            btnCamera.className = "btn btn-sm btn-theme--ghost";
            if (fileSection) fileSection.style.display = "block";
            if (cameraSection) cameraSection.style.display = "none";

            if (html5QrCodeScanner && isCameraRunning) {
                try {
                    html5QrCodeScanner.clear();
                    isCameraRunning = false;
                } catch(e) {}
            }
        });

        btnCamera.addEventListener('click', function() {
            btnCamera.className = "btn btn-sm btn-theme active";
            btnFile.className = "btn btn-sm btn-theme--ghost";
            if (cameraSection) cameraSection.style.display = "block";
            if (fileSection) fileSection.style.display = "none";

            if (!isCameraRunning) {
                startCamera();
            }
        });
    }

    function startCamera() {
        if (typeof Html5QrcodeScanner === 'undefined') return;
        try {
            html5QrCodeScanner = new Html5QrcodeScanner(cameraContainerId, { fps: 10, qrbox: 220 });
            html5QrCodeScanner.render(function(decodedText) {
                onScanSuccess(decodedText);
            });
            isCameraRunning = true;
        } catch(e) {
            console.warn('Camera scanner initialization deferred:', e);
        }
    }
}
