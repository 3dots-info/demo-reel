const storyWrapper = document.getElementById("ct-story-warpper");
const storySwiperWrapper = storyWrapper.querySelector(".ct_story_swiper_wrapper");
const story_full_main = storyWrapper.nextElementSibling;
const story_full_Wrapper = story_full_main.querySelector("#ct-story-full-wrapper");
const story_loader = storyWrapper.querySelector(".ct_story_loader");
const story_closeBtn = story_full_main.querySelector(".ct-slide_close-btn");

let currentPage = "";
if (__st.p === "page") {
    currentPage = window.pageData.title;
} else {
    currentPage = __st.p + " Page"
}

const ct_VV_Story_data = {
    shopName: ct_videoVibe_Shop,
    page: currentPage,
    id: "",
};

async function fetch_Story() {
    try {
        const response = await fetch(`${ct_server_url}/story-playlist/website-story`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(ct_VV_Story_data),
        });

        if (!response.ok) throw new Error("Network response was not ok");

        const responseData = await response.json();
        console.log("Response Data:", responseData);

        const _id = responseData.data._id;
        createStoryHtml(responseData.data, _id);
    } catch (error) {
        console.error("Error fetching Stories:", error);
    }
}

fetch_Story();

let story_cartItems = [];
let stoey_totalQuantity = 0;

function story_CartItem() {
    fetch("/cart.js")
    .then((response) => {
        if (!response.ok) {
            throw new Error("Network response was not ok");
        }
        return response.json();
    })
    .then((cart) => {
        story_cartItems = cart.items;
        stoey_totalQuantity = story_cartItems.reduce((sum, item) => sum + item.quantity, 0);
    })
    .catch((error) => console.error("Error fetching cart items:", error));

    setTimeout(() => {
        const allCartElement = document.querySelectorAll(".cart-count");
        allCartElement.forEach((cartElement) => {
            cartElement.setAttribute("data-cart-count", stoey_totalQuantity);
            cartElement.innerText = stoey_totalQuantity;
            if (stoey_totalQuantity > 0) {
                cartElement.style.display = "block";
                cartElement.innerText = stoey_totalQuantity;
            }
        });
    }, 1000);
}
story_CartItem();

async function fetchStoryPopupData(storyId, _id) {
  try {
      const response = await fetch(`${ct_server_url}/story-playlist/website-story/click-record`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
              shopName: ct_VV_Story_data.shopName,
              id: storyId,
              storyId: _id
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

function createStoryHtml(data, _id) {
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
      ${stories.map((storie, index) => `
          <div class="swiper-slide ct-story-small-swiper" style="width: 100%; max-width: ${cardWidth + 10}px">
              <a class="ct-stories-card-warpper" data-index="${index}" data-storyId="${storie.id}" style=" width: 100%; height: ${cardWidth + 10}px">
                  <span class="ct-stories-card ct-stories-imgbox" data-index="${index}" style="border: ${customizeDesign.borderData.size}px ${customizeDesign.borderData.borderStyle} ${customizeDesign.storyCards.highlightColor};">
                      <img src="${storie.coverImage}" alt="Image ${index}" draggable="false" class="ct-stories-img"/>
                  </span>
              </a>
              ${customizeDesign.otherSettings.showStoryTitle ? `<span class="ct-stories-title demo-stories-name">${storie.highlightTitle}</span>` : ""}
          </div>
      `).join("")}`;

    storySwiperWrapper.innerHTML = shortVideoHtml;

    const swipertt = new Swiper(".ct_story_Swiper", {
        spaceBetween: customizeDesign.storyCards.gapBetweenStories,
        slidesPerView: "auto"
    });

    storyWrapper.querySelectorAll('.ct-stories-card-warpper').forEach((userEl, index) => {
        userEl.addEventListener('click', (e) => {
          e.preventDefault();
          openStoryPopup(stories[index], _id, index);
        });
    });
}

async function openStoryPopup(clickedStory, _id, slideIndex) {
    story_loader.style.display = "flex";
    const storyDetails = await fetchStoryPopupData(clickedStory.id, _id);
    console.log("storyDetails", storyDetails)
    story_loader.style.display = "none";
    if (!storyDetails) return;
    const allStories = storyDetails.data;
    const customizeDesign = storyDetails.customizeDesign;
    currency = getCurrencySymbols("INR");
    const quizDesign = storyDetails.customizeDesign.quize;
    story_full_main.classList.add("active");
    ct_Page_body.classList.add("ct_videoVibe_body");
  
    const fullVideoHtml = allStories.map((story, index) => {
         return `<div class="swiper-slide ct-videoVibe-slide-wrapper ct-videoVibe-content" data-storyId="${story.id}" data-index="${index}">
                    <div class="swiper ct-VV-inner-swiper">
                        <div class="swiper-wrapper">
                            ${story.selectedReels.map((reel, reelIndex) => `
                                <div class="swiper-slide ct-videoVibe-content" data-slide-index="${index}-${reelIndex}" ${reel.quizData !== null || reel.productDetails !== null ? "style='display: flex; width: 600px !important'" : ''} data-reelId="${reel.reelId}">
                                    <div class="ct-videoVibe-content-left ${reel.interactionType === "noAction" || reel.interactionType === "buttonLink"? "ct-center-video" : ''}"
                                      ${reel.quizData !== null || reel.productDetails !== null ? "style='max-width: 50%'" : ''}
                                    >
                                        <video src="${reel.reelLink}" data-videoids="${reel.reelId}" data-mainIndex="${index}" data-video-index="${index}-${reelIndex}" playsinline="true" muted="muted" loop="loop" preload="metadata">
                                            <source src="${reel.reelLink}">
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
                                                      <img src="${reel.productDetails[0].imageUrl[0] || "https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg"}" alt="">                            
                                                      <div class="ct-Vv-Toggle-btn-mobile-content">
                                                          <div class="ct-Vv-Toggle-btn-mobile-title">${reel.productDetails[0].title}</div>
                                                          <div class="ct-Vv-Toggle-btn-mobile-price">${currency}${reel.productDetails[0].price}</div>
                                                      </div>
                                                  </div>
                                                  <div class="ct-Vv-Toggle-btn-mobile-shopNow-btn"> Shop Now </div>
                                              </div>`
                                          : ""}

                                        ${reel.interactionType === "buttonLink" ? `
                                            <div class="ct-btnLink-warpper">
                                                ${reel.buttonLinkData.heading !== "" ? `<div class="ct-btnLink-heading">${reel.buttonLinkData.heading}</div>` : ""}
                                                ${reel.buttonLinkData.subHeading !== "" ? `<div class="ct-btnLink-subHeading">${reel.buttonLinkData.subHeading}</div>` : ""}
                                                ${reel.buttonLinkData.buttonLink !== "" ? 
                                                  `<a class="ct-btnLink-buttonLink" href=${reel.buttonLinkData.buttonLink} ${reel.buttonLinkData.openInNewTab ? "target=_blank" : ""}>
                                                      ${reel.buttonLinkData.buttonText}
                                                   </a>` 
                                                  : ""}
                                            </div>`
                                          : ""}
                                    </div>

                                    
                                    ${reel.interactionType === "tagProduct" && reel.productDetails !== null ? `
                                        <div class="product-detail-wrapper ct-videoVibe-content-right">
                                             <div class="ct-Vv-close-btn">
                                                <svg width="24" class="ct_closee" height="24" viewBox="0 0 24 24" fill="#000">
                                                    <path fill-rule="evenodd" clip-rule="evenodd" d="M12.0002 10.586L4.70718 3.29297L3.29297 4.70718L10.586 12.0002L3.29297 19.2933L4.70718 20.7075L12.0002 13.4145L19.2933 20.7075L20.7075 19.2933L13.4145 12.0002L20.7075 4.70723L19.2933 3.29302L12.0002 10.586Z" fill="#000"></path>
                                                </svg>
                                            </div>
                                            <div class="product-detail">
                                                ${reel.productDetails.map((product, index) => { return index === 0 ? `
                                                    ${product?.imageUrl?.length > 0 ? `
                                                        <div class="main-product-content">
                                                            ${product?.imageUrl?.map((item, i) =>
                                                                `<div class="main-product-img-box">
                                                                <img src="${item}" alt="" style="width: ${product?.imageUrl?.length == 1 && "200px"}; height: ${product?.imageUrl?.length == 1 && "250px"}"}>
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
                                                    
                                                     ${product?.options && product.options.length > 0 ? 
                                                       `<div class="ct_full_varinats">
                                                            ${product.options.map((option, index) =>
                                                                    `<div class="ct_full_varinats-wrapper ${option.name}">
                                                                        <div class="ct_full_varinats-heading">${option.name}:</div>
                                                                         <div class="ct_full_varinats-inner">
                                                                            ${option.values.map((value, index) =>
                                                                                `<div class="ct_full_variant ${index === 0 ? "selected" : ""}" data-value="${value}">
                                                                                      ${value}
                                                                                  </div>`
                                                                             ).join("")}
                                                                        </div>
                                                                  </div>`
                                                            ).join("")}
                                                          </div>`
                                                        : ""
                                                    }
                        
                                                     <div class="ct_full_variant_option_wrapper" style="display: none;">
                                                         <select name="ct_full_variant" id="ct_full_variant">
                                                             ${product.variants.map((variant, index) =>
                                                                `<option class="ct_full_variant-option ${index === 0 ? "selected" : ""}" data-variant-id="${variant.variantId}" data-variant-title="${variant.variantTitle}"
                                                                    data-price="${variant.variantPrice}" inventory="${variant.inventoryQuantity}">
                                                                        ${variant.variantTitle}
                                                                  </option>`
                                                               ).join("")}
                                                          </select>
                                                     </div>
                                                    
                                                    ${product.description !== null ? 
                                                      `<div class="ct-product-description-wrapper">
                                                            <div class="ct-product-description-heading">Description</div>
                                                            <div class="ct-product-description">${product.description}</div>
                                                       </div>`
                                                        : ""
                                                    }
                                                    <div class="slide_product_btn">
                                                        <button type="submit" class="Video-add-to-cart-button story" aria-haspopup="dialog" data-videoids="${reel.reelId}" style="color:${customizeDesign.addToCart.textColor}; background-color:${customizeDesign.addToCart.backgroundColor}; border:1px solid ${customizeDesign.addToCart.borderColor};"
                                                          ${product.variants[0]?.inventoryQuantity <= 0 ? "disabled" : ""} data-productid="${product.id}" data-variantids="${product.variants[0]?.variantId || ""}"
                                                        >
                                                              <span class="button-text story">${product.variants[0]?.inventoryQuantity > 0 ? customizeDesign.addToCart.text : "Sold out"}</span>
                                                              <span class="ct-videoVibe-loader story" style="display: none;"></span>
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
                                                 }).join("")}
                                            </div>
                        
                                            <div class="other-product-wrapper">
                                                <div class="other-product-heading">Other Products</div>
                                                <div class="other-product-content">
                                                    ${reel.productDetails.map((product, index) => `
                                                        <div class="other-product-img-box ${index === 0 ? "selected" : ""}" data-productId="${product.id}"
                                                            data-index="${index}" data-handle="${product.handle}" data-description="${product.description || ""}"
                                                            data-variant-id="${product.variants[0].variantId}" data-video-id="${reel.reelId}"
                                                            data-inventory-quantity="${product.variants[0].inventoryQuantity}"
                                                        >
                                                            <img src="${product.imageUrl?.[0] || "https://customize-video.s3.ap-south-1.amazonaws.com/image.jpg"}" alt="${product.title}">
                                                        </div>`
                                                    ).join("")}
                                                </div>
                                            </div>
                                        </div>`
                                      : ""}

                                      
                                    ${reel.interactionType === "quiz" && reel.quizData !== null ? `
                                        <div class="ct-videoVibe-content-right ct-quiz-wrapper">
                                            <div class="ct-quiz-inner">
                                                <div class="ct-quiz-title" style="color:${quizDesign.headingColor}; font-size:${quizDesign.headingFontSize}px; font-weight:${quizDesign.headingFontWeight};">${reel.quizData.title}</div>
                                                <div class="ct-quiz-description" style="color:${quizDesign.color}; font-size:${quizDesign.subHeadingFontSize}px; font-weight:${quizDesign.subheadingFontWeight};">${reel.quizData.description}</div>
                                                <div class="ct-quiz-answer-wrapper">
                                                  ${reel.quizData.answers.map((answer, index) => `
                                                      <div class="ct-quiz-answer-box" onmouseover="this.style.color='${quizDesign.answereStyle}'" onmouseout="this.style.color='#fff'">
                                                          <div class="ct-quiz-number">${answer.id}</div>
                                                          <div class="ct-quiz-answer">${answer.value}</div>
                                                      </div>`
                                                    ).join("")}
                                                </div>
                                            </div>
                                        </div>`
                                      : ""}

                                </div>`
                            ).join('')}
                        </div>
                        <div class="swiper-button-nextsec">next</div>
                        <div class="swiper-button-prevsec">Prev</div>
                    </div>
                </div>`
        }).join('');

    story_full_Wrapper.innerHTML = fullVideoHtml;

    var swiper = new Swiper(".ct_story_full_swiper", {
        
        initialSlide: slideIndex,
        navigation: {
            nextEl: ".vid_custom-next",
            prevEl: ".vid_custom-prev"
        },
      cssMode: false,
      breakpoints: {
        768: {
            cssMode: true,
        }
      },
        on: {
            slideChange: function () {
                const activeSlideIndex = this.activeIndex;
                const activeSlide = this.slides[activeSlideIndex];
                const allVideos = story_full_Wrapper.querySelectorAll("video");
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
                setTimeout(() => {
                  const activeSlideVideo = activeSlide.querySelector(".ct-VV-inner-swiper").querySelector(".swiper-slide-active").querySelector("video");
                  playActiveVideo(activeSlideVideo, source="story");   
                }, 100);
            } 
        }
    });

    var secSwiper = new Swiper(".ct_story_full_swiper .ct-VV-inner-swiper", {
        navigation: {
          nextEl: ".swiper-button-nextsec",
          prevEl: ".swiper-button-prevsec",
        },
      cssMode: true,
      breakpoints: {
        768: {
            cssMode: true,
        }
      },
       
        on: {
            // resize: function () {
            //     this.changeDirection(window.innerWidth <= 768 ? "vertical" : "horizontal");
            // },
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
                playActiveVideo(activeSlideVideo, source="story");
            }
        }
    });

    const innerSlides = story_full_Wrapper.querySelectorAll(".ct-VV-inner-swiper");
  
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
      const activeSlideVideo = story_full_Wrapper.querySelector(".swiper-slide-active .swiper-slide-active").querySelector("video");
      playActiveVideo(activeSlideVideo, source="story");
    }, 100);

    const allCartElement = story_full_Wrapper.querySelectorAll(".cart-count");
    allCartElement.forEach((cartElement) => {
        cartElement.setAttribute("data-cart-count", stoey_totalQuantity);
        if (stoey_totalQuantity > 0) {
            cartElement.style.display = "block";
            cartElement.innerText = stoey_totalQuantity;
        }
    });

    const shopNowBtns = story_full_main.querySelectorAll(".ct-Vv-Toggle-btn-mobile-shopNow-btn");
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

    const productCloseBtn = story_full_main.querySelectorAll(".ct-Vv-close-btn");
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
  
    // product change event start
    const allProductImageBoxes = story_full_Wrapper.querySelectorAll(".other-product-img-box");
    allProductImageBoxes.forEach((box) => {
        box.addEventListener("click", function () {
            const productId = box.dataset.productid;
            const videoId = box.getAttribute("data-video-id");
            const previousElement = box.parentElement.parentElement.previousElementSibling;
            updateProductDetails(productId, videoId, previousElement, customizeDesign, source="story", story_CartItem);
   
            allProductImageBoxes.forEach((otherBox) => otherBox.classList.remove("selected"));
            box.classList.add("selected");
        });
    });
    // product change event end

    // video mute unmute event start
    const muteBtn = story_full_Wrapper.querySelectorAll(".muteButton-svg");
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
        const activeSlide = story_full_Wrapper.querySelector(".ct-videoVibe-slide-wrapper.swiper-slide-active").querySelector(".swiper-slide-active");
        const slider = activeSlide.querySelector(".ct_full_varinats");

        const siblings = event.target.parentElement.querySelectorAll(".ct_full_variant");
        siblings.forEach((sibling) => sibling.classList.remove("selected"));

        event.target.classList.add("selected");
        handleVariantSelection(slider, activeSlide);
    }
});

// Add to cart button event start
const story_videoProductMapping = [];

document.addEventListener("click", function (event) {
    if (
        (event.target.classList.contains("Video-add-to-cart-button") && event.target.classList.contains("story")) ||
        (event.target.classList.contains("button-text") && event.target.classList.contains("story")) ||
        (event.target.classList.contains("ct-videoVibe-loader") && event.target.classList.contains("story"))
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

        const existingEntry = story_videoProductMapping.find((entry) => entry.videoId === videoId);

        if (existingEntry) {
            if (!existingEntry.productId.includes(productId)) {
                existingEntry.productId.push(productId); // Add new productId if not already present
            }
        } else {
            // Add a new entry for the videoId
            story_videoProductMapping.push({ videoId, productId: [productId] });
        }

        cartCount(videoId, productId, source="story");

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
                        let videoVibe = cart.attributes?.VV_Stories || "[]";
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
                                VV_Stories: JSON.stringify(videoVibeArray)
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

                story_CartItem();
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

story_closeBtn.addEventListener("click", function (event) {
      const allVideos = story_full_main.querySelectorAll("video");
      story_full_main.classList.remove("active");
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

      fetch_Story();
});