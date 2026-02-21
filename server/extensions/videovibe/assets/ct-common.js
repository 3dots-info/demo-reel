// common variable for all Widgets
const ct_server_url = "https://8d121c46f104.ngrok-free.app/api";
const ct_videoVibe_Shop = Shopify.shop;
const ct_Shopify_Page = __st.p;
const ct_Shopify_Page_Id = __st.rid;
const ct_Page_body = document.body;
const closeBtn = document.querySelector(".ct-slide_close-btn");

// Function to update Product Details start
const updateProductDetails = async (
    productId,
    videoId,
    productDetailDiv,
    customizeDesign,
    source,
    getCartItemFunction,
    currencyCode,
    slides,
    activeIndex
) => {
    productDetailDiv.parentElement.style.pointerEvents = "none";
    const currency = getCurrencySymbols(currencyCode || 'USD');

    const response = await fetch(`${ct_server_url}/products/get-single-products`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            shop: ct_videoVibe_Shop,
            productId: productId
        })
    });
    
    if (!response.ok) throw new Error("Failed to fetch product details");
    
    const responseData = await response.json();
    const product = responseData.product;

    productDetailDiv.innerHTML = `
        ${product?.imageUrl?.length > 0 ? `
            <div class="main-product-content">
                <div class="swiper product-images-swiper">
                    <div class="swiper-wrapper">
                        ${product?.imageUrl?.map((item, i) =>
                            `<div class="swiper-slide main-product-img-box">
                                <img src="${item + "&width=500"}" alt="" style="width: ${product?.imageUrl?.length == 1 && "200px"}; height: ${product?.imageUrl?.length == 1 && "250px"}"}>
                            </div>`
                        ).join("")}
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
        ` : ""}
        <div class="slide_product_content">
            <div style="color:${customizeDesign.productTitle.color}; font-size:${customizeDesign.productTitle.fontSize}px; font-weight:${customizeDesign.productTitle.fontWeight};" class="title">${product?.title}</div>
            <div class="price-wrapper">
                <div style="color:${customizeDesign.prices.salePriceColor};" class="sale-price"></div>
                <div style="color:${customizeDesign.prices.regularPriceColor};" class="regular-price"></div>
                ${customizeDesign?.prices?.priceBadge ? `<div class="discount-price-percentage"></div>` : ""}
             </div>
        </div>

        ${product?.variants?.length > 0 ?
            (product.variants?.length == 1 && product?.variants?.[0]?.variantTitle === "Default Title") ? " " :
            product?.options?.length > 0 ?
                `<div class="ct_full_varinats">
                    ${product?.options?.map((option, index) =>
                        `<div class="ct_full_varinats-wrapper ${option?.name}">
                            <div class="ct_full_varinats-heading">${option?.name}:</div>
                            <div class="ct_full_varinats-inner">
                                ${option?.values?.map((value, index) =>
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
                   ${product?.variants
                       .map(
                           (variant, index) =>
                               `<option class="ct_full_variant-option ${index === 0 ? "selected" : ""}" data-variant-id="${variant.variantId}" data-variant-title="${variant.variantTitle}" data-variant-regular-price="${variant?.regularPrice}"
                          data-price="${variant.variantPrice}" inventory="${variant.inventoryQuantity}">
                              ${variant.variantTitle}
                        </option>`
                       )
                       .join("")}
                </select>
           </div>

            <div class="ct-product-description-wrapper">
                ${product.description !== null ? 
                    `<div class="ct-product-description-heading">Description</div>
                    <div class="ct-product-description">${product.description}</div>`
                  : ""
                }
            </div>

        <div class="slide_product_btn">
            <button type="submit" class="Video-add-to-cart-button ${source}" aria-haspopup="dialog" data-videoids="${videoId}" style="color:${customizeDesign.addToCart.textColor}; background-color:${customizeDesign.addToCart.backgroundColor}; border:1px solid ${customizeDesign.addToCart.borderColor};"
                ${product.variants[0]?.inventoryQuantity <= 0 ? "disabled" : ""} data-variantids="${product.variants[0]?.variantId || ""}" data-productid="${product.id}"
            >
                <span class="button-text ${source}">${product.variants[0]?.inventoryQuantity > 0 ? customizeDesign.addToCart.text : "Sold out"}</span>
                <span class="ct-videoVibe-loader ${source}" style="display: none;"></span> 
            </button>
            <div class="cart-container" onclick="window.location.href = '/cart';">
                <span style="display: none;" class="cart-count" data-cart-count="0"></span>
                <button type="submit" class="Video-cart-button" aria-haspopup="dialog">
                  <svg xmlns="http://www.w3.org/2000/svg" stroke="#000000ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="feather feather-shopping-cart" preserveAspectRatio="xMidYMid meet" height="25px" width="25px" fill="#000000ff" viewBox="0 0 256 256"><path d="M220.61,60.16A6,6,0,0,0,216,58H53L47.83,29.5A14,14,0,0,0,34.05,18H16a6,6,0,0,0,0,12h18a2,2,0,0,1,2,1.64l25.51,140.3a21.93,21.93,0,0,0,6.24,11.77A26,26,0,1,0,105.89,190h52.22A26,26,0,1,0,180,178H83.17a10,10,0,0,1-9.84-8.21L69.73,150H188.1a22,22,0,0,0,21.65-18.06L221.9,65.07A6,6,0,0,0,220.61,60.16ZM98,204a14,14,0,1,1-14-14A14,14,0,0,1,98,204Zm96,0a14,14,0,1,1-14-14A14,14,0,0,1,194,204Zm3.94-74.21A10,10,0,0,1,188.1,138H67.55L55.19,70H208.81Z"></path></svg>
                </button>
            </div>
        </div>
    `;
    productImageSlider(productDetailDiv);

    getCartItemFunction();

    setTimeout(() => {
        const activeSlide = slides[activeIndex];
        const slider = activeSlide.querySelector(".ct_full_varinats");
        handleVariantSelection(slider, activeSlide, currency)
    }, 50);
    productDetailDiv.parentElement.style.pointerEvents = "auto";
};
// Function to update Product Details end

// Function to generate Button/Link HTML for a given reel start
function generateButtonHtml(reel, customizeDesign) {
    if (reel.interactionType === "buttonLink") {
        return `
            <div class="ct-btnLink-warpper">
                ${
                    reel.buttonLinkData.heading !== ""
                        ? `<div class="ct-btnLink-heading" style="color:${customizeDesign.customCtaButton.headingColor}; font-size:${customizeDesign.customCtaButton.headingFontSize}px; line-height: normal" font-weight:${customizeDesign.customCtaButton.headingFontWeight};>
                        ${reel.buttonLinkData.heading}
                     </div>`
                        : ""
                }
                
                ${
                    reel.buttonLinkData.subHeading !== ""
                        ? `<div class="ct-btnLink-subHeading" style="color:${customizeDesign.customCtaButton.color}; font-size:${customizeDesign.customCtaButton.subHeadingFontSize}px; line-height: normal" font-weight:${customizeDesign.customCtaButton.subheadingFontWeight};>
                        ${reel.buttonLinkData.subHeading}
                     </div>`
                        : ""
                }
                
                ${
                    reel.buttonLinkData.buttonLink !== ""
                        ? `<a class="ct-btnLink-buttonLink" href="${reel.buttonLinkData.buttonLink}" ${reel.buttonLinkData.openInNewTab ? "target=_blank" : ""}>
                        ${reel.buttonLinkData.buttonText}
                    </a>`
                        : ""
                }
            </div>
        `;
    }
    return ""; // Return an empty string if no buttonLink
}
// Function to generate Button/Link HTML for a given reel end

// Function to generate Quiz Html start
function generateQuizHtml(reel, customizeDesign) {
    if (reel.interactionType === "quiz" && reel.quizData !== null) {
        return `
            <!-- <div class="ct-videoVibe-content-right ct-quiz-wrapper"> -->
                <div class="ct-quiz-inner">
                    <div class="ct-quiz-title" style="color:${customizeDesign.quize.headingColor}; font-size:${customizeDesign.quize.headingFontSize}px; font-weight:${customizeDesign.quize.headingFontWeight};">${reel.quizData.title}</div>
                    <div class="ct-quiz-description" style="color:${customizeDesign.quize.color}; font-size:${customizeDesign.quize.subHeadingFontSize}px; font-weight:${customizeDesign.quize.subheadingFontWeight};">${reel.quizData.description}</div>
                    <div class="ct-quiz-answer-wrapper">
                      ${reel.quizData.answers
                          .map(
                              (answer, index) => `
                              <a class="ct-quiz-answer-box"
                               href="${
                                   answer.action === "url"
                                       ? answer.url
                                       : answer.action === "video"
                                         ? answer.selectedId[0]
                                         : answer.action === "product"
                                           ? `https://${ct_videoVibe_Shop}/products/${answer.selectedId[0]}`
                                           : "#"
                               }"
                                style="border:2px solid;" onmouseover="this.style.borderColor='${customizeDesign.quize.answereStyle}'" onmouseout="this.style.borderColor='#fff'" target="_blank"
                              >
                                  <div class="ct-quiz-number">${answer.id}</div>
                                  <div class="ct-quiz-answer">${answer.value}</div>
                              </a>`
                          )
                          .join("")}
                    </div>
                </div>
            <!-- </div> -->
        `;
    }
    return "";
}
// Function to generate Quiz Html end

function handleVariantSelection(slider, activeSlide, currency) {
    if (!slider || slider == null) return;
    const selectedVariants = Array.from(slider.querySelectorAll(".ct_full_variant.selected")).map(
        (variant) => variant.dataset.value
    );

    // Build the selected variant title
    const selectedTitle = selectedVariants.join(" / ");

    // Find the matching option in the dropdown for the current slider
    const dropdown = activeSlide.querySelector(".ct_full_variant_option_wrapper");
    if (dropdown == null) {
        return;
    }

    let selectedOption = null;
    const dropdownOptions = dropdown.querySelectorAll(".ct_full_variant-option");
    dropdownOptions.forEach((option) => {
        // Remove the selected class from all options
        option.classList.remove("selected");
        // Check if the option matches the selected title
        if (option.dataset.variantTitle === selectedTitle) {
            option.classList.add("selected");
            option.selected = true;
            selectedOption = option; // Save the selected option
        } else {
            option.selected = false;
        }
    });

    if (selectedOption) {
        const variantId = selectedOption.dataset.variantId;
        const inventory = selectedOption.getAttribute("inventory");
        const addToCartButton = activeSlide.querySelector(".Video-add-to-cart-button");
        const priceElement = activeSlide.querySelector(".sale-price");
        
        const regualrPriceElement = activeSlide.querySelector(".price-wrapper .regular-price");
        const discountElement = activeSlide.querySelector(".price-wrapper .discount-price-percentage");
        const variantPrice = selectedOption.dataset.price;
        const variantRegualrPrice = selectedOption.dataset.variantRegularPrice;

        priceElement.innerText = currency + (variantPrice || '0.00');
        if (variantRegualrPrice) {
            if (Number(variantRegualrPrice) > Number(variantPrice)) {
                regualrPriceElement.innerText = currency + (variantRegualrPrice || '0.00');
            } else {
                regualrPriceElement.innerText = "";
            }
        }  
        if (discountElement) {
            if (variantRegualrPrice && Number(variantRegualrPrice) > Number(variantPrice)) {
                discountElement.innerText = calculatePercentage(variantRegualrPrice, variantPrice);
            } else {
                discountElement.innerText = "";
            }
        }

        if (addToCartButton) {
            addToCartButton.setAttribute("data-variantids", variantId);
            addToCartButton.setAttribute("inventory", inventory);
            // priceElement.innerText = `${currency}${price}`;
        }

        if (parseInt(inventory) < 1) {
            addToCartButton.disabled = true;
            addToCartButton.classList.add("disabled");
            addToCartButton.style.opacity = 0.5;
            const buttonText = addToCartButton.querySelector(".button-text");
            if (buttonText) {
                buttonText.innerText = "Sold out";
            }
        } else {
            addToCartButton.disabled = false;
            addToCartButton.classList.remove("disabled");
            addToCartButton.style.opacity = 1;
            const buttonText = addToCartButton.querySelector(".button-text");
            if (buttonText) {
                buttonText.innerText = "Add To Cart";
            }
        }
    }
}

// Function to send API request with video IDs
function sendImpressionData(reelIds, source) {
    fetch(`${ct_server_url}/analytics/impression?shop=${ct_videoVibe_Shop}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reelIds: reelIds, source: source })
    })
        .then((response) => response.json())
        .then((data) => {
            // console.log("Impression data sent successfully", data);
        })
        .catch((error) => {
            console.error("Error sending impression data", error);
        });
}

function cartCount(id, productId, source) {
    const requestBody = {
        id,
        productId,
        source
    };

    fetch(`${ct_server_url}/analytics/cartcount`, {
        method: "POST", // Use POST instead of GET
        headers: {
            "Content-Type": "application/json" // Set content type
        },
        body: JSON.stringify(requestBody) // Send data in request body
    })
        .then((response) => {
            if (!response.ok) {
                return Promise.reject("Network response was not ok");
            }
            return response.json(); // Parse the JSON data
        })
        .then((data) => {
            console.log("Cart count updated successfully:", data);
        })
        .catch((error) => {
            console.error("Error updating cart count:", error);
        });
}

// Currency converter code start
function getCurrencySymbols(symbol) {
    try {
        let currencySymbol = {
            AED: "د.إ",
            AFN: "Af",
            ALL: "Lek",
            AMD: "",
            ANG: "ƒ",
            AOA: "Kz",
            ARS: "$",
            AUD: "$",
            AWG: "ƒ",
            AZN: "мaн",
            BAM: "KM",
            BBD: "$",
            BDT: "৳",
            BGN: "лв",
            BHD: ".د.ب",
            BIF: "FBu",
            BMD: "$",
            BND: "$",
            BOB: "$b",
            BRL: "R$",
            BSD: "$",
            BTN: "Nu.",
            BWP: "P",
            BYR: "p.",
            BZD: "BZ$",
            CAD: "$",
            CDF: "FC",
            CHF: "CHF",
            CLF: "",
            CLP: "$",
            CNY: "¥",
            COP: "$",
            CRC: "₡",
            CUP: "⃌",
            CVE: "$",
            CZK: "Kč",
            DJF: "Fdj",
            DKK: "kr",
            DOP: "RD$",
            DZD: "دج",
            EGP: "£",
            ETB: "Br",
            EUR: "€",
            FJD: "$",
            FKP: "£",
            GBP: "£",
            GEL: "ლ",
            GHS: "¢",
            GIP: "£",
            GMD: "D",
            GNF: "FG",
            GTQ: "Q",
            GYD: "$",
            HKD: "$",
            HNL: "L",
            HRK: "kn",
            HTG: "G",
            HUF: "Ft",
            IDR: "Rp",
            ILS: "₪",
            INR: "₹",
            IQD: "ع.د",
            IRR: "﷼",
            ISK: "kr",
            JEP: "£",
            JMD: "J$",
            JOD: "JD",
            JPY: "¥",
            KES: "KSh",
            KGS: "лв",
            KHR: "៛",
            KMF: "CF",
            KPW: "₩",
            KRW: "₩",
            KWD: "د.ك",
            KYD: "$",
            KZT: "лв",
            LAK: "₭",
            LBP: "£",
            LKR: "₨",
            LRD: "$",
            LSL: "L",
            LTL: "Lt",
            LVL: "Ls",
            LYD: "ل.د",
            MAD: "د.م.",
            MDL: "L",
            MGA: "Ar",
            MKD: "дeн",
            MMK: "K",
            MNT: "₮",
            MOP: "MOP$",
            MRO: "UM",
            MUR: "₨",
            MVR: ".ރ",
            MWK: "MK",
            MXN: "$",
            MYR: "RM",
            MZN: "MT",
            NAD: "$",
            NGN: "₦",
            NIO: "C$",
            NOK: "kr",
            NPR: "₨",
            NZD: "$",
            OMR: "﷼",
            PAB: "B/.",
            PEN: "S/.",
            PGK: "K",
            PHP: "₱",
            PKR: "₨",
            PLN: "zł",
            PYG: "Gs",
            QAR: "﷼",
            RON: "lei",
            RSD: "Дин.",
            RUB: "py6",
            RWF: "ر.س",
            SAR: "﷼",
            SBD: "$",
            SCR: "₨",
            SDG: "£",
            SEK: "kr",
            SGD: "$",
            SHP: "£",
            SLL: "Le",
            SOS: "S",
            SRD: "$",
            STD: "Db",
            SVC: "$",
            SYP: "£",
            SZL: "L",
            THB: "฿",
            TJS: "TJS",
            TMT: "m",
            TND: "د.ت",
            TOP: "T$",
            TRY: "₤",
            TTD: "$",
            TWD: "NT$",
            TZS: "",
            UAH: "₴",
            UGX: "USh",
            USD: "$",
            UYU: "$U",
            UZS: "лв",
            VEF: "Bs",
            VND: "₫",
            VUV: "VT",
            WST: "WS$",
            XAF: "FCFA",
            XCD: "$",
            XDR: "",
            XOF: "",
            XPF: "F",
            YER: "﷼",
            ZAR: "R",
            ZMK: "ZK",
            ZWL: "Z$"
        };
        let currencyResponse = "amount";
        if (currencySymbol[symbol] != undefined) {
            currencyResponse = currencySymbol[symbol];
        }
        return currencyResponse;
    } catch (err) {
        throw new Error("Unknown currency format");
    }
}
// Currency converter code end

async function playActiveVideo(video, source) {
    if (video) {
        video.play();
        const videoId = video.dataset?.videoids;
        const postData = { reelId: videoId, source: source };

        try {
            const response = await fetch(`${ct_server_url}/analytics/reel-views`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(postData)
            });
            if (!response.ok) throw new Error("Failed to fetch view details");
    
            const data = await response.json();
            return {
                status: "success",
                reelViews: data?.reelViews,
                id: videoId
            };
        } catch(error) {
            console.error("Error fetching video ID data:", error);
             return {
                status: "fail",
                reelViews: 0,
                id: videoId
            };
        }
    }
}

function sendPauseAnalytics(videoId, duration, shopName) {
    if (duration === 0) duration = 1;

    fetch(`${ct_server_url}/analytics/video-time`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ videoId, duration, shopName })
    })
        .then((res) => (res.ok ? res.json() : Promise.reject("Network response was not ok")))
        .then((data) => {
            // console.log("video-time sent successfully:", data)
        })
        .catch((err) => console.error("Error sending video-time:", err));
}

function formatNumber(num) {
    if (num >= 1000000) {  
        return (num / 1000000).toFixed(1).replace(/\.0$/, "") + "M";
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1).replace(/\.0$/, "") + "K";
    }
    return num.toString();
}

function calculatePercentage(regularPrice, price) {
    const newRegularPrice = Number(regularPrice);
    const newPrice = Number(price);
    if (newRegularPrice > newPrice) {  
        return Math.round(((newRegularPrice - newPrice) / newRegularPrice) * 100) + "% off";
    }
}

function productImageSlider(newProductSection) {
    const productSwipers = newProductSection.querySelectorAll('.product-images-swiper');
    productSwipers.forEach(swiperEl => {
        const slides = swiperEl.querySelectorAll('.swiper-slide');
        const nextBtn = swiperEl.querySelector('.swiper-button-next');
        const prevBtn = swiperEl.querySelector('.swiper-button-prev');
        const customPagination  = swiperEl.parentElement.querySelector('.custom-pagination-bars');

        if (slides.length > 1 && customPagination) {
            customPagination.innerHTML = "";
            const slidesPerView = 2;

            const swiperInstance  = new Swiper(swiperEl, {
                loop: false,
                slidesPerView: slidesPerView,
                slidesPerGroup: 1, // 👈 move one slide
                spaceBetween: 5,
                navigation: {
                    nextEl: nextBtn,
                    prevEl: prevBtn,
                },
                breakpoints: {
                    0: {
                        slidesPerView: 1,   // 👈 mobile
                    },
                    768: {
                        slidesPerView: 2,   // 👈 tablet/desktop
                    }
                },
                on: {
                    init: function () {
                        // calculate bars dynamically based on current slidesPerView
                        const perView = this.params.slidesPerView;
                        const totalBars = this.slides.length - perView + 1;

                        for (let i = 0; i < totalBars; i++) {
                            const bar = document.createElement("div");
                            bar.classList.add("custom-bar");
                            if (i === 0) bar.classList.add("active");

                            // 👇 make bars clickable
                            bar.addEventListener("click", () => {
                            this.slideTo(i);
                            });

                            customPagination.appendChild(bar);
                        }
                    },
                    slideChange: function () {
                        const perView = this.params.slidesPerView;
                        const totalBars = this.slides.length - perView + 1;
                        let pageIndex = this.realIndex;

                        if (pageIndex >= totalBars) {
                            pageIndex = totalBars - 1;
                        }

                        const bars = customPagination.querySelectorAll(".custom-bar");
                        bars.forEach((bar, idx) => {
                            bar.classList.toggle("active", idx === pageIndex);
                        });
                    },
                    resize: function () {
                        // 👇 rebuild pagination when screen resizes
                        customPagination.innerHTML = "";
                        const perView = this.params.slidesPerView;
                        const totalBars = this.slides.length - perView + 1;
                        for (let i = 0; i < totalBars; i++) {
                                const bar = document.createElement("div");
                                bar.classList.add("custom-bar");
                                if (i === Math.floor(this.realIndex / perView)) {
                                bar.classList.add("active");
                            }
                            bar.addEventListener("click", () => {
                                this.slideTo(i);
                            });
                            customPagination.appendChild(bar);
                        }
                    }
                }
            });
        } else {
            if (nextBtn) nextBtn.style.display = 'none';
            if (prevBtn) prevBtn.style.display = 'none';
            if (customPagination) customPagination.style.display = 'none';
        }
    });
}

// Touch device detection function
function isTouchDevice() {
    try {
        return (('ontouchstart' in window) ||g
            (navigator.maxTouchPoints > 0) ||
            (navigator.msMaxTouchPoints > 0) ||
            window.DocumentTouch && document instanceof DocumentTouch);
    } catch (e) {
        return false;
    }
}

// Enhanced touch detection with media queries
function isTrueTouchDevice() {
    if (isTouchDevice()) {
        return true;
    }
    
    // Check for coarse pointer (touch screens)
    if (window.matchMedia('(pointer: coarse)').matches) {
        return true;
    }
    
    // Check for hover capability
    if (window.matchMedia('(hover: none)').matches) {
        return true;
    }
    
    return false;
}

function calculateAndApplyCentering(swiperElement, reelData, customizeDesign) {
    const isMobile = window.innerWidth < 768;
    const cardWidth = isMobile ? customizeDesign.carouselView.cardWidthMobile : customizeDesign.carouselView.cardWidthDesktop;
    const gap = customizeDesign.carouselView.gapBetweenReels || 16;
    
    const containerWidth = swiperElement.offsetWidth;
    const totalSlidesWidth = (reelData.length * cardWidth) + ((reelData.length - 1) * gap);
    
    // Center if total slides width is less than container width
    const shouldCenter = totalSlidesWidth <= containerWidth;
    
    if (shouldCenter) {
        swiperElement.classList.add('swiper-centered');
    } else {
        swiperElement.classList.remove('swiper-centered');
    }
    
    return shouldCenter;
}

function loadCreatorSection(creatorSection, buttonLinkData, creatorData, productData, quizData) {
    const isMobile = window.innerWidth < 768;
    let creatorPosition = "10px";
    
    if (buttonLinkData) {
        const { buttonText, subHeading, heading } = buttonLinkData;
        const availableFields = [buttonText, subHeading, heading].filter(Boolean).length;
        
        if (availableFields === 3) {
            creatorPosition = "110px";
        } else if (availableFields === 2) {
            creatorPosition = "90px";
        } else if (availableFields === 1) {
            creatorPosition = "60px";
        } else {
            creatorPosition = "10px";
        }
    }

    if (isMobile) {
        if (productData) {
            creatorPosition = "110px";
        } else if (quizData) {
            const answerLength = quizData?.answers?.length;
            if (answerLength === 4) {
                creatorPosition = "310px";
            } else if (answerLength === 3) {
                creatorPosition = "265px";
            } else if (answerLength === 2) {
                creatorPosition = "215px";
            } else if (answerLength === 1) {
                creatorPosition = "60px";
            } else {
                creatorPosition = "10px";
            }
        }
    }

    const newCreatorSection = document.createElement('div');
    newCreatorSection.className = 'creator-section';
    newCreatorSection.style.bottom = creatorPosition;
    newCreatorSection.innerHTML = creatorData?.creatorStatus === "true" ?
        `<div class="creator_image">
                <img src="${creatorData?.creatorThumbnailUrl}" alt="Videovibe Logo" />
            </div>
            <a class="video_credit_link" href="${creatorData?.creatorProfileLink}" target="blank">${creatorData?.creatorName}</a>
        ` : "";
    creatorSection.parentNode?.replaceChild(newCreatorSection, creatorSection);
}