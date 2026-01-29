const isMobile = (/Android|webOS|iPhone|iPad|iPod|BlackBerry|BB|PlayBook|IEMobile|Windows Phone|Kindle|Silk|Opera Mini/i.test(navigator.userAgent));

if (typeof SET_ORIENTATION !== "undefined" && SET_ORIENTATION == "LANDSCAPE" && isMobile) {
    document.documentElement.classList.add('is-landscape');
}

if (typeof SET_ORIENTATION !== "undefined" && SET_ORIENTATION == "PORTRAIT" && isMobile) {
    document.documentElement.classList.add('is-portrait');
}

// ------------------------------------------------------------------------------

function logError(text, fatal) {
    console.error(text);

    if (typeof gtag === "function") {
        gtag('event', 'exception', {
            'description': text,
            'fatal': fatal // set to true if the error is fatal
        });
    }
}

// ------------------------------------------------------------------------------

const GDOBJ = {
    is_sdk_ready: false,
    is_rewarded: false,
    is_impression_called: false,
    name: ''
};

// ------------------------------------------------------------------------------

(function(d, s, id) {
    var js, fjs = d.getElementsByTagName(s)[0];
    if (d.getElementById(id)) return;
    js = d.createElement(s);
    js.id = id;
    js.src = 'https://html5.api.gamedistribution.com/main.min.js';
    fjs.parentNode.insertBefore(js, fjs);
}(document, 'script', 'gamedistribution-jssdk'));

let gameStarted = false;
let runtimeInit = false;

function tryToRun() {
    if (runtimeInit === true) {
        try {
            Module.callMain();
            gameStarted = true;
        } catch (error) {
            logError(error, true);
        }
    } else {
        setTimeout(function() {
            tryToRun();
        }, 500);
    }
}

window.onload = function() {
    const spinner = document.querySelector('.js-spinner');

    if (spinner) {
        spinner.remove();
    }

    tryToRun();
};

// ------------------------------------------------------------------------------

// Social Module ----------------------------------------------------------------

//// Share ----------------------------------------------------------------------

const SHARE_TYPE = "null";

const isShareSupported = false;
function shareImpl(title, msg, attachment, selfPtr) { }

const isInviteSupported = false;
function inviteImpl(selfPtr, name, msg, link) { }

const isRequestSupported = false;
function requestImpl(userId, msg, reqKey) { }

function isReviewSupported(selfPtr) {
    const value = false;
    Module.ccall('onReviewSupported', 'null', ['number', 'number'], [selfPtr, value]);
}
function rateAppImpl(selfPtr) { }

const getContextType = () => -1;

//// Service --------------------------------------------------------------------

const SERVICE_TYPE = "null";
const isLoginSupported = false;

function getLoginStatusImpl(selfPtr) {
    Module.ccall('onNotLogged', 'null', ['number'], [selfPtr]);
}

function loginImpl(selfPtr) {
    Module.ccall('onNotLoggedIn', 'null', ['number'], [selfPtr]);
}

function logoutImpl(selfPtr) {
    Module.ccall('onLoggedOut', 'null', ['number'], [selfPtr]);
}

function loadUserPictureImpl(selfPtr) {
    Module.ccall('onPicturePath', 'null', ['number', 'string'], [selfPtr, ""]);
}

// End Social Module ------------------------------------------------------------

// GameCenter Module ------------------------------------------------------------

function submitScore(leaderboardId, score, leaderboardTitle, custom) { }

function requestLeaderboard(leaderboardId, offset, count, globalScope, gameCenter) { }

// End GameCenter Module --------------------------------------------------------

// Advertise Module -------------------------------------------------------------

let isInterstitialReady = true;
let isRewardedReady = false;
let rewardedVideoLoading = false;

async function cacheRewarded() {
    if (isRewardedReady == false && rewardedVideoLoading == false) {
        rewardedVideoLoading = true;
        // console.log("-- cacheRewarded");
        if (GDOBJ.is_sdk_ready === true && gdsdk !== 'undefined' && gdsdk.preloadAd !== 'undefined') {
            try {
                await gdsdk.preloadAd('rewarded');

                rewardedVideoLoading = false;
                isRewardedReady = true;
            } catch (error) {
                console.log("-- cacheRewarded error: " + error);
                
                rewardedVideoLoading = false;
                isRewardedReady = false;
            }
        } else {
            console.log("-- sdk error");
            rewardedVideoLoading = false;
            isRewardedReady = false;
        }
    }
}

function onAdsResult(is_watched) {
    if (gameStarted === true) {
        Module.ccall('onMute', 'null', ['number'], [0]);

        if (GDOBJ.name === 'rewarded') {
            Module.ccall('onVideoResult', 'null', ['number'], [GDOBJ.is_rewarded]);

            GDOBJ.is_rewarded = false;
            isRewardedReady = false;

            cacheRewarded();
        }
        if (GDOBJ.name === 'interstitial') {
            Module.ccall('onInterstitialResult', 'null', ['number'], [is_watched]);

            GDOBJ.is_impression_called = false;
        }

        GDOBJ.name = '';
    }
}

window["GD_OPTIONS"] = {
    "gameId": GD_GAME_ID,
    "prefix": "gd_sdk_",
    "advertisementSettings": {
        "debug": false, // Enable IMA SDK debugging.
        "autoplay": false // Don't use this because of browser video autoplay restrictions.
    },
    "onEvent": function(event) {
        // console.log("-- gd event: '" + event.name + "'");

        switch (event.name) {
            case "SDK_READY":
                GDOBJ.is_sdk_ready = true;
                break;

            case "SDK_GAME_START":
                // console.log("(ads) onEvent SDK_GAME_START");
                // advertisement done, resume game logic and unmute audio
                onAdsResult(GDOBJ.is_impression_called);
                break;

            case "AD_ERROR":
                console.log("(ads) onEvent AD_ERROR");
                break;

            case "IMPRESSION":
                console.log("(ads) onEvent IMPRESSION");
                GDOBJ.is_impression_called = true;
                break;
                

            case "SDK_REWARDED_WATCH_COMPLETE":
                // console.log("(ads) onEvent SDK_REWARDED_WATCH_COMPLETE");
                // this event is triggered when your user completely watched rewarded ad
                GDOBJ.is_rewarded = event.status === 'success';
                break;

            case "SDK_GAME_PAUSE":
                // console.log("(ads) onEvent SDK_GAME_PAUSE");
                // pause game logic / mute audio
                if (gameStarted === true) {
                    Module.ccall('onMute', 'null', ['number'], [1]);
                }
                break;

            case "SDK_GDPR_TRACKING":
                // this event is triggered when your user doesn't want to be tracked
                break;

            case "SDK_GDPR_TARGETING":
                // this event is triggered when your user doesn't want personalised
                // targeting of ads and such
                break;
        }
    },
};

async function showAds(name) {
    GDOBJ.is_rewarded = false;
    GDOBJ.is_impression_called = false;
    GDOBJ.name = name;

    // console.log("(ads) showAds " + name + " , " + ptr);

    if (GDOBJ.is_sdk_ready === true && gdsdk !== 'undefined' && gdsdk.preloadAd !== 'undefined') {
        try {
            await gdsdk.showAd(name === "rewarded" ? name : null);
            // console.log("(ads) showAds " + name + " finished");
        } catch (error) {
            console.log("(ads) showAds " + name + " show error:" + error);
            gdsdk.cancelAd();
            onAdsResult(0);
        }
    } else {
        console.log("(ads) showAds " + name + " sdk error: " + error);
        onAdsResult(0);
    }
}

function initializeAdvertise() {
    cacheRewarded();
}

function interstitialIsReady() {
    return isInterstitialReady;
}

function showInterstitial() {
    showAds("interstitial");
}

function videoIsReady() {
    cacheRewarded();

    return isRewardedReady;
}

function showVideo() {
    showAds("rewarded");
}

function showBanner(isVisible) { }

// End Advertise Module ---------------------------------------------------------

// InApp Module -----------------------------------------------------------------

const INAPP_NODENAME = "";

function getPayments(ptr) {
}

function buyItem(ptr, itemId, payload, sku, title, description, price) {
}

function consumeItem(ptr, itemId) {
}

// End InApp Module -------------------------------------------------------------

// Profile Module ---------------------------------------------------------------

function loadProfile(ptr) {}

function writeProfile(profile) {}

// End Profile Module -----------------------------------------------------------

// ------------------------------------------------------------------------------

var Module = {
    noInitialRun: true,
    noExitRuntime: true,

    preRun: [],
    postRun: [],

    printErr: function(text) {
        if (arguments.length > 1) {
            text = Array.prototype.slice.call(arguments).join(' ');
        }

        logError(text, false);
    },

    onRuntimeInitialized: function() {
        runtimeInit = true;

        window.addEventListener('mousedown', function(evt) {
            window.focus();
            evt.stopPropagation();
            evt.target.style.cursor = 'default';
        }, false);
    },

    canvas: (function() {
        var canvas = document.getElementById('canvas');
        return canvas;
    })(),

    setStatus: function(text) {},

    totalDependencies: 0,
    monitorRunDependencies: function(left) {}
};
