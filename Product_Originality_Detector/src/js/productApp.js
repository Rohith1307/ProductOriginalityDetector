App = {
    web3Provider: null,
    contracts: {},

    init: async function() {
        return await App.initWeb3();
    },

    initWeb3: async function() {
        var isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        var fallbackRpc = isLocal ? 'http://localhost:7545' : 'https://ethereum-sepolia-rpc.publicnode.com';

        if(window.ethereum) {
            App.web3Provider = window.ethereum;
            try {
                await window.ethereum.request({ method: 'eth_requestAccounts' });
                if (!isLocal) {
                    try {
                        await window.ethereum.request({
                            method: 'wallet_switchEthereumChain',
                            params: [{ chainId: '0xaa36a7' }]
                        });
                    } catch (switchErr) {
                        console.warn('Could not switch to Sepolia:', switchErr.message);
                    }
                }
            } catch (error) {
                console.error('User denied account access', error);
            }
        } else if(window.web3) {
            App.web3Provider = window.web3.currentProvider;
        } else {
            App.web3Provider = new Web3.providers.HttpProvider(fallbackRpc);
        }

        web3 = new Web3(App.web3Provider);
        return App.initContract();
    },

    initContract: function() {
        $.getJSON('product.json?v=' + new Date().getTime(), function(data) {
            var productArtifact = data;
            App.contracts.product = TruffleContract(productArtifact);
            App.contracts.product.setProvider(App.web3Provider);
        });

        return App.bindEvents();
    },

    bindEvents: function() {
        $(document).on('click', '.btn-register', App.registerProduct);
    },

    lastCertFilename: '',
    lastCertContent: '',

    redownloadLastCert: function() {
        if (App.lastCertFilename && App.lastCertContent) {
            App.downloadFile(App.lastCertFilename, App.lastCertContent, "text/plain");
        }
    },

    downloadFile: function(filename, content, mimeType) {
        var blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    downloadQRImage: function(productSN) {
        var qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=15&data=" + encodeURIComponent(productSN);
        fetch(qrUrl)
            .then(function(res) { return res.blob(); })
            .then(function(blob) {
                var url = URL.createObjectURL(blob);
                var a = document.createElement('a');
                a.href = url;
                a.download = "Product_" + productSN + "_QRCode.png";
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            })
            .catch(function(err) {
                // Direct fallback link
                var a = document.createElement('a');
                a.href = qrUrl;
                a.target = "_blank";
                a.download = "Product_" + productSN + "_QRCode.png";
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
            });
    },

    registerProduct: function(event) {
        event.preventDefault();

        var manufacturerID = document.getElementById('manufacturerID').value.trim();
        var productName = document.getElementById('productName').value.trim();
        var productSN = document.getElementById('productSN').value.trim();
        var productBrand = document.getElementById('productBrand').value.trim();
        var productPrice = document.getElementById('productPrice').value.trim();

        if (!manufacturerID || !productName || !productSN || !productBrand || !productPrice) {
            alert('Please fill out all product details before minting.');
            return;
        }

        var btn = document.querySelector('.btn-register');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = "<i class='fa fa-spinner fa-spin mr-2'></i>Minting on Blockchain (Confirm in MetaMask)...";
        }

        web3.eth.getAccounts(function(error, accounts) {
            if (error || !accounts || accounts.length === 0) {
                console.error(error);
                alert('No active MetaMask account found. Please unlock MetaMask.');
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = "<i class='fa fa-cloud-upload mr-2'></i>Mint Product to Blockchain";
                }
                return;
            }

            var account = accounts[0];

            App.contracts.product.deployed().then(function(instance) {
                return instance.addProduct(
                    web3.fromAscii(manufacturerID),
                    web3.fromAscii(productName),
                    web3.fromAscii(productSN),
                    web3.fromAscii(productBrand),
                    productPrice,
                    { from: account }
                );
            }).then(function(result) {
                console.log('Product minted successfully:', result);

                // 1. Generate & Trigger Automatic Download of QR Code Image (.png)
                App.downloadQRImage(productSN);

                // 2. Generate & Trigger Automatic Download of Certificate File (.txt)
                var certContent = "========================================================\n"
                    + "       PRODUCT ORIGINALITY DETECTOR - OFFICIAL CERTIFICATE\n"
                    + "========================================================\n\n"
                    + "PRODUCT NAME       : " + productName + "\n"
                    + "SERIAL NUMBER (SN) : " + productSN + "\n"
                    + "BRAND              : " + productBrand + "\n"
                    + "PRICE              : " + productPrice + " ETH\n"
                    + "MANUFACTURER ID    : " + manufacturerID + "\n"
                    + "ISSUER WALLET      : " + account + "\n"
                    + "TRANSACTION HASH   : " + (result.tx || 'Confirmed on-chain') + "\n"
                    + "BLOCK NUMBER       : " + (result.receipt ? result.receipt.blockNumber : 'Latest') + "\n"
                    + "ISSUANCE TIMESTAMP : " + new Date().toISOString() + "\n"
                    + "VERIFICATION STATUS: 100% GENUINE & IMMUTABLE\n\n"
                    + "========================================================\n"
                    + "Keep this certificate and the accompanying QR code image\n"
                    + "for transfer to sellers and consumer provenance audits.\n"
                    + "========================================================\n";

                App.lastCertFilename = "Product_" + productSN + "_Certificate.txt";
                App.lastCertContent = certContent;

                setTimeout(function() {
                    App.downloadFile(App.lastCertFilename, App.lastCertContent, "text/plain");
                }, 800);

                // 3. Render Prominent On-Screen Success & File Download Center
                var qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=250x250&margin=10&data=" + encodeURIComponent(productSN);
                var qrImg = document.getElementById('qr-img');
                var qrPlaceholder = document.getElementById('qr-placeholder');
                if (qrImg) {
                    qrImg.src = qrUrl;
                    qrImg.style.display = 'block';
                }
                if (qrPlaceholder) {
                    qrPlaceholder.style.display = 'none';
                }

                // Show Success Modal / Banner above the 2-column row so cards never overflow
                var successCenter = document.getElementById('download-success-center');
                if (!successCenter) {
                    successCenter = document.createElement('div');
                    successCenter.id = 'download-success-center';
                    successCenter.className = 'mb-4';
                    var panelSection = document.getElementById('register-panel');
                    var rowEl = panelSection ? panelSection.querySelector('.row') : null;
                    if (panelSection && rowEl) {
                        panelSection.insertBefore(successCenter, rowEl);
                    } else {
                        var formCard = document.querySelector('.glass-panel');
                        if (formCard && formCard.parentElement) {
                            formCard.parentElement.prepend(successCenter);
                        }
                    }
                }

                successCenter.innerHTML = "<div class='glass-panel p-4 text-center' style='border: 2px solid #22c55e; background: rgba(16, 38, 28, 0.95); box-shadow: 0 0 35px rgba(34, 197, 94, 0.35);'>"
                    + "<div class='mb-2'><i class='fa fa-check-circle fa-3x text-success'></i></div>"
                    + "<h3 class='text-white font-weight-bold'>Product Registered & Files Generated!</h3>"
                    + "<p class='text-light mb-3'>Your official packaging QR code image (<strong>Product_" + productSN + "_QRCode.png</strong>) and Authenticity Certificate have been downloaded.</p>"
                    + "<div class='d-flex justify-content-center gap-2 flex-wrap mb-3'>"
                    + "<button type='button' class='btn btn-success px-3 py-2' id='btn-redownload-qr'><i class='fa fa-download mr-1'></i> Re-download QR Code Image (.png)</button>"
                    + "<button type='button' class='btn btn-outline-info px-3 py-2' onclick='App.redownloadLastCert()'><i class='fa fa-file-text-o mr-1'></i> Re-download Certificate (.txt)</button>"
                    + "<a href='sellProductManufacturer.html' class='btn btn-warning px-3 py-2'><i class='fa fa-exchange mr-1'></i> Transfer Lot to Seller &rarr;</a>"
                    + "</div>"
                    + "<div class='p-2 rounded text-left small' style='background: rgba(0,0,0,0.4); max-width: 500px; margin: 0 auto; font-family: monospace; color: #a7f3d0;'>"
                    + "SN: " + productSN + " | Brand: " + productBrand + " | MFR: " + manufacturerID + " | Tx: " + (result.tx ? result.tx.substring(0, 18) + '...' : 'Mined')
                    + "</div>"
                    + "</div>";

                var redownloadQrBtn = document.getElementById('btn-redownload-qr');
                if (redownloadQrBtn) {
                    redownloadQrBtn.addEventListener('click', function() {
                        App.downloadQRImage(productSN);
                    });
                }

                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = "<i class='fa fa-check mr-2'></i>Product Minted Successfully!";
                }

                // Scroll smoothly to the download center
                successCenter.scrollIntoView({ behavior: 'smooth' });

            }).catch(function(err) {
                console.error('Registration error:', err.message);
                alert('Registration failed or canceled in MetaMask: ' + err.message);
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = "<i class='fa fa-cloud-upload mr-2'></i>Mint Product to Blockchain";
                }
            });
        });
    }
};

$(function() {
    $(window).load(function() {
        App.init();
    });
});
