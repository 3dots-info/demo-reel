const reel_pops_warpper = document.getElementById("ct-reel-pops-warpper");
const full_reels_Main = document.querySelector(".ct_reel_Pop_swiper_Main");
const full_reel_wrapper = full_reels_Main.querySelector("#ct_full-Reels_Wrapper");
const reel_Pop_closeBtn = full_reels_Main.querySelector(".ct-slide_close-btn");
let reelPopTrackedVideos = [];
let reelPopViewData = {};
let reelPopDetailsCache = new Map(); // Cache for fetch_Reel_pops_Main responses
let viewedReelPopSlides = new Set(); // Track slides with analytics called
let reelPopSwiper = null;

let currentReelPopPage = __st.p;
if (__st.p === "page") {
    currentReelPopPage = window.pageData.title;
}

const ct_VV_reel_pop_data = {
    shopName: ct_videoVibe_Shop,
    page: currentReelPopPage,
    widgetId: document.getElementById("ct-reel-pops-warpper")?.dataset?.playlistId || null,
    id: ct_Shopify_Page_Id !== undefined ? ct_Shopify_Page_Id : null
};

let reel_pop_cartItems = [];
let reel_pop_totalQuantity = 0;

function reelPopCartItem() {
    fetch("/cart.js")
        .then((response) => {
            if (!response.ok) throw new Error("Network response was not ok");
            return response.json();
        })
        .then((cart) => {
            reel_pop_cartItems = cart.items;
            reel_pop_totalQuantity = reel_pop_cartItems.reduce((sum, item) => sum + item.quantity, 0);
        })
        .catch((error) => console.error("Error fetching cart items:", error))
        .finally(() => {
            const allCartElement = full_reels_Main.querySelectorAll(".cart-count");
            allCartElement &&
                allCartElement?.forEach((cartElement) => {
                    cartElement.setAttribute("data-cart-count", reel_pop_totalQuantity);
                    if (reel_pop_totalQuantity > 0) {
                        cartElement.style.display = "block";
                        cartElement.innerText = reel_pop_totalQuantity;
                    }
                });
        });
}
reelPopCartItem();

async function fetch_Reel_pops() {
    try {
        const response = await fetch(`${ct_server_url}/reel-pops/website-pop`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(ct_VV_reel_pop_data)
        });

        if (!response.ok) throw new Error("Network response was not ok");

        const responseData = await response.json();
        const reelData = responseData.data.reelData;

        // Pre-fetch fetch_Reel_pops_Main for all reels
        if (reelData?.length > 0) {
            const fetchPromises = reelData.map(async (reel) => {
                if (!reelPopDetailsCache.has(reel._id)) {
                    const reelDataDetails = await fetch_Reel_pops_Main(responseData.data.popsId, reel._id);
                    if (reelDataDetails && reelDataDetails?.data?.reelsData?.length > 0) {
                        reelPopDetailsCache.set(reel._id, reelDataDetails);
                    } else {
                        console.warn(`No valid data for reelId: ${reel._id}`);
                    }
                }
            });
            await Promise.all(fetchPromises);
        }

        createReelPopHtml(responseData.data);
    } catch (error) {
        console.error("Error fetching Stories:", error);
        reel_pops_warpper.innerHTML = "";
    }
}

async function fetch_Reel_pops_Main(popId, reelId) {
    try {
        const response = await fetch(`${ct_server_url}/reel-pops/website-Pop-click`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                shopName: ct_videoVibe_Shop,
                popId: popId,
                reelId: reelId
            })
        });

        if (!response.ok) throw new Error("Failed to fetch story details");

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching popup data:", error);
        return null;
    }
}

async function createReelPopHtml(data) {
    const reelData = data.reelData;
    const customizeDesign = data.customizeSetting;
    const currency = getCurrencySymbols(data?.currencyCode);
    let currentIndex = 0;

    // Ensure wrapper is directly under body
    if (reel_pops_warpper.parentElement !== document.body) {
        document.body.appendChild(reel_pops_warpper);
    }

    if (customizeDesign.otherSettings.displayPop === "onpageScroll") {
        reel_pops_warpper.style.display = "none";
        window.addEventListener("scroll", () => {
            if (window.scrollY > 10) reel_pops_warpper.style.display = "block";
        });
    }

    const isMobile = window.innerWidth < 768;
    const cardWidth = isMobile ? customizeDesign.otherSettings.popwidthMobile : customizeDesign.otherSettings.popwidthDesktop;

    if (data.displayDevice === "Mobile" && !isMobile) return;
    if (data.displayDevice === "Desktop" && isMobile) return;

    if (customizeDesign.template.templateType === "card") {
        reelPopHtml = reelData?.map((reel, index) => {

            return `
                <div class="ct-reel-pops-inner ${index !== 0 ? "hidden" : ""}" data-index="${index}" style="width:${cardWidth}px; ${customizeDesign.positions.position === "right" ? `right: ${customizeDesign.spacing.marginRight}px;` : `left: ${customizeDesign.spacing.marginLeft}px;`} bottom: ${customizeDesign.spacing.marginBottom}px;">
                    <div class="ct-reel-pops-card">
                        <div class="ct-reel-pops-video-wrapper">
                            <div class="ct_wrapper_video_inner" data-reelId=${reel._id}>
                                <video class="reel-video" data-index="${index}" data-videoid="${reel?._id}" preload="metadata" poster="${reel?.reelPoster + "&width=200"}"
                                    src="${data?.isFullVideoVisible ? reel?.reelUploadLink : reel?.trimmedVideoUploadLink}"
                                    ${customizeDesign.otherSettings.isAutoPlay ? 'autoplay' : ''}
                                    playsinline webkit-playsinline muted disablepictureinpicture
                                >
                                    <source src="${data?.isFullVideoVisible ? reel?.reelUploadLink : reel?.trimmedVideoUploadLink}">
                                </video>
                                ${(!customizeDesign.otherSettings.isAutoPlay && customizeDesign.overplay_icon.overplay !== "noIcon")
                    ? `<div class="ct-VV-play-icon">
                                            <img src="${customizeDesign.overplay_icon.iconLink}" alt="Play Video" />
                                        </div>`
                    : ""
                }
                            </div>
                            ${customizeDesign.titles.displayPopHeading
                    ? `<div class="ct_reel_Pop_title" style="color:${customizeDesign.titles.color};font-size:${customizeDesign.titles.fontSize}px;font-weight:${customizeDesign.titles.fontWeight};">${data.popsTitle}</div>`
                    : ""
                }
                        </div>      
                    </div>
                    <span class="ct_wrapper_close_btn" style="width:${cardWidth > 110 ? "25px" : "20px"}; height:${cardWidth > 110 ? "25px" : "20px"}">
                        <svg viewBox="0 0 50 50" height="${cardWidth > 110 ? "16px" : "14px"}" width="${cardWidth > 110 ? "16px" : "14px"}">
                            <rect width="30" height="30" fill="#fff" opacity="0"></rect>
                            <path d="M39.27,35.82a2.43,2.43,0,0,1,0,3.43l0,0a2.46,2.46,0,0,1-3.45,0L25,28.46,14.18,39.28a2.44,2.44,0,0,1-3.5-3.4l.05-.06L21.41,25.15l.14-.15L10.73,14.19a2.41,2.41,0,0,1,0-3.46,2.44,2.44,0,0,1,3.44,0h0L25,21.55,35.82,10.73a2.44,2.44,0,1,1,3.45,3.46h0L28.45,25Z"></path>
                        </svg>
                    </span>
                </div>
            `;
        }).join("");
    } else {
        reelPopHtml = reelData?.map((reel, index) => {
            return `
                <div class="ct-reel-pops-inner ct_round_pop ${index !== 0 ? "hidden" : ""}" style="width:${cardWidth}px; ${customizeDesign.positions.position === "right" ? `right: ${customizeDesign.spacing.marginRight}px;` : `left: ${customizeDesign.spacing.marginLeft}px;`} bottom: ${customizeDesign.spacing.marginBottom}px;">
                    <div class="ct-reel-pops-card">
                        <div class="ct-reel-pops-video-wrapper">
                            <div class="ct_wrapper_video_inner" data-reelId=${reel._id}>
                                <video src="${data?.isFullVideoVisible ? reel?.reelUploadLink : reel?.trimmedVideoUploadLink}" class="reel-video" data-index="${index}" data-videoid="${reel._id}" preload="auto" 
                                    playsinline webkit-playsinline muted disablepictureinpicture
                                    poster="${reel?.reelPoster + "&width=200"}"
                                    ${customizeDesign.otherSettings.isAutoPlay ? 'autoplay' : ''}
                                >
                                    <source src="${data?.isFullVideoVisible ? reel?.reelUploadLink : reel?.trimmedVideoUploadLink}">
                                </video>
                                ${(!customizeDesign.otherSettings.isAutoPlay && customizeDesign.overplay_icon.overplay !== "noIcon")
                    ? `<div class="ct-VV-play-icon">
                                            <img src="${customizeDesign.overplay_icon.iconLink}" alt="Play Video" />
                                        </div>`
                    : ""
                }
                            </div> 
                            ${customizeDesign.titles.displayPopHeading
                    ? `<div class="ct_reel_Pop_title" style="color:${customizeDesign.titles.color};font-size:${customizeDesign.titles.fontSize}px;font-weight:${customizeDesign.titles.fontWeight};">${data.popsTitle}</div>`
                    : ""
                }
                        </div>      
                    </div>
                    <span class="ct_wrapper_close_btn" style="width:${cardWidth > 110 ? "25px" : "20px"}; height:${cardWidth > 110 ? "25px" : "20px"}">
                        <svg viewBox="0 0 50 50" height="${cardWidth > 110 ? "16px" : "14px"}" width="${cardWidth > 110 ? "16px" : "14px"}">
                            <rect width="50" height="50" fill="#fff" opacity="0"></rect>
                            <path d="M39.27,35.82a2.43,2.43,0,0,1,0,3.43l0,0a2.46,2.46,0,0,1-3.45,0L25,28.46,14.18,39.28a2.44,2.44,0,0,1-3.5-3.4l.05-.06L21.41,25.15l.14-.15L10.73,14.19a2.41,2.41,0,0,1,0-3.46,2.44,2.44,0,0,1,3.44,0h0L25,21.55,35.82,10.73a2.44,2.44,0,1,1,3.45,3.46h0L28.45,25Z"></path>
                        </svg>
                    </span>
                </div>
            `;
        }).join("");
    }

    await new Promise(resolve => {
        setTimeout(() => {
            if (!reel_pops_warpper) throw new Error("reel_pops_warpper is not defined");
            reel_pops_warpper.innerHTML = reelPopHtml;
            resolve();
        }, customizeDesign.otherSettings.initialDelay * 1000);
    });

    const videos = reel_pops_warpper.querySelectorAll(".reel-video");
    const containers = reel_pops_warpper.querySelectorAll(".ct-reel-pops-inner");
    const closeBtn = reel_pops_warpper.querySelectorAll(".ct_wrapper_close_btn");

    function playNextVideo() {
        containers[currentIndex].classList.add("hidden");
        setTimeout(() => {
            videos[currentIndex].pause();
            videos[currentIndex].currentTime = 0;
            currentIndex = (currentIndex + 1) % videos.length;
            containers[currentIndex].classList.remove("hidden");
            videos[currentIndex].play().catch(error => console.error("Error playing next video:", error));
        }, 500);
    }

    if (videos.length > 0) {
        containers[0].classList.remove("hidden");
        if (customizeDesign.otherSettings.isAutoPlay) {
            videos[0].play().catch(error => console.error("Error playing first video:", error));
        }
    }

    videos.forEach((video, index) => {
        const videoWrapper = video.closest('.ct-reel-pops-card');
        const playIcon = video.parentElement.querySelector('.ct-VV-play-icon');

        video.addEventListener("ended", playNextVideo);

        video.addEventListener("click", (e) => {
            e.preventDefault();
            const allVideosData = reelData.map(reel => ({
                reelId: reel._id,
                reelLink: reel.reelUploadLink,
                reelPoster: reel?.reelPoster || '',
                interactionType: reel?.interaction,
                waterMark: data?.waterMark,
                noQuizOrProduct: reel?.noQuizOrProduct
            }));
            const reelId = video.dataset.videoid;
            openReelPopMain(index, allVideosData, data.popsId, currency);
        });

        if (playIcon) {
            playIcon.addEventListener("click", (e) => {
                e.stopPropagation();
                const allVideosData = reelData.map(reel => ({
                    reelId: reel._id,
                    reelLink: reel.reelUploadLink,
                    reelPoster: reel?.reelPoster || '',
                    interactionType: reel?.interaction,
                    waterMark: data?.waterMark,
                    noQuizOrProduct: reel?.noQuizOrProduct
                }));
                const reelId = video.dataset.videoid;
                openReelPopMain(index, allVideosData, data.popsId, currency);
            });

            video.addEventListener("pause", () => {
                if (!customizeDesign.otherSettings.isAutoPlay) {
                    playIcon.style.opacity = "1";
                }
            });

            video.addEventListener("play", () => {
                playIcon.style.opacity = "0";
            });
        }

        if (!customizeDesign.otherSettings.isAutoPlay) {
            const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
            if (!isTouchDevice && videoWrapper) {
                videoWrapper.addEventListener("mouseenter", () => {
                    video.play().catch(error => console.error("Error playing video on hover:", error));
                    if (playIcon) playIcon.style.opacity = "0";
                });

                videoWrapper.addEventListener("mouseleave", () => {
                    if (!video.ended) {
                        video.pause();
                        if (playIcon) playIcon.style.opacity = "1";
                    }
                });
            }
        }
    });

    closeBtn.forEach((btn) => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            reel_pops_warpper.style.display = "none";
        });
    });

    const observer = new IntersectionObserver(handleIntersection, {
        root: null,
        threshold: 0.5
    });

    videos.forEach((video) => observer.observe(video));

    function handleIntersection(entries) {
        const newVideoIds = [];
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                const videoId = entry.target.getAttribute("data-videoid");
                if (!reelPopTrackedVideos.includes(videoId)) {
                    reelPopTrackedVideos.push(videoId);
                    newVideoIds.push(videoId);
                }
            }
        });

        if (newVideoIds.length > 0) {
            sendImpressionData(newVideoIds, "reelPop");
        }
    }
}

async function openReelPopMain(mainIndex, allVideosData, popId, currency) {
    const isMobile = window.innerWidth < 768;
    full_reels_Main.classList.add("active");
    ct_Page_body.classList.add("ct_videoVibe_body");
    viewedReelPopSlides.clear();

    // Generate HTML for video slides
    const fullVideoHtml = allVideosData?.map((reel, reelIndex) => {
        const preloadValue = reelIndex === mainIndex ? "auto" : "metadata";
        return `
            <div class="swiper-slide swiper-slide-outer ct-videoVibe-content" ${!isMobile && !reel.noQuizOrProduct ? "style='display: flex;'" : ''} data-reelId="${reel.reelId}">
                <div class="background-blur" style="background-image: url(${reel?.reelPoster})"></div>
                <div class="ct-videoVibe-content-left ${reel?.interactionType === "noAction" || reel.interactionType === "buttonLink" ? "ct-center-video" : "ct-left-video"}">
                    ${reel?.waterMark ?
                `<a class="ct-video-vibe-logo-wrapper" target="_blank" href="https://apps.shopify.com/videovibe">
                            <img src="https://customize-video.s3.ap-south-1.amazonaws.com/video+tedmark2.png" alt="Videovibe Logo" />
                        </a>` : ""}
                    <div class="video-widget__progressbar progressbar">
                        <div class="progressbar__fill"></div>
                    </div>
                    <div class="creator-section"></div>
                    <video src="${reel.reelLink}" data-videoids="${reel.reelId}" playsinline muted="true" loop="true" preload="${preloadValue}" poster="${reel.reelPoster + "&width=200"}">
                        <source src="${reel.reelLink}" type="video/mp4">
                    </video>
                    <div class="muteButton">
                        <svg class="muteButton-svg" width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="150.605" cy="150.465" r="150" fill="black" fill-opacity="0.3"/>
                            <path d="M67.2725 171.299V137.965C67.2725 133.363 71.0035 129.632 75.6058 129.632H98.0826C99.7279 129.632 101.336 129.145 102.705 128.233L137.65 104.936C143.188 101.244 150.606 105.214 150.606 111.87V197.395C150.606 204.05 143.188 208.02 137.65 204.328L102.705 181.031C101.336 180.119 99.7279 179.632 98.0826 179.632H75.6058C71.0035 179.632 67.2725 175.901 67.2725 171.299Z" stroke="white" stroke-width="10"/>
                            <path d="M194.667 171.299L211.338 154.632M211.338 154.632L228 137.966M211.338 154.632L194.667 137.966M211.338 154.632L228 171.299" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
                        </svg>
                    </div>
                    <div class="playPauseBtn">
                        <svg class="vv-video-pause" data-name="Layer 1" viewBox="0 0 24 24">
                            <rect width="24" height="24" fill="#fff" opacity="0"></rect>
                            <path d="M5.44,18.75V5.25A1.28,1.28,0,0,1,6.72,4a1.34,1.34,0,0,1,.65.17l11.57,6.75a1.29,1.29,0,0,1,.46,1.76,1.27,1.27,0,0,1-.46.46L7.37,19.86a1.28,1.28,0,0,1-1.75-.46A1.25,1.25,0,0,1,5.44,18.75Z"></path>
                        </svg>
                        <svg class="vv-video-play vv-active" width="30" height="30" viewBox="0 0 24 24">
                            <path d="M8 19c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2s-2 .9-2 2v10c0 1.1.9 2 2 2zm6-12v10c0 1.1.9 2 2 2s2-.9 2-2V7c0-1.1-.9-2-2-2s-2 .9-2 2z"></path>
                        </svg>
                    </div>
                    <div class="ct-progress-bar-wrapper">
                        <div class="ct-progress-bar">
                            <div class="ct-progress-fill"></div>
                        </div>
                    </div>
                    <div class="mobile-section"></div>
                    <div class="button-section"></div>
                </div>
                <div class="product-section"></div>
            </div>`;
    }).join("");

    full_reel_wrapper.innerHTML = fullVideoHtml;
    ct_Page_body.appendChild(full_reels_Main);

    // Initialize Swiper
    if (reelPopSwiper) {
        reelPopSwiper.destroy(true, true);
        reelPopSwiper = null;
    }

    const swiperElement = document.querySelector('.ct_Reel_Pop_Swiper');
    swiperElement.classList.add('initializing');

    reelPopSwiper = new Swiper(".ct_Reel_Pop_Swiper", {
        direction: window.innerWidth <= 768 ? "vertical" : "horizontal",
        loop: false,
        initialSlide: mainIndex,
        speed: 600,
        slidesPerView: 1,
        preloadImages: false,
        lazy: true,
        effect: 'fade',
        fadeEffect: {
            crossFade: true
        },
        navigation: {
            nextEl: '.reelpop_custom-next',
            prevEl: '.reelpop_custom-prev',
        },
        allowTouchMove: window.innerWidth <= 768,
        simulateTouch: false,
        noSwiping: true,
        noSwipingClass: 'swiper-no-swiping',
        keyboard: {
            enabled: true,
            onlyInViewport: true,
        },
        on: {
            init: function() {
                // Ensure only the active slide is interactive
                let slides = document.querySelectorAll('.ct_Reel_Pop_Swiper .swiper-slide');
                slides.forEach((slide, index) => {
                    if (index === this.activeIndex) {
                        slide.style.zIndex = '1';
                        slide.style.pointerEvents = 'auto';
                    } else {
                        slide.style.zIndex = '0';
                        slide.style.pointerEvents = 'none';
                    }
                });
                setTimeout(() => {
                    swiperElement.classList.add('initialized');
                }, 1000);
            },
            // slideChangeTransitionStart: function () {
            //     this.slides.forEach(slide => {
            //         slide.style.pointerEvents = 'none';
            //     });
            // },
            // slideChangeTransitionEnd: function () {
            //     // Enable only the active slide
            //     this.slides.forEach((slide, index) => {
            //         if (index === this.activeIndex) {
            //             slide.style.zIndex = '1';
            //             slide.style.pointerEvents = 'auto';
            //         } else {
            //             slide.style.zIndex = '0';
            //             slide.style.pointerEvents = 'none';
            //         }
            //     });
            // }
        }
    });

    // Populate all slides using cached data
    const slides = full_reel_wrapper.querySelectorAll('.swiper-slide');
    slides?.forEach((slide, index) => {
        const reelId = slide.dataset.reelid;
        const reelDataDetails = reelPopDetailsCache.get(reelId);

        if (reelDataDetails && reelDataDetails?.data && reelDataDetails?.data?.reelsData?.length > 0) {
            try {
                populateReelPopSlide(slide, reelDataDetails);
            } catch (error) {
                console.error(`Error populating slide for reelId: ${reelId}`, error);
            }
        } else {
            fetch_Reel_pops_Main(popId, reelId).then(reelData => {
                if (reelData && reelData?.data && reelData?.data?.reelsData?.length > 0) {
                    reelPopDetailsCache.set(reelId, reelData);
                    try {
                        populateReelPopSlide(slide, reelData);
                    } catch (error) {
                        console.error(`Error populating slide for reelId: ${reelId}`, error);
                    }
                } else {
                    console.error(`Error populating slide for reelId: ${reelId}`, error);
                }
            });
        }
    });

    // Update Swiper layout
    reelPopSwiper.update();
    reelPopSwiper.updateSize();
    reelPopSwiper.updateSlides();

    // Enable navigation
    // reelPopSwiper.allowTouchMove = window.innerWidth <= 768;
    // reelPopSwiper.noSwiping = false;
    reelPopSwiper.update();

    // Initialize progress bars
    slides.forEach(slide => {
        const video = slide.querySelector("video");
        const progressBar = slide.querySelector(".ct-progress-bar");
        const progressFill = slide.querySelector(".ct-progress-fill");

        if (video && progressBar && progressFill) {
            let isDragging = false;
            let wasPlaying = false;

            video.addEventListener("timeupdate", () => {
                if (!isDragging && video.duration) {
                    const progress = (video.currentTime / video.duration) * 100;
                    progressFill.style.transition = "width 0.2s linear";
                    progressFill.style.width = progress + "%";
                }
            });

            function getPercent(clientX) {
                const rect = progressBar.getBoundingClientRect();
                let offsetX = clientX - rect.left;
                offsetX = Math.max(0, Math.min(offsetX, rect.width));
                return (offsetX / rect.width) * 100;
            }

            function updateProgress(clientX, commit = false) {
                const percent = getPercent(clientX);
                progressFill.style.transition = isDragging ? "none" : "width 0.2s linear";
                progressFill.style.width = percent + "%";
                if (commit && video.duration) {
                    video.currentTime = (percent / 100) * video.duration;
                }
            }

            function startDrag(clientX) {
                isDragging = true;
                wasPlaying = !video.paused;
                video.pause();
                updateProgress(clientX);
            }

            function moveDrag(clientX) {
                if (isDragging) updateProgress(clientX);
            }

            function stopDrag(clientX) {
                if (!isDragging) return;
                isDragging = false;
                updateProgress(clientX, true);
                const percent = (video.currentTime / video.duration) * 100;
                progressFill.style.transition = "none";
                progressFill.style.width = percent + "%";
                if (video.duration && wasPlaying) video.play();
                cleanupListeners();
            }

            function cleanupListeners() {
                window.removeEventListener("mousemove", onMouseMove);
                window.removeEventListener("mouseup", onMouseUp);
                window.removeEventListener("touchmove", onTouchMove);
                window.removeEventListener("touchend", onTouchEnd);
                window.removeEventListener("mouseleave", onMouseLeave);
                window.removeEventListener("blur", onWindowBlur);
            }

            function onMouseMove(e) { moveDrag(e.clientX); }
            function onMouseUp(e) { stopDrag(e.clientX); }
            function onMouseLeave() { if (isDragging) stopDrag(0); }
            function onWindowBlur() { if (isDragging) stopDrag(0); }

            progressBar.addEventListener("mousedown", (e) => {
                e.preventDefault();
                startDrag(e.clientX);
                window.addEventListener("mousemove", onMouseMove);
                window.addEventListener("mouseup", onMouseUp);
                window.addEventListener("mouseleave", onMouseLeave);
                window.addEventListener("blur", onWindowBlur);
            });

            function onTouchMove(e) {
                e.preventDefault();
                moveDrag(e.touches[0].clientX);
            }
            function onTouchEnd(e) {
                stopDrag(e.changedTouches[0].clientX);
            }
            progressBar.addEventListener("touchstart", (e) => {
                e.preventDefault();
                startDrag(e.touches[0].clientX);
                window.addEventListener("touchmove", onTouchMove, { passive: false });
                window.addEventListener("touchend", onTouchEnd);
            });

            video.addEventListener("loadedmetadata", () => {
                progressFill.style.transition = "none";
                progressFill.style.width = "0%";
            });
        }
    });

    // Play initial video
    const activeSlide = slides[reelPopSwiper.activeIndex];
    // const currentSlideData = allVideosData[reelPopSwiper.activeIndex];
    // if (swiperElement && currentSlideData) {
    //     if (currentSlideData.noQuizOrProduct) swiperElement.style.maxWidth = '400px';
    //     else swiperElement.style.maxWidth = '800px';
    //     reelPopSwiper.update();
    // }

    const activeSlideVideo = activeSlide?.querySelector('video');
    if (activeSlideVideo) {
        activeSlideVideo.addEventListener('canplay', () => {
            activeSlideVideo.play().catch(error => console.error("Error playing initial video:", error));
            if (!viewedReelPopSlides.has(activeSlide.dataset.reelid)) {
                playActiveVideo(activeSlideVideo, "reelPop").then(data => {
                    if (data?.status) {
                        reelPopViewData[data?.id] = data?.reelViews;
                        viewedReelPopSlides.add(activeSlide.dataset.reelid);
                    }
                });
            }
        }, { once: true });
    }

    // Single event listener for full_reel_wrapper with delegation
    const handleWrapperClick = (event) => {
        const playPauseBtn = event.target.closest('.playPauseBtn');
        const muteButton = event.target.closest('.muteButton');
        const productImageBox = event.target.closest('.other-product-img-box');
        const variantButton = event.target.closest('.ct_full_variant');
        const addToCartButton = event.target.closest('.Video-add-to-cart-button.reelPop');
        const cartButton = event.target.closest('.Video-cart-button');

        // Handle play/pause button
        if (playPauseBtn) {
            const video = playPauseBtn.parentElement.querySelector("video");
            if (!video) return;
            const playIcon = playPauseBtn.querySelector('.vv-video-play');
            const pauseIcon = playPauseBtn.querySelector('.vv-video-pause');

            if (video.paused) {
                video.play();
                playIcon.classList.add('vv-active');
                pauseIcon.classList.remove('vv-active');
            } else {
                video.pause();
                playIcon.classList.remove('vv-active');
                pauseIcon.classList.add('vv-active');
            }
            return;
        }

        // Handle mute button
        if (muteButton) {
            const video = muteButton.parentElement.querySelector("video");
            if (!video) return;
            video.muted = !video.muted;
            muteButton.innerHTML = video.muted
                ? `<svg class="muteButton-svg" width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="150.605" cy="150.465" r="150" fill="black" fill-opacity="0.3"/>
                    <path d="M67.2725 171.299V137.965C67.2725 133.363 71.0035 129.632 75.6058 129.632H98.0826C99.7279 129.632 101.336 129.145 102.705 128.233L137.65 104.936C143.188 101.244 150.606 105.214 150.606 111.87V197.395C150.606 204.05 143.188 208.02 137.65 204.328L102.705 181.031C101.336 180.119 99.7279 179.632 98.0826 179.632H75.6058C71.0035 179.632 67.2725 175.901 67.2725 171.299Z" stroke="white" stroke-width="10"/>
                    <path d="M194.667 171.299L211.338 154.632M211.338 154.632L228 137.966M211.338 154.632L194.667 137.966M211.338 154.632L228 171.299" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>`
                : `<svg class="muteButton-svg" width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="150.74" cy="150.465" r="150" fill="black" fill-opacity="0.3"/>
                    <path d="M67.4072 171.299V137.965C67.4072 133.363 71.1382 129.632 75.7406 129.632H98.2174C99.8626 129.632 101.471 129.145 102.84 128.233L137.785 104.936C143.323 101.244 150.741 105.214 150.741 111.87V197.395C150.741 204.05 143.323 208.02 137.785 204.328L102.84 181.031C101.471 180.119 99.8626 179.632 98.2174 179.632H75.7406C71.1382 179.632 67.4072 175.901 67.4072 171.299Z" stroke="white" stroke-width="10"/>
                    <path d="M188.24 117.132C188.24 117.132 200.74 129.632 200.74 150.465C200.74 171.299 188.24 183.799 188.24 183.799" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
                    <path d="M213.24 92.1318C213.24 92.1318 234.074 112.965 234.074 150.465C234.074 187.965 213.24 208.798 213.24 208.798" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
                  </svg>`;
            return;
        }

        // Handle product image box
        if (productImageBox) {
            const productId = productImageBox.dataset.productid;
            const videoId = productImageBox.getAttribute("data-video-id");
            const previousElement = productImageBox.parentElement.parentElement.previousElementSibling;
            const reelDataDetails = reelPopDetailsCache.get(videoId);
            const customizeDesign = reelDataDetails?.data?.customizeSetting;
            const currencyCode = reelDataDetails?.data?.currencyCode;

            updateProductDetails(productId, videoId, previousElement, customizeDesign, "reelPop", reelPopCartItem, currencyCode, slides, reelPopSwiper.activeIndex);
            const allProductImageBoxes = Array.from(productImageBox.parentElement.children);
            allProductImageBoxes.forEach(otherBox => otherBox.classList.remove("selected"));
            productImageBox.classList.add("selected");
            return;
        }

        // Handle variant selection
        if (variantButton) {
            const activeSlide = slides[reelPopSwiper.activeIndex];
            const slider = activeSlide.querySelector(".ct_full_varinats");
            const siblings = variantButton.parentElement.querySelectorAll(".ct_full_variant");
            siblings.forEach(sibling => sibling.classList.remove("selected"));
            variantButton.classList.add("selected");
            handleVariantSelection(slider, activeSlide, currency);
            return;
        }

        // Handle add to cart
        if (addToCartButton || event.target.classList.contains('button-text.reelPop') || event.target.classList.contains('ct-videoVibe-loader.reelPop')) {
            event.stopPropagation();
            const button = event.target.closest(".Video-add-to-cart-button");
            const loader = button.querySelector(".ct-videoVibe-loader");
            const buttonText = button.querySelector(".button-text");

            loader.style.display = "inline-block";
            buttonText.style.display = "none";
            button.disabled = true;

            const variantId = button.getAttribute("data-variantids");
            const videoId = button.getAttribute("data-videoids");
            const productId = button.getAttribute("data-productid");
            const data = { items: [{ id: variantId, quantity: 1 }] };

            const Reel_Pops_videoProductMapping = [];
            const existingEntry = Reel_Pops_videoProductMapping.find(entry => entry.videoId === videoId);
            if (existingEntry) {
                if (!existingEntry.productId.includes(productId)) {
                    existingEntry.productId.push(productId);
                }
            } else {
                Reel_Pops_videoProductMapping.push({ videoId, productId: [productId] });
            }

            cartCount(videoId, productId, "reelPop");

            fetch(window.Shopify.routes.root + "cart/add.js", {
                body: JSON.stringify(data),
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                method: "POST"
            })
                .then(response => response.json())
                .then(json => {
                    fetch("/cart.js", {
                        method: "GET",
                        headers: { "Content-Type": "application/json" }
                    })
                        .then(response => response.json())
                        .then(cart => {
                            let videoVibe = cart.attributes?.VV_ReelPops || "[]";
                            let videoVibeArray = JSON.parse(videoVibe);
                            const exists = videoVibeArray.some(item => item.video_id === videoId);
                            if (!exists) {
                                videoVibeArray.push({ video_id: videoId, product_id: [productId] });
                            } else {
                                const existingVideoEntry = videoVibeArray.find(item => item.video_id === videoId);
                                if (!existingVideoEntry.product_id.includes(productId)) {
                                    existingVideoEntry.product_id.push(productId);
                                }
                            }
                            const updateData = {
                                attributes: {
                                    VV_ReelPops: JSON.stringify(videoVibeArray)
                                }
                            };

                            fetch("/cart/update.js", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify(updateData)
                            })
                                .then(response => response.json())
                                .then(() => console.log("Cart updated successfully!"))
                                .catch(error => console.error("Error updating cart:", error));
                        })
                        .catch(error => console.error("Error fetching cart:", error));
                })
                .then(() => {
                    loader.style.display = "none";
                    buttonText.style.display = "inline-block";
                    button.disabled = false;
                    reelPopCartItem();
                })
                .catch(error => {
                    console.error("Error adding to cart:", error);
                    loader.style.display = "none";
                    buttonText.style.display = "inline-block";
                    button.disabled = false;
                });
            return;
        }

        // Handle cart button
        if (cartButton) {
            window.location.href = '/cart';
            return;
        }
    };

    // Remove existing listeners to prevent duplicates
    full_reel_wrapper.removeEventListener('click', handleWrapperClick);
    // Add the single delegated click listener
    full_reel_wrapper.addEventListener('click', handleWrapperClick);

    const slider = activeSlide?.querySelector('.ct_full_varinats');
    if (slider) handleVariantSelection(slider, activeSlide, currency);

    // Slide change handler
    reelPopSwiper.on('slideChange', function () {
        this.slides.forEach((slide, index) => {
            if (index === this.activeIndex) {
                slide.style.zIndex = '1';
                slide.style.pointerEvents = 'auto';
            } else {
                slide.style.zIndex = '0';
                slide.style.pointerEvents = 'none';
            }
        });
        
        const activeSlideIndex = this.activeIndex;
        const activeSlide = this.slides[activeSlideIndex];
        const slideWrapper = this.wrapperEl;

        // const currentSlideData = allVideosData[activeSlideIndex];
        // if (swiperElement && currentSlideData) {
        //     if (currentSlideData.noQuizOrProduct) swiperElement.style.maxWidth = '400px';
        //     else swiperElement.style.maxWidth = '800px';
        //     reelPopSwiper.update();
        // }

        const activeSlideVideo = activeSlide?.querySelector('video');
        if (activeSlideVideo) {
            activeSlideVideo.play().catch(error => console.error(`Error playing video for reelId: ${activeSlideVideo.dataset.videoids}`, error));
        }

        const allVideos = slideWrapper.querySelectorAll('video');
        allVideos.forEach(video => {
            if (video !== activeSlideVideo && !video.paused) {
                const videoId = video.dataset?.videoids;
                const duration = Math.floor(video.currentTime);
                if (duration > 4 && videoId) {
                    sendPauseAnalytics(videoId, duration, ct_videoVibe_Shop);
                }
                video.pause();
                video.currentTime = 0;
            }
        });

        if (!viewedReelPopSlides.has(activeSlide.dataset.reelid)) {
            playActiveVideo(activeSlideVideo, "reelPop").then(data => {
                if (data?.status) {
                    reelPopViewData[data?.id] = data?.reelViews;
                    viewedReelPopSlides.add(activeSlide.dataset.reelid);
                }
            });
        }

        const playIcon = activeSlide?.querySelector('.vv-video-play');
        const pauseIcon = activeSlide?.querySelector('.vv-video-pause');
        if (playIcon && pauseIcon) {
            playIcon.classList.add('vv-active');
            pauseIcon.classList.remove('vv-active');
        }

        const slider = activeSlide?.querySelector('.ct_full_varinats');
        if (slider) handleVariantSelection(slider, activeSlide, currency);

        reelPopCartItem();
    });

    // Close button handler
    const closeModal = () => {
        swiperElement.classList.remove('initializing', 'initialized');
        const allVideos = full_reels_Main.querySelectorAll("video");
        full_reels_Main.classList.remove("active");
        ct_Page_body.classList.remove("ct_videoVibe_body");

        allVideos.forEach(video => {
            if (!video.paused) {
                const videoId = video.dataset?.videoids;
                const duration = Math.floor(video.currentTime);
                if (duration > 4 && videoId) {
                    sendPauseAnalytics(videoId, duration, ct_videoVibe_Shop);
                }
                video.pause();
                video.currentTime = 0;
            }
        });

        const data = reel_pops_warpper.querySelectorAll(".ct-reel-pops-inner");
        data?.forEach((item) => {
            const video = item.querySelector(".reel-video");
            const reelId = video.dataset.videoid;
            if (reelPopViewData.hasOwnProperty(reelId)) {
                const reelView = reelPopViewData[reelId];
                const reelViewNode = item.querySelector(".ct-video-vibe-reelviews");
                if (reelViewNode) {
                    reelViewNode.innerHTML = `
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                            <path d="M12 5c-7.633 0-11 7-11 7s3.367 7 11 7 11-7 11-7-3.367-7-11-7zm0 11c-2.206 0-4-1.794-4-4s1.794-4 4-4
                                4 1.794 4 4-1.794 4-4 4zm0-6.5c-1.378 0-2.5 1.122-2.5 2.5s1.122 2.5 2.5 2.5
                                2.5-1.122 2.5-2.5-1.122-2.5-2.5-2.5z"/>
                        </svg>
                        <span class="ct-video-vibe-reelviews-count">${formatNumber(reelView)}</span>`;
                }
            }
        });

        // Cleanup event listeners
        full_reel_wrapper.removeEventListener('click', handleWrapperClick);

        setTimeout(() => {
            if (reelPopSwiper) {
                reelPopSwiper.destroy(true, true);
                reelPopSwiper = null;
                full_reel_wrapper.innerHTML = '';
            }
        }, 500);

        viewedReelPopSlides.clear();
    };

    // Remove existing close button listener to prevent duplicates
    reel_Pop_closeBtn.removeEventListener('click', closeModal);
    reel_Pop_closeBtn.addEventListener('click', closeModal);

    // Shop now and close button handlers
    const handleShopNow = () => {
        reel_Pop_closeBtn.style.pointerEvents = "none";
        const activeSlide = slides[reelPopSwiper.activeIndex];
        const playPauseButton = activeSlide.querySelector(".playPauseBtn");
        const progressBar = activeSlide.querySelector(".ct-progress-bar-wrapper");
        playPauseButton.style.pointerEvents = "none";
        progressBar.style.pointerEvents = "none";

        const activeProductWrapper = activeSlide.querySelector(".product-detail-wrapper");
        const activeVideo = activeSlide.querySelector("video");
        if (activeProductWrapper) activeProductWrapper.classList.add("active");
        if (activeVideo) activeVideo.pause();
        if (Array.isArray(reelPopSwiper)) {
            reelPopSwiper.forEach(item => item.enabled = false);
        } else if (typeof reelPopSwiper === 'object' && reelPopSwiper !== null) {
            reelPopSwiper.enabled = false;
        }
        if (reelPopSwiper) {
            reelPopSwiper.allowTouchMove = false;
        }
    };

    const handleProductClose = () => {
        reel_Pop_closeBtn.style.pointerEvents = "auto";
        const activeSlide = slides[reelPopSwiper.activeIndex];
        const playPauseButton = activeSlide.querySelector(".playPauseBtn");
        const progressBar = activeSlide.querySelector(".ct-progress-bar-wrapper");
        playPauseButton.style.pointerEvents = "auto";
        progressBar.style.pointerEvents = "auto";

        const activeProductWrapper = activeSlide.querySelector(".product-detail-wrapper");
        const activeVideo = activeSlide.querySelector("video");
        if (activeProductWrapper) activeProductWrapper.classList.remove("active");
        if (activeVideo) activeVideo.play();
        if (Array.isArray(reelPopSwiper)) {
            reelPopSwiper.forEach(item => item.enabled = true);
        } else if (typeof reelPopSwiper === 'object' && reelPopSwiper !== null) {
            reelPopSwiper.enabled = true;
        }
        if (reelPopSwiper) {
            reelPopSwiper.allowTouchMove = window.innerWidth <= 768;
        }
    };

    const shopNowBtns = full_reels_Main.querySelectorAll(".ct-Vv-Toggle-btn-mobile-shopNow-btn");
    shopNowBtns.forEach(btn => {
        btn.removeEventListener("click", handleShopNow);
        btn.addEventListener("click", handleShopNow);
    });

    const productCloseBtn = full_reels_Main.querySelectorAll(".ct-Vv-close-btn");
    productCloseBtn.forEach(btn => {
        btn.removeEventListener("click", handleProductClose);
        btn.addEventListener("click", handleProductClose);
    });
}

function populateReelPopSlide(slide, reelDataDetails) {
    if (!slide || !reelDataDetails || !reelDataDetails.data || !reelDataDetails.data.reelsData || !reelDataDetails.data.reelsData[0]) {
        console.error('Invalid slide or reelDataDetails:', { slide, reelDataDetails });
        throw new Error('Invalid slide or data');
    }

    const currency = getCurrencySymbols(reelDataDetails.data.currencyCode || 'USD');
    const fullReel = reelDataDetails.data.reelsData[0];
    const customizeDesign = reelDataDetails.data.customizeSetting || {};

    const creatorSection = slide.querySelector('.creator-section');
    if (creatorSection) {
        const creatorData = reelDataDetails?.data?.reelsData?.[0]?.creatorDetails;
        const buttonLinkData = reelDataDetails?.data?.reelsData?.[0]?.buttonLinkData;
        const productData = reelDataDetails?.data?.reelsData?.[0]?.productDetails?.[0];
        const quizData = reelDataDetails?.data?.reelsData?.[0]?.quizData;

        loadCreatorSection(creatorSection, buttonLinkData, creatorData, productData, quizData);
    }

    const mobileSection = slide.querySelector('.mobile-section');
    if (mobileSection && fullReel.productDetails?.[0]) {
        mobileSection.innerHTML = `
            <div class="ct-Vv-Toggle-btn-mobile-wrapper">
                <div class="ct-Vv-Toggle-btn-mobile-img">
                    <img src="${fullReel.productDetails[0].imageUrl?.[0] || 'https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg'}" alt="" />
                    <div class="ct-Vv-Toggle-btn-mobile-content">
                        <div class="ct-Vv-Toggle-btn-mobile-title">${fullReel.productDetails[0].title || 'No title'}</div>
                        <div class="ct-Vv-Toggle-btn-mobile-price">${currency}${fullReel.productDetails[0].price || '0.00'}</div>
                    </div>
                </div>
                <div class="ct-Vv-Toggle-btn-mobile-shopNow-btn">Shop Now</div>
            </div>`;
    } else if (mobileSection && fullReel?.quizData) {
        mobileSection.innerHTML = `
            <div class="ct-Vv-Toggle-quiz-mobile-wrapper">
                <div class="ct-videoVibe-content-right ct-quiz-mobile-wrapper">
                    <div class="ct-quiz-mobile-inner">
                        <div class="ct-quiz-mobile-title" style="color:${customizeDesign?.quize?.headingColor}; font-size:${customizeDesign?.quize?.headingFontSize}px; font-weight:${customizeDesign?.quize?.headingFontWeight};">${fullReel?.quizData?.title}</div>
                        <div class="ct-quiz-mobile-description" style="color:${customizeDesign?.quize?.color}; font-size:${customizeDesign?.quize?.subHeadingFontSize}px; font-weight:${customizeDesign?.quize?.subheadingFontWeight};">${fullReel?.quizData?.description}</div>
                    </div>
                        <div class="ct-quiz-mobile-answer-wrapper">
                            ${fullReel?.quizData?.answers?.map((answer, index) => `
                                <a class="ct-quiz-mobile-answer-box"
                                    href="${
                                        answer.action === "url"
                                            ? answer.url
                                            : answer.action === "video"
                                                ? answer.selectedId[0]
                                                : answer.action === "product"
                                                ? `https://${ct_videoVibe_Shop}/products/${answer.selectedId[0]}`
                                                : "#"
                                    }"
                                    onmouseover="this.style.borderColor='${customizeDesign.quize.answereStyle}'" onmouseout="this.style.borderColor='#a7a7a7'" target="_blank"
                                >
                                    <div class="ct-quiz-mobile-number">${answer.id}</div>
                                    <div class="ct-quiz-mobile-answer">${answer.value}</div>
                                </a>`
                            ).join("")}
                        </div>
                </div>
            </div>`;
    }

    const buttonSection = slide.querySelector('.button-section');
    const productSection = slide.querySelector('.product-section');
    if (!buttonSection || !productSection) {
        console.error('Missing button or product section in slide:', slide);
        throw new Error('Missing DOM elements');
    }

    if (fullReel.interactionType === 'buttonLink') {
        const newButtonSection = document.createElement('div');
        newButtonSection.className = 'button-section ct-btnLink-warpper';
        newButtonSection.innerHTML = generateButtonHtml(fullReel, customizeDesign);
        buttonSection.parentNode?.replaceChild(newButtonSection, buttonSection);
    } else if (fullReel.interactionType === 'tagProduct' && fullReel?.productDetails?.length > 0) {
        const newProductSection = document.createElement('div');
        newProductSection.className = 'product-section product-detail-wrapper ct-videoVibe-content-right';
        newProductSection.innerHTML = `
            <div class="ct-Vv-close-btn">
                <svg width="24" class="ct_closee" height="24" viewBox="0 0 24 24" fill="#000">
                    <path fill-rule="evenodd" clip-rule="evenodd" d="M12.0002 10.586L4.70718 3.29297L3.29297 4.70718L10.586 12.0002L3.29297 19.2933L4.70718 20.7075L12.0002 13.4145L19.2933 20.7075L20.7075 19.2933L13.4145 12.0002L20.7075 4.70723L19.2933 3.29302L12.0002 10.586Z" fill="#000"></path>
                </svg>
            </div>
            <div class="product-detail">
                ${fullReel.productDetails.map((product, index) => index === 0 ? `
                    ${product?.imageUrl?.length > 0 ? `
                        <div class="main-product-content">
                            <div class="swiper product-images-swiper">
                                <div class="swiper-wrapper">
                                    ${product?.imageUrl?.map((item, i) =>
            `<div class="swiper-slide main-product-img-box">
                                            <img src="${item + '&width=500'}" alt="" style="width: ${product?.imageUrl?.length == 1 ? '200px' : ''}; height: ${product?.imageUrl?.length == 1 ? '250px' : ''}" alt="" />
                                        </div>`
        ).join('')}
                                </div>
                                ${product?.imageUrl?.length > 1 ? `
                                    <div class="swiper-button-next">
                                        <svg class="ct_next" viewBox="0 0 24 24">
                                            <path d="M15.54,11.29,9.88,5.64a1,1,0,0,0-1.42,0,1,1,0,0,0,0,1.41l4.95,5L8.46,17a1,1,0,0,0,0,1.41,1,1,0,0,0,.71.3,1,1,0,0,0,.71-.3l5.66-5.65A1,1,0,0,0,15.54,11.29Z"></path>
                                        </svg>
                                    </div>
                                    <div class="swiper-button-prev">
                                        <svg class="ct_prev" viewBox="0 0 24 24">
                                            <path d="M15.54,11.29,9.88,5.64a1,1,0,0,0-1.42,0,1,1,0,0,0,0,1.41l4.95,5L8.46,17a1,1,0,0,0,0,1.41,1,1,0,0,0,.71.3,1,1,0,0,0,.71-.3l5.66-5.65A1,1,0,0,0,15.54,11.29Z"></path>
                                        </svg>
                                    </div>
                                ` : ''}
                            </div>
                            ${product?.imageUrl?.length > 1 ? `<div class="custom-pagination-bars"></div>` : ''}
                        </div>
                    ` : ''}
                    <div class="slide_product_content">
                        <div style="color:${customizeDesign.productTitle?.color || '#000'}; font-size:${customizeDesign.productTitle?.fontSize || 16}px; font-weight:${customizeDesign.productTitle?.fontWeight || 400};" class="title">${product?.title || 'No title'}</div>
                        <div class="price-wrapper">
                            <div style="color:${customizeDesign.prices?.salePriceColor || '#000'};" class="sale-price"></div>
                            <div style="color:${customizeDesign.prices?.regularPriceColor || '#000'};" class="regular-price"></div>
                            ${customizeDesign?.prices?.priceBadge ? `<div class="discount-price-percentage"></div>` : ""}
                        </div>
                    </div>
                    
                    ${product.variants?.length > 0 ?
                        (product.variants?.length == 1 && product?.variants?.[0]?.variantTitle === "Default Title") ? " " : 
                        product?.options?.length > 0 ?
                            `<div class="ct_full_varinats">
                                ${product.options.map((option, index) =>
                                    `<div class="ct_full_varinats-wrapper ${option.name}">
                                        <div class="ct_full_varinats-heading">${option.name}:</div>
                                        <div class="ct_full_varinats-inner">
                                            ${option.values.map((value, index) =>
                                                `<div class="ct_full_variant ${index === 0 ? 'selected' : ''}" data-value="${value}">
                                                    ${value}
                                                </div>`
                                            ).join('')}
                                        </div>
                                    </div>`
                                ).join('')}
                            </div>`
                            : ''
                    : ""}
                    <div class="ct_full_variant_option_wrapper" style="display: none;">
                        <select name="ct_full_variant" id="ct_full_variant">
                            ${product.variants?.map((variant, index) =>
                    `<option class="ct_full_variant-option ${index === 0 ? 'selected' : ''}" data-variant-id="${variant.variantId}" data-variant-title="${variant.variantTitle}" data-variant-regular-price="${variant?.regularPrice}"
                                    data-price="${variant.variantPrice}" inventory="${variant.inventoryQuantity}">
                                        ${variant.variantTitle}
                                </option>`
                ).join('')}
                        </select>
                    </div>
                    <div class="ct-product-description-wrapper">
                        ${product.description ?
                `<div class="ct-product-description-heading">Description</div>
                            <div class="ct-product-description">${product.description}</div>`
                : ''}
                    </div>
                    <div class="slide_product_btn">
                        <button type="submit" class="Video-add-to-cart-button reelPop" aria-haspopup="dialog" data-videoids="${fullReel._id}" style="color:${customizeDesign.addToCart?.textColor || '#fff'}; background-color:${customizeDesign.addToCart?.backgroundColor || '#000'}; border:1px solid ${customizeDesign.addToCart?.borderColor || '#000'};"
                        ${product.variants?.[0]?.inventoryQuantity <= 0 ? 'disabled' : ''} data-productid="${product.id}" data-variantids="${product.variants?.[0]?.variantId || ''}">
                            <span class="button-text reelPop">${product.variants?.[0]?.inventoryQuantity > 0 ? customizeDesign.addToCart?.text || 'Add to Cart' : 'Sold out'}</span>
                            <span class="ct-videoVibe-loader reelPop" style="display: none;"></span>
                        </button>
                        <div class="cart-container" onclick="window.location.href = '/cart';">
                            <span class="cart-count" data-cart-count="0" style="display:none;">0</span>
                            <button type="submit" class="Video-cart-button" aria-haspopup="dialog">
                                <svg xmlns="http://www.w3.org/2000/svg" stroke="#000000ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shopping-cart" preserveAspectRatio="xMidYMid meet" height="25px" width="25px" fill="#000000ff" viewBox="0 0 256 256">
                                    <path d="M220.61,60.16A6,6,0,0,0,216,58H53L47.83,29.5A14,14,0,0,0,34.05,18H16a6,6,0,0,0,0,12h18a2,2,0,0,1,2,1.64l25.51,140.3a21.93,21.93,0,0,0,6.24,11.77A26,26,0,1,0,105.89,190h52.22A26,26,0,1,0,180,178H83.17a10,10,0,0,1-9.84-8.21L69.73,150H188.1a22,22,0,0,0,21.65-18.06L221.9,65.07A6,6,0,0,0,220.61,60.16ZM98,204a14,14,0,1,1-14-14A14,14,0,0,1,98,204Zm96,0a14,14,0,1,1-14-14A14,14,0,0,1,194,204Zm3.94-74.21A10,10,0,0,1,188.1,138H67.55L55.19,70H208.81Z"></path>
                                </svg>
                            </button>
                        </div>
                    </div>
                `: '').join('')}
            </div>
            <div class="other-product-wrapper">
                <div class="other-product-heading">Other Products</div>
                <div class="other-product-content">
                    ${fullReel.productDetails.map((product, index) =>
                    `<div class="other-product-img-box ${index === 0 ? 'selected' : ''}" data-productId="${product.id}"
                            data-index="${index}" data-handle="${product.handle}"
                            data-variant-id="${product.variants?.[0]?.variantId || ''}" data-video-id="${fullReel._id}"
                            data-inventory-quantity="${product.variants?.[0]?.inventoryQuantity || 0}">
                            <img src="${(product?.imageUrl?.[0] + '&width=100') || 'https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg'}" alt="" />
                        </div>`
                ).join('')}
                </div>
            </div>
        `;
        productSection.parentNode?.replaceChild(newProductSection, productSection);
        productImageSlider(newProductSection);
    } else if (fullReel.interactionType === 'quiz' && fullReel.quizData) {
        const newProductSection = document.createElement('div');
        newProductSection.className = 'ct-videoVibe-content-right ct-quiz-wrapper';
        newProductSection.innerHTML = generateQuizHtml(fullReel, customizeDesign);
        productSection.parentNode?.replaceChild(newProductSection, productSection);
    } else {
        console.warn(`No valid interaction type for reelId: ${fullReel._id}`);
        productSection.innerHTML = '<p>No product or quiz data available</p>';
    }

    // Add event listeners for mobile shop now button
    const shopNowBtn = slide.querySelector('.ct-Vv-Toggle-btn-mobile-shopNow-btn');
    if (shopNowBtn) {
        shopNowBtn.addEventListener('click', () => {
            reel_Pop_closeBtn.style.pointerEvents = 'none';
            const playPauseButton = slide.querySelector(".playPauseBtn");
            const progressBar = slide.querySelector(".ct-progress-bar-wrapper");
            playPauseButton.style.pointerEvents = "none";
            progressBar.style.pointerEvents = "none";


            const activeProductWrapper = slide.querySelector('.product-detail-wrapper');
            const activeVideo = slide.querySelector('video');
            if (activeProductWrapper) activeProductWrapper.classList.add('active');
            if (activeVideo) activeVideo.pause();
            if (Array.isArray(reelPopSwiper)) {
                reelPopSwiper.forEach(item => item.enabled = false);
            } else if (typeof reelPopSwiper === 'object' && reelPopSwiper !== null) {
                reelPopSwiper.enabled = false;
            }
        });
    }

    // Add event listener for product close button
    const productCloseBtn = slide.querySelector('.ct-Vv-close-btn');
    if (productCloseBtn) {
        productCloseBtn.addEventListener('click', () => {
            reel_Pop_closeBtn.style.pointerEvents = 'auto';
            const playPauseButton = slide.querySelector(".playPauseBtn");
            const progressBar = slide.querySelector(".ct-progress-bar-wrapper");
            playPauseButton.style.pointerEvents = "auto";
            progressBar.style.pointerEvents = "auto";

            const activeProductWrapper = slide.querySelector('.product-detail-wrapper');
            const activeVideo = slide.querySelector('video');
            if (activeProductWrapper) activeProductWrapper.classList.remove('active');
            if (activeVideo) activeVideo.play();
            if (Array.isArray(reelPopSwiper)) {
                reelPopSwiper.forEach(item => item.enabled = true);
            } else if (typeof reelPopSwiper === 'object' && reelPopSwiper !== null) {
                reelPopSwiper.enabled = true;
            }
        });
    }
}

// Clear cache on page load/refresh
window.addEventListener('load', () => {
    reelPopDetailsCache.clear();
    fetch_Reel_pops();
    reelPopCartItem();
});