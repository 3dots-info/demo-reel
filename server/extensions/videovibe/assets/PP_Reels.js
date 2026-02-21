const PP_reels_main = document.getElementById("ct_PP_Reels_main");
const PP_reels_warpper = PP_reels_main.querySelector(".ct_PP_Reels_wrapper");
const PP_full_reels_Main = document.querySelector(".ct_PP_Full_Reels_main");
const PP_full_reels_wrapper = PP_full_reels_Main.querySelector(".ct_PP_full_reels_wrapper");
const PP_reels_closeBtn = PP_full_reels_Main.querySelector(".ct-slide_close-btn");
let ppReelTrackedVideos = [];
let ppReelViewData = {};
let PP_reel_totalQuantity = 0;
const ppReelDetailsCache = new Map(); // Cache for fetchPPReelPopupData responses
let viewedPpReelSlides = new Set(); // Track slides with analytics called
let ppReelSwiper = null;

const ct_PP_reel_data = {
    shopName: ct_videoVibe_Shop,
    productId: ct_Shopify_Page_Id !== undefined ? ct_Shopify_Page_Id : null,
};

async function PP_Reel_CartItem() {
    await fetch("/cart.js")
        .then((response) => {
            if (!response.ok) {
                throw new Error("Network response was not ok");
            }
            return response.json();
        })
        .then((cart) => {
            const PP_reel_cartItems = cart.items;
            PP_reel_totalQuantity = PP_reel_cartItems.reduce((sum, item) => sum + item.quantity, 0);
        })
        .catch((error) => console.error("Error fetching cart items:", error))
        .finally(() => {
            const allCartElement = PP_full_reels_Main.querySelectorAll(".cart-count");
            if (allCartElement.length > 0) {
                allCartElement.forEach((cartElement) => {
                    cartElement.setAttribute("data-cart-count", PP_reel_totalQuantity);
                    if (PP_reel_totalQuantity > 0) {
                        cartElement.style.display = "block";
                        cartElement.innerText = PP_reel_totalQuantity;
                    }
                });
            }
        });
}
PP_Reel_CartItem();

async function fetch_PP_Reels() {
    try {
        const isMobile = window.innerWidth < 768;
        const cardWidth = isMobile ? "100px" : "125px";

        // Display skeleton
        PP_reels_warpper.innerHTML = generateSkeletonHtml(cardWidth);

        const response = await fetch(`${ct_server_url}/product-page-reels/website-reels`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(ct_PP_reel_data),
        });

        if (!response.ok) throw new Error("Network response was not ok");

        const responseData = await response.json();

        // Pre-fetch fetchPPReelPopupData for all reels
        if (responseData?.data?.reelData?.length > 0) {
            const fetchPromises = responseData?.data?.reelData?.map(async (reel) => {
                if (!ppReelDetailsCache.has(reel.reel_id)) {
                    const reelData = await fetchPPReelPopupData(reel.reel_id);
                    if (reelData && reelData?.data && reelData?.data?.reelsData?.length > 0) {
                        ppReelDetailsCache.set(reel.reel_id, reelData);
                    } else {
                        console.warn(`No valid data for reelId: ${reel.reel_id}`);
                    }
                }
            });

            await Promise.all(fetchPromises);
        }

        createPPSmallReelHtml(responseData.data);
    } catch (error) {
        console.error("Error fetching Product page reels:", error);
        PP_reels_warpper.innerHTML = "";
    }
}

async function fetchPPReelPopupData(reelId) {
    try {
        const response = await fetch(`${ct_server_url}/product-page-reels/website-reels-click`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ shopName: ct_videoVibe_Shop, productId: ct_Shopify_Page_Id, reelId }),
        });

        if (!response.ok) throw new Error("Failed to fetch story details");

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching popup data:", error);
        return null;
    }
}

function generateSkeletonHtml(cardWidth, numSkeletons = 10) {
    const skeletonHtml = Array(numSkeletons).fill().map(() => {
        return `
            <div class="ct-skeleton-card" style="width: ${cardWidth}">
                <div class="ct-skeleton skeleton-img" style="height: 200px"></div>
            </div>
        `;
    }).join('');
    return skeletonHtml;
}

function createPPSmallReelHtml(data) {
    const reelData = data.reelData;
    const customizeDesign = data.customizeSettings;
    const isMobile = window.innerWidth < 768;
    const cardWidth = isMobile ? customizeDesign?.otherSettings?.cardWidthMobile : customizeDesign?.otherSettings?.cardWidthDesktop;
    const currency = getCurrencySymbols(data?.currencyCode);

    const shortVideoHtml = reelData?.map((reel, index) => {
        return `
            <div class="swiper-slide" style="width:${cardWidth}px;">
                <div class="slide_video-wrapper">
                    <video src="${reel.videoUrl}" data-index="${index}" data-videoid="${reel.reel_id}" poster="${reel?.reelPoster + "&width=200"}"
                        ${customizeDesign.otherSettings.PlayVideoDesktop === "autoPlay" ? 'autoplay="autoplay"' : ''} 
                        playsinline="true" muted="muted" loop="loop" preload="metadata" type="video/mp4"></video>
                    ${customizeDesign.otherSettings.PlayVideoDesktop !== "autoPlay" && customizeDesign.overplay_icon.overplay !== "noIcon" ?
                `<div class="ct-VV-play-icon">
                            <img src="${customizeDesign.overplay_icon.iconLink}" alt="Play Video" />
                         </div>`
                : ""}
                    ${customizeDesign.otherSettings.displayReelViews ?
                `<div class="ct-video-vibe-reelviews">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                                <path d="M12 5c-7.633 0-11 7-11 7s3.367 7 11 7 11-7 11-7-3.367-7-11-7zm0 11c-2.206 0-4-1.794-4-4s1.794-4 4-4
                                    4 1.794 4 4-1.794 4-4 4zm0-6.5c-1.378 0-2.5 1.122-2.5 2.5s1.122 2.5 2.5 2.5
                                    2.5-1.122 2.5-2.5-1.122-2.5-2.5-2.5z"/>
                            </svg>
                            <span class="ct-video-vibe-reelviews-count">${formatNumber(reel.reelViews)}</span>
                        </div>`
                : ""}
                </div>
            </div>`;
    }).join('');

    PP_reels_warpper.innerHTML = shortVideoHtml;
    
    const pre_button = PP_reels_main.querySelector(".vid_small_custom-prev");
    const next_button = PP_reels_main.querySelector(".vid_small_custom-next");
    if(pre_button) pre_button.style.display = "block";
    if(next_button) next_button.style.display = "block";

    const swiper = new Swiper(".ct_PP_Reels_swiper", {
        spaceBetween: customizeDesign.otherSettings.gapBetweenReels,
        slidesPerView: "auto",
        navigation: {
            nextEl: ".vid_small_custom-next",
            prevEl: ".vid_small_custom-prev"
        },
    });

    // Get all video elements and their containers
    const videos = PP_reels_warpper.querySelectorAll("video");

    document.querySelectorAll('.swiper-slide').forEach((slide, index) => {
        slide.addEventListener('click', (e) => {
            if (e.target.closest('a')) return;
            e.preventDefault();
            const video = slide.querySelector('video');
            if (!video) return;
            const reelId = video.dataset.videoid;
            const correctIndex = parseInt(video.dataset.index);

            const allVideosData = reelData?.map(reel => ({
                reelId: reel?.reel_id,
                reelLink: reel?.fullVideoUrl,
                reelPoster: reel?.reelPoster,
                noQuizOrProduct: reel?.noQuizOrProduct,
                interactionType: reel?.interactionType,
                waterMark: data?.waterMark
            }));
            openSlidePopup(correctIndex, allVideosData, currency);
        });
    });

    videos.forEach((video, index) => {
        const playIcon = video.parentElement.querySelector('.ct-VV-play-icon');

        if (customizeDesign.otherSettings.PlayVideoDesktop === "playhover") {
            video.addEventListener('mouseenter', () => {
                video.play();
                if (playIcon) playIcon.style.opacity = '0';
            });

            video.addEventListener('mouseleave', () => {
                video.pause();
                if (playIcon) playIcon.style.opacity = '1';
            });
        }
    });

    // Create the Intersection Observer
    const observer = new IntersectionObserver(handleIntersection, {
        root: null,
        threshold: 0.5
    });

    videos.forEach(video => {
        observer.observe(video);
    });

    function handleIntersection(entries, observer) {
        const newVideoIds = [];

        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const videoId = entry.target.getAttribute('data-videoid');
                if (!ppReelTrackedVideos.includes(videoId) && videoId) {
                    ppReelTrackedVideos.push(videoId);
                    newVideoIds.push(videoId);
                }
            }
        });

        // Send API request if we have new video IDs
        if (newVideoIds.length > 0) {
            sendImpressionData(newVideoIds, source = "productpage");
        }
    }
}

async function openSlidePopup(mainIndex, allVideosData, currency) {
    const isMobile = window.innerWidth < 768;
    PP_full_reels_Main.classList.add("active");
    ct_Page_body.classList.add("ct_videoVibe_body");
    viewedPpReelSlides.clear();

    // Generate HTML for video slides
    const fullVideoHtml = allVideosData?.map((reel, reelIndex) => {
        const preloadValue = reelIndex === mainIndex ? "auto" : "metadata";
        return `
            <div class="swiper-slide swiper-slide-outer ct-videoVibe-content" ${(!isMobile && !reel?.noQuizOrProduct) ? "style='display: flex;'" : ''} data-reelId="${reel?.reelId}">
                <div class="background-blur" style="background-image: url(${reel?.reelPoster})"></div>
                <div class="ct-videoVibe-content-left ${(reel?.interactionType === "noAction" || reel?.interactionType === "buttonLink") ? "ct-center-video" : 'ct-left-video'}">
                    ${reel?.waterMark ?
                `<a class="ct-video-vibe-logo-wrapper" target="_blank" href="https://apps.shopify.com/videovibe">
                            <img src="https://customize-video.s3.ap-south-1.amazonaws.com/video+tedmark2.png" alt="Videovibe Logo" />
                        </a>` : ""}
                    <div class="video-widget__progressbar progressbar">
                        <div class="progressbar__fill"></div>
                    </div>
                    <div class="creator-section"></div>
                    <video src="${reel?.reelLink}" data-videoids="${reel?.reelId}" playsinline muted="true" loop="true" control="false" preload="${preloadValue}" poster="${reel?.reelPoster + "&width=200"}">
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

    PP_full_reels_wrapper.innerHTML = fullVideoHtml;
    ct_Page_body.appendChild(PP_full_reels_Main);

    // Initialize Swiper
    if (ppReelSwiper) {
        ppReelSwiper.destroy(true, true);
        ppReelSwiper = null;
    }

    const swiperElement = document.querySelector('.ct_PP_full_reels_swiper');
    swiperElement.classList.add('initializing');

    ppReelSwiper = new Swiper(".ct_PP_full_reels_swiper", {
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
            nextEl: '.vid_custom-next',
            prevEl: '.vid_custom-prev',
        },
        allowTouchMove: window.innerWidth <= 768,
        simulateTouch: false,
        noSwiping: true,
        noSwipingClass: 'swiper-no-swiping',
        keyboard: {
            enabled: true,
            onlyInViewport: true,
        },
        breakpoints: {
            0: {
                direction: "vertical",   // tablet/desktop
            },
            768: {
                direction: "horizontal",   // pc
            }
        },
        on: {
            init: function () {
                // Ensure only the active slide is interactive
                let slides = document.querySelectorAll('.ct_PP_full_reels_swiper .swiper-slide');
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
    const slides = PP_full_reels_wrapper.querySelectorAll('.swiper-slide');
    slides?.forEach((slide, index) => {
        const reelId = slide.dataset.reelid;
        const reelDataDetails = ppReelDetailsCache.get(reelId);

        if (reelDataDetails && reelDataDetails?.data && reelDataDetails?.data?.reelsData?.length > 0) {
            try {
                populatePpReelSlide(slide, reelDataDetails);
            } catch (error) {
                console.error(`Error populating slide for reelId: ${reelId}`, error);
            }
        } else {
            fetchPPReelPopupData(reelId).then(reelData => {
                if (reelData && reelData?.data && reelData?.data?.reelsData?.length > 0) {
                    ppReelDetailsCache.set(reelId, reelData);
                    try {
                        populatePpReelSlide(slide, reelData);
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
    ppReelSwiper.update();
    ppReelSwiper.updateSize();
    ppReelSwiper.updateSlides();

    // Enable navigation
    // ppReelSwiper.allowTouchMove = window.innerWidth <= 768;
    // ppReelSwiper.noSwiping = false;
    ppReelSwiper.update();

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
    const activeSlide = slides[ppReelSwiper.activeIndex];
    // const currentSlideData = allVideosData[ppReelSwiper.activeIndex];
    // if (swiperElement && currentSlideData) {
    //     if (currentSlideData?.noQuizOrProduct) {
    //         swiperElement.style.maxWidth = '400px';
    //         ppReelSwiper.update();
    //     } else {
    //         swiperElement.style.maxWidth = '800px';
    //         ppReelSwiper.update();
    //     }
    // }

    const activeSlideVideo = activeSlide?.querySelector('video');
    if (activeSlideVideo) {
        activeSlideVideo.addEventListener('canplay', () => {
            activeSlideVideo.play().catch(error => {
                console.error("Error playing initial video:", error);
            });
            if (!viewedPpReelSlides.has(activeSlide.dataset.reelid)) {
                playActiveVideo(activeSlideVideo, "productPage").then(data => {
                    if (data?.status) {
                        ppReelViewData[data?.id] = data?.reelViews;
                        viewedPpReelSlides.add(activeSlide.dataset.reelid);
                    }
                });
            }
        }, { once: true });
    }

    // Single event listener for PP_full_reels_wrapper with delegation
    const handleWrapperClick = (event) => {
        const playPauseBtn = event.target.closest('.playPauseBtn');
        const muteButton = event.target.closest('.muteButton');
        const productImageBox = event.target.closest('.other-product-img-box');
        const variantButton = event.target.closest('.ct_full_variant');
        const addToCartButton = event.target.closest('.Video-add-to-cart-button.productPage');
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
            const reelDataDetails = ppReelDetailsCache.get(videoId);
            const customizeDesign = reelDataDetails?.data?.customizeSettings;
            const currencyCode = reelDataDetails?.data?.currencyCode;

            updateProductDetails(productId, videoId, previousElement, customizeDesign, "productPage", PP_Reel_CartItem, currencyCode, slides, ppReelSwiper.activeIndex);
            const allProductImageBoxes = Array.from(productImageBox.parentElement.children);
            allProductImageBoxes.forEach(otherBox => otherBox.classList.remove("selected"));
            productImageBox.classList.add("selected");
            return;
        }

        // Handle variant selection
        if (variantButton) {
            const activeSlide = slides[ppReelSwiper.activeIndex];
            const slider = activeSlide.querySelector(".ct_full_varinats");
            const siblings = variantButton.parentElement.querySelectorAll(".ct_full_variant");
            siblings.forEach(sibling => sibling.classList.remove("selected"));
            variantButton.classList.add("selected");
            handleVariantSelection(slider, activeSlide, currency);
            return;
        }

        // Handle add to cart
        if (addToCartButton || event.target.classList.contains('button-text.productPage') || event.target.classList.contains('ct-videoVibe-loader.productPage')) {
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
            const data = { id: variantId, quantity: 1 };

            const PP_Reels_videoProductMapping = [];
            const existingEntry = PP_Reels_videoProductMapping.find((entry) => entry.videoId === videoId);
            if (existingEntry) {
                if (!existingEntry.productId.includes(productId)) {
                    existingEntry.productId.push(productId);
                }
            } else {
                PP_Reels_videoProductMapping.push({ videoId, productId: [productId] });
            }

            cartCount(videoId, productId, "productPage");

            fetch("/cart/add.js", {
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
                            let videoVibe = cart.attributes?.VV_PPReels || "[]";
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
                                    VV_PPReels: JSON.stringify(videoVibeArray)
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
                .then(async () => {
                    await PP_Reel_CartItem();
                    loader.style.display = "none";
                    buttonText.style.display = "inline-block";
                    button.disabled = false;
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
    PP_full_reels_wrapper.removeEventListener('click', handleWrapperClick);
    // Add the single delegated click listener
    PP_full_reels_wrapper.addEventListener('click', handleWrapperClick);

    const slider = activeSlide?.querySelector('.ct_full_varinats');
    if (slider) handleVariantSelection(slider, activeSlide, currency);

    // Slide change handler
    ppReelSwiper.on('slideChange', function () {
        this.slides.forEach((slide, index) => {
            if (index === this.activeIndex) {
                slide.style.zIndex = '1';
                slide.style.pointerEvents = 'auto';
            } else {
                slide.style.zIndex = '0';
                slide.style.pointerEvents = 'none';
            }
        });

        // if (isMobile) {
        //     ppReelSwiper.update();
        // }
        const activeSlideIndex = this.activeIndex;
        const activeSlide = this.slides[activeSlideIndex];
        const slideWrapper = this.wrapperEl;
        const activeSlideVideo = activeSlide?.querySelector('video');

        if (activeSlideVideo) {
            activeSlideVideo.play().catch(error => {
                console.error(`Error playing video for reelId: ${activeSlideVideo.dataset.videoids}`, error);
            });
        } else {
            console.error(`Video not found`, error);
        }

        // const currentSlideData = allVideosData[activeSlideIndex];
        // if (swiperElement && currentSlideData) {
        //     if (currentSlideData?.noQuizOrProduct) {
        //         swiperElement.style.maxWidth = '400px';
        //         ppReelSwiper.update();
        //     } else {
        //         swiperElement.style.maxWidth = '800px';
        //         ppReelSwiper.update();
        //     }
        // }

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

        if (!viewedPpReelSlides.has(activeSlide.dataset.reelid)) {
            playActiveVideo(activeSlideVideo, "productPage").then(data => {
                if (data?.status) {
                    ppReelViewData[data?.id] = data?.reelViews;
                    viewedPpReelSlides.add(activeSlide.dataset.reelid);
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

        PP_Reel_CartItem();
    });

    // Close button handler
    const closeModal = () => {
        swiperElement.classList.remove('initializing', 'initialized');
        const allVideos = PP_full_reels_Main.querySelectorAll("video");
        PP_full_reels_Main.classList.remove("active");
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

        const data = PP_reels_warpper.querySelectorAll(".swiper-slide");
        data?.forEach((item) => {
            const video = item.querySelector("video");
            const reelId = video.dataset.videoid;
            if (ppReelViewData.hasOwnProperty(reelId)) {
                const reelView = ppReelViewData[reelId];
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
        PP_full_reels_wrapper.removeEventListener('click', handleWrapperClick);

        setTimeout(() => {
            if (ppReelSwiper) {
                ppReelSwiper.destroy(true, true);
                ppReelSwiper = null;
                PP_full_reels_wrapper.innerHTML = '';
            }
        }, 500);

        viewedPpReelSlides.clear();
    };

    // Remove existing close button listener to prevent duplicates
    PP_reels_closeBtn.removeEventListener('click', closeModal);
    PP_reels_closeBtn.addEventListener('click', closeModal);

    // Shop now and close button handlers
    const handleShopNow = () => {
        PP_reels_closeBtn.style.pointerEvents = "none";
        const activeSlide = slides[ppReelSwiper.activeIndex];
        const playPauseButton = activeSlide.querySelector(".playPauseBtn");
        const progressBar = activeSlide.querySelector(".ct-progress-bar-wrapper");
        playPauseButton.style.pointerEvents = "none";
        progressBar.style.pointerEvents = "none";

        const activeProductWrapper = activeSlide.querySelector(".product-detail-wrapper");
        const activeVideo = activeSlide.querySelector("video");
        if (activeProductWrapper) activeProductWrapper.classList.add("active");
        if (activeVideo) activeVideo.pause();
        if (Array.isArray(ppReelSwiper)) {
            ppReelSwiper.forEach(item => item.enabled = false);
        } else if (typeof ppReelSwiper === 'object' && ppReelSwiper !== null) {
            ppReelSwiper.enabled = false;
        }
        if (ppReelSwiper) {
            ppReelSwiper.allowTouchMove = false;
        }
    };

    const handleProductClose = () => {
        PP_reels_closeBtn.style.pointerEvents = "auto";
        const activeSlide = slides[ppReelSwiper.activeIndex];
        const playPauseButton = activeSlide.querySelector(".playPauseBtn");
        const progressBar = activeSlide.querySelector(".ct-progress-bar-wrapper");
        playPauseButton.style.pointerEvents = "auto";
        progressBar.style.pointerEvents = "auto";

        const activeProductWrapper = activeSlide.querySelector(".product-detail-wrapper");
        const activeVideo = activeSlide.querySelector("video");
        if (activeProductWrapper) activeProductWrapper.classList.remove("active");
        if (activeVideo) activeVideo.play();
        if (Array.isArray(ppReelSwiper)) {
            ppReelSwiper.forEach(item => item.enabled = true);
        } else if (typeof ppReelSwiper === 'object' && ppReelSwiper !== null) {
            ppReelSwiper.enabled = true;
        }
        if (ppReelSwiper) {
            ppReelSwiper.allowTouchMove = window.innerWidth <= 768;
        }
    };

    const shopNowBtns = PP_full_reels_Main.querySelectorAll(".ct-Vv-Toggle-btn-mobile-shopNow-btn");
    shopNowBtns.forEach(btn => {
        btn.removeEventListener("click", handleShopNow);
        btn.addEventListener("click", handleShopNow);
    });

    const productCloseBtn = PP_full_reels_Main.querySelectorAll(".ct-Vv-close-btn");
    productCloseBtn.forEach(btn => {
        btn.removeEventListener("click", handleProductClose);
        btn.addEventListener("click", handleProductClose);
    });

    // Update cart count
    const allCartElement = PP_full_reels_Main.querySelectorAll(".cart-count");
    allCartElement.forEach(cartElement => {
        cartElement.setAttribute("data-cart-count", PP_reel_totalQuantity);
        if (PP_reel_totalQuantity > 0) {
            cartElement.style.display = "block";
            cartElement.innerText = PP_reel_totalQuantity;
        }
    });

    PP_Reel_CartItem();
    if (isMobile) {
        setTimeout(() => {
            ppReelSwiper.update();
        }, 100);
    }
}

// New populatePpReelSlide function (adapted for PP reels)
function populatePpReelSlide(slide, reelDataDetails) {
    if (!slide || !reelDataDetails || !reelDataDetails.data || !reelDataDetails.data.reelsData || !reelDataDetails.data.reelsData[0]) {
        console.error('Invalid slide or reelDataDetails:', { slide, reelDataDetails });
        throw new Error('Invalid slide or data');
    }
    const currency = getCurrencySymbols(reelDataDetails.data.currencyCode || 'USD');
    const fullReel = reelDataDetails.data.reelsData[0];
    const customizeDesign = reelDataDetails.data.customizeSettings || {};

    const creatorSection = slide.querySelector('.creator-section');
    if (creatorSection) {
        const creatorData = reelDataDetails?.data?.reelsData?.[0]?.creatorDetails;
        const buttonLinkData = reelDataDetails?.data?.reelsData?.[0]?.buttonLinkData;
        const productData = reelDataDetails?.data?.reelsData?.[0]?.productDetails?.[0];
        const quizData = reelDataDetails?.data?.reelsData?.[0]?.quizData;

        loadCreatorSection(creatorSection, buttonLinkData, creatorData, productData, quizData);
    }

    // Update mobile section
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

    // Update button or product section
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
    } else if (fullReel.interactionType === 'tagProduct' && fullReel.productDetails?.length > 0) {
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
                                            <img src="${item + '&width=500'}" alt="" style="width: ${product?.imageUrl?.length == 1 ? '200px' : ''}; height: ${product?.imageUrl?.length == 1 ? '250px' : ''}" />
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
                        <button type="submit" class="Video-add-to-cart-button productPage" aria-haspopup="dialog" data-videoids="${fullReel.reelId}" style="color:${customizeDesign.addToCart?.textColor || '#fff'}; background-color:${customizeDesign.addToCart?.backgroundColor || '#000'}; border:1px solid ${customizeDesign.addToCart?.borderColor || '#000'};"
                        ${product.variants?.[0]?.inventoryQuantity <= 0 ? 'disabled' : ''} data-productid="${product.id}" data-variantids="${product.variants?.[0]?.variantId || ''}">
                            <span class="button-text productPage">${product.variants?.[0]?.inventoryQuantity > 0 ? customizeDesign.addToCart?.text || 'Add to Cart' : 'Sold out'}</span>
                            <span class="ct-videoVibe-loader productPage" style="display: none;"></span>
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
            PP_reels_closeBtn.style.pointerEvents = 'none';
            const playPauseButton = slide.querySelector(".playPauseBtn");
            playPauseButton.style.pointerEvents = "none";

            const activeProductWrapper = slide.querySelector('.product-detail-wrapper');
            const activeVideo = slide.querySelector('video');
            if (activeProductWrapper) activeProductWrapper.classList.add('active');
            if (activeVideo) activeVideo.pause();
            if (Array.isArray(ppReelSwiper)) {
                ppReelSwiper.forEach(item => item.enabled = false);
            } else if (typeof ppReelSwiper === 'object' && ppReelSwiper !== null) {
                ppReelSwiper.enabled = false;
            }
        });
    }

    // Add event listener for product close button
    const productCloseBtn = slide.querySelector('.ct-Vv-close-btn');
    if (productCloseBtn) {
        productCloseBtn.addEventListener('click', () => {
            PP_reels_closeBtn.style.pointerEvents = 'auto';
            const playPauseButton = slide.querySelector(".playPauseBtn");
            playPauseButton.style.pointerEvents = "auto";

            const activeProductWrapper = slide.querySelector('.product-detail-wrapper');
            const activeVideo = slide.querySelector('video');
            if (activeProductWrapper) activeProductWrapper.classList.remove('active');
            if (activeVideo) activeVideo.play();
            if (Array.isArray(ppReelSwiper)) {
                ppReelSwiper.forEach(item => item.enabled = true);
            } else if (typeof ppReelSwiper === 'object' && ppReelSwiper !== null) {
                ppReelSwiper.enabled = true;
            }
        });
    }
}

// Call fetch_PP_Reels on page load/refresh
window.addEventListener('load', () => {
    ppReelDetailsCache.clear(); // Clear cache on refresh to ensure fresh data
    fetch_PP_Reels();
    PP_Reel_CartItem();
});