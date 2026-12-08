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

            web3.eth.getAccounts(function(error, accounts) {
                if (!error && accounts && accounts[0] && document.getElementById('add')) {
                    document.getElementById('add').innerHTML = accounts[0];
                }
            });
        });

        return App.bindEvents();
    },

    bindEvents: function() {
        $(document).on('click', '.btn-register', App.getData);
    },

    getData: function(event) {
        if (event) event.preventDefault();
        var consumerCode = document.getElementById('consumerCode').value.trim();
        if (!consumerCode) {
            var logdata = document.getElementById('logdata');
            if (logdata) {
                logdata.innerHTML = "<tr><td colspan='3' class='text-center py-4 text-warning'><i class='fa fa-info-circle fa-2x mb-2 d-block'></i>Please enter a Consumer Code to query purchase history.</td></tr>";
            }
            return;
        }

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
                return instance.getPurchaseHistory.call(web3.fromAscii(consumerCode), { from: account });
            }).then(function(result) {
                var logdata = document.getElementById('logdata');
                if (!logdata) return;

                var t = "";
                var validCount = 0;

                if (result && result[0] && result[0].length > 0) {
                    for (var i = 0; i < result[0].length; i++) {
                        var pSN = App.cleanAscii(result[0][i]);
                        var sCode = App.cleanAscii(result[1][i]);
                        var mCode = App.cleanAscii(result[2][i]);

                        if (!pSN && !sCode) continue;

                        validCount++;
                        var tr = "<tr class='animate-row'>";
                        tr += "<td><code>" + (pSN || '—') + "</code></td>";
                        tr += "<td><span class='badge-brand'>" + (sCode || '—') + "</span></td>";
                        tr += "<td><strong>" + (mCode || '—') + "</strong></td>";
                        tr += "</tr>";
                        t += tr;
                    }
                }

                if (validCount === 0) {
                    t = "<tr><td colspan='3' class='text-center py-4 text-muted'><i class='fa fa-shopping-basket fa-2x mb-2 d-block text-warning'></i>No purchase records found for consumer code: '<strong>" + consumerCode + "</strong>'.</td></tr>";
                }

                logdata.innerHTML = t;
            }).catch(function(err) {
                console.error(err.message);
                var logdata = document.getElementById('logdata');
                if (logdata) {
                    logdata.innerHTML = "<tr><td colspan='3' class='text-center py-4 text-danger'><i class='fa fa-exclamation-circle fa-2x mb-2 d-block'></i>Error fetching history: " + err.message + "</td></tr>";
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
