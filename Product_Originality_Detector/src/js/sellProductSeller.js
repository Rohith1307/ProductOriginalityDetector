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
            if (data && Array.isArray(data.abi)) {
                data.abi.forEach(function(item) {
                    if (item.stateMutability === 'payable') {
                        item.payable = true;
                    }
                });
            }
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
        $(document).on('click', '.btn-register', App.registerProduct);
    },

    registerProduct: function(event) {
        event.preventDefault();

        var productSN = document.getElementById('productSN').value.trim();
        var consumerCode = document.getElementById('consumerCode').value.trim();
        var paymentETHInput = document.getElementById('paymentETH');
        var paymentETH = paymentETHInput ? paymentETHInput.value.trim() : '0.1';

        if (!productSN || !consumerCode) {
            alert('Please fill in both Product Serial Number and Consumer Code.');
            return;
        }

        var btn = document.querySelector('.btn-register');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = "<i class='fa fa-spinner fa-spin mr-2'></i>Confirm in MetaMask...";
        }

        web3.eth.getAccounts(function(error, accounts) {
            if (error || !accounts || accounts.length === 0) {
                console.error(error);
                alert('No active MetaMask account found. Please unlock MetaMask.');
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = "Complete Sale & Pay with MetaMask";
                }
                return;
            }

            var account = accounts[0];
            var weiAmount = '0';
            try {
                weiAmount = web3.toWei(paymentETH || '0', 'ether');
            } catch (e) {
                weiAmount = '0';
            }

            App.contracts.product.deployed().then(function(instance) {
                // Call payable sellerSellProduct sending the fake ETH coins
                return instance.sellerSellProduct(
                    web3.fromAscii(productSN),
                    web3.fromAscii(consumerCode),
                    { from: account, value: weiAmount }
                );
            }).then(function(result) {
                console.log('Consumer Sale & Payment successful:', result);
                alert('Success! Product sold to Consumer and ' + (paymentETH || '0') + ' ETH fake coin payment verified on-chain.');
                window.location.reload();
            }).catch(function(err) {
                console.error('Transaction error:', err.message);
                alert('Transaction canceled or failed: ' + err.message);
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = "Complete Sale & Pay with MetaMask";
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
