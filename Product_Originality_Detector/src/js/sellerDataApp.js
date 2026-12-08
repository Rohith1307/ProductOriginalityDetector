App = {
    web3Provider: null,
    contracts: {},

    cleanAscii: function(str) {
        if (!str) return '';
        try {
            var ascii = web3.toAscii(str);
            return ascii.replace(/\0/g, '').trim();
        } catch (e) {
            return String(str).replace(/\0/g, '').trim();
        }
    },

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
                console.warn('Using read-only fallback provider:', error);
                App.web3Provider = new Web3.providers.HttpProvider(fallbackRpc);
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
            // Automatically load and display all recently registered sellers on page load
            App.loadRecentSellers();
        });

        return App.bindEvents();
    },

    bindEvents: function() {
        $(document).on('click', '.btn-register', App.getData);
    },

    loadRecentSellers: function() {
        web3.eth.getAccounts(function(error, accounts) {
            if (error) {
                console.error(error);
                return;
            }
            var account = accounts ? accounts[0] : '';
            if (account && document.getElementById('add')) {
                document.getElementById('add').innerHTML = account;
            }

            App.contracts.product.deployed().then(function(instance) {
                return instance.viewSellers.call({ from: account });
            }).then(function(result) {
                App.renderSellersFromRaw(result, account);
            }).catch(function(err) {
                console.warn('Could not auto-load sellers:', err.message);
            });
        });
    },

    renderSellersFromRaw: function(result, account, headerNotice) {
        var logdata = document.getElementById('logdata');
        if (!logdata) return;

        var t = headerNotice ? headerNotice : "";
        var validCount = 0;

        if (result && result[0] && result[0].length > 0) {
            for (var k = 0; k < result[0].length; k++) {
                var sId = result[0][k];
                var sName = App.cleanAscii(result[1][k]);
                var sBrand = App.cleanAscii(result[2][k]);
                var sCode = App.cleanAscii(result[3][k]);
                var sNum = result[4][k] ? result[4][k].toString() : '';
                var sManager = App.cleanAscii(result[5][k]);
                var sAddress = App.cleanAscii(result[6][k]);

                // Check if this row is an actual registered seller record
                if (!sName && !sCode && (!sNum || sNum === '0')) {
                    continue;
                }

                validCount++;
                var tr = "<tr class='animate-row'>";
                tr += "<td><span class='badge-id'>#" + sId + "</span></td>";
                tr += "<td><strong>" + (sName || '—') + "</strong></td>";
                tr += "<td><span class='badge-brand'>" + (sBrand || '—') + "</span></td>";
                tr += "<td><code>" + (sCode || '—') + "</code></td>";
                tr += "<td>" + (sNum || '—') + "</td>";
                tr += "<td>" + (sManager || '—') + "</td>";
                tr += "<td><span class='seller-addr' title='" + sAddress + "'>" + (sAddress || '—') + "</span></td>";
                tr += "</tr>";
                t += tr;
            }
        }

        if (validCount === 0 && !headerNotice) {
            t = "<tr><td colspan='7' class='text-center py-4 text-muted'><i class='fa fa-info-circle fa-2x mb-2 d-block text-warning'></i>No seller records found yet. Register a seller in <a href='addSeller.html' class='text-info font-weight-bold'>Add Seller</a> to view them here.</td></tr>";
        }

        logdata.innerHTML = t;
        if (account && document.getElementById('add')) {
            document.getElementById('add').innerHTML = account;
        }
    },

    getData: function(event) {
        if (event) event.preventDefault();
        var manufacturerCode = document.getElementById('manufacturerCode').value.trim();

        web3.eth.getAccounts(function(error, accounts) {
            if (error) {
                console.error(error);
                return;
            }
            var account = accounts ? accounts[0] : '';
            if (account && document.getElementById('add')) {
                document.getElementById('add').innerHTML = account;
            }

            App.contracts.product.deployed().then(function(instance) {
                if (!manufacturerCode) {
                    // If no manufacturer code was entered, show all recent sellers
                    return instance.viewSellers.call({ from: account }).then(function(result) {
                        App.renderSellersFromRaw(result, account);
                    });
                }

                // Query specific manufacturer's sellers
                return instance.querySellersList.call(web3.fromAscii(manufacturerCode), { from: account })
                    .then(function(result) {
                        var hasData = false;
                        if (result && result[0] && result[0].length > 0) {
                            for (var i = 0; i < result[0].length; i++) {
                                var name = App.cleanAscii(result[1][i]);
                                var code = App.cleanAscii(result[3][i]);
                                if (name || code) {
                                    hasData = true;
                                    break;
                                }
                            }
                        }

                        if (hasData) {
                            var notice = "<tr class='table-info-row'><td colspan='7' class='text-center py-2' style='background: rgba(95, 139, 255, 0.15); color: #7dd3fc;'><i class='fa fa-check-circle mr-1'></i> Showing sellers registered under Manufacturer Code: <strong>" + manufacturerCode + "</strong></td></tr>";
                            App.renderSellersFromRaw(result, account, notice);
                        } else {
                            // If no sellers specifically matched this manufacturer code, show notice and list all sellers
                            instance.viewSellers.call({ from: account }).then(function(allResult) {
                                var notice = "<tr class='table-info-row'><td colspan='7' class='text-center py-2' style='background: rgba(255, 193, 7, 0.15); color: #ffc107;'><i class='fa fa-exclamation-triangle mr-1'></i> No sellers registered under Manufacturer Code '<strong>" + manufacturerCode + "</strong>'. Displaying all registered sellers:</td></tr>";
                                App.renderSellersFromRaw(allResult, account, notice);
                            });
                        }
                    });
            }).catch(function(err) {
                console.error(err.message);
                var logdata = document.getElementById('logdata');
                if (logdata) {
                    logdata.innerHTML = "<tr><td colspan='7' class='text-center py-4 text-danger'><i class='fa fa-exclamation-circle fa-2x mb-2 d-block'></i>Error fetching data: " + err.message + "</td></tr>";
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
