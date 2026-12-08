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
            // Automatically load and display all recently registered products on page load
            App.loadRecentProducts();
        });

        return App.bindEvents();
    },

    bindEvents: function() {
        $(document).on('click', '.btn-register', App.getData);
    },

    loadRecentProducts: function() {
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
                return instance.viewProductItems.call({ from: account });
            }).then(function(result) {
                App.renderProductsFromRaw(result, account);
            }).catch(function(err) {
                console.warn('Could not auto-load products:', err.message);
            });
        });
    },

    renderProductsFromRaw: function(result, account, headerNotice) {
        var logdata = document.getElementById('logdata');
        if (!logdata) return;

        var t = headerNotice ? headerNotice : "";
        var validCount = 0;

        if (result && result[0] && result[0].length > 0) {
            for (var k = 0; k < result[0].length; k++) {
                var pId = result[0][k];
                var pSN = App.cleanAscii(result[1][k]);
                var pName = App.cleanAscii(result[2][k]);
                var pBrand = App.cleanAscii(result[3][k]);
                var pPrice = result[4][k] ? result[4][k].toString() : '0';
                var pStatus = App.cleanAscii(result[5][k]) || 'Available';

                // Check if this row is an actual registered product record
                if (!pName && !pSN && (!pPrice || pPrice === '0')) {
                    continue;
                }

                validCount++;
                var statusClass = (pStatus.toLowerCase() === 'available') ? 'status-pill--success' : 'status-pill--neutral';

                var tr = "<tr class='animate-row'>";
                tr += "<td><span class='badge-id'>#" + pId + "</span></td>";
                tr += "<td><code>" + (pSN || '—') + "</code></td>";
                tr += "<td><strong>" + (pName || '—') + "</strong></td>";
                tr += "<td><span class='badge-brand'>" + (pBrand || '—') + "</span></td>";
                tr += "<td><strong class='text-warning'>" + pPrice + " ETH</strong></td>";
                tr += "<td><span class='status-pill " + statusClass + "'>" + pStatus + "</span></td>";
                tr += "</tr>";
                t += tr;
            }
        }

        if (validCount === 0 && !headerNotice) {
            t = "<tr><td colspan='6' class='text-center py-4 text-muted'><i class='fa fa-cubes fa-2x mb-2 d-block text-warning'></i>No products found. Register a product in <a href='addProduct.html' class='text-info font-weight-bold'>Add Product</a> to view them here.</td></tr>";
        }

        logdata.innerHTML = t;
        if (account && document.getElementById('add')) {
            document.getElementById('add').innerHTML = account;
        }
    },

    getData: function(event) {
        if (event) event.preventDefault();
        var sellerCode = document.getElementById('sellerCode').value.trim();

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
                if (!sellerCode) {
                    // If no seller code was entered, show all recent products
                    return instance.viewProductItems.call({ from: account }).then(function(result) {
                        App.renderProductsFromRaw(result, account);
                    });
                }

                // Query specific seller's products
                return instance.queryProductsList.call(web3.fromAscii(sellerCode), { from: account })
                    .then(function(result) {
                        var hasData = false;
                        if (result && result[0] && result[0].length > 0) {
                            for (var i = 0; i < result[0].length; i++) {
                                var name = App.cleanAscii(result[2][i]);
                                var sn = App.cleanAscii(result[1][i]);
                                if (name || sn) {
                                    hasData = true;
                                    break;
                                }
                            }
                        }

                        if (hasData) {
                            var notice = "<tr class='table-info-row'><td colspan='6' class='text-center py-2' style='background: rgba(95, 139, 255, 0.15); color: #7dd3fc;'><i class='fa fa-check-circle mr-1'></i> Showing inventory allocated to Seller Code: <strong>" + sellerCode + "</strong></td></tr>";
                            App.renderProductsFromRaw(result, account, notice);
                        } else {
                            // If no products allocated specifically to this seller, show notice and list all catalog products
                            instance.viewProductItems.call({ from: account }).then(function(allResult) {
                                var notice = "<tr class='table-info-row'><td colspan='6' class='text-center py-2' style='background: rgba(255, 193, 7, 0.15); color: #ffc107;'><i class='fa fa-exclamation-triangle mr-1'></i> No inventory assigned to Seller Code '<strong>" + sellerCode + "</strong>' yet. Displaying all products in catalog:</td></tr>";
                                App.renderProductsFromRaw(allResult, account, notice);
                            });
                        }
                    });
            }).catch(function(err) {
                console.error(err.message);
                var logdata = document.getElementById('logdata');
                if (logdata) {
                    logdata.innerHTML = "<tr><td colspan='6' class='text-center py-4 text-danger'><i class='fa fa-exclamation-circle fa-2x mb-2 d-block'></i>Error fetching data: " + err.message + "</td></tr>";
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
