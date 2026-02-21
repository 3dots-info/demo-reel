// React Imports
import React, { useState, useEffect, useMemo, useRef } from "react"

// Shopify Icon
import {
    ViewIcon,
    LayoutColumns3Icon,
    AppsIcon,
    ThemeIcon,
    ReceiptDollarIcon,
    SettingsIcon,
    ButtonPressIcon,
    TextTitleIcon,
    TextFontIcon,
    AdjustIcon,
    DataTableIcon,
    CalculatorIcon,
    IconsFilledIcon,
} from "@shopify/polaris-icons"
import {
    Icon,
    Text,
    ButtonGroup,
    Button,
    RadioButton,
    Card,
    Checkbox,
    Grid,
    Banner,
    RangeSlider,
    Thumbnail,
    Divider,
    Tooltip,
} from "@shopify/polaris"

// Third Party Imports
import { useNavigate } from "react-router-dom"
import { Swiper, SwiperSlide } from "swiper/react"
import "swiper/css"

// Image
import customeReelsplayListTempClassic from "../../assets/customizeDesignIcon/custom-reelplaylist-temp-Classic.svg"
import customeReelsplayListTempOverlay from "../../assets/customizeDesignIcon/custom-reelplaylis-temp-overlay.svg"
import customeReelsplayListTempOnlyTitle from "../../assets/customizeDesignIcon/custom-reelplaylist-temp-onlytitle.svg"
import Uparrow from "../../assets/accordionSvg/Uparrow.svg"
import Downarrow from "../../assets/accordionSvg/Downarrow.svg"
import Image from "../../assets/Image1.jpg"
import logoVideoVibe from "../../assets/accordionSvg/logoVideoVibe.svg"

// Custom Component
import { useShop } from "../../services/ShopContext"
import { handleErrorResponse3, useToastHandler } from "../../services/ApiMesaageHandling"
import { usePlan } from "../../services/PlanContext"

const CustomizeDesign = ({ device }) => {
    // Hooks
    const navigate = useNavigate()
    const shopName = useShop()
    const showToast = useToastHandler()
    const backendBaseUrl = process.env.REACT_APP_API_URL
    const { selectedPlans } = usePlan()

    // State
    const [selectedView, setSelectedView] = useState("carousel")
    const [carouselView, setCarouselView] = useState({
        cardWidthDesktop: "",
        cardWidthMobile: "",
        gapBetweenReels: "",
    })
    const [gridView, setGridView] = useState({
        maxReelsDesktop: "",
        maxReelsMobile: "2",
        gapBetweenReels: "",
    })
    const [template, setTemplate] = useState({ templateType: "classic" })
    const [heading, setHeading] = useState({
        showHeading: false,
        alignment: "",
        fontSize: "",
        fontWeight: "",
        color: "",
    })
    const [productTitle, setProductTitle] = useState({
        fontSize: "",
        fontWeight: "",
        color: "",
    })
    const [prices, setPrices] = useState({
        regularPriceColor: "",
        salePriceColor: "",
        priceBadge: false
    })
    const [addToCart, setAddToCart] = useState({ displayAddToCart: false })
    const [overplayIcon, setOverplayIcon] = useState({
        overplay: "videoVibe",
        iconLink: "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon1.png",
    })

    const [otherSettings, setOtherSettings] = useState({
        playVideoDesktop: "autoPlay",
        wrapperWidth: "",
        wrapperWidthValue: "",
        displayReelViews: "",
        removeWatermark: "",
    })
    const [loading, setLoading] = useState("")

    const getCustomizeData = async () => {
        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure-list?shop=${shopName}&path=reelPlaylist`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData))
            }

            const data = await response.json()
            setCarouselView(data.data.carouselView)
            setGridView(data.data.gridView)
            setTemplate(data.data.template)
            setHeading(data.data.heading)
            setProductTitle(data.data.productTitle)
            setPrices(data.data.prices)
            setAddToCart(data.data.addToCart)
            setOverplayIcon(data.data.overplay_icon)
            setOtherSettings(data.data.otherSettings)
        } catch (error) {
            console.error("Error fetching data:", error)
            showToast(error, true)
        }
    }

    useEffect(() => {
        getCustomizeData()
    }, [])

    const handleCarouselView = (e, key) => {
        setCarouselView({ ...carouselView, [key]: e })
    }

    const handleGridView = (e, key) => {
        setGridView({ ...gridView, [key]: e })
    }

    const handleTemplate = (e, key) => {
        setTemplate({ ...template, [e]: key })
    }

    const handleHeading = (value, key) => {
        setHeading({ ...heading, [key]: value })
    }

    const handleProductTitle = (value, key) => {
        setProductTitle({ ...productTitle, [key]: value })
    }

    const handlePrice = (value, key) => {
        setPrices({ ...prices, [key]: value })
    }

    const handleAddToCart = (value, key) => {
        setAddToCart({ ...addToCart, [key]: value })
    }

    const handleOtherSettings = (value, key) => {
        setOtherSettings({ ...otherSettings, [key]: value })
    }

    const handleOverplayIcon = (overplayKey, overplayValue, iconKey, iconValue) => {
        setOverplayIcon(prevState => ({
            ...prevState,
            [overplayKey]: overplayValue,
            [iconKey]: iconValue,
        }))
    }

    const saveCustomizedDesign = async () => {
        setLoading("save")
        const formData = {
            configureData: {
                carouselView,
                gridView,
                template,
                heading,
                productTitle,
                prices,
                addToCart,
                overplay_icon: overplayIcon,
                otherSettings,
            },
        }

        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure?shop=${shopName}&path=reelPlaylist`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(formData),
                }
            )

            if (response.ok && response.status === 201) {
                const responseData = await response.json()
                showToast(responseData.message)
            } else {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData))
            }
        } catch (error) {
            console.error("Error save customize data:", error)
            showToast(error, true)
        } finally {
            getCustomizeData()
            setLoading("")
        }
    }

    const [activeIndex, setActiveIndex] = useState(null)

    const handleToggle = index => {
        setActiveIndex(activeIndex === index ? null : index)
    }

    const overplatData = [
        {
            name: "Video vibe Icon",
            type: "videoVibe",
            image: "https://customize-video.s3.ap-south-1.amazonaws.com/VVIcon.png",
            iconUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/Icon1.png",
        },
        {
            name: "Retro Icon",
            type: "retro",
            image: "https://customize-video.s3.ap-south-1.amazonaws.com/RetroIcon.png",
            iconUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/Icon2.png",
        },
        {
            name: "Solid Icon",
            type: "solid",
            image: "https://customize-video.s3.ap-south-1.amazonaws.com/SolidIcon.png",
            iconUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/Icon3.png",
        },
        {
            name: "Square Icon",
            type: "square",
            image: "https://customize-video.s3.ap-south-1.amazonaws.com/SquareIcon.png",
            iconUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/Icon4.png",
        },
        {
            name: "Blur Icon",
            type: "blur",
            image: "https://customize-video.s3.ap-south-1.amazonaws.com/BlurIcon.png",
            iconUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/Icon5.png",
        },
        {
            name: "No Icon",
            type: "noIcon",
            image: "https://customize-video.s3.ap-south-1.amazonaws.com/NoIcon.png",
            iconUrl: null,
        },
    ]

    const accordionData = [
        {
            title: "Carousel view",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Card Width (Desktop)"
                            min={150}
                            max={320}
                            value={carouselView.cardWidthDesktop}
                            onChange={e => handleCarouselView(e, "cardWidthDesktop")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Card Width (Mobile)"
                            min={150}
                            max={320}
                            value={carouselView.cardWidthMobile}
                            onChange={e => handleCarouselView(e, "cardWidthMobile")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Spacing Between Reels"
                            min={10}
                            max={40}
                            value={carouselView.gapBetweenReels}
                            onChange={e => handleCarouselView(e, "gapBetweenReels")}
                            output
                        />
                    </div>
                </>
            ),
            icon: <Icon source={DataTableIcon} tone="base" />,
        },
        {
            title: "Grid view",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Card Width (Desktop)"
                            min={150}
                            max={320}
                            value={gridView.maxReelsDesktop}
                            onChange={e => handleGridView(e, "maxReelsDesktop")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Max Reels in a row (Mobile)"
                            min={1}
                            max={2}
                            value={gridView.maxReelsMobile}
                            onChange={e => handleGridView(e, "maxReelsMobile")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Gap Between Grid Items"
                            min={10}
                            max={40}
                            value={gridView.gapBetweenReels}
                            onChange={e => handleGridView(e, "gapBetweenReels")}
                            output
                        />
                    </div>
                </>
            ),
            icon: <Icon source={CalculatorIcon} tone="base" />,
        },
        {
            title: "Template",
            content: (
                <>
                    <label className="renge_main padding-top-bottom-12 reelplaylist-template">
                        <RadioButton
                            label="Classic"
                            name="template"
                            checked={template.templateType === "classic"}
                            onChange={e => handleTemplate("templateType", "classic")}
                        />
                        <img src={customeReelsplayListTempClassic} alt="Image" />
                    </label>
                    <label className="renge_main padding-top-bottom-12 reelplaylist-template">
                        <RadioButton
                            label="Overlay"
                            name="template"
                            checked={template.templateType === "overlay"}
                            onChange={e => handleTemplate("templateType", "overlay")}
                        />
                        <img src={customeReelsplayListTempOverlay} alt="Image" />
                    </label>
                    <label className="renge_main padding-top-bottom-12 reelplaylist-template">
                        <RadioButton
                            label="Only Reel Title"
                            name="template"
                            checked={template.templateType === "onlyTitle"}
                            onChange={e => handleTemplate("templateType", "onlyTitle")}
                        />
                        <img src={customeReelsplayListTempOnlyTitle} alt="Image" />
                    </label>
                </>
            ),
            icon: <Icon source={LayoutColumns3Icon} tone="base" />,
        },
        // {
        //     title: "Template Design Settings",
        //     content: (
        //         <>
        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <label htmlFor="heading_color">
        //                     <Text variant="headingSm" as="h6">
        //                         Background Color
        //                     </Text>
        //                 </label>
        //                 <div className="heading_color_warp padding-6 d-flex">
        //                     <input
        //                         className="heading_color_select margin-right-6"
        //                         type="color"
        //                         name="heading_color"
        //                         value={heading.color}
        //                         onChange={e => handleHeading(e.target.value, "color")}
        //                     />
        //                     <Text>{heading.color}</Text>
        //                 </div>
        //             </div>
        //             <div className="renge_main padding-top-bottom-12">
        //                 <RangeSlider
        //                     label="Image Border Radius"
        //                     min={150}
        //                     max={320}
        //                     value={carouselView.cardWidthDesktop}
        //                     onChange={e => handleCarouselView(e, "cardWidthDesktop")}
        //                     output
        //                 />
        //             </div>
        //         </>
        //     ),
        //     icon: <Icon source={LayoutColumns3Icon} tone="base" />,
        // },
        {
            title: "Playlist Heading Settings",
            content: (
                <>
                    <Checkbox
                        label="Show Playlist Heading"
                        checked={heading.showHeading}
                        onChange={value => handleHeading(value, "showHeading")}
                    />
                    {heading.showHeading && (
                        <>
                            <div className="addReelPopup-button-wrapper renge_main d-flex flex-direction padding-top-bottom-12">
                                <Text className="padding-bottom-4" variant="headingSm" as="h6">
                                    {" "}
                                    Heading Alignment{" "}
                                </Text>
                                <ButtonGroup fullWidth variant="segmented">
                                    <Button
                                        pressed={heading.alignment === "left"}
                                        onClick={e => handleHeading("left", "alignment")}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                columnGap: "6px",
                                                alignItems: "center",
                                            }}
                                        >
                                            <Icon source={LayoutColumns3Icon} tone="base" /> Left
                                        </div>
                                    </Button>
                                    <Button
                                        pressed={heading.alignment === "center"}
                                        onClick={e => handleHeading("center", "alignment")}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                columnGap: "6px",
                                                alignItems: "center",
                                            }}
                                        >
                                            <Icon source={AppsIcon} tone="base" /> Center
                                        </div>
                                    </Button>
                                    <Button
                                        pressed={heading.alignment === "right"}
                                        onClick={e => handleHeading("right", "alignment")}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                columnGap: "6px",
                                                alignItems: "center",
                                            }}
                                        >
                                            <Icon source={ThemeIcon} tone="base" /> Right
                                        </div>
                                    </Button>
                                </ButtonGroup>
                            </div>
                            <div className="renge_main padding-top-bottom-12">
                                <RangeSlider
                                    label="Heading Font Size"
                                    min={15}
                                    max={34}
                                    value={heading.fontSize}
                                    onChange={value => handleHeading(value, "fontSize")}
                                    output
                                />
                            </div>
                            <div className="renge_main padding-top-bottom-12">
                                <RangeSlider
                                    label="Heading Font Weight"
                                    min={100}
                                    max={900}
                                    step={100}
                                    value={heading.fontWeight}
                                    onChange={value => handleHeading(value, "fontWeight")}
                                    output
                                />
                            </div>
                            <div className="renge_main padding-top-bottom-12 flex-direction">
                                <label htmlFor="heading_color">
                                    <Text variant="headingSm" as="h6">
                                        Heading Color
                                    </Text>
                                </label>
                                <div className="heading_color_warp padding-6 d-flex">
                                    <input
                                        className="heading_color_select margin-right-6"
                                        type="color"
                                        name="heading_color"
                                        value={heading.color}
                                        onChange={e => handleHeading(e.target.value, "color")}
                                    />
                                    <Text>{heading.color}</Text>
                                </div>
                            </div>
                        </>
                    )}
                </>
            ),
            icon: <Icon source={TextFontIcon} tone="base" />,
        },
        {
            title: "Product Title Settings",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Title Font Size"
                            min={10}
                            max={20}
                            value={productTitle.fontSize}
                            onChange={value => handleProductTitle(value, "fontSize")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Title Font Weight"
                            min={100}
                            max={900}
                            step={100}
                            value={productTitle.fontWeight}
                            onChange={value => handleProductTitle(value, "fontWeight")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Title Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={productTitle.color}
                                onChange={e => handleProductTitle(e.target.value, "color")}
                            />
                            <Text>{productTitle.color}</Text>
                        </div>
                    </div>
                </>
            ),
            icon: <Icon source={TextTitleIcon} tone="base" />,
        },
        {
            title: "Product Price Settings",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Regular Price Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={prices.regularPriceColor}
                                onChange={e => handlePrice(e.target.value, "regularPriceColor")}
                            />
                            <Text>{prices.regularPriceColor}</Text>
                        </div>
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Sale Price Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={prices.salePriceColor}
                                onChange={e => handlePrice(e.target.value, "salePriceColor")}
                            />
                            <Text>{prices.salePriceColor}</Text>
                        </div>
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Discount Badge
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <Checkbox
                                label="Show Disocunt Badge"
                                checked={prices?.priceBadge}
                                onChange={value => handlePrice(value, "priceBadge")}
                            />
                        </div>
                    </div>
                </>
            ),
            icon: <Icon source={ReceiptDollarIcon} tone="base" />,
        },
        {
            title: "Add to Cart Button Settings",
            content: (
                <>
                    <Checkbox
                        label="Show Add to Cart Button"
                        checked={addToCart.displayAddToCart}
                        onChange={value => handleAddToCart(value, "displayAddToCart")}
                    />
                </>
            ),
            icon: <Icon source={ButtonPressIcon} tone="base" />,
        },
        {
            title: "Overlay Play Icon",
            content: (
                <>
                    {overplatData.map((v, i) => (
                        <label
                            key={i}
                            className="renge_main padding-top-bottom-12 reelplaylist-template"
                        >
                            <RadioButton
                                label={v.name}
                                name="template"
                                checked={overplayIcon?.overplay === v.type}
                                onChange={() =>
                                    handleOverplayIcon("overplay", v.type, "iconLink", v.iconUrl)
                                }
                            />
                            <img src={v.image} alt={`${v.name} Icon`} width="78px" height="60px" />
                        </label>
                    ))}
                </>
            ),
            icon: <Icon source={IconsFilledIcon} tone="base" />,
        },
        {
            title: "Additional Display Settings",
            content: (
                <>
                    <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        {/* <Text variant="headingSm" as="h6">Play Video (Desktop)</Text> */}
                        <Text variant="headingSm" as="h6">
                            Video Playback Mode
                        </Text>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={otherSettings.playVideoDesktop === "autoPlay"}
                                onClick={() => handleOtherSettings("autoPlay", "playVideoDesktop")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    Auto Play
                                </div>
                            </Button>
                            <Button
                                fullWidth
                                pressed={otherSettings.playVideoDesktop === "playOnHover"}
                                onClick={() =>
                                    handleOtherSettings("playOnHover", "playVideoDesktop")
                                }
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    Play on Hover
                                </div>
                            </Button>
                        </ButtonGroup>
                    </div>
                    <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        <Text variant="headingSm" as="h6">
                            Wrapper Width
                        </Text>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={otherSettings.wrapperWidth === "fullWidth"}
                                onClick={() => handleOtherSettings("fullWidth", "wrapperWidth")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    Full width
                                </div>
                            </Button>
                            <Button
                                pressed={otherSettings.wrapperWidth === "staticWidth"}
                                onClick={() => handleOtherSettings("staticWidth", "wrapperWidth")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    Static width
                                </div>
                            </Button>
                        </ButtonGroup>
                        {otherSettings.wrapperWidth === "staticWidth" && (
                            <div className="renge_main padding-top-bottom-12">
                                <RangeSlider
                                    label="Wrapper Width (px)"
                                    min={800}
                                    max={2000}
                                    value={otherSettings.wrapperWidthValue}
                                    onChange={e => handleOtherSettings(e, "wrapperWidthValue")}
                                    output
                                />
                            </div>
                        )}
                    </div>

                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox
                            label="Show Reel View Count"
                            checked={otherSettings.displayReelViews}
                            onChange={value => handleOtherSettings(value, "displayReelViews")}
                        />
                    </div>
                    {/* <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox label="Smart Reels Positioning" checked={otherSettings.smartReelsPositioning} onChange={(value) => handleOtherSettings(value, 'smartReelsPositioning')} />
                        <p><i>This setting will automatically prioritize and place the high-performing videos at the top within the widget.</i></p>
                    </div> */}
                    {/* <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox
                            label="Remove Default Watermark"
                            checked={otherSettings.removeWatermark}
                            onChange={value => handleOtherSettings(value, "removeWatermark")}
                        />
                    </div> */}
                </>
            ),
            icon: <Icon source={SettingsIcon} tone="base" />,
        },
    ]

    const videos = useMemo(() => [
        {
            badgeText: "Sale",
            views: "81K",
            videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video1.mp4",
            productThumbnailUrl: Image,
        },
        {
            badgeText: "Sale",
            views: "40K",
            videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video2.mp4",
            productThumbnailUrl: Image,
        },
        {
            badgeText: "Sale",
            views: "72",
            videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video3.mp4",
            productThumbnailUrl: Image,
        },
        {
            badgeText: "Sale",
            views: "91.5K",
            videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video4.mp4",
            productThumbnailUrl: Image,
        },
        {
            badgeText: "Sale",
            views: "55.5K",
            videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video5.mp4",
            productThumbnailUrl: Image,
        },
        {
            badgeText: "Sale",
            views: 18,
            videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video6.mp4",
            productThumbnailUrl: Image,
        },
    ], [])

    const PlayIcons = type => {
        switch (type) {
            case "videoVibe":
                return "https://customize-video.s3.ap-south-1.amazonaws.com/Icon1.png"
            case "retro":
                return "https://customize-video.s3.ap-south-1.amazonaws.com/Icon2.png"
            case "solid":
                return "https://customize-video.s3.ap-south-1.amazonaws.com/Icon3.png"
            case "square":
                return "https://customize-video.s3.ap-south-1.amazonaws.com/Icon4.png"
            case "blur":
                return "https://customize-video.s3.ap-south-1.amazonaws.com/Icon5.png"
            case "fullview":
                return "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon6.png"
            case "mute":
                return "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon7.png"
            case "icontext":
                return "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon8.png"
            case "noIcon":
                return ""
            default:
                return null
        }
    }

    // const validateVideoUrl = async url => {
    //     try {
    //         const response = await fetch(url, { method: "HEAD" })
    //         return response.ok
    //     } catch (error) {
    //         console.error("Video URL is not accessible:", url, error)
    //         return false
    //     }
    // }

    // useEffect(() => {
    //     videos.forEach(async video => {
    //         const isValid = await validateVideoUrl(video.videoUrl)
    //         if (!isValid) {
    //             console.warn("Invalid video URL:", video.videoUrl)
    //         }
    //     })
    // }, [videos])

    const displayView = (item, index) => {
        if (selectedView === "carousel" && index === 1) {
            return false
        } else if (selectedView === "grid" && index === 0) {
            return false
        }
        return true
    }

    const videoRef = useRef(null)
    const [isHovered, setIsHovered] = useState(false)

    const handleMouseEnter = () => {
        if (videoRef.current && otherSettings.playVideoDesktop === "playOnHover") {
            videoRef.current.play()
        }
        setIsHovered(true)
    }

    const handleMouseLeave = () => {
        if (videoRef.current && otherSettings.playVideoDesktop === "playOnHover") {
            videoRef.current.pause()
        }
        setIsHovered(false)
    }

    return (
        <Grid>
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
                <Card padding={0}>
                    <div className="addReelPopup-button-wrapper" style={{ padding: "10px" }}>
                        <Text>Reels View</Text>
                        <ButtonGroup variant="segmented" fullWidth>
                            <Button
                                pressed={selectedView === "carousel"}
                                onClick={() => setSelectedView("carousel")}
                                icon={DataTableIcon}
                            >
                                Carousal
                            </Button>
                            <Button
                                pressed={selectedView === "grid"}
                                onClick={() => setSelectedView("grid")}
                                icon={CalculatorIcon}
                            >
                                Grid
                            </Button>
                        </ButtonGroup>
                    </div>
                    <Divider />
                    <div style={{ padding: "8px" }}>
                        {accordionData
                            .filter((item, index) => displayView(item, index))
                            .map((item, index) => {
                                if (
                                    template.templateType === "onlyTitle" &&
                                    (index === 3 || index === 4 || index === 5)
                                ) {
                                    return null
                                }

                                return (
                                    <div
                                        key={index}
                                        className={`accordion-item ct_accordion-item ${activeIndex === index ? "active" : ""}`}
                                    >
                                        <div
                                            className="accordion-title"
                                            onClick={() => handleToggle(index)}
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    columnGap: "4px",
                                                }}
                                            >
                                                {item.icon}
                                                <Text variant="headingMd" as="h6">
                                                    {item.title}
                                                </Text>
                                            </div>
                                            <div>
                                                {activeIndex === index ? (
                                                    <img src={Uparrow} alt="Image" />
                                                ) : (
                                                    <img src={Downarrow} alt="Image" />
                                                )}
                                            </div>
                                        </div>
                                        {activeIndex === index && (
                                            <div className="accordion-content">
                                                {item.content}
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                    </div>

                    <div className="reset-setting-btn padding-12">
                        <Button onClick={getCustomizeData}>
                            <Text className="padding-bottom-4">Undo</Text>
                            <Icon source={AdjustIcon} tone="base" />
                        </Button>
                    </div>
                </Card>
            </Grid.Cell>
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
                <Card padding={0}>
                    <div className="padding-8">
                        <Banner
                            fullWidth
                            title="Preview uses sample content for layout demonstration. Your store's real data will appear after publishing."
                            tone="warning"
                        ></Banner>
                    </div>

                    {device.desktop && (
                        <div
                            className={`padding-8 desktop-carousal-wrapper
                                ${template.templateType === "overlay" ? "reel-overlay" : ""} 
                                ${template.templateType === "classic" ? "classic-template" : ""} 
                                ${template.templateType === "onlyTitle"
                                    ? "onlyTitle-template"
                                    : ""
                                }`}
                        >
                            {heading.showHeading && (
                                <div
                                    className="padding-8"
                                    style={{
                                        textAlign: heading.alignment,
                                        fontSize: heading.fontSize,
                                        fontWeight: heading.fontWeight,
                                        color: heading.color,
                                        marginBottom: "8px",
                                        lineHeight: "normal",
                                    }}
                                >
                                    Heading From Playlist Title
                                </div>
                            )}
                            {selectedView === "carousel" && (
                                <Swiper slidesPerView="auto">
                                    {videos.map((video, index) => (
                                        <SwiperSlide
                                            key={index}
                                            style={{
                                                width: carouselView.cardWidthDesktop,
                                            }}
                                        >
                                            <div
                                                style={{
                                                    marginRight: carouselView.gapBetweenReels,
                                                }}
                                                className="desktop-carousal-wrapper-inner"
                                            >
                                                <div
                                                    style={{
                                                        position: "relative",
                                                    }}
                                                >
                                                    {otherSettings.displayReelViews && (
                                                        <div className="reels-views">
                                                            <Icon source={ViewIcon} />
                                                            {video.views}
                                                        </div>
                                                    )}
                                                    {/* {!otherSettings.removeWatermark && (
															<div className="videoVibe-logo-wrapper">
																<span>Power by</span>
																<img src={logoVideoVibe} alt="Video Vibe Logo" style={{ height: "20px" }} />
																<span>VideoVibe Shoppable UGC Video</span>
															</div>
														)} */}
                                                    <video
                                                        key={`${index}-carousal-desktop-${otherSettings.playVideoDesktop}`}
                                                        autoPlay={
                                                            otherSettings.playVideoDesktop ===
                                                            "autoPlay"
                                                        }
                                                        loop={true}
                                                        muted={true}
                                                        preload="metadata"
                                                        onMouseEnter={e => {
                                                            if (
                                                                otherSettings.playVideoDesktop ===
                                                                "playOnHover" &&
                                                                e.target.paused
                                                            ) {
                                                                e.target.play()
                                                            }
                                                        }}
                                                        onMouseLeave={e => {
                                                            if (
                                                                otherSettings.playVideoDesktop ===
                                                                "playOnHover" &&
                                                                !e.target.paused
                                                            ) {
                                                                e.target.pause()
                                                            }
                                                        }}
                                                        style={{
                                                            width: "100%",
                                                            height: "100%",
                                                            objectFit: "cover",
                                                            borderRadius: "6px",
                                                        }}
                                                    >
                                                        <source
                                                            src={video.videoUrl}
                                                            type="video/mp4"
                                                        />
                                                    </video>
                                                    {otherSettings.playVideoDesktop !==
                                                        "autoPlay" &&
                                                        overplayIcon?.overplay !== "noIcon" && (
                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    top: "50%",
                                                                    left: "50%",
                                                                    transform:
                                                                        "translate(-50%, -50%)",
                                                                    borderRadius: "50%",
                                                                    width: "40px",
                                                                    height: "40px",
                                                                    display: "flex",
                                                                    justifyContent: "center",
                                                                    alignItems: "center",
                                                                    cursor: "pointer",
                                                                }}
                                                            >
                                                                <img
                                                                    src={PlayIcons(
                                                                        overplayIcon?.overplay
                                                                    )}
                                                                    alt="Play Icon"
                                                                />
                                                            </div>
                                                        )}
                                                    {template.templateType === "onlyTitle" && (
                                                        <div className="reels-title-here">
                                                            Reel Title here
                                                        </div>
                                                    )}
                                                    {template.templateType === "overlay" && (
                                                        <div className="reel-overlay_inner">
                                                            <div className="reel_product_content">
                                                                <div className="reels-slider-products-img">
                                                                    <Thumbnail
                                                                        source={
                                                                            video.productThumbnailUrl
                                                                        }
                                                                        size="small"
                                                                        alt="Black choker necklace"
                                                                    />
                                                                </div>
                                                                <div className="reels-slider-products-details">
                                                                    <div
                                                                        className="reel_pro_title"
                                                                        style={{
                                                                            fontSize:
                                                                                productTitle.fontSize,
                                                                            fontWeight:
                                                                                productTitle.fontWeight,
                                                                            color: productTitle.color,
                                                                            lineHeight: "normal",
                                                                        }}
                                                                    >
                                                                        Product Title
                                                                    </div>
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            columnGap: "4px",
                                                                        }}
                                                                    >
                                                                        <span
                                                                            style={{
                                                                                color: prices.salePriceColor,
                                                                            }}
                                                                        >
                                                                            $500.00
                                                                        </span>
                                                                        <span
                                                                            style={{
                                                                                textDecoration:
                                                                                    "line-through",
                                                                                color: prices.regularPriceColor,
                                                                            }}
                                                                        >
                                                                            $600.00
                                                                        </span>
                                                                        {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            {addToCart.displayAddToCart && template.templateType !== "onlyTitle" && (
                                                                <Button variant="primary" size="large" fullWidth>
                                                                    Add To Cart
                                                                </Button>
                                                            )}
                                                        </div>
                                                    )}
                                                    {template.templateType === "classic" && (
                                                        <>
                                                            <div className="reels-slider-classic_main">
                                                                <div className="reels-slider-products-img">
                                                                    <Thumbnail
                                                                        source={
                                                                            video.productThumbnailUrl
                                                                        }
                                                                        size="small"
                                                                        alt="Black choker necklace"
                                                                    />
                                                                </div>
                                                                <div className="reels-slider-products-details">
                                                                    <div
                                                                        className="reel_pro_title"
                                                                        style={{
                                                                            fontSize:
                                                                                productTitle.fontSize,
                                                                            fontWeight:
                                                                                productTitle.fontWeight,
                                                                            color: productTitle.color,
                                                                            lineHeight:
                                                                                "normal",
                                                                        }}
                                                                    >
                                                                        Product Title
                                                                    </div>
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            columnGap: "4px",
                                                                        }}
                                                                    >
                                                                        <span
                                                                            style={{
                                                                                color: prices.salePriceColor,
                                                                            }}
                                                                        >
                                                                            $500.00
                                                                        </span>
                                                                        <span
                                                                            style={{
                                                                                textDecoration:
                                                                                    "line-through",
                                                                                color: prices.regularPriceColor,
                                                                            }}
                                                                        >
                                                                            $600.00
                                                                        </span>
                                                                        {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>}
                                                                    </div>
                                                                </div>
                                                                {addToCart.displayAddToCart && template.templateType !== "onlyTitle" && (
                                                                    <div className="margin-top-8">
                                                                        <Button variant="primary" fullWidth>
                                                                            Add To Cart
                                                                        </Button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </SwiperSlide>
                                    ))}
                                </Swiper>
                            )}
                            {selectedView === "grid" && (
                                <div
                                    className="grid-view"
                                    style={{
                                        display: "flex",
                                        flexWrap: "wrap",
                                        width: "100%",
                                        gap: gridView.gapBetweenReels,
                                    }}
                                >
                                    {videos?.map((video, index) => (
                                        <div
                                            style={{
                                                width: gridView.maxReelsDesktop,
                                            }}
                                            className="desktop-carousal-wrapper-inner"
                                        >
                                            <div
                                                style={{
                                                    position: "relative",
                                                }}
                                            >
                                                {otherSettings.displayReelViews && (
                                                    <div className="reels-views">
                                                        <Icon source={ViewIcon} />
                                                        {video.views}
                                                    </div>
                                                )}
                                                <video
                                                    key={`${index}-grid-desktop-${otherSettings.playVideoDesktop}`}
                                                    autoPlay={
                                                        otherSettings.playVideoDesktop ===
                                                        "autoPlay"
                                                    }
                                                    loop={true}
                                                    muted={true}
                                                    preload="metadata"
                                                    onMouseEnter={e => {
                                                        if (
                                                            otherSettings.playVideoDesktop ===
                                                            "playOnHover" &&
                                                            e.target.paused
                                                        ) {
                                                            e.target.play()
                                                        }
                                                    }}
                                                    onMouseLeave={e => {
                                                        if (
                                                            otherSettings.playVideoDesktop ===
                                                            "playOnHover" &&
                                                            !e.target.paused
                                                        ) {
                                                            e.target.pause()
                                                        }
                                                    }}
                                                    style={{
                                                        width: "100%",
                                                        height: "100%",
                                                        objectFit: "cover",
                                                        borderRadius: "6px",
                                                    }}
                                                >
                                                    <source
                                                        src={video.videoUrl}
                                                        type="video/mp4"
                                                    />
                                                </video>
                                                {otherSettings.playVideoDesktop !==
                                                    "autoPlay" &&
                                                    overplayIcon?.overplay !== "noIcon" && (
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                top: "50%",
                                                                left: "50%",
                                                                transform:
                                                                    "translate(-50%, -50%)",
                                                                borderRadius: "50%",
                                                                width: "40px",
                                                                height: "40px",
                                                                display: "flex",
                                                                justifyContent: "center",
                                                                alignItems: "center",
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            <img
                                                                src={PlayIcons(
                                                                    overplayIcon?.overplay
                                                                )}
                                                                alt="Play Icon"
                                                            />
                                                        </div>
                                                    )}
                                                {template.templateType === "onlyTitle" && (
                                                    <div className="reels-title-here">
                                                        Reel Title here
                                                    </div>
                                                )}
                                                {template.templateType === "overlay" && (
                                                    <div className="reel-overlay_inner">
                                                        <div className="reel_product_content">
                                                            <div className="reels-slider-products-img">
                                                                <Thumbnail
                                                                    source={
                                                                        video.productThumbnailUrl
                                                                    }
                                                                    size="small"
                                                                    alt="Black choker necklace"
                                                                />
                                                            </div>
                                                            <div className="reels-slider-products-details">
                                                                <div
                                                                    className="reel_pro_title"
                                                                    style={{
                                                                        fontSize:
                                                                            productTitle.fontSize,
                                                                        fontWeight:
                                                                            productTitle.fontWeight,
                                                                        color: productTitle.color,
                                                                        lineHeight: "normal",
                                                                    }}
                                                                >
                                                                    Product Title
                                                                </div>
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        columnGap: "4px",
                                                                    }}
                                                                >
                                                                    <span
                                                                        style={{
                                                                            color: prices.salePriceColor,
                                                                        }}
                                                                    >
                                                                        $500.00
                                                                    </span>
                                                                    <span
                                                                        style={{
                                                                            textDecoration:
                                                                                "line-through",
                                                                            color: prices.regularPriceColor,
                                                                        }}
                                                                    >
                                                                        $600.00
                                                                    </span>
                                                                    {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        {addToCart.displayAddToCart && template.templateType !== "onlyTitle" && (
                                                            <Button variant="primary" size="large" fullWidth>
                                                                Add To Cart
                                                            </Button>
                                                        )}
                                                    </div>
                                                )}
                                                {template.templateType === "classic" && (
                                                    <>
                                                        <div className="reels-slider-classic_main">
                                                            <div className="reels-slider-products-img">
                                                                <Thumbnail
                                                                    source={
                                                                        video.productThumbnailUrl
                                                                    }
                                                                    size="small"
                                                                    alt="Black choker necklace"
                                                                />
                                                            </div>
                                                            <div className="reels-slider-products-details">
                                                                <div
                                                                    className="reel_pro_title"
                                                                    style={{
                                                                        fontSize:
                                                                            productTitle.fontSize,
                                                                        fontWeight:
                                                                            productTitle.fontWeight,
                                                                        color: productTitle.color,
                                                                        lineHeight: "normal",
                                                                    }}
                                                                >
                                                                    Product Title
                                                                </div>
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        columnGap: "4px",
                                                                    }}
                                                                >
                                                                    <span
                                                                        style={{
                                                                            color: prices.salePriceColor,
                                                                        }}
                                                                    >
                                                                        $500.00
                                                                    </span>
                                                                    <span
                                                                        style={{
                                                                            textDecoration:
                                                                                "line-through",
                                                                            color: prices.regularPriceColor,
                                                                        }}
                                                                    >
                                                                        $600.00
                                                                    </span>
                                                                    {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>}
                                                                </div>
                                                            </div>
                                                            {addToCart.displayAddToCart && template.templateType !== "onlyTitle" && (
                                                                <div className="margin-top-8">
                                                                    <Button variant="primary" fullWidth>
                                                                        Add To Cart
                                                                    </Button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                            {/* {!otherSettings.removeWatermark && (
									<div
										style={{
											margin: "16px 0",
											justifyContent: "center",
											alignItems: "center",
											marginTop: "10px",
											opacity: "0.7",
											display: "flex",
											gap: "6px",
										}}
									>
										<span>Power by</span>
										<img src={logoVideoVibe} alt="Video Vibe Logo" style={{ height: "20px" }} />
										<span>VideoVibe Shoppable UGC Video</span>
									</div>
								)} */}
                        </div>
                    )}

                    {device.mobile && (
                        <div
                            className={`reel-mobile-layout
                                ${template.templateType === "overlay" ? "reel-overlay" : ""} 
                                ${template.templateType === "classic" ? "classic-template" : ""} 
                                ${template.templateType === "onlyTitle"
                                    ? "onlyTitle-template"
                                    : ""
                                }`}
                            style={{
                                height: "500px",
                                overflow: "auto",
                                scrollbarWidth: "thin",
                            }}
                        >
                            {heading.showHeading && (
                                <div
                                    className="padding-8"
                                    style={{
                                        textAlign: heading.alignment,
                                        fontSize: heading.fontSize,
                                        fontWeight: heading.fontWeight,
                                        color: heading.color,
                                        marginBottom: "8px",
                                        lineHeight: "normal",
                                    }}
                                >
                                    Heading From Playlist Title
                                </div>
                            )}
                            {selectedView === "carousel" && (
                                <Swiper
                                    spaceBetween={carouselView.gapBetweenReels}
                                    slidesPerView="auto"
                                >
                                    {videos.map((video, index) => (
                                        <SwiperSlide
                                            key={index}
                                            style={{
                                                width: carouselView.cardWidthMobile,
                                            }}
                                        >
                                            <div
                                                style={{ position: "relative" }}
                                                className="mobile-carousal-wrapper-inner"
                                            >
                                                {otherSettings.displayReelViews && (
                                                    <div className="reels-views">
                                                        <Icon source={ViewIcon} />
                                                        {video.views}
                                                    </div>
                                                )}
                                                <video
                                                    key={`${index}-carousal-mobile-${otherSettings.playVideoDesktop}`}
                                                    autoPlay={
                                                        otherSettings.playVideoDesktop ===
                                                        "autoPlay"
                                                    }
                                                    loop={true}
                                                    muted={true}
                                                    preload="metadata"
                                                    onMouseEnter={e => {
                                                        if (
                                                            otherSettings.playVideoDesktop ===
                                                            "playOnHover" &&
                                                            e.target.paused
                                                        ) {
                                                            e.target.play()
                                                        }
                                                    }}
                                                    onMouseLeave={e => {
                                                        if (
                                                            otherSettings.playVideoDesktop ===
                                                            "playOnHover" &&
                                                            !e.target.paused
                                                        ) {
                                                            e.target.pause()
                                                        }
                                                    }}
                                                    style={{
                                                        width: "100%",
                                                        height: "100%",
                                                        objectFit: "cover",
                                                        borderRadius: "6px",
                                                    }}
                                                >
                                                    <source
                                                        src={video.videoUrl}
                                                        type="video/mp4"
                                                    />
                                                </video>
                                                {otherSettings.playVideoDesktop !==
                                                    "autoPlay" &&
                                                    overplayIcon?.overplay !== "noIcon" && (
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                top: "50%",
                                                                left: "50%",
                                                                transform:
                                                                    "translate(-50%, -50%)",
                                                                borderRadius: "50%",
                                                                width: "40px",
                                                                height: "40px",
                                                                display: "flex",
                                                                justifyContent: "center",
                                                                alignItems: "center",
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            <img
                                                                src={PlayIcons(
                                                                    overplayIcon?.overplay
                                                                )}
                                                                alt="Play Icon"
                                                            />
                                                        </div>
                                                    )}
                                                {template.templateType === "onlyTitle" && (
                                                    <div className="reels-title-here">
                                                        Reel Title here
                                                    </div>
                                                )}
                                                {template.templateType === "overlay" && (
                                                    <div className="reel-overlay_inner">
                                                        <div className="reel_product_content">
                                                            <div className="reels-slider-products-img">
                                                                <Thumbnail
                                                                    source={video?.productThumbnailUrl}
                                                                    size="small"
                                                                    alt="Black choker necklace"
                                                                />
                                                            </div>
                                                            <div className="reels-slider-products-details">
                                                                <div
                                                                    className="reel_pro_title"
                                                                    style={{
                                                                        fontSize:
                                                                            productTitle.fontSize,
                                                                        fontWeight:
                                                                            productTitle.fontWeight,
                                                                        color: productTitle.color,
                                                                        lineHeight: "normal",
                                                                    }}
                                                                >
                                                                    Product Title
                                                                </div>
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        columnGap: "4px",
                                                                    }}
                                                                >
                                                                    <span
                                                                        style={{
                                                                            color: prices.salePriceColor,
                                                                        }}
                                                                    >
                                                                        $500.00
                                                                    </span>
                                                                    <span
                                                                        style={{
                                                                            textDecoration:
                                                                                "line-through",
                                                                            color: prices.regularPriceColor,
                                                                        }}
                                                                    >
                                                                        $600.00
                                                                    </span>
                                                                    {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        {addToCart.displayAddToCart && template.templateType !== "onlyTitle" && (
                                                            <Button variant="primary" fullWidth>
                                                                Add To Cart
                                                            </Button>
                                                        )}
                                                    </div>
                                                )}
                                                {template.templateType === "classic" && (
                                                    <>
                                                        <div className="reels-slider-classic_main">
                                                            <div className="reels-slider-products-img">
                                                                <Thumbnail
                                                                    source={
                                                                        video.productThumbnailUrl
                                                                    }
                                                                    size="small"
                                                                    alt="Black choker necklace"
                                                                />
                                                            </div>
                                                            <div className="reels-slider-products-details">
                                                                <div
                                                                    className="reel_pro_title"
                                                                    style={{
                                                                        fontSize:
                                                                            productTitle.fontSize,
                                                                        fontWeight:
                                                                            productTitle.fontWeight,
                                                                        color: productTitle.color,
                                                                        lineHeight: "normal",
                                                                    }}
                                                                >
                                                                    Product Title
                                                                </div>
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        columnGap: "4px",
                                                                        marginBottom: "10px"
                                                                    }}
                                                                >
                                                                    <span
                                                                        style={{
                                                                            color: prices.salePriceColor,
                                                                        }}
                                                                    >
                                                                        $500.00
                                                                    </span>
                                                                    <span
                                                                        style={{
                                                                            textDecoration:
                                                                                "line-through",
                                                                            color: prices.regularPriceColor,
                                                                        }}
                                                                    >
                                                                        $600.00
                                                                    </span>
                                                                    {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>}
                                                                </div>
                                                            </div>
                                                            {addToCart.displayAddToCart && template.templateType !== "onlyTitle" && (
                                                                <Button variant="primary" fullWidth>
                                                                    Add To Cart
                                                                </Button>
                                                            )}
                                                        </div>
                                                    </>
                                                )}
                                            </div>
                                        </SwiperSlide>
                                    ))}
                                </Swiper>
                            )}
                            {selectedView === "grid" && (
                                <div
                                    className="grid-view"
                                    style={{
                                        display: "flex",
                                        flexWrap: "wrap",
                                        justifyContent: "center",
                                        gap: gridView.gapBetweenReels,
                                    }}
                                >
                                    {videos.map((video, index) => (
                                        <div
                                            style={{
                                                width: gridView.maxReelsMobile == 1 ? "100%" : `calc(50% - ${gridView.gapBetweenReels}px)`  
                                            }}
                                            className="desktop-carousal-wrapper-inner"
                                        >
                                            <div
                                                style={{
                                                    position: "relative",
                                                }}
                                            >
                                                {otherSettings.displayReelViews && (
                                                    <div className="reels-views">
                                                        <Icon source={ViewIcon} />
                                                        {video.views}
                                                    </div>
                                                )}
                                                <video
                                                    key={`${index}-grid-mobile-${otherSettings.playVideoDesktop}`}
                                                    autoPlay={
                                                        otherSettings.playVideoDesktop ===
                                                        "autoPlay"
                                                    }
                                                    loop={true}
                                                    muted={true}
                                                    onMouseEnter={e => {
                                                        if (
                                                            otherSettings.playVideoDesktop ===
                                                            "playOnHover" &&
                                                            e.target.paused
                                                        ) {
                                                            e.target.play()
                                                        }
                                                    }}
                                                    onMouseLeave={e => {
                                                        if (
                                                            otherSettings.playVideoDesktop ===
                                                            "playOnHover" &&
                                                            !e.target.paused
                                                        ) {
                                                            e.target.pause()
                                                        }
                                                    }}
                                                    style={{
                                                        width: "100%",
                                                        height: "100%",
                                                        objectFit: "cover",
                                                        borderRadius: "6px",
                                                    }}
                                                >
                                                    <source
                                                        src={video.videoUrl}
                                                        type="video/mp4"
                                                    />
                                                </video>
                                                {otherSettings.playVideoDesktop !==
                                                    "autoPlay" &&
                                                    overplayIcon?.overplay !== "noIcon" && (
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                top: "50%",
                                                                left: "50%",
                                                                transform:
                                                                    "translate(-50%, -50%)",
                                                                borderRadius: "50%",
                                                                width: "40px",
                                                                height: "40px",
                                                                display: "flex",
                                                                justifyContent: "center",
                                                                alignItems: "center",
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            <img
                                                                src={PlayIcons(
                                                                    overplayIcon?.overplay
                                                                )}
                                                                alt="Play Icon"
                                                            />
                                                        </div>
                                                    )}
                                                {template.templateType === "onlyTitle" && (
                                                    <div className="reels-title-here">
                                                        Reel Title here
                                                    </div>
                                                )}
                                                {template.templateType === "overlay" && (
                                                    <div className="reel-overlay_inner">
                                                        <div className="reel_product_content">
                                                            <div className="reels-slider-products-img">
                                                                <Thumbnail
                                                                    source={
                                                                        video.productThumbnailUrl
                                                                    }
                                                                    size="small"
                                                                    alt="Black choker necklace"
                                                                />
                                                            </div>
                                                            <div className="reels-slider-products-details">
                                                                <div
                                                                    className="reel_pro_title"
                                                                    style={{
                                                                        fontSize:
                                                                            productTitle.fontSize,
                                                                        fontWeight:
                                                                            productTitle.fontWeight,
                                                                        color: productTitle.color,
                                                                        lineHeight: "normal",
                                                                    }}
                                                                >
                                                                    Product Title
                                                                </div>
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        columnGap: "4px",
                                                                    }}
                                                                >
                                                                    <span
                                                                        style={{
                                                                            color: prices.salePriceColor,
                                                                        }}
                                                                    >
                                                                        $500.00
                                                                    </span>
                                                                    <span
                                                                        style={{
                                                                            textDecoration:
                                                                                "line-through",
                                                                            color: prices.regularPriceColor,
                                                                        }}
                                                                    >
                                                                        $600.00
                                                                    </span>
                                                                    {/* {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>} */}
                                                                </div>
                                                            </div>
                                                        </div>
                                                        {addToCart.displayAddToCart && template.templateType !== "onlyTitle" && (
                                                            <Button variant="primary" fullWidth>
                                                                Add To Cart
                                                            </Button>
                                                        )}
                                                    </div>
                                                )}
                                                {template.templateType === "classic" && (
                                                    <>
                                                        <div className="reels-slider-classic_main">
                                                            <div className="reels-slider-products-img">
                                                                <Thumbnail
                                                                    source={
                                                                        video.productThumbnailUrl
                                                                    }
                                                                    size="small"
                                                                    alt="Black choker necklace"
                                                                />
                                                            </div>
                                                            <div className="reels-slider-products-details">
                                                                <div
                                                                    className="reel_pro_title"
                                                                    style={{
                                                                        fontSize:
                                                                            productTitle.fontSize,
                                                                        fontWeight:
                                                                            productTitle.fontWeight,
                                                                        color: productTitle.color,
                                                                        lineHeight: "normal",
                                                                    }}
                                                                >
                                                                    Product Title
                                                                </div>
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        columnGap: "4px",
                                                                    }}
                                                                >
                                                                    <span
                                                                        style={{
                                                                            color: prices.salePriceColor,
                                                                        }}
                                                                    >
                                                                        $500.00
                                                                    </span>
                                                                    <span
                                                                        style={{
                                                                            textDecoration:
                                                                                "line-through",
                                                                            color: prices.regularPriceColor,
                                                                        }}
                                                                    >
                                                                        $600.00
                                                                    </span>
                                                                    {/* {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>} */}
                                                                </div>
                                                                {addToCart.displayAddToCart && template.templateType !== "onlyTitle" && (
                                                                    <div className="margin-top-8">
                                                                        <Button variant="primary" fullWidth>
                                                                            Add To Cart
                                                                        </Button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </>
                                                )}
                                            </div>

                                            {/* {addToCart.displayAddToCart &&
                                                template.templateType !== "onlyTitle" && (
                                                    <div className="margin-top-8">
                                                        <Button variant="primary" fullWidth>
                                                            Add To Cart
                                                        </Button>
                                                    </div>
                                                )} */}
                                        </div>
                                    ))}
                                </div>
                            )}
                            {!otherSettings.removeWatermark && (
                                <div
                                    style={{
                                        margin: "16px 0",
                                        justifyContent: "center",
                                        alignItems: "center",
                                        marginTop: "10px",
                                        opacity: "0.7",
                                        display: "flex",
                                        gap: "6px",
                                    }}
                                >
                                    {/* <span>Power by</span>
										<img src={logoVideoVibe} alt="Video Vibe Logo" style={{ height: "20px" }} />
										<span>VideoVibe Shoppable UGC Video</span> */}
                                </div>
                            )}
                        </div>
                    )}

                    <div
                        style={{
                            display: "flex",
                            justifyContent: "end",
                            padding: "16px",
                            borderTop: "1px solid #e3e3e3",
                        }}
                    >
                        <ButtonGroup>
                            <Button onClick={() => navigate("/widgets")}>Cancel</Button>
                            {selectedPlans.planType === "Free Plan" ?
                                <Tooltip content="Upgrade plan to use this feature">
                                    <Button
                                        variant="primary"
                                        disabled={true}
                                        loading={loading === "save"}
                                    >
                                        Save
                                    </Button>
                                </Tooltip> : 
                                <Button
                                    variant="primary"
                                    onClick={saveCustomizedDesign}
                                    disabled={selectedPlans.planType === "Free Plan" || loading === "save"}
                                    loading={loading === "save"}
                                >
                                    Save
                                </Button>
                            }
                        </ButtonGroup>
                    </div>
                </Card>
            </Grid.Cell>
        </Grid>
    )
}

export default CustomizeDesign

// {salesBadge.showSaleBadge && (<div className="reels-sale-badge" style={{ color: salesBadge.badgeColor, backgroundColor: salesBadge.badgeBackgroundColor }}>{video.badgeText}</div>)}
// {salesBadge.showSaleBadge && (<div className="reels-sale-badge" style={{ color: salesBadge.badgeColor, backgroundColor: salesBadge.badgeBackgroundColor }}>{video.badgeText}</div>)}
// const handleSalesBadge = (value, key) => {
//     setSalesBadge({ ...salesBadge, [key]: value });
// };
// {
//     title: "Sales Badge",
//     content: (
//         <>
//             <Checkbox label="Show Sale Badge" checked={salesBadge.showSaleBadge} onChange={(value) => handleSalesBadge(value, 'showSaleBadge')} />
//             {salesBadge.showSaleBadge &&
//                 <>
//                     <div className='renge_main padding-top-bottom-12 flex-direction'>
//                         <label htmlFor="heading_color">
//                             <Text variant="headingSm" as="h6">Color</Text>
//                         </label>
//                         <div className='heading_color_warp padding-6'>
//                             <input className='heading_color_select margin-right-6' type="color" name="heading_color" value={salesBadge.badgeColor} onChange={(e) => handleSalesBadge(e.target.value, 'badgeColor')} />
//                             <Text>{salesBadge.badgeColor}</Text>
//                         </div>
//                     </div>
//                     <div className='renge_main padding-top-bottom-12 flex-direction'>
//                         <label htmlFor="heading_color">
//                             <Text variant="headingSm" as="h6">Background Color</Text>
//                         </label>
//                         <div className='heading_color_warp padding-6'>
//                             <input className='heading_color_select margin-right-6' type="color" name="heading_color" value={salesBadge.badgeBackgroundColor} onChange={(e) => handleSalesBadge(e.target.value, 'badgeBackgroundColor')} />
//                             <Text>{salesBadge.badgeBackgroundColor}</Text>
//                         </div>
//                     </div>
//                 </>
//             }
//         </>
//     ),
//     icon: <Icon source={DiscountFilledIcon} tone="base" />,
// },

{
    /* <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
  <Text variant="headingSm" as="h6">Play Video (Desktop)</Text>
  <ButtonGroup fullWidth variant="segmented">
      <Button pressed={otherSettings.playVideoDesktop === 'autoPlay'} onClick={() => handleOtherSettings('autoPlay', 'playVideoDesktop')}>
          <div style={{ display: 'flex', columnGap: '6px', alignItems: 'center' }}>
              Auto Play
          </div>
      </Button>
      <Button fullWidth pressed={otherSettings.playVideoDesktop === 'playOnHover'} onClick={() => handleOtherSettings('playOnHover', 'playVideoDesktop')}>
          <div style={{ display: 'flex', columnGap: '6px', alignItems: 'center' }}>
              Play on Hover
          </div>
      </Button>
  </ButtonGroup>
  </div>
  
  <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
  <Text variant="headingSm" as="h6">Play Video (Mobile)</Text>
  <ButtonGroup fullWidth variant="segmented">
      <Button pressed={otherSettings.playVideoMobile === 'autoPlay'} onClick={() => handleOtherSettings('autoPlay', 'playVideoMobile')}>
          <div style={{ display: 'flex', columnGap: '6px', alignItems: 'center' }}>
              Auto Play
          </div>
      </Button>
      <Button pressed={otherSettings.playVideoMobile === 'playOnTouchHold'} onClick={() => handleOtherSettings('playOnTouchHold', 'playVideoMobile')}>
          <div style={{ display: 'flex', columnGap: '6px', alignItems: 'center' }}>
              Play on Touch Hold
          </div>
      </Button>
  </ButtonGroup>
  </div> */
}
