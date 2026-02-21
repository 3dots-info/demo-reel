const PP_stories_main = document.querySelector(".ct_PP_story_wrapper");
const PP_stories_warpper = PP_stories_main.querySelector(".ct_PP_Stories_wrapper");
const PP_full_stories_Main = document.querySelector(".ct_PP_Full_Stories_main");
const PP_full_stories_wrapper = PP_full_stories_Main.querySelector(".ct_PP_full_Stories_wrapper");
const PP_stories_closeBtn = PP_full_stories_Main.querySelector(".ct-slide_close-btn");
const PP_stories_loader = PP_stories_main.querySelector(".ct_pp_stories_loader");

const ct_PP_Stories_data = {
    shopName: ct_videoVibe_Shop,
    productId: ct_Shopify_Page_Id !== undefined ? ct_Shopify_Page_Id : null
};

async function fetch_PP_Stories() {
    try {
        const response = await fetch(`${ct_server_url}/product-page-story/website-product-story`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(ct_PP_Stories_data)
        });

        if (!response.ok) throw new Error("Network response was not ok");

        const responseData = await response.json();
        console.log("reelData:", responseData);
        createPPSmallStorieHtml(responseData.data);
    } catch (error) {
        console.error("Error fetching Product page reels:", error);
    }
}

fetch_PP_Stories();

let PP_story_cartItems = [];
let PP_story_totalQuantity = 0;

function PP_Story_CartItem() {
    fetch("/cart.js")
        .then((response) => {
            if (!response.ok) {
                throw new Error("Network response was not ok");
            }
            return response.json();
        })
        .then((cart) => {
            PP_story_cartItems = cart.items;
            PP_story_totalQuantity = PP_story_cartItems.reduce(
                (sum, item) => sum + item.quantity,
                0
            );
        })
        .catch((error) => console.error("Error fetching cart items:", error));

    setTimeout(() => {
        const allCartElement = document.querySelectorAll(".cart-count");
        allCartElement.forEach((cartElement) => {
            cartElement.setAttribute("data-cart-count", PP_story_totalQuantity);
            cartElement.innerText = PP_story_totalQuantity;
            if (PP_story_totalQuantity > 0) {
                cartElement.style.display = "block";
                cartElement.innerText = PP_story_totalQuantity;
            }
        });
    }, 1000);
}
PP_Story_CartItem();

async function fetchPPStoryPopupData(storyId) {
    try {
        const response = await fetch(`${ct_server_url}/product-page-story/website-click-record`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                shopName: ct_videoVibe_Shop,
                storyId: storyId,
                id: ct_Shopify_Page_Id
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

function createPPSmallStorieHtml(data) {
    const stories = data.stories;
    const customizeDesign = data.customizeSetting;
    const isMobile = window.innerWidth < 768;
    const cardWidth = isMobile ? customizeDesign.storyCards.cardWidthMobile : customizeDesign.storyCards.cardWidthDesktop;

    if (data.displayDevice === "Mobile" && !isMobile) {
      return
    } else if (data.displayDevice === "Desktop" && isMobile) {
      return
    }

    const shortVideoHtml = `
      ${stories
          .map(
              (storie, index) => `
          <div class="swiper-slide ct-story-small-swiper" style="width: 100%; max-width: ${cardWidth + 10}px">
              <a class="ct-stories-card-warpper pp-story-scroll-container" data-index="${index}" data-storyId="${storie.id}" style=" width: 100%; height: ${cardWidth + 10}px">
                  <span class="ct-stories-card ct-stories-imgbox" data-index="${index}" style="border: ${customizeDesign.borderData.size}px ${customizeDesign.borderData.borderStyle} ${customizeDesign.storyCards.highlightColor};">
                      <img src="${storie.coverImage}" alt="Image ${index}" draggable="false" class="ct-stories-img"/>
                  </span>
              </a>
              ${customizeDesign.otherSettings.showStoryTitle ? `<span class="ct-stories-title demo-stories-name">${storie.highlightTitle}</span>` : ""}
          </div>
      `
          )
          .join("")}`;

    PP_stories_warpper.innerHTML = shortVideoHtml;

    const swipertt = new Swiper(".ct_PP_story_Swiper", {
        spaceBetween: customizeDesign.storyCards.gapBetweenStories,
        slidesPerView: "auto"
    });

    document.querySelectorAll(".demo-stories a").forEach((storyEle, index) => {
        storyEle.addEventListener("click", (e) => {
            e.preventDefault();
            openPPStoryPopup(stories[index], index, data._id);
        });
    });
}

async function openPPStoryPopup(clickedReel, slideIndex, storyId) {
    PP_stories_loader.style.display = "flex";
    const storyDetails = await fetchPPStoryPopupData(storyId);
    console.log("storyDetails", storyDetails);
  
    PP_stories_loader.style.display = "none";

    if (!storyDetails) return;

    currency = getCurrencySymbols(storyDetails.currencyCode);
    const fullReels = storyDetails.data;
    const customizeDesign = storyDetails.customizeDesign;
    const quizDesign = storyDetails.customizeDesign.quize;
    PP_full_stories_Main.classList.add("active");
    ct_Page_body.classList.add("ct_videoVibe_body");
    

    const fullVideoHtml = storyDetails.data
        .map((story, index) => {
            return `<div class="swiper-slide ct-videoVibe-slide-wrapper ct-videoVibe-content" data-storyId="${story.id}" data-index="${index}">
                    <div class="swiper ct-VV-inner-swiper">
                        <div class="swiper-wrapper">
                            ${story.selectedReels
                                .map(
                                    (reel, reelIndex) => `
                                <div class="swiper-slide ct-videoVibe-content" ${reel.quizData !== null || reel.productDetails !== null ? "style='display: flex; width: 600px !important'" : ""} data-reelId="${reel.reelId}">
                                    <div class="ct-videoVibe-content-left ${reel.interactionType === "noAction" || reel.interactionType === "buttonLink" ? "ct-center-video" : ""}"
                                      ${reel.quizData !== null || reel.productDetails !== null ? "style='max-width: 50%'" : ""}
                                    >
                                        <video src="${reel.reelLink}" data-videoids="${reel.reelId}" playsinline="true" muted="muted" loop="loop" preload="metadata">
                                            <source src="${reel.reelLink}"></source>
                                        </video>

                                        <div class="muteButton">
                                            <svg class="muteButton-svg" width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg"> <circle cx="150.605" cy="150.465" r="150" fill="black" fill-opacity="0.3"/> <path d="M67.2725 171.299V137.965C67.2725 133.363 71.0035 129.632 75.6058 129.632H98.0826C99.7279 129.632 101.336 129.145 102.705 128.233L137.65 104.936C143.188 101.244 150.606 105.214 150.606 111.87V197.395C150.606 204.05 143.188 208.02 137.65 204.328L102.705 181.031C101.336 180.119 99.7279 179.632 98.0826 179.632H75.6058C71.0035 179.632 67.2725 175.901 67.2725 171.299Z" stroke="white" stroke-width="10"/> <path d="M194.667 171.299L211.338 154.632M211.338 154.632L228 137.966M211.338 154.632L194.667 137.966M211.338 154.632L228 171.299" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/> </svg>
                                        </div>

                                        <div class="inner-next-prev-main">
                                          <div class="prev">prev</div>
                                          <div class="next">next</div>
                                        </div>

                                        ${reel.productDetails !== null ? `
                                              <div class="ct-Vv-Toggle-btn-mobile-wrapper">
                                                  <div class="ct-Vv-Toggle-btn-mobile-img">
                                                    <img src="${reel.productDetails[0].imageUrl?.[0] || "https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg"}" alt="">
                                                      <div class="ct-Vv-Toggle-btn-mobile-content">
                                                          <div class="ct-Vv-Toggle-btn-mobile-title">${reel.productDetails[0].title}</div>
                                                          <div class="ct-Vv-Toggle-btn-mobile-price">${currency}${reel.productDetails[0].price}</div>
                                                      </div>
                                                  </div>
                                                  <div class="ct-Vv-Toggle-btn-mobile-shopNow-btn"> Shop Now </div>
                                              </div>`
                                          : ""}
                                          
                                        ${
                                            reel.interactionType === "buttonLink"
                                                ? `
                                            <div class="ct-btnLink-warpper">
                                                ${reel.buttonLinkData.heading !== "" ? `<div class="ct-btnLink-heading">${reel.buttonLinkData.heading}</div>` : ""}
                                                ${reel.buttonLinkData.subHeading !== "" ? `<div class="ct-btnLink-subHeading">${reel.buttonLinkData.subHeading}</div>` : ""}
                                                ${
                                                    reel.buttonLinkData.buttonLink !== ""
                                                        ? `<a class="ct-btnLink-buttonLink" href=${reel.buttonLinkData.buttonLink} ${reel.buttonLinkData.openInNewTab ? "target=_blank" : ""}>
                                                      ${reel.buttonLinkData.buttonText}
                                                   </a>`
                                                        : ""
                                                }
                                            </div>`
                                                : ""
                                        }
                                    </div>

                                    
                                    ${
                                        reel.interactionType === "tagProduct" &&
                                        reel.productDetails !== null
                                            ? `
                                        <div class="product-detail-wrapper ct-videoVibe-content-right">
                                            <div class="ct-Vv-close-btn">
                                                <svg width="24" class="ct_closee" height="24" viewBox="0 0 24 24" fill="#000">
                                                    <path fill-rule="evenodd" clip-rule="evenodd" d="M12.0002 10.586L4.70718 3.29297L3.29297 4.70718L10.586 12.0002L3.29297 19.2933L4.70718 20.7075L12.0002 13.4145L19.2933 20.7075L20.7075 19.2933L13.4145 12.0002L20.7075 4.70723L19.2933 3.29302L12.0002 10.586Z" fill="#000"></path>
                                                </svg>
                                            </div>
                                            <div class="product-detail">
                                                ${reel.productDetails
                                                    .map((product, index) => {
                                                        return index === 0
                                                            ? `
                                                    ${product?.imageUrl?.length > 0 ? `
                                                        <div class="main-product-content">
                                                            ${product?.imageUrl?.map((item, i) =>
                                                                `<div class="main-product-img-box">
                                                                    <img src="${item}" alt="" style="width: ${product?.imageUrl?.length == 1 && "200px"}; height: ${product?.imageUrl?.length == 1 && "250px"}">
                                                                </div>`
                                                            ).join("")}
                                                        </div>
                                                    ` : ""}
                                                    <div class="slide_product_content">
                                                        <div style="color:${customizeDesign.productTitle.color}; font-size:${customizeDesign.productTitle.fontSize}px; font-weight:${customizeDesign.productTitle.fontWeight};" class="title">${product?.title}</div>
                                                        <div class="price-wrapper">
                                                            <div style="color:${customizeDesign.prices.salePriceColor};" class="sale-price">${currency}${product?.price}</div>
                                                            ${product?.regularPrice != null ? `<div style="color:${customizeDesign.prices.regularPriceColor};" class="regular-price">${currency}${product?.regularPrice}</div>` : ""}
                                                         </div>
                                                    </div>
                                                    
                                                     ${
                                                         product?.options &&
                                                         product.options.length > 0
                                                             ? `<div class="ct_full_varinats">
                                                            ${product.options
                                                                .map(
                                                                    (option, index) =>
                                                                        `<div class="ct_full_varinats-wrapper ${option.name}">
                                                                        <div class="ct_full_varinats-heading">${option.name}:</div>
                                                                         <div class="ct_full_varinats-inner">
                                                                            ${option.values
                                                                                .map(
                                                                                    (
                                                                                        value,
                                                                                        index
                                                                                    ) =>
                                                                                        `<div class="ct_full_variant ${index === 0 ? "selected" : ""}" data-value="${value}">
                                                                                      ${value}
                                                                                  </div>`
                                                                                )
                                                                                .join("")}
                                                                        </div>
                                                                  </div>`
                                                                )
                                                                .join("")}
                                                          </div>`
                                                             : ""
                                                     }
                        
                                                     <div class="ct_full_variant_option_wrapper" style="display: none;">
                                                         <select name="ct_full_variant" id="ct_full_variant">
                                                             ${product.variants
                                                                 .map(
                                                                     (variant, index) =>
                                                                         `<option class="ct_full_variant-option ${index === 0 ? "selected" : ""}" data-variant-id="${variant.variantId}" data-variant-title="${variant.variantTitle}"
                                                                    data-price="${variant.variantPrice}" inventory="${variant.inventoryQuantity}">
                                                                        ${variant.variantTitle}
                                                                  </option>`
                                                                 )
                                                                 .join("")}
                                                          </select>
                                                     </div>
                                                    
                                                    ${
                                                        product.description !== null
                                                            ? `<div class="ct-product-description-wrapper">
                                                            <div class="ct-product-description-heading">Description</div>
                                                            <div class="ct-product-description">${product.description}</div>
                                                       </div>`
                                                            : ""
                                                    }
                                                    <div class="slide_product_btn">
                                                        <button type="submit" class="Video-add-to-cart-button productPageStory" aria-haspopup="dialog" data-videoids="${reel.reelId}" style="color:${customizeDesign.addToCart.textColor}; background-color:${customizeDesign.addToCart.backgroundColor}; border:1px solid ${customizeDesign.addToCart.borderColor};"
                                                          ${product.variants[0]?.inventoryQuantity <= 0 ? "disabled" : ""} data-productid="${product.id}" data-variantids="${product.variants[0]?.variantId || ""}"
                                                        >
                                                              <span class="button-text productPageStory">${product.variants[0]?.inventoryQuantity > 0 ? customizeDesign.addToCart.text : "Sold out"}</span>
                                                              <span class="ct-videoVibe-loader productPageStory" style="display: none;"></span>
                                                        </button>
                                                        <div class="cart-container" onclick="window.location.href = '/cart';">
                                                            <span class="cart-count" data-cart-count="0" style="display:none;">0</span>
                                                            <button type="submit" class="Video-cart-button" aria-haspopup="dialog">
                                                                <svg xmlns="http://www.w3.org/2000/svg" stroke="#000000ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shopping-cart" preserveAspectRatio="xMidYMid meet" height="25px" width="25px" fill="#000000ff" viewBox="0 0 256 256"><path d="M220.61,60.16A6,6,0,0,0,216,58H53L47.83,29.5A14,14,0,0,0,34.05,18H16a6,6,0,0,0,0,12h18a2,2,0,0,1,2,1.64l25.51,140.3a21.93,21.93,0,0,0,6.24,11.77A26,26,0,1,0,105.89,190h52.22A26,26,0,1,0,180,178H83.17a10,10,0,0,1-9.84-8.21L69.73,150H188.1a22,22,0,0,0,21.65-18.06L221.9,65.07A6,6,0,0,0,220.61,60.16ZM98,204a14,14,0,1,1-14-14A14,14,0,0,1,98,204Zm96,0a14,14,0,1,1-14-14A14,14,0,0,1,194,204Zm3.94-74.21A10,10,0,0,1,188.1,138H67.55L55.19,70H208.81Z"></path></svg>  
                                                            </button>
                                                        </div>
                                                    </div>
                                                  `
                                                            : "";
                                                    })
                                                    .join("")}
                                            </div>
                        
                                            <div class="other-product-wrapper">
                                                <div class="other-product-heading">Other Products</div>
                                                <div class="other-product-content">
                                                    ${reel.productDetails
                                                        .map(
                                                            (product, index) => `
                                                        <div class="other-product-img-box ${index === 0 ? "selected" : ""}" data-productId="${product.id}"
                                                            data-index="${index}" data-handle="${product.handle}" data-description="${product.description || ""}"
                                                            data-variant-id="${product.variants[0].variantId}" data-video-id="${reel.reelId}"
                                                            data-inventory-quantity="${product.variants[0].inventoryQuantity}"
                                                        >
                                                            <img src="${product.imageUrl?.[0] || "https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg"}">
                                                        </div>`
                                                        )
                                                        .join("")}
                                                </div>
                                            </div>
                                        </div>`
                                            : ""
                                    }

                                    ${
                                        reel.interactionType === "quiz" && reel.quizData !== null
                                            ? `
                                        <div class="ct-videoVibe-content-right ct-quiz-wrapper">
                                            <div class="ct-quiz-inner">
                                                <div class="ct-quiz-title" style="color:${quizDesign.headingColor}; font-size:${quizDesign.headingFontSize}px; font-weight:${quizDesign.headingFontWeight};">${reel.quizData.title}</div>
                                                <div class="ct-quiz-description" style="color:${quizDesign.color}; font-size:${quizDesign.subHeadingFontSize}px; font-weight:${quizDesign.subheadingFontWeight};">${reel.quizData.description}</div>
                                                <div class="ct-quiz-answer-wrapper">
                                                  ${reel.quizData.answers.map((answer, index) => `
                                                      <a class="ct-quiz-answer-box" href="${ answer.action === "url" ? answer.url : answer.action === "video" ? answer.selectedId[0] : answer.action === "product" ? `https://${ct_videoVibe_Shop}/products/${answer.selectedId[0]}` : "#" }"
                                                          style="border:2px solid;" onmouseover="this.style.borderColor='${quizDesign.answereStyle}'" onmouseout="this.style.borderColor='#fff'" target="_blank"
                                                      >
                                                          <div class="ct-quiz-number">${answer.id}</div>
                                                          <div class="ct-quiz-answer">${answer.value}</div>
                                                      </a>`
                                                    ).join("")}
                                                </div>
                                            </div>
                                        </div>`
                                            : ""
                                    }
                                </div>`
                                )
                                .join("")}
                        </div>
                        <div class="swiper-button-nextsec">next</div>
                        <div class="swiper-button-prevsec">Prev</div>
                    </div>
                </div>`;
        }).join("");

    PP_full_stories_wrapper.innerHTML = fullVideoHtml;
    ct_Page_body.appendChild(PP_full_stories_Main);

    var swiper = new Swiper(".ct_PP_full_Stories_swiper", {
        cssMode: true,
        initialSlide: slideIndex,
        navigation: {
            nextEl: ".vid_custom-next",
            prevEl: ".vid_custom-prev"
        },
        on: {
            resize: function () {
                this.changeDirection(window.innerWidth <= 768 ? "vertical" : "horizontal");
            },
            slideChange: function () {
                const activeSlideIndex = this.activeIndex;
                const activeSlide = this.slides[activeSlideIndex];
                const allVideos = PP_full_stories_wrapper.querySelectorAll("video");
                allVideos.forEach(function(video) {
                    if (!video.paused) {
                        const videoId = video.dataset?.videoids;
                        const duration = Math.floor(video.currentTime);
                        if (videoId) {
                            sendPauseAnalytics(videoId, duration, ct_videoVibe_Shop);
                        }
                        video.pause();
                        video.currentTime = 0;
                    }
                });
                const activeSlideVideo = activeSlide.querySelector(".swiper-slide-active").querySelector("video");
                playActiveVideo(activeSlideVideo, source="productPageStory");
                
            }
        }
    });

    var secSwiper = new Swiper(".ct_PP_full_Stories_swiper .ct-VV-inner-swiper", {
        navigation: {
          nextEl: ".swiper-button-nextsec",
          prevEl: ".swiper-button-prevsec",
        },
        on: {
            resize: function () {
                this.changeDirection(window.innerWidth <= 768 ? "vertical" : "horizontal");
            },
            slideChange: function () {
                const activeSlideIndex = this.activeIndex;
                const activeSlide = this.slides[activeSlideIndex]; 
                const activeSlideParent = activeSlide.parentElement;
                const innerVideos = activeSlideParent.querySelectorAll("video");
                innerVideos.forEach(function(video) {
                    if (!video.paused) {
                        const videoId = video.dataset?.videoids;
                        const duration = Math.floor(video.currentTime);
                        if (videoId) {
                            sendPauseAnalytics(videoId, duration, ct_videoVibe_Shop);
                        }
                        video.pause();
                        video.currentTime = 0;
                    }
                });
                const activeSlideVideo = activeSlide.querySelector("video");
                playActiveVideo(activeSlideVideo, productPageStory="story");
            }
        }
    });

    const innerSlides = PP_full_stories_wrapper.querySelectorAll(".ct-VV-inner-swiper");

    innerSlides.forEach(function(slide, index) {
        const prevButtons = slide.querySelectorAll('.inner-next-prev-main .prev');
        const nextButtons = slide.querySelectorAll('.inner-next-prev-main .next');

        const swiperPrevButtons = slide.querySelector('.swiper-button-prevsec');
        const swiperNextButtons = slide.querySelector('.swiper-button-nextsec');
      
        prevButtons.forEach(function(prevButton) {
          prevButton.addEventListener('click', function() {
                swiperPrevButtons.click();
          });
        });
      
        nextButtons.forEach(function(nextButton) {
          nextButton.addEventListener('click', function() {
              swiperNextButtons.click();
          });
        });
    });

    setTimeout(() => {
      const activeSlideVideo = PP_full_stories_wrapper.querySelector(".swiper-slide-active .swiper-slide-active").querySelector("video");
      playActiveVideo(activeSlideVideo, source="story");
    }, 100);

    const shopNowBtns = PP_full_stories_wrapper.querySelectorAll(".ct-Vv-Toggle-btn-mobile-shopNow-btn");
    shopNowBtns.forEach((btn) => {
        btn.addEventListener("click", function () {
            closeBtn.style.pointerEvents = "none";
            const activeSlide = btn.parentElement.parentElement.parentElement;
            const activeProductWarpper = activeSlide.querySelector(".product-detail-wrapper");
            const activeVideo = activeSlide.querySelector("video");
            activeProductWarpper.classList.add("active");
            activeVideo.pause();
            secSwiper.enabled = false;
        });
    });

    const productCloseBtn = PP_full_stories_wrapper.querySelectorAll(".ct-Vv-close-btn");
    productCloseBtn.forEach((btn) => {
        btn.addEventListener("click", function () {
            closeBtn.style.pointerEvents = "auto";
            const activeSlide = btn.parentElement.parentElement;
            // const activeSlide = playlist_full_wrapper.querySelector(".swiper-slide-active");
            const activeProductWarpper = activeSlide.querySelector(".product-detail-wrapper");
            const activeVideo = activeSlide.querySelector("video");
            activeProductWarpper.classList.remove("active");
            activeVideo.play();
            secSwiper.enabled = true;
        });
    });

    const allCartElement = PP_full_stories_wrapper.querySelectorAll(".cart-count");
    allCartElement.forEach((cartElement) => {
        cartElement.setAttribute("data-cart-count", PP_story_totalQuantity);
        if (PP_story_totalQuantity > 0) {
            cartElement.style.display = "block";
            cartElement.innerText = PP_story_totalQuantity;
        }
    });

    // product change event start
    const allProductImageBoxes = PP_full_stories_wrapper.querySelectorAll(".other-product-img-box");
    allProductImageBoxes.forEach((box) => {
        box.addEventListener("click", function () {
            const productId = box.dataset.productid;
            const videoId = box.getAttribute("data-video-id");
            const previousElement = box.parentElement.parentElement.previousElementSibling;
            updateProductDetails(productId, videoId, previousElement, customizeDesign, source="productPageStory", PP_Story_CartItem);

            allProductImageBoxes.forEach((otherBox) => otherBox.classList.remove("selected"));
            box.classList.add("selected");
        });
    });
    // product change event end

    // video mute unmute event start
    const muteBtn = PP_full_stories_wrapper.querySelectorAll(".muteButton-svg");
    muteBtn.forEach((btn) => {
        btn.addEventListener("click", function () {
            const video = btn.parentElement.previousElementSibling;
            video.muted = !video.muted;
            btn.innerHTML = video.muted
                ? `<svg class="muteButton-svg" width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg"> <circle cx="150.605" cy="150.465" r="150" fill="black" fill-opacity="0.3"/> <path d="M67.2725 171.299V137.965C67.2725 133.363 71.0035 129.632 75.6058 129.632H98.0826C99.7279 129.632 101.336 129.145 102.705 128.233L137.65 104.936C143.188 101.244 150.606 105.214 150.606 111.87V197.395C150.606 204.05 143.188 208.02 137.65 204.328L102.705 181.031C101.336 180.119 99.7279 179.632 98.0826 179.632H75.6058C71.0035 179.632 67.2725 175.901 67.2725 171.299Z" stroke="white" stroke-width="10"/> <path d="M194.667 171.299L211.338 154.632M211.338 154.632L228 137.966M211.338 154.632L194.667 137.966M211.338 154.632L228 171.299" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/> </svg>`
                : `<svg class="muteButton-svg" width="301" height="301" viewBox="0 0 301 301" fill="none" xmlns="http://www.w3.org/2000/svg"> <circle cx="150.74" cy="150.465" r="150" fill="black" fill-opacity="0.3"/> <path d="M67.4072 171.299V137.965C67.4072 133.363 71.1382 129.632 75.7406 129.632H98.2174C99.8626 129.632 101.471 129.145 102.84 128.233L137.785 104.936C143.323 101.244 150.741 105.214 150.741 111.87V197.395C150.741 204.05 143.323 208.02 137.785 204.328L102.84 181.031C101.471 180.119 99.8626 179.632 98.2174 179.632H75.7406C71.1382 179.632 67.4072 175.901 67.4072 171.299Z" stroke="white" stroke-width="10"/> <path d="M188.24 117.132C188.24 117.132 200.74 129.632 200.74 150.465C200.74 171.299 188.24 183.799 188.24 183.799" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/> <path d="M213.24 92.1318C213.24 92.1318 234.074 112.965 234.074 150.465C234.074 187.965 213.24 208.798 213.24 208.798" stroke="white" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/> </svg>`;
        });
    });
    // video mute unmute event end
}

document.addEventListener("click", (event) => {
    if (event.target && event.target.classList.contains("ct_full_variant")) {
        const activeSlide = PP_full_stories_wrapper.querySelector(".ct-videoVibe-slide-wrapper.swiper-slide-active").querySelector(".swiper-slide-active");
        const slider = activeSlide.querySelector(".ct_full_varinats");

        const siblings = event.target.parentElement.querySelectorAll(".ct_full_variant");
        siblings.forEach((sibling) => sibling.classList.remove("selected"));

        event.target.classList.add("selected");
        handleVariantSelection(slider, activeSlide);
    }
});

// Add to cart button event start
const PP_Stories_videoProductMapping = [];

document.addEventListener("click", function (event) {
    if (
        (event.target.classList.contains("Video-add-to-cart-button") && event.target.classList.contains("productPageStory")) ||
        (event.target.classList.contains("button-text") && event.target.classList.contains("productPageStory")) ||
        (event.target.classList.contains("ct-videoVibe-loader") & event.target.classList.contains("productPageStory"))
    ) {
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

        const existingEntry = PP_Stories_videoProductMapping.find(
            (entry) => entry.videoId === videoId
        );

        if (existingEntry) {
            if (!existingEntry.productId.includes(productId)) {
                existingEntry.productId.push(productId); // Add new productId if not already present
            }
        } else {
            // Add a new entry for the videoId
            PP_Stories_videoProductMapping.push({ videoId, productId: [productId] });
        }

        cartCount(videoId, productId, (source = "productPageStory"));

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
                        let videoVibe = cart.attributes?.VV_PPStories || "[]";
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
                                VV_PPStories: JSON.stringify(videoVibeArray)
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
                loader.style.display = "none";
                buttonText.style.display = "inline-block";
                button.disabled = false;

                PP_Story_CartItem();
            })
            .catch((error) => {
                console.error("Error adding to cart:", error);
                loader.style.display = "none";
                buttonText.style.display = "inline-block";
                button.disabled = false;
            });
    }
});
// Add to cart button event end

PP_stories_closeBtn.addEventListener("click", function (event) {
      const allVideos = PP_full_stories_Main.querySelectorAll("video");
      PP_full_stories_Main.classList.remove("active");
      ct_Page_body.classList.remove("ct_videoVibe_body");

      allVideos.forEach(function (video) {
          if (!video.paused) {
              const videoId = video.dataset?.videoids;
              const duration = Math.floor(video.currentTime);
              if (videoId) {
                  sendPauseAnalytics(videoId, duration, ct_videoVibe_Shop);
              }

              video.pause();
              video.currentTime = 0;
          }
      });

      fetch_PP_Stories();
});