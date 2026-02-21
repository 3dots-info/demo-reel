const playlist_main = document.getElementById("ct-playlist-main");
const playlist_warpper = playlist_main.querySelector("#ct-playlist-wrapper");
const playlist_grid_warpper = playlist_main.querySelector("#ct-playlist-grid-view");
const playlist_full_main = playlist_main.querySelector(".ct-full-playlist-main");
const playlist_full_wrapper = playlist_main.querySelector("#ct-full-playlist-wrapper");
const playlist_closeBtn = playlist_full_main.querySelector(".ct-slide_close-btn");
let playlistTrackedVideos = [];
let reelViewData = {};
let playlist_totalQuantity = 0;
const reelDetailsCache = new Map(); // Cache for fetchPlaylistMain responses
let viewedPlaylistSlides = new Set(); // Track slides with analytics called
let playlistSwiper = null;

let currentPlaylistPage = __st.p;
if (__st.p === "page") {
    currentPlaylistPage = window.pageData.title;
}

if (Shopify.theme.name === "Savor" || Shopify.theme.name === "Horizon") {
    const layout_panel = document.querySelector(".layout-panel-flex");
    layout_panel.style.display = "block";
}

const ct_VV_playlist_data = {
    shopName: ct_videoVibe_Shop,
    page: currentPlaylistPage,
    id: document.getElementById("playlist-id")?.dataset?.playlistId || null
};

async function fetch_Playlist() {
    try {
        const isMobile = window.innerWidth < 768;
        const cardWidth = isMobile ? "150px" : "200px";

        // Display skeleton
        playlist_warpper.innerHTML = generateSkeletonHtml(cardWidth);

        const response = await fetch(`${ct_server_url}/play-list/website`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(ct_VV_playlist_data)
        });

        if (!response.ok) throw new Error("Network response was not ok");

        const responseData = await response.json();

        // Pre-fetch fetchPlaylistMain for all reels
        if (responseData?.data?.length > 0) {
            const fetchPromises = responseData?.data?.map(async (reel) => {
                if (!reelDetailsCache.has(reel.reelId)) {
                    const reelData = await fetchPlaylistMain(responseData?.playlistId, reel?.reelId);
                    if (reelData && reelData?.data && reelData?.data?.length > 0) {
                        reelDetailsCache.set(reel?.reelId, reelData);
                    } else {
                        console.warn(`No valid data for reelId: ${reel?.reelId}`);
                    }
                }
            });

            await Promise.all(fetchPromises);
        }

        createShortVideoHtml(responseData);
    } catch (error) {
        console.error("Error fetching playlist:", error);
        playlist_warpper.innerHTML = "";
    }
}

async function fetchPlaylistMain(playlistId, reelId) {
    try {
        const response = await fetch(`${ct_server_url}/play-list/website-click-reel`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                shopName: ct_videoVibe_Shop,
                playlistId: playlistId,
                reelId: reelId
            }),
        });

        if (!response.ok) throw new Error("Failed to fetch story details");

        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Error fetching popup data:", error);
        return null;
    }
}

async function playlistCartItem() {
    await fetch("/cart.js", {
        method: "GET",
        headers: {
            "Content-Type": "application/json"
        }
    })
        .then((response) => {
            if (!response.ok) {
                throw new Error("Network response was not ok");
            }
            return response.json();
        })
        .then((cart) => {
            const playlist_cartItems = cart.items;
            playlist_totalQuantity = playlist_cartItems.reduce((sum, item) => sum + item.quantity, 0);
            setTimeout(() => {
                const allCartElement = playlist_full_main.querySelectorAll(".cart-count");
                allCartElement.forEach((cartElement) => {
                    cartElement.setAttribute("data-cart-count", playlist_totalQuantity);
                    if (playlist_totalQuantity > 0) {
                        cartElement.style.display = "block";
                        cartElement.innerText = playlist_totalQuantity;
                    }
                });
            }, 500);
        })
        .catch((error) => {
            console.error("Error fetching cart items:", error);
        });
}

function generateSkeletonHtml(cardWidth, numSkeletons = 10) {
    const skeletonHtml = Array(numSkeletons).fill().map(() => {
        return `
            <div class="ct-skeleton-card" style="width: ${cardWidth}">
                <div class="ct-skeleton skeleton-img"></div>
                <div class="ct-skeleton-card-body">
                    <div class="ct-skeleton skeleton-image"></div>
                    <div class="ct-skeleton skeleton-text" style="width: 80%;"></div>
                    <div class="ct-skeleton skeleton-btn"></div>
                </div>
            </div>
        `;
    }).join('');
    return skeletonHtml;
}

function createShortVideoHtml(data) {
    const reelData = data.data;
    const customizeDesign = data.customizeSetting;
    const currency = getCurrencySymbols(data.currencyCode);

    if (customizeDesign.heading.showHeading) {
        headingSetup(customizeDesign.heading, data);
    } else {
        const headingElement = playlist_main.querySelector(".ct-video-vibe-heading");
        headingElement.style.display = "none";
    }
    if (customizeDesign.otherSettings.wrapperWidth === "staticWidth") setWidth(customizeDesign);

    const isMobile = window.innerWidth < 480;
    const cardWidth = isMobile ? customizeDesign.carouselView.cardWidthMobile : customizeDesign.carouselView.cardWidthDesktop;
    const gridCardWidth = isMobile ? customizeDesign.gridView.maxReelsMobile : customizeDesign.gridView.maxReelsDesktop;

    if (data.displayDevice === "Mobile" && !isMobile) {
        playlist_main.style.display = "none";
        return
    } else if (data.displayDevice === "Desktop" && isMobile) {
        playlist_main.style.display = "none";
        return
    }

    if (data?.playListType === "Carousel View") {
        const slideStyle = `
            width:${cardWidth}px;
            transition:all .3s ease;
            transform:scale(1);
        `;
        
        const isTouch = isTrueTouchDevice();
    
        // Only add hover events for non-touch devices
        const hoverEvents = !isTouch ? `
            onmouseenter="
                this.style.transform='scale(1.05)';
                this.style.boxShadow='0 4px 12px rgba(0,0,0,0.15)';
            "
            onmouseleave="
                this.style.transform='scale(1)';
                this.style.boxShadow='none';
            "
        ` : '';

        const shortVideoHtml = reelData?.map((video, index) => {
            return `<div class="swiper-slide" style="${slideStyle}" ${hoverEvents}>
                          <div class="swiper-slide-inner">
                              <div class="slide_video-wrapper">
                                  ${data.waterMark ?
                    `<a class="ct-video-vibe-logo-wrapper" target="_blank" href="https://apps.shopify.com/videovibe">
                                          <img src="https://customize-video.s3.ap-south-1.amazonaws.com/video+tedmark2.png" alt="Videovibe Logo" />
                                      </a>`
                    : ""}
                                  <video src="${video.reelLink}" data-videoid="${video.reelId}" data-index="${index}" 
                                    poster="${video?.reelPoster + "&width=200"}"
                                    ${customizeDesign.otherSettings.playVideoDesktop === "autoPlay" ? 'autoplay="autoplay"' : ''}
                                    playsinline="true" muted="muted" loop="loop" preload="metadata" type="video/mp4"
                                    ></video>
                                  ${customizeDesign.otherSettings.playVideoDesktop !== "autoPlay" && customizeDesign.overplay_icon.overplay !== "noIcon" ?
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
                                        <span class="ct-video-vibe-reelviews-count">${formatNumber(video.reelViews)}</span>
                                    </div>`
                    : ""}
                              </div>
                              ${customizeDesign.template.templateType === "classic" ? `
                                  ${video.productDetails !== null ?
                        `<div class="slide_product_classic">
                                          <div class="slide_product_inner_classic">
                                            <div class="slide_product_img">
                                                <img src="${(video.productDetails?.[0]?.imageUrl?.[0] + "&width=100") || "https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg"}" alt="" />
                                            </div>
                                              <div class="slide_product_content">
                                                  <div style="color:${customizeDesign.productTitle.color}; font-size:${customizeDesign.productTitle.fontSize}px; font-weight:${customizeDesign.productTitle.fontWeight};" class="title">${video.productDetails[0].title}</div>
                                                  <div class="price-wrapper">
                                                      <div style="color:${customizeDesign.prices.salePriceColor};" class="price-main">${currency}${video.productDetails[0].price}</div>
                                                      ${video.productDetails[0].regularPrice != null && Number(video.productDetails[0].regularPrice) > Number(video.productDetails[0].price) ?
                            `<div style="color:${customizeDesign.prices.regularPriceColor};" class="regular-price-main">${currency}${video.productDetails[0].regularPrice}</div>`
                            : ""}
                                                        ${(customizeDesign?.prices?.priceBadge && video?.productDetails?.[0]?.regularPrice != null && Number(video?.productDetails[0]?.regularPrice) > Number(video?.productDetails?.[0]?.price)) ? `<div class="discount-price-percentage">${calculatePercentage(video?.productDetails?.[0]?.regularPrice, video?.productDetails?.[0]?.price)}</div>` : ""}
                                                  </div>
                                              </div>
                                          </div>
                                          ${customizeDesign.addToCart.displayAddToCart ?
                            `<div class="slide_product_btn">
                                                  <button type="submit" class="Video-add-to-cart-button main-cart-btn" aria-haspopup="dialog" ${video.productDetails[0].variants[0].inventoryQuantity <= 0 ? "disabled" : ""}
                                                      data-videoids="${video.reelId}" data-variantids="${video.productDetails[0].variants[0].variantId}" data-productid="${video.productDetails[0].id}"
                                                    >
                                                      <span class="button-text">${video.productDetails[0].variants[0]?.inventoryQuantity > 0 ? "Add To Cart" : "Sold out"}</span>
                                                      <span class="ct-videoVibe-loader" style="display: none;"></span>
                                                  </button>
                                              </div>`
                            : ""}
                                      </div>`
                        : video?.buttonLinkData !== null ? 
                                        `<div class="slide_product_overlay">
                                            <div class="slide_button_inner">
                                                <div style="color:${customizeDesign?.customCtaButton?.headingColor}; font-size:${customizeDesign?.customCtaButton?.headingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.headingFontWeight};>
                                                    ${video?.buttonLinkData?.heading}
                                                </div>
                                                <div style="color:${customizeDesign?.customCtaButton?.color}; font-size:${customizeDesign?.customCtaButton?.subHeadingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.subheadingFontWeight};>
                                                    ${video?.buttonLinkData?.subHeading}
                                                </div>
                                                <a class="ct-buttonLink" href="${video?.buttonLinkData?.buttonLink}" ${video?.buttonLinkData?.openInNewTab ? "target=_blank" : ""}>
                                                    ${video?.buttonLinkData?.buttonText}
                                                </a>
                                            </div>
                                        </div>` : ""}
                              ` : customizeDesign.template.templateType === "onlyTitle" ? `<div class="slide_product_reelTitle">${video.reelTitle}</div>
                              ` : customizeDesign.template.templateType === "overlay" ?
                    `${video.productDetails !== null ?
                        `<div class="slide_product_overlay">
                                        <div class="slide_product_inner">
                                            <div class="slide_product_img">
                                                <img src="${[video.productDetails?.[0]?.imageUrl?.[0] + "&width=100"]}" alt="${video.productDetails[0].title}" alt="Videovibe Logo" />
                                            </div>
                                              <div class="slide_product_content">
                                                  <div style="color:${customizeDesign.productTitle.color}; font-size:${customizeDesign.productTitle.fontSize}px;" class="title">${video.productDetails[0].title}</div>
                                                  <div class="price-wrapper">
                                                    <div style="color:${customizeDesign.prices.salePriceColor};" class="price-main">${currency}${video?.productDetails[0]?.price}</div>
                                                      ${(video?.productDetails[0]?.regularPrice != null && Number(video?.productDetails[0]?.regularPrice) > Number(video?.productDetails?.[0]?.price)) ?
                            `<div style="color:${customizeDesign?.prices?.regularPriceColor};" class="regular-price-main">${currency}${video?.productDetails?.[0]?.regularPrice}</div>`
                            : ""}
                                                        ${(customizeDesign?.prices?.priceBadge && video?.productDetails?.[0]?.regularPrice != null && Number(video?.productDetails[0]?.regularPrice )> Number(video?.productDetails?.[0]?.price)) ? `<div class="discount-price-percentage">${calculatePercentage(video?.productDetails?.[0]?.regularPrice, video?.productDetails?.[0]?.price)}</div>` : ""}
                                                    <div>
                                                    </div>
                                                  </div>
                                              </div>
                                        </div>
                                        ${customizeDesign.addToCart.displayAddToCart ?
                            `<div class="slide_product_btn">
                                                <button type="submit" class="Video-add-to-cart-button main-cart-btn" aria-haspopup="dialog" ${video.productDetails[0].variants[0].inventoryQuantity <= 0 ? "disabled" : ""}
                                                    data-videoids="${video.reelId}" data-variantids="${video.productDetails[0].variants[0].variantId}" data-productid="${video.productDetails[0].id}">
                                                    <span class="button-text">${video.productDetails[0].variants[0]?.inventoryQuantity > 0 ? "Add To Cart" : "Sold out"}</span>
                                                    <span class="ct-videoVibe-loader" style="display: none;"></span>
                                                </button>
                                            </div>`
                            : ""}
                                    </div>`
                                    : video?.buttonLinkData !== null ?
                                        `<div class="slide_product_overlay">
                                            <div class="slide_button_inner">
                                                <div style="color:${customizeDesign?.customCtaButton?.headingColor}; font-size:${customizeDesign?.customCtaButton?.headingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.headingFontWeight};>
                                                    ${video?.buttonLinkData?.heading}
                                                </div>
                                                <div style="color:${customizeDesign?.customCtaButton?.color}; font-size:${customizeDesign?.customCtaButton?.subHeadingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.subheadingFontWeight};>
                                                    ${video?.buttonLinkData?.subHeading}
                                                </div>
                                                <a class="ct-buttonLink" href="${video?.buttonLinkData?.buttonLink}" ${video?.buttonLinkData?.openInNewTab ? "target=_blank" : ""}>
                                                    ${video?.buttonLinkData?.buttonText}
                                                </a>
                                            </div>
                                        </div>` : ""}`
                    : ""}
                          </div>
                      </div>`;
        }).join('');

        playlist_warpper.innerHTML = shortVideoHtml;

        const swiperElement = document.querySelector(".ct_plylist_swiper");
        const swipertt = new Swiper(".ct_plylist_swiper", {
            spaceBetween: customizeDesign.carouselView.gapBetweenReels,
            slidesPerView: "auto",
            navigation: {
                nextEl: '.ct-small-next',
                prevEl: '.ct-small-prev',
            },
            on: {
                init: function() {
                    calculateAndApplyCentering(swiperElement, reelData, customizeDesign);
                }
            }
        });
    } else if (data.playListType === "Grid View") {
        playlist_grid_warpper.style.gap = `${customizeDesign.gridView.gapBetweenReels}px`;
        document.documentElement.style.setProperty('--mobile-grid-height', gridCardWidth == 1 ? "500px" : "370px");

        const shortVideoHtml = reelData?.map((video, index) => {
            return `<div class="swiper-slide" style="width:${isMobile ? (gridCardWidth == 1 ? "100%" : `calc(50% - ${customizeDesign.gridView.gapBetweenReels/2}px)`) : (gridCardWidth + "px")};">
                            <div class="swiper-slide-inner">
                              <div class="slide_video-wrapper">
                                  ${data.waterMark ?
                    `<a class="ct-video-vibe-logo-wrapper" target="_blank" href="https://apps.shopify.com/videovibe">
                                          <img src="https://customize-video.s3.ap-south-1.amazonaws.com/video+tedmark2.png" alt="Videovibe Logo" />
                                      </a>`
                    : ""}
                                  <video src="${video.reelLink}" data-videoid="${video.reelId}" data-index="${index}" 
                                    poster="${video?.reelPoster + "&width=200"}"
                                    ${customizeDesign.otherSettings.playVideoDesktop === "autoPlay" ? 'autoplay="autoplay"' : ''} 
                                    playsinline="true" muted="muted" loop="loop" preload="metadata" type="video/mp4"></video>
                                  ${customizeDesign.otherSettings.playVideoDesktop !== "autoPlay" && customizeDesign.overplay_icon.overplay !== "noIcon" ?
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
                                        <span class="ct-video-vibe-reelviews-count">${formatNumber(video.reelViews)}</span>
                                    </div>`
                    : ""}
                              </div>
                              ${customizeDesign.template.templateType === "classic" ? `
                                  ${video.productDetails !== null ?
                        `<div class="slide_product_classic">
                                          <div class="slide_product_inner_classic">
                                            <div class="slide_product_img">
                                                <img src="${(video.productDetails?.[0]?.imageUrl?.[0] + "&width=100") || "https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg"}" alt="Videovibe Logo" />
                                            </div>
                                              <div class="slide_product_content">
                                                  <div style="color:${customizeDesign.productTitle.color}; font-size:${customizeDesign.productTitle.fontSize}px; font-weight:${customizeDesign.productTitle.fontWeight};" class="title">${video.productDetails[0].title}</div>
                                                  <div class="price-wrapper">
                                                      <div style="color:${customizeDesign.prices.salePriceColor};" class="price-main">${currency}${video.productDetails[0].price}</div>
                                                      ${video.productDetails[0].regularPrice != null && Number(video.productDetails[0].regularPrice) > Number(video.productDetails[0].price) ?
                            `<div style="color:${customizeDesign.prices.regularPriceColor};" class="regular-price-main">${currency}${video.productDetails[0].regularPrice}</div>`
                            : ""}
                                                        ${(customizeDesign?.prices?.priceBadge && video?.productDetails?.[0]?.regularPrice != null && Number(video?.productDetails[0]?.regularPrice) > Number(video?.productDetails?.[0]?.price)) ? `<div class="discount-price-percentage">${calculatePercentage(video?.productDetails?.[0]?.regularPrice, video?.productDetails?.[0]?.price)}</div>` : ""}
                                                  </div>
                                              </div>
                                          </div>
                                          ${customizeDesign.addToCart.displayAddToCart ?
                            `<div class="slide_product_btn">
                                                  <button type="submit" class="Video-add-to-cart-button main-cart-btn" aria-haspopup="dialog" ${video.productDetails[0].variants[0].inventoryQuantity <= 0 ? "disabled" : ""}
                                                      data-videoids="${video.reelId}" data-variantids="${video.productDetails[0].variants[0].variantId}" data-productid="${video.productDetails[0].id}"
                                                    >
                                                      <span class="button-text">${video.productDetails[0].variants[0]?.inventoryQuantity > 0 ? "Add To Cart" : "Sold out"}</span>
                                                      <span class="ct-videoVibe-loader" style="display: none;"></span>
                                                  </button>
                                              </div>`
                            : ""}
                                      </div>`
                        : video?.buttonLinkData !== null ? 
                                        `<div class="slide_product_overlay">
                                            <div class="slide_button_inner">
                                                <div style="color:${customizeDesign?.customCtaButton?.headingColor}; font-size:${customizeDesign?.customCtaButton?.headingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.headingFontWeight};>
                                                    ${video?.buttonLinkData?.heading}
                                                </div>
                                                <div style="color:${customizeDesign?.customCtaButton?.color}; font-size:${customizeDesign?.customCtaButton?.subHeadingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.subheadingFontWeight};>
                                                    ${video?.buttonLinkData?.subHeading}
                                                </div>
                                                <a class="ct-buttonLink" href="${video?.buttonLinkData?.buttonLink}" ${video?.buttonLinkData?.openInNewTab ? "target=_blank" : ""}>
                                                    ${video?.buttonLinkData?.buttonText}
                                                </a>
                                            </div>
                                        </div>` : ""}
                              ` : customizeDesign.template.templateType === "onlyTitle" ? `<div class="slide_product_reelTitle">${video.reelTitle}</div>
                              ` : customizeDesign.template.templateType === "overlay" ?
                    `${video.productDetails !== null ?
                        `<div class="slide_product_overlay">
                                          <div class="slide_product_inner">
                                            <div class="slide_product_img">
                                                <img src="${video.productDetails[0]?.imageUrl?.[0] + "&width=100"}" alt="${video.productDetails[0].title}" alt="Videovibe Logo" />
                                            </div>
                                              <div class="slide_product_content">
                                                  <div style="color:${customizeDesign.productTitle.color}; font-size:${customizeDesign.productTitle.fontSize}px;" class="title">${video.productDetails[0].title}</div>
                                                  <div class="price-wrapper">
                                                      <div style="color:${customizeDesign.prices.salePriceColor};" class="price-main">${currency}${video.productDetails[0].price}</div>
                                                      ${video.productDetails[0].regularPrice != null && Number(video.productDetails[0].regularPrice) > Number(video.productDetails[0].price) ?
                            `<div style="color:${customizeDesign.prices.regularPriceColor};" class="regular-price-main">${currency}${video.productDetails[0].regularPrice}</div>`
                            : ""}
                                                        ${(customizeDesign?.prices?.priceBadge && video?.productDetails?.[0]?.regularPrice != null && Number(video?.productDetails[0]?.regularPrice) > Number(video?.productDetails?.[0]?.price)) ? `<div class="discount-price-percentage">${calculatePercentage(video?.productDetails?.[0]?.regularPrice, video?.productDetails?.[0]?.price)}</div>` : ""}
                                                  </div>
                                              </div>
                                          </div>
                                           ${customizeDesign.addToCart.displayAddToCart ?
                            `<div class="slide_product_btn">
                                                  <button type="submit" class="Video-add-to-cart-button main-cart-btn" aria-haspopup="dialog" ${video.productDetails[0].variants[0].inventoryQuantity <= 0 ? "disabled" : ""}
                                                      data-videoids="${video.reelId}" data-variantids="${video.productDetails[0].variants[0].variantId}" data-productid="${video.productDetails[0].id}">
                                                      <span class="button-text">${video.productDetails[0].variants[0]?.inventoryQuantity > 0 ? "Add To Cart" : "Sold out"}</span>
                                                      <span class="ct-videoVibe-loader" style="display: none;"></span>
                                                  </button>
                                              </div>`
                            : ""}
                                      </div>`
                        : video?.buttonLinkData !== null ? 
                                        `<div class="slide_product_overlay">
                                            <div class="slide_button_inner">
                                                <div style="color:${customizeDesign?.customCtaButton?.headingColor}; font-size:${customizeDesign?.customCtaButton?.headingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.headingFontWeight};>
                                                    ${video?.buttonLinkData?.heading}
                                                </div>
                                                <div style="color:${customizeDesign?.customCtaButton?.color}; font-size:${customizeDesign?.customCtaButton?.subHeadingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.subheadingFontWeight};>
                                                    ${video?.buttonLinkData?.subHeading}
                                                </div>
                                                <a class="ct-buttonLink" href="${video?.buttonLinkData?.buttonLink}" ${video?.buttonLinkData?.openInNewTab ? "target=_blank" : ""}>
                                                    ${video?.buttonLinkData?.buttonText}
                                                </a>
                                            </div>
                                        </div>` : ""}`
                    : ""}
                          </div>
                      </div>`;
        }).join('');

        playlist_warpper.innerHTML = "";
        playlist_grid_warpper.innerHTML = shortVideoHtml;

        // Calculate centering for grid view
        const containerWidth = playlist_grid_warpper.parentElement.offsetWidth;
        const totalSlidesWidth = (reelData.length * gridCardWidth) + ((reelData.length - 1) * customizeDesign.gridView.gapBetweenReels);
        
        if (totalSlidesWidth <= containerWidth) {
            playlist_grid_warpper.classList.add('centered');
        } else {
            playlist_grid_warpper.classList.remove('centered');
        }
    } else {
        playlist_warpper.parentElement.classList.add("ct-stacked-view");

        const shortVideoHtml = reelData.map((video, index) => {
            return `<div class="swiper-slide" >
                            <div class="swiper-carousel-animate-opacity swiper-slide-inner">
                                <div class="slide_video-wrapper">
                                    ${data.waterMark ?
                    `<a class="ct-video-vibe-logo-wrapper" target="_blank" href="https://apps.shopify.com/videovibe">
                                            <img src="https://customize-video.s3.ap-south-1.amazonaws.com/video+tedmark2.png" alt="Videovibe Logo" />
                                        </a>`
                    : ""}
                                    <video src="${video.reelLink}" data-videoid="${video.reelId}" data-index="${index}" 
                                        poster="${video?.reelPoster + "&width=200"}"
                                        ${customizeDesign.otherSettings.playVideoDesktop === "autoPlay" ? 'autoplay="autoplay"' : ''} 
                                        playsinline="true" muted="muted" loop="loop" preload="metadata" type="video/mp4"></video>
                                    ${customizeDesign.otherSettings.playVideoDesktop !== "autoPlay" && customizeDesign.overplay_icon.overplay !== "noIcon" ?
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
                                            <span class="ct-video-vibe-reelviews-count">${formatNumber(video.reelViews)}</span>
                                        </div>`
                    : ""}
                                </div>
                                ${video.productDetails !== null ?
                    `<div class="slide_product_classic">
                                        <div class="slide_product_inner_classic">
                                            <div class="slide_product_img">
                                                <img src="${(video.productDetails[0]?.imageUrl?.[0] + "&width=100") || "https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg"}" alt="Videovibe Logo" />
                                            </div>
                                            <div class="slide_product_content">
                                                <div style="color:${customizeDesign.productTitle.color}; font-size:${customizeDesign.productTitle.fontSize}px; font-weight:${customizeDesign.productTitle.fontWeight};" class="title">${video.productDetails[0].title}</div>
                                                <div class="price-wrapper" style="margin: 0">
                                                    <div style="color:${customizeDesign.prices.salePriceColor};" class="price-main">${currency}${video.productDetails[0].price}</div>
                                                    ${video.productDetails[0].regularPrice != null && Number(video.productDetails[0].regularPrice) > Number(video.productDetails[0].price) ?
                        `<div style="color:${customizeDesign.prices.regularPriceColor};" class="regular-price-main">${currency}${video.productDetails[0].regularPrice}</div>`
                        : ""}
                                                    ${(customizeDesign?.prices?.priceBadge && video?.productDetails?.[0]?.regularPrice != null && (Number(video?.productDetails[0]?.regularPrice) > Number(video?.productDetails?.[0]?.price))) ? `<div class="discount-price-percentage">${calculatePercentage(video?.productDetails?.[0]?.regularPrice, video?.productDetails?.[0]?.price)}</div>` : ""}
                                                </div>
                                            </div>
                                        </div>
                                        ${customizeDesign.addToCart.displayAddToCart ?
                        `<div class="slide_product_btn">
                                                <button type="submit" class="Video-add-to-cart-button main-cart-btn" aria-haspopup="dialog" ${video.productDetails[0].variants[0].inventoryQuantity <= 0 ? "disabled" : ""}
                                                    data-videoids="${video.reelId}" data-variantids="${video.productDetails[0].variants[0].variantId}" data-productid="${video.productDetails[0].id}"
                                                  >
                                                    <span class="button-text">${video.productDetails[0].variants[0]?.inventoryQuantity > 0 ? "Add To Cart" : "Sold out"}</span>
                                                    <span class="ct-videoVibe-loader" style="display: none;"></span>
                                                </button>
                                            </div>`
                        : ""}
                                    </div>`
                    : video?.buttonLinkData !== null ? 
                                        `<div class="slide_product_overlay">
                                            <div class="slide_button_inner">
                                                <div style="color:${customizeDesign?.customCtaButton?.headingColor}; font-size:${customizeDesign?.customCtaButton?.headingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.headingFontWeight};>
                                                    ${video?.buttonLinkData?.heading}
                                                </div>
                                                <div style="color:${customizeDesign?.customCtaButton?.color}; font-size:${customizeDesign?.customCtaButton?.subHeadingFontSize}px;" font-weight:${customizeDesign?.customCtaButton?.subheadingFontWeight};>
                                                    ${video?.buttonLinkData?.subHeading}
                                                </div>
                                                <a class="ct-buttonLink" href="${video?.buttonLinkData?.buttonLink}" ${video?.buttonLinkData?.openInNewTab ? "target=_blank" : ""}>
                                                    ${video?.buttonLinkData?.buttonText}
                                                </a>
                                            </div>
                                        </div>` : ""}
                          </div>
                      </div>`;
        }).join('');

        playlist_warpper.innerHTML = shortVideoHtml;

        /**
         * UI Initiative Carousel Slider
         *
         * Infinite 3D carousel slider
         *
         * https://uiinitiative.com
         *
         * Copyright 2024 UI Initiative
         *
         * Released under the UI Initiative Regular License
         *
         * September 12, 2024
         */

        !function (e, s) { "object" == typeof exports && "undefined" != typeof module ? module.exports = s() : "function" == typeof define && define.amd ? define(s) : (e = "undefined" != typeof globalThis ? globalThis : e || self).EffectCarousel = s() }(this, (function () { "use strict"; return function ({ swiper: e, on: s, extendParams: t }) { t({ carouselEffect: { opacityStep: .33, scaleStep: .2, sideSlides: 2 } }), s("beforeInit", (() => { if ("carousel" !== e.params.effect) return; e.classNames.push(`${e.params.containerModifierClass}carousel`); const s = { watchSlidesProgress: !0, centeredSlides: !0 }; Object.assign(e.params, s), Object.assign(e.originalParams, s) })), s("progress", (() => { if ("carousel" !== e.params.effect) return; const { scaleStep: s, opacityStep: t } = e.params.carouselEffect, a = Math.max(Math.min(e.params.carouselEffect.sideSlides, 3), 1), r = { 1: 2, 2: 1, 3: .2 }[a], i = { 1: 50, 2: 50, 3: 67 }[a], o = e.slides.length; for (let l = 0; l < e.slides.length; l += 1) { const n = e.slides[l], c = e.slides[l].progress, f = Math.abs(c); let u = 1; f > 1 && (u = .3 * (f - 1) * r + 1); const d = n.querySelectorAll(".swiper-carousel-animate-opacity"), p = c * u * i * (e.rtlTranslate ? -1 : 1) + "%", m = 1 - f * s, y = o - Math.abs(Math.round(c)); n.style.transform = `translateX(${p}) scale(${m})`, n.style.zIndex = y, n.style.opacity = f > a + 1 ? 0 : 1, d.forEach((e => { e.style.opacity = 1 - f * t })) } })), s("resize", (() => { e.virtual && e.params.virtual && e.params.virtual.enabled && requestAnimationFrame((() => { e.destroyed || (e.updateSlides(), e.updateProgress()) })) })), s("setTransition", ((s, t) => { if ("carousel" === e.params.effect) for (let s = 0; s < e.slides.length; s += 1) { const a = e.slides[s], r = a.querySelectorAll(".swiper-carousel-animate-opacity"); a.style.transitionDuration = `${t}ms`, r.forEach((e => { e.style.transitionDuration = `${t}ms` })) } })) } }));

        const swiper = new Swiper('.ct_plylist_swiper', {
            modules: [EffectCarousel],
            effect: 'carousel',
            carouselEffect: {
                opacityStep: 0.33,
                scaleStep: 0.3,
                sideSlides: 1,
            },
            loopAdditionalSlides: 1,
            spaceBetween: window.innerWidth < 768 ? 88 : 123,
            slidesPerView: 'auto',
            loop: false,
            navigation: {
                nextEl: '.ct-small-next',
                prevEl: '.ct-small-prev',
            },
        });
    }

    if (data.playListType === "Carousel View" || data.playListType === "Stacked View") {
        const pre_button = playlist_main.querySelector(".ct-small-prev");
        const next_button = playlist_main.querySelector(".ct-small-next");
        if(pre_button) pre_button.classList.add('force-display-flex');
        if(next_button) next_button.classList.add('force-display-flex');
    }

    // Get all video elements and their containers
    const videos = playlist_main.querySelectorAll("video");
    const allVideosIds = reelData.map(reel => reel.reelId)

    document.querySelectorAll('.swiper-slide-inner').forEach((slideInner, index) => {
        slideInner.addEventListener('click', (e) => {
            // Don't open modal if clicking on Add To Cart button or its children
            if (e.target.closest('.Video-add-to-cart-button')) {
                return;
            }

            // Don't open modal if clicking on links
            if (e.target.closest('a')) {
                return;
            }

            const video = slideInner.querySelector('video');
            if (!video) return;

            e.preventDefault();
            const reelId = video.dataset.videoid;

            // Get the correct index from the video data attribute
            const correctIndex = parseInt(video.dataset.index);

            const allVideosData = reelData?.map(reel => ({
                reelId: reel?.reelId,
                reelLink: reel?.fullReelLink,
                reelPoster: reel?.reelPoster,
                productDetails: reel?.productDetails,
                quizData: reel?.quizData,
                interactionType: reel?.interactionType,
                waterMark: data?.waterMark
            }));
            openMainVideo(correctIndex, allVideosData, data.playlistId, currency);
        });
    });

    videos.forEach((video, index) => {
        // video.addEventListener('click', (e) => {
        //     if (event.target.closest('a')) return;
        //     e.preventDefault();
        //     const reelId = e.target.dataset.videoid;
        //     openMainVideo(index, allVideosIds, data.playlistId, reelId);
        // });

        const playIcon = video.parentElement.querySelector('.ct-VV-play-icon');

        if (customizeDesign.otherSettings.playVideoDesktop === "playOnHover") {
            video.addEventListener('mouseenter', () => {
                video.play();
                playIcon && (playIcon.style.opacity = '0');
            });

            video.addEventListener('mouseleave', () => {
                video.pause();
                playIcon && (playIcon.style.opacity = '1');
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

    // Array to keep track of videos that have been sent for impression tracking        
    function handleIntersection(entries, observer) {
        const newVideoIds = [];

        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const videoId = entry.target.getAttribute('data-videoid');
                if (!playlistTrackedVideos.includes(videoId) && videoId) {
                    playlistTrackedVideos.push(videoId);
                    newVideoIds.push(videoId);
                }
            }
        });

        // Send API request if we have new video IDs
        if (newVideoIds.length > 0) {
            sendImpressionData(newVideoIds, source = "playlist");
        }
    }

    // ATC btn event start
    const playlist_videoProductMapping = [];
    const ATC_btns_Outer = playlist_warpper.querySelectorAll(".Video-add-to-cart-button.main-cart-btn");
    ATC_btns_Outer.forEach((button) => {
        button.addEventListener("click", function () {
            const loader = button.querySelector(".ct-videoVibe-loader");
            const buttonText = button.querySelector(".button-text");

            loader.style.display = "inline-block";
            buttonText.style.display = "none";
            button.disabled = true;

            const variantId = button.getAttribute("data-variantids");
            const videoId = button.getAttribute("data-videoids");
            const productId = button.getAttribute("data-productid");
            const data = { id: variantId, quantity: 1 };

            const existingEntry = playlist_videoProductMapping.find((entry) => entry.videoId === videoId);

            if (existingEntry) {
                if (!existingEntry.productId.includes(productId)) {
                    existingEntry.productId.push(productId); // Add new productId if not already present
                }
            } else {
                playlist_videoProductMapping.push({ videoId, productId: [productId] });
            }

            cartCount(videoId, productId, source = "playlist");

            fetch("/cart/add.js", {
                body: JSON.stringify(data),
                credentials: "same-origin",
                headers: { "Content-Type": "application/json" },
                method: "POST"
            })
                .then(function (response) {
                    return response.json();
                })
                .then(function (json) {
                    fetch("/cart.js", {
                        method: "GET",
                        headers: { "Content-Type": "application/json" }
                    })
                        .then((response) => response.json())
                        .then((cart) => {
                            let videoVibe = cart.attributes?.VV_Playlist || "[]";
                            let videoVibeArray = JSON.parse(videoVibe);
                            const exists = videoVibeArray.some((item) => item.video_id === videoId);
                            if (!exists) {
                                videoVibeArray.push({ video_id: videoId, product_id: [productId] });
                            } else {
                                const existingVideoEntry = videoVibeArray.find(
                                    (item) => item.video_id === videoId
                                );
                                if (!existingVideoEntry.product_id.includes(productId)) {
                                    existingVideoEntry.product_id.push(productId);
                                }
                            }
                            const updateData = {
                                attributes: {
                                    VV_Playlist: JSON.stringify(videoVibeArray)
                                }
                            };

                            fetch("/cart/update.js", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify(updateData)
                            })
                                .then((response) => response.json())
                                .then(() => {
                                    console.log("Cart updated successfully!");
                                })
                                .catch((error) => console.error("Error updating cart:", error));
                        })
                        .catch((error) => console.error("Error fetching cart:", error));
                })
                .then(function (json) {
                    window.location.href = "/cart";
                    loader.style.display = "none";
                    buttonText.style.display = "inline-block";
                    button.disabled = false;
                    playlistCartItem()
                })
                .catch((error) => {
                    console.error("Error adding to cart:", error);
                    loader.style.display = "none";
                    buttonText.style.display = "inline-block";
                    button.disabled = false;
                });
        });
    });
    // ATC btn event end
}

function headingSetup(heading, headingText) {
    const headingElement = playlist_main.querySelector(".ct-video-vibe-heading");
    if (headingElement) {
        headingElement.innerHTML = headingText.playlistTitle;
        headingElement.style.textAlign = heading.alignment;
        headingElement.style.fontSize = `${heading.fontSize}px`;
        headingElement.style.fontWeight = heading.fontWeight;
        headingElement.style.color = heading.color;
    } else {
        console.error("Element with class 'ct-video-vibe-heading' not found.");
    }
}

function setWidth(customizeDesign) {
    playlist_main.style.maxWidth = `${customizeDesign.otherSettings.wrapperWidthValue}px`;
    playlist_main.style.margin = "0 auto";
}

// Modified openMainVideo to use cached data
async function openMainVideo(mainIndex, allVideosData, playlistId, currency) {
    const isMobile = window.innerWidth < 768;
    playlist_full_main.classList.add("active");
    ct_Page_body.classList.add("ct_videoVibe_body");

    viewedPlaylistSlides.clear();

    const fullVideoHtml = allVideosData?.map((reel, reelIndex) => {
        const preloadValue = reelIndex === mainIndex ? "auto" : "metadata";

        return `
            <div class="swiper-slide swiper-slide-outer ct-videoVibe-content" ${(!isMobile && (reel?.quizData !== null || reel?.productDetails !== null)) ? "style='display: flex;'" : ''} data-reelId="${reel?.reelId}">
                <div class="background-blur" style="background-image: url(${reel?.reelPoster})"></div>
                <div class="ct-videoVibe-content-left ${(reel?.interactionType === "noAction" || reel?.interactionType === "buttonLink") ? "ct-center-video" : 'ct-left-video'}">
                    ${reel?.waterMark ?
                `<a class="ct-video-vibe-logo-wrapper" target="_blank" href="https://apps.shopify.com/videovibe">
                            <img src="https://customize-video.s3.ap-south-1.amazonaws.com/video+tedmark2.png" alt="Videovibe Logo" />
                        </a>`
                : ""}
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

    playlist_full_wrapper.innerHTML = fullVideoHtml;
    ct_Page_body.appendChild(playlist_full_main);

    // Initialize Swiper
    if (playlistSwiper) {
        playlistSwiper.destroy(true, true);
        playlistSwiper = null;
    }

    const swiperElement = document.querySelector('.ct_playlist_full_swiper');
    swiperElement.classList.add('initializing');

    playlistSwiper = new Swiper(".ct_playlist_full_swiper", {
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
               direction: "vertical",   // 👈 tablet/desktop
           },
            768: {
                direction: "horizontal",   // 👈 tablet/desktop
            }
        },
        on: {
            init: function () {
                // Ensure only the active slide is interactive
                let slides = document.querySelectorAll('.ct_playlist_full_swiper .swiper-slide');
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
            }
        }
    });

    // Populate all slides using cached data
    const slides = playlist_full_wrapper.querySelectorAll('.swiper-slide-outer');
    slides?.forEach((slide, index) => {
        const reelId = slide.dataset.reelid;
        const reelDataDetails = reelDetailsCache.get(reelId);

        if (reelDataDetails && reelDataDetails?.data && reelDataDetails?.data?.length > 0) {
            try {
                populatePlaylistSlide(slide, reelDataDetails);
            } catch (error) {
                console.error(`Error populating slide for reelId: ${reelId}`, error);
            }
        } else {
            fetchPlaylistMain(playlistId, reelId).then(reelData => {
                if (reelData && reelData?.data && reelData?.data?.length > 0) {
                    reelDetailsCache.set(reelId, reelData);
                    try {
                        populatePlaylistSlide(slide, reelData);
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
    playlistSwiper.update();
    playlistSwiper.updateSize();
    playlistSwiper.updateSlides();

    // Initialize progress bars
    slides.forEach(slide => {
        const video = slide.querySelector("video");
        const progressBar = slide.querySelector(".ct-progress-bar");
        const progressFill = slide.querySelector(".ct-progress-fill");

        if (video && progressBar && progressFill) {
            let isDragging = false;
            let wasPlaying = false;

            // Sync progress bar with video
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
    const activeSlide = slides[playlistSwiper.activeIndex];
    // const currentSlideData = allVideosData[playlistSwiper.activeIndex];
    // if (swiperElement && currentSlideData) {
    //     if (currentSlideData?.quizData !== null || currentSlideData?.productDetails !== null) {
    //         swiperElement.style.maxWidth = '800px';
    //         playlistSwiper.update();
    //     } else {
    //         swiperElement.style.maxWidth = '400px';
    //         playlistSwiper.update();
    //     }
    // }

    const activeSlideVideo = activeSlide?.querySelector('video');
    if (activeSlideVideo) {
        activeSlideVideo.addEventListener('canplay', () => {
            activeSlideVideo.play().catch(error => {
                console.error("Error playing initial video:", error);
            });
            if (!viewedPlaylistSlides.has(activeSlide.dataset.reelid)) {
                playActiveVideo(activeSlideVideo, "playlist").then(data => {
                    if (data?.status) {
                        reelViewData[data?.id] = data?.reelViews;
                        viewedPlaylistSlides.add(activeSlide.dataset.reelid);
                    }
                });
            }
        }, { once: true });
    }

    // Single event listener for playlist_full_wrapper with delegation
    const handleWrapperClick = (event) => {
        const playPauseBtn = event.target.closest('.playPauseBtn');
        const muteButton = event.target.closest('.muteButton');
        const productImageBox = event.target.closest('.other-product-img-box');
        const variantButton = event.target.closest('.ct_full_variant');
        const addToCartButton = event.target.closest('.Video-add-to-cart-button.playlist');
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
                ? `<svg class="muteButton-svg" width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg"> <circle cx="150.605" cy="150.465" r="150" fill="black" fill-opacity="0.3"/> <path d="M67.2725 171.299V137.965C67.2725 133.363 71.0035 129.632 75.6058 129.632H98.0826C99.7279 129.632 101.336 129.145 102.705 128.233L137.65 104.936C143.188 101.244 150.606 105.214 150.606 111.87V197.395C150.606 204.05 143.188 208.02 137.65 204.328L102.705 181.031C101.336 180.119 99.7279 179.632 98.0826 179.632H75.6058C71.0035 179.632 67.2725 175.901 67.2725 171.299Z" stroke="white" stroke-width="10"/> <path d="M194.667 171.299L211.338 154.632M211.338 154.632L228 137.966M211.338 154.632L194.667 137.966M211.338 154.632L228 171.299" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/> </svg>`
                : `<svg class="muteButton-svg" width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg"> <circle cx="150.74" cy="150.465" r="150" fill="black" fill-opacity="0.3"/> <path d="M67.4072 171.299V137.965C67.4072 133.363 71.1382 129.632 75.7406 129.632H98.2174C99.8626 129.632 101.471 129.145 102.84 128.233L137.785 104.936C143.323 101.244 150.741 105.214 150.741 111.87V197.395C150.741 204.05 143.323 208.02 137.785 204.328L102.84 181.031C101.471 180.119 99.8626 179.632 98.2174 179.632H75.7406C71.1382 179.632 67.4072 175.901 67.4072 171.299Z" stroke="white" stroke-width="10"/> <path d="M188.24 117.132C188.24 117.132 200.74 129.632 200.74 150.465C200.74 171.299 188.24 183.799 188.24 183.799" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/> <path d="M213.24 92.1318C213.24 92.1318 234.074 112.965 234.074 150.465C234.074 187.965 213.24 208.798 213.24 208.798" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/> </svg>`;
            return;
        }

        // Handle product image box
        if (productImageBox) {
            const productId = productImageBox.dataset.productid;
            const videoId = productImageBox.getAttribute("data-video-id");
            const previousElement = productImageBox.parentElement.parentElement.previousElementSibling;
            const reelDataDetails = reelDetailsCache.get(videoId);
            const customizeDesign = reelDataDetails?.customizeSetting;
            const currencyCode = reelDataDetails?.currencyCode;

            updateProductDetails(productId, videoId, previousElement, customizeDesign, "playlist", playlistCartItem, currencyCode, slides, playlistSwiper.activeIndex);
            const allProductImageBoxes = Array.from(productImageBox.parentElement.children);
            allProductImageBoxes.forEach(otherBox => otherBox.classList.remove("selected"));
            productImageBox.classList.add("selected");
            return;
        }

        // Handle variant selection
        if (variantButton) {
            const activeSlide = slides[playlistSwiper.activeIndex];
            const slider = activeSlide.querySelector(".ct_full_varinats");
            const siblings = variantButton.parentElement.querySelectorAll(".ct_full_variant");
            siblings.forEach(sibling => sibling.classList.remove("selected"));
            variantButton.classList.add("selected");
            handleVariantSelection(slider, activeSlide, currency);
            return;
        }

        // Handle add to cart
        const playlist_videoProductMapping = [];
        if (addToCartButton || event.target.classList.contains('button-text.playlist') || event.target.classList.contains('ct-videoVibe-loader.playlist')) {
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

            const existingEntry = playlist_videoProductMapping.find((entry) => entry.videoId === videoId);
            if (existingEntry) {
                if (!existingEntry.productId.includes(productId)) {
                    existingEntry.productId.push(productId);
                }
            } else {
                playlist_videoProductMapping.push({ videoId, productId: [productId] });
            }

            cartCount(videoId, productId, "playlist");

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
                            let videoVibe = cart.attributes?.VV_Playlist || "[]";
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
                                    VV_Playlist: JSON.stringify(videoVibeArray)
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
                    await playlistCartItem();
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
    playlist_full_wrapper.removeEventListener('click', handleWrapperClick);
    // Add the single delegated click listener
    playlist_full_wrapper.addEventListener('click', handleWrapperClick);

    const slider = activeSlide?.querySelector('.ct_full_varinats');
    if (slider) handleVariantSelection(slider, activeSlide, currency);

    // Slide change handler
    playlistSwiper.on('slideChange', function () {
        this.slides.forEach((slide, index) => {
            if (index === this.activeIndex) {
                slide.style.zIndex = '1';
                slide.style.pointerEvents = 'auto';
            } else {
                slide.style.zIndex = '0';
                slide.style.pointerEvents = 'none';
            }
        });

        // if(isMobile) {
        //     playlistSwiper.update();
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
        // const swiperElement = document.querySelector('.ct_playlist_full_swiper');
        // if (swiperElement && currentSlideData) {
        //     if (currentSlideData?.quizData !== null || currentSlideData?.productDetails !== null) {
        //         swiperElement.style.maxWidth = '800px';
        //         playlistSwiper.update();
        //     } else {
        //         swiperElement.style.maxWidth = '400px';
        //         playlistSwiper.update();
        //     }
        // }

        const allVideos = slideWrapper.querySelectorAll('video');
        allVideos.forEach(video => {
            if (video !== activeSlide.querySelector('video') && !video.paused) {
                const videoId = video.dataset?.videoids;
                const duration = Math.floor(video.currentTime);
                if (duration > 4 && videoId) {
                    sendPauseAnalytics(videoId, duration, ct_videoVibe_Shop);
                }
                video.pause();
                video.currentTime = 0;
            }
        });

        if (!viewedPlaylistSlides.has(activeSlide.dataset.reelid)) {
            playActiveVideo(activeSlideVideo, "playlist").then(data => {
                if (data?.status) {
                    reelViewData[data?.id] = data?.reelViews;
                    viewedPlaylistSlides.add(activeSlide.dataset.reelid);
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

        activeSlide.dataset.isPopulated = 'true';
        playlistCartItem();
    });

    // Close button handler
    const closeModal = () => {
        swiperElement.classList.remove('initializing', 'initialized');
        const allVideos = playlist_full_main.querySelectorAll("video");
        playlist_full_main.classList.remove("active");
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

        const data = playlist_warpper.querySelectorAll(".swiper-slide-inner");
        data?.forEach((item) => {
            const video = item.querySelector("video");
            const reelId = video.dataset.videoid;

            if (reelViewData.hasOwnProperty(reelId)) {
                const reelView = reelViewData[reelId];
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
        playlist_full_wrapper.removeEventListener('click', handleWrapperClick);

        setTimeout(() => {
            if (playlistSwiper) {
                playlistSwiper.destroy(true, true);
                playlistSwiper = null;
                playlist_full_wrapper.innerHTML = '';
            }
        }, 500);

        viewedPlaylistSlides.clear();
    };

    // Remove any existing close button listeners to prevent duplicates
    playlist_closeBtn.removeEventListener('click', closeModal);
    playlist_closeBtn.addEventListener('click', closeModal);

    // Shop now and close button handlers
    const shopNowBtns = playlist_full_main.querySelectorAll(".ct-Vv-Toggle-btn-mobile-shopNow-btn");
    shopNowBtns.forEach(btn => {
        btn.removeEventListener("click", handleShopNow); // Remove any existing listeners
        btn.addEventListener("click", handleShopNow);
    });

    function handleShopNow() {
        playlist_closeBtn.style.pointerEvents = "none";
        const activeSlide = slides[playlistSwiper.activeIndex];
        const playPauseButton = activeSlide.querySelector(".playPauseBtn");
        const progressBar = activeSlide.querySelector(".ct-progress-bar-wrapper");

        playPauseButton.style.pointerEvents = "none";
        progressBar.style.pointerEvents = "none";

        const activeProductWrapper = activeSlide.querySelector(".product-detail-wrapper");
        const activeVideo = activeSlide.querySelector("video");
        if (activeProductWrapper) activeProductWrapper.classList.add("active");
        if (activeVideo) {
            activeVideo.pause();
            const playIcon = playPauseButton.querySelector('.vv-video-play');
            const pauseIcon = playPauseButton.querySelector('.vv-video-pause');
            playIcon.classList.remove('vv-active');
            pauseIcon.classList.add('vv-active');
        }
        if (Array.isArray(playlistSwiper)) {
            playlistSwiper.forEach(item => item.enabled = false);
        } else if (typeof playlistSwiper === 'object' && playlistSwiper !== null) {
            playlistSwiper.enabled = false;
        }
        if (playlistSwiper) {
            playlistSwiper.allowTouchMove = false;
        }
    }

    const productCloseBtn = playlist_full_main.querySelectorAll(".ct-Vv-close-btn");
    productCloseBtn.forEach(btn => {
        btn.removeEventListener("click", handleProductClose); // Remove any existing listeners
        btn.addEventListener("click", handleProductClose);
    });

    function handleProductClose() {
        playlist_closeBtn.style.pointerEvents = "auto";
        const activeSlide = slides[playlistSwiper.activeIndex];

        const playPauseButton = activeSlide.querySelector(".playPauseBtn");
        const progressBar = activeSlide.querySelector(".ct-progress-bar-wrapper");
        playPauseButton.style.pointerEvents = "auto";
        progressBar.style.pointerEvents = "auto";

        const activeProductWrapper = activeSlide.querySelector(".product-detail-wrapper");
        const activeVideo = activeSlide.querySelector("video");

        if (activeProductWrapper) activeProductWrapper.classList.remove("active");
        if (activeVideo) {
            activeVideo.play();
            const playIcon = playPauseButton.querySelector('.vv-video-play');
            const pauseIcon = playPauseButton.querySelector('.vv-video-pause');
            playIcon.classList.add('vv-active');
            pauseIcon.classList.remove('vv-active');
        }

        if (Array.isArray(playlistSwiper)) {
            playlistSwiper.forEach(item => item.enabled = true);
        } else if (typeof playlistSwiper === 'object' && playlistSwiper !== null) {
            playlistSwiper.enabled = true;
        }
        if (playlistSwiper) {
            playlistSwiper.allowTouchMove = window.innerWidth <= 768;
        }
    }

    // Update cart count
    const allCartElement = playlist_full_main.querySelectorAll(".cart-count");
    allCartElement.forEach(cartElement => {
        cartElement.setAttribute("data-cart-count", playlist_totalQuantity);
        if (playlist_totalQuantity > 0) {
            cartElement.style.display = "block";
            cartElement.innerText = playlist_totalQuantity;
        }
    });

    playlistCartItem();
    if (isMobile) {
        setTimeout(() => {
            playlistSwiper.update();
        }, 100);
    }
}
// New populatePlaylistSlide function (replacing inline logic)
function populatePlaylistSlide(slide, reelDataDetails) {
    if (!slide || !reelDataDetails || !reelDataDetails.data || !reelDataDetails.data[0]) {
        console.error('Invalid slide or reelDataDetails:', { slide, reelDataDetails });
        throw new Error('Invalid slide or data');
    }

    const currency = getCurrencySymbols(reelDataDetails.currencyCode || 'USD');
    const fullReel = reelDataDetails.data[0];
    const customizeDesign = reelDataDetails.customizeSetting || {};

    const creatorSection = slide.querySelector('.creator-section');
    if (creatorSection) {
        const creatorData = reelDataDetails?.data?.[0]?.creatorDetails;
        const buttonLinkData = reelDataDetails?.data?.[0]?.buttonLinkData;
        const productData = reelDataDetails?.data?.[0]?.productDetails?.[0];
        const quizData = reelDataDetails?.data?.[0]?.quizData;

        loadCreatorSection(creatorSection, buttonLinkData, creatorData, productData, quizData);
    }

    // Update mobile section
    const mobileSection = slide.querySelector('.mobile-section');
    if (mobileSection && fullReel.productDetails?.[0]) {
        mobileSection.innerHTML = `
            <div class="ct-Vv-Toggle-btn-mobile-wrapper">
                <div class="ct-Vv-Toggle-btn-mobile-img">
                    <img src="${fullReel.productDetails[0].imageUrl?.[0] || 'https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg'}" alt="">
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
                                            <img src="${item + '&width=500'}" alt="" style="width: ${product?.imageUrl?.length == 1 ? '200px' : ''}; height: ${product?.imageUrl?.length == 1 ? '250px' : ''}" alt="Videovibe Logo" />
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
                    `<option class="ct_full_variant-option ${index === 0 ? 'selected' : ''}" data-variant-id="${variant?.variantId}" data-variant-title="${variant?.variantTitle}" data-variant-regular-price="${variant?.regularPrice}"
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
                        <button type="submit" class="Video-add-to-cart-button playlist" aria-haspopup="dialog" data-videoids="${fullReel.reelId}" style="color:${customizeDesign.addToCart?.textColor || '#fff'}; background-color:${customizeDesign.addToCart?.backgroundColor || '#000'}; border:1px solid ${customizeDesign.addToCart?.borderColor || '#000'};"
                        ${product.variants?.[0]?.inventoryQuantity <= 0 ? 'disabled' : ''} data-productid="${product.id}" data-variantids="${product.variants?.[0]?.variantId || ''}">
                            <span class="button-text playlist">${product.variants?.[0]?.inventoryQuantity > 0 ? customizeDesign.addToCart?.text || 'Add to Cart' : 'Sold out'}</span>
                            <span class="ct-videoVibe-loader playlist" style="display: none;"></span>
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
                            data-variant-id="${product.variants?.[0]?.variantId || ''}" data-video-id="${fullReel.reelId}"
                            data-inventory-quantity="${product.variants?.[0]?.inventoryQuantity || 0}">
                            <img src="${(product?.imageUrl?.[0] + '&width=100') || 'https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg'}" alt="Videovibe Logo" />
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
        console.warn(`No valid interaction type for reelId: ${fullReel.reelId}`);
        productSection.innerHTML = '<p>No product or quiz data available</p>';
    }
}

// Call fetch_Playlist on page load/refresh
window.addEventListener('load', () => {
    reelDetailsCache.clear(); // Clear cache on refresh to ensure fresh data.
    fetch_Playlist();
    playlistCartItem();
});