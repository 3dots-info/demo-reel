export const MAX_FILE_SIZE_MB = 20 * 1024 * 1024; //20mb
export const REEL_PLAYLIST = "reelplaylist";
export const STORY_PLAYLIST = "stories";
export const PRODUCT_PAGE = "productPage";
export const REEL_POPS = "reelpops";
export const REEL_DETAILS = "reeldetails";
export const FREE_PLAN = "Free Plan";
export const ADVANCE_PLAN = "Advance Plan";
export const FREE_PLAN_MIN_LIMIT = 1;
export const FREE_PLAN_MAX_LIMIT = 10;
export const CAPPED_AMOUNT = 500;
export const MAX_PRODUCT_TAG_LIMIT = 10;
export const VERIFY_APP = "DivyeshNODEBACK85-1811@DD";
export const VALID_EXTENSIONS = ["jpeg", "jpg", "png", "webp", "heic"];
export const NOTE_ATTRIBUTE_NAMES = [
    "VV_Playlist",
    "VV_Stories",
    "VV_PPReels",
    "VV_PPStories",
    "VV_ReelPops"
];
export const PLAN_LIMITS = {
    "Free Plan": 10,
    "Basic Plan": 100,
    "Growth Plan": 300,
    "Advance Plan": 500
};

export const PLAYLIST_CUSTOMIZE_DESIGN = {
    gridView: {
        maxReelsDesktop: 208,
        maxReelsMobile: 2,
        gapBetweenReels: 10
    },
    carouselView: {
        cardWidthDesktop: 220,
        cardWidthMobile: 200,
        gapBetweenReels: 10
    },
    template: {
        templateType: "classic"
    },
    overplay_icon: {
        overplay: "videoVibe",
        iconLink: "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon1.png"
    },
    heading: {
        showHeading: true,
        alignment: "center",
        fontSize: 24,
        fontWeight: 500,
        color: "#000000"
    },
    productTitle: {
        fontSize: 17,
        fontWeight: 500,
        color: "#000000"
    },
    prices: {
        regularPriceColor: "#000000",
        salePriceColor: "#000000",
        priceBadge: false
    },
    addToCart: {
        displayAddToCart: true
    },
    otherSettings: {
        playVideoDesktop: "autoPlay",
        wrapperWidth: "fullWidth",
        wrapperWidthValue: 1000,
        displayReelViews: true,
        removeWatermark: false
    }
};

export const STORY_CUSTOMIZE_DESIGN = {
    storyCards: {
        highlightColor: "#5b5b5b",
        cardWidthDesktop: 120,
        cardWidthMobile: 70,
        gapBetweenStories: 10
    },
    borderData: {
        borderStyle: "solid",
        size: 2,
        gap: 10,
        dash: 10
    },
    otherSettings: {
        showStoryTitle: true,
        moveWatchedStoriesToTheEnd: true,
        device: "desktop",
        removeWatermark: false
    }
};

export const PRODUCT_PAGE_CUSTOMIZE_DESIGN = {
    heading: {
        displayHeading: true,
        text: "tagged_with_reels",
        fontSize: 12,
        fontWeight: 400,
        color: "#000000"
    },
    overplay_icon: {
        overplay: "videoVibe",
        iconLink: "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon1.png"
    },
    otherSettings: {
        isAutoPlay: true,
        isFullVideoVisible: true,
        cardWidthDesktop: 100,
        cardWidthMobile: 100,
        gapBetweenReels: 10,
        PlayVideoDesktop: "autoPlay",
        PlayVideoMobile: "autoPlay",
        displayReelViews: true,
        smartReelsPositioning: true,
        smartReelsOption: "videoView",
        removeWatermark: true
    }
};

export const REEL_POP_CUSTOMIZE_DESIGN = {
    template: {
        templateType: "card"
    },
    integratePops: {
        ReelPops: true
    },
    titles: {
        displayPopHeading: false,
        fontSize: 13,
        fontWeight: 500,
        color: "#000000"
    },

    positions: {
        position: "right"
    },

    spacing: {
        marginBottom: 10,
        marginRight: 14,
        marginLeft: 12
    },
    overplay_icon: {
        overplay: "videoVibe",
        iconLink: "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon1.png"
    },
    otherSettings: {
        popwidthDesktop: 100,
        popwidthMobile: 100,
        displayPop: "onpageLoad",
        initialDelay: 2,
        delayBetween: 2,
        displayTime: 2,
        displayPopsLoop: false,
        scrollDesktop: 3,
        scrollMobile: 3,
        isAutoPlay: true
    }
};

export const REEL_DETAILS_CUSTOMIZE_DESIGN = {
    popupLayout: {
        templateType: "defult"
    },
    productImage: {
        imageRatio: "1:1"
    },

    productTitle: {
        fontSize: 24,
        fontWeight: 400,
        color: "#000000"
    },
    prices: {
        salePriceColor: "#303030",
        regularPriceColor: "#303030",
        priceBadge: false
    },
    multipleTagged: {
        popsPosition: "slider",
        heading: "Heading from Playlist Title"
    },
    customCtaButton: {
        headingFontSize: 14,
        headingFontWeight: 700,
        headingColor: "#000000",
        subHeadingFontSize: 12,
        subheadingFontWeight: 400,
        color: "#000000"
    },
    quize: {
        quizOption: "1234",
        headingFontSize: 20,
        headingFontWeight: 500,
        headingColor: "#D9D9D9",
        subHeadingFontSize: 15,
        subheadingFontWeight: 400,
        color: "#D9D9D9",
        answereStyle: "#e0fd08"
    },

    variates: {
        popsPosition: "pills"
    },
    quantitySelector: {
        quantitySelector: false,
        quantityLabel: false
    },
    addToCart: {
        text: "Add To Cart",
        textColor: "#ffffff",
        backgroundColor: "#000000",
        borderColor: "#000000",
        action: "addItemCart"
    },
    shopNow: {
        text: "Shop Now",
        textColor: "#000000",
        backgroundColor: "#D9D9D9"
    },

    productInfo: {
        productInfo: false,
        text: "More Info",
        openLinkNewTab: false,
        textColor: "#000000",
        borderColor: "#000000",
        backgroundColor: "#ffffff"
    },
    recommendedProduct: {
        muteVideo: false
    },
    otherSettings: {
        cartButton: "gotoMiniCart",
        muteVideo: true,
        keepDescription: false,
        keepReviews: false,
        showNavigators: false,
        waterMark: "videoVibe"
    }
};
