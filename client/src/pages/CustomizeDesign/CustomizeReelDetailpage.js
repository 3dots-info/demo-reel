// React Imports
import React, { useEffect, useState } from "react"

// Shopify Imports
import {
    Banner,
    BlockStack,
    Button,
    ButtonGroup,
    Card,
    Checkbox,
    Divider,
    Grid,
    Icon,
    RadioButton,
    RangeSlider,
    Select,
    SkeletonTabs,
    SkeletonThumbnail,
    Tag,
    Text,
    TextField,
    Tooltip,
} from "@shopify/polaris"
import {
    AdjustIcon,
    AlertCircleIcon,
    AppsIcon,
    ButtonPressIcon,
    CartDownIcon,
    CartIcon,
    CircleChevronDownIcon,
    CursorIcon,
    ImageWithTextOverlayIcon,
    InfoIcon,
    LayoutColumns3Icon,
    MinusCircleIcon,
    PlayIcon,
    PlusCircleIcon,
    PriceListIcon,
    ProductAddIcon,
    SettingsIcon,
    ShareIcon,
    SoundIcon,
    StarFilledIcon,
    TextTitleIcon,
    ThemeTemplateIcon,
    VariantIcon,
    XCircleIcon,
} from "@shopify/polaris-icons"

// Third Party Imports
import { useNavigate } from "react-router-dom"

// Custom Component
import { handleErrorResponse3, useToastHandler } from "../../services/ApiMesaageHandling"
import { useShop } from "../../services/ShopContext"

// Image
import Uparrow from "../../assets/accordionSvg/Uparrow.svg"
import Downarrow from "../../assets/accordionSvg/Downarrow.svg"
import defult from "../../assets/accordionSvg/defult.svg"
import fullpage from "../../assets/accordionSvg/fullpage.svg"
import stacked from "../../assets/accordionSvg/stacked.svg"
import muteIcon from "../../assets/accordionSvg/muteIcon.svg"
import ReelImg from "../../assets/accordionSvg/ReelImg.svg"
import product1 from "../../assets/product1.png"
import product2 from "../../assets/product2.png"
import product3 from "../../assets/product3.png"
import product4 from "../../assets/product4.png"
import product5 from "../../assets/Product5.png"
import product6 from "../../assets/Product6.png"
import product7 from "../../assets/Product7.png"
import product8 from "../../assets/Product8.png"
import product9 from "../../assets/Product9.png"
import quiz1234 from "../../assets/accordionSvg/quiz1234.svg"
import quizAbcd from "../../assets/accordionSvg/quizAbcd.svg"
import roman from "../../assets/accordionSvg/roman.svg"
import none from "../../assets/accordionSvg/none.svg"
import { usePlan } from "../../services/PlanContext"
import { Swiper, SwiperSlide } from "swiper/react"
import "swiper/css"

function CustomizeReelDetailpage({ device }) {
    // Hooks
    const shopName = useShop()
    const showToast = useToastHandler()
    const { selectedPlans } = usePlan()
    const navigate = useNavigate()
    const backendBaseUrl = process.env.REACT_APP_API_URL

    // State
    const [activeIndex, setActiveIndex] = useState(null)
    const [hovered, setHovered] = useState(null)
    const [openBotomPopup, setOpenBotomPopup] = useState(false)
    const [popupLayout, setPopupLayout] = useState({ templateType: "defult" })
    const [productImage, setProductImage] = useState({ imageRatio: "1:1" })
    const [productTitle, setProductTitle] = useState({
        fontSize: "24",
        fontWeight: "400",
        color: "#000000",
    })
    const [prices, setPrices] = useState({
        salePriceColor: "#303030",
        regularPriceColor: "#303030",
        priceBadge: false
    })
    const [multipleTagged, setMultipleTagged] = useState({
        popsPosition: "slider",
        heading: "Heading from Playlist Title",
    })
    const [customCtaButton, setCustomCtaButton] = useState({
        headingFontSize: "10",
        headingFontWeight: "700",
        headingColor: "#000000",
        subHeadingFontSize: "9",
        subheadingFontWeight: "400",
        color: "#000000",
    })
    const [quize, setQuize] = useState({
        quizOption: "1234",
        headingFontSize: "20",
        headingFontWeight: "500",
        headingColor: "#D9D9D9",
        subHeadingFontSize: "15",
        subheadingFontWeight: "400",
        color: "#D9D9D9",
        answereStyle: "#e0fd08",
    })
    const [variates, setVariates] = useState({ popsPosition: "pills" })
    const [quantitySelector, setQuantitySelector] = useState({
        quantitySelector: false,
        quantityLabel: false,
    })
    const [addToCart, setAddToCart] = useState({
        text: "Add To Cart",
        textColor: "#ffffff",
        backgroundColor: "#000000",
        borderColor: "",
        action: "addItemCart",
    })
    const [shopNow, setShopNow] = useState({
        text: "Shop Now",
        textColor: "#000000",
        backgroundColor: "#D9D9D9",
    })
    const [productInfo, setProductInfo] = useState({
        productInfo: false,
        text: "More Info",
        openLinkNewTab: false,
        textColor: "#000000",
        borderColor: "#000000",
        backgroundColor: "#ffffff",
    })
    const [recommendedProduct, setRecommendedProduct] = useState({ muteVideo: false })
    const [otherSettings, setOtherSettings] = useState({
        cartButton: "gotoMiniCart",
        muteVideo: true,
        keepDescription: false,
        keepReviews: false,
        showNavigators: false,
        waterMark: "videoVibe",
    })
    const [loading, setLoading] = useState("")

    const [selectedImage, setSelectedImage] = useState(0)
    const productDetails = [
        product5,
        product6,
        product7,
        product8,
        product9
    ]

    const handleToggle = index => {
        setActiveIndex(activeIndex === index ? null : index)
    }

    const openBootomPopup = () => {
        setOpenBotomPopup(true)
    }

    const getCustomizeData = async () => {
        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure-list?shop=${shopName}&path=reelDetails`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData)) // If response is not ok, throw an error with JSON error data
            }

            const data = await response.json()
            const result = data?.data // Get data from response

            setPopupLayout(result?.popupLayout)
            setProductImage(result?.productImage)
            setProductTitle(result?.productTitle)
            setPrices(result?.prices)
            setMultipleTagged(result?.multipleTagged)
            setCustomCtaButton(result?.customCtaButton)
            setQuize(result?.quize)
            setVariates(result?.variates)
            setQuantitySelector(result?.quantitySelector)
            setAddToCart(result?.addToCart)
            setShopNow(result?.shopNow)
            setProductInfo(result?.productInfo)
            setRecommendedProduct(result?.recommendedProduct)
            setOtherSettings(result?.otherSettings)
        } catch (error) {
            console.error("Error fetching data:", error)
            showToast(error, true)
        }
    }

    useEffect(() => {
        getCustomizeData()
    }, [])

    const handlePopupLayout = (e, key) => {
        setPopupLayout({ ...popupLayout, [e]: key })
    }

    const handleProductImg = (value, key) => {
        setProductImage({ ...productImage, [key]: value })
    }

    const handleProductTitle = (value, key) => {
        setProductTitle({ ...productTitle, [key]: value })
    }

    const handlePrices = (value, key) => {
        setPrices({ ...prices, [key]: value })
    }

    const handleMultipleTagged = (value, key) => {
        setMultipleTagged({ ...multipleTagged, [key]: value })
    }

    const handleCustomCTAbutton = (value, key) => {
        setCustomCtaButton({ ...customCtaButton, [key]: value })
    }

    const handleQuiz = (value, key) => {
        setQuize({ ...quize, [key]: value })
    }

    const handleVariates = (value, key) => {
        setVariates({ ...variates, [key]: value })
    }

    const handleQuantity = (value, key) => {
        setQuantitySelector({ ...quantitySelector, [key]: value })
    }

    const handleAddtoCart = (value, key) => {
        setAddToCart({ ...addToCart, [key]: value })
    }

    const handleShopNow = (value, key) => {
        setShopNow({ ...shopNow, [key]: value })
    }

    const handleProductInfo = (value, key) => {
        setProductInfo({ ...productInfo, [key]: value })
    }

    const handleRecommendedProduct = (value, key) => {
        setRecommendedProduct({ ...recommendedProduct, [key]: value })
    }

    const handleOtherSettings = (value, key) => {
        setOtherSettings({ ...otherSettings, [key]: value })
    }

    const imageRatios = ["1:1", "3:4", "4:5", "4:6"]

    const accordionData = [
        // {
        //     title: "Popup Layput",
        //     content: (
        //         <>
        //             <label className="renge_main padding-top-bottom-12 reelplaylist-popupLayout">
        //                 <RadioButton
        //                     label="Defult"
        //                     name="layput"
        //                     checked={popupLayout.templateType === "defult"}
        //                     onChange={e =>
        //                         handlePopupLayout("templateType", "defult")
        //                     }
        //                 />
        //                 <div style={{ width: "125px" }}>
        //                     <img
        //                         src={defult}
        //                         alt="Image"
        //                     />
        //                 </div>
        //             </label>
        //             <label className="renge_main padding-top-bottom-12 reelplaylist-popupLayout">
        //                 <RadioButton
        //                     label="Full page"
        //                     name="layput"
        //                     checked={popupLayout.templateType === "fullPage"}
        //                     onChange={e =>
        //                         handlePopupLayout("templateType", "fullPage")
        //                     }
        //                 />
        //                 <div style={{ width: "125px" }}>
        //                     <img
        //                         src={fullpage}
        //                         alt="Image"
        //                     />
        //                 </div>
        //             </label>
        //             <label className="renge_main padding-top-bottom-12 reelplaylist-popupLayout">
        //                 <RadioButton
        //                     label="Stacked"
        //                     name="layput"
        //                     checked={popupLayout.templateType === "stacked"}
        //                     onChange={e =>
        //                         handlePopupLayout("templateType", "stacked")
        //                     }
        //                 />
        //                 <div style={{ width: "125px" }}>
        //                     <img
        //                         src={stacked}
        //                         alt="Image"
        //                     />
        //                 </div>
        //             </label>
        //         </>
        //     ),
        //     icon: <Icon source={LayoutColumns3Icon} tone="base" />,
        // },
        // {
        //     title: "Products Images",
        //     content: (
        //         <>
        //             <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
        //                 <div style={{ marginBottom: "5px" }}>
        //                     <Text variant="headingSm" as="h6">
        //                         Images Ratio
        //                     </Text>
        //                 </div>
        //                 <ButtonGroup fullWidth variant="segmented">
        //                     {imageRatios.map((ratio) => (
        //                         <Button
        //                             key={ratio}
        //                             pressed={productImage.imageRatio === ratio}
        //                             onClick={() => handleProductImg(ratio, "imageRatio")}
        //                         >
        //                             <div
        //                                 style={{
        //                                     display: "flex",
        //                                     columnGap: "6px",
        //                                     alignItems: "center",
        //                                 }}
        //                             >
        //                                 {ratio}
        //                             </div>
        //                         </Button>
        //                     ))}
        //                 </ButtonGroup>
        //             </div>
        //         </>
        //     ),
        //     icon: <Icon source={ImageWithTextOverlayIcon} tone="base" />,
        // },
        {
            title: "Products Title Settings",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Title Font Size"
                            min={1}
                            max={40}
                            value={productTitle.fontSize}
                            onChange={value => handleProductTitle(value, "fontSize")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Title Font Weight"
                            min={100}
                            max={700}
                            step={100}
                            value={productTitle.fontWeight}
                            onChange={value => handleProductTitle(value, "fontWeight")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Title Text Color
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
                                Sale Price Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={prices.salePriceColor}
                                onChange={e => handlePrices(e.target.value, "salePriceColor")}
                            />
                            <Text>{prices.salePriceColor}</Text>
                        </div>
                    </div>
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
                                onChange={e => handlePrices(e.target.value, "regularPriceColor")}
                            />
                            <Text>{prices.regularPriceColor}</Text>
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
                                onChange={value => handlePrices(value, "priceBadge")}
                            />
                        </div>
                    </div>
                </>
            ),
            icon: <Icon source={PriceListIcon} tone="base" />,
        },
        // {
        //     title: "Multiple Tagged Product",
        //     content: (
        //         <>
        //             <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
        //                 <div style={{ marginBottom: "5px" }}>
        //                     <Text variant="headingSm" as="h6">
        //                         Pops Position
        //                     </Text>
        //                 </div>
        //                 <ButtonGroup fullWidth variant="segmented">
        //                     <Button
        //                         pressed={multipleTagged.popsPosition === "slider"}
        //                         onClick={() => handleMultipleTagged("slider", "popsPosition")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Slider
        //                         </div>
        //                     </Button>
        //                     <Button
        //                         pressed={multipleTagged.popsPosition === "grid"}
        //                         onClick={() => handleMultipleTagged("grid", "popsPosition")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Grid
        //                         </div>
        //                     </Button>
        //                 </ButtonGroup>
        //                 {multipleTagged.popsPosition === "grid" &&
        //                     <div className="renge_main padding-top-bottom-12">
        //                         <TextField
        //                             value={multipleTagged.heading}
        //                             onChange={(value) => handleMultipleTagged(value, "heading")}
        //                             placeholder='Heading From Playlist Title'
        //                             label="Heading"
        //                             type="text"
        //                             autoComplete="off"
        //                         />
        //                     </div>
        //                 }
        //             </div>
        //         </>
        //     ),
        //     icon: <Icon source={ThemeTemplateIcon} tone="base" />,
        // },
        {
            title: "Custom CTA Button Settings",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Heading Text Font Size"
                            min={1}
                            max={25}
                            value={customCtaButton.headingFontSize}
                            onChange={value => handleCustomCTAbutton(value, "headingFontSize")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Heading Text Font Weight"
                            min={100}
                            max={700}
                            step={100}
                            value={customCtaButton.headingFontWeight}
                            onChange={value => handleCustomCTAbutton(value, "headingFontWeight")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Heading Text Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={customCtaButton.headingColor}
                                onChange={e =>
                                    handleCustomCTAbutton(e.target.value, "headingColor")
                                }
                            />
                            <Text>{customCtaButton.headingColor}</Text>
                        </div>
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Subheading Font Size"
                            min={1}
                            max={25}
                            value={customCtaButton.subHeadingFontSize}
                            onChange={value => handleCustomCTAbutton(value, "subHeadingFontSize")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Subheading Font Weight"
                            min={100}
                            max={700}
                            step={100}
                            value={customCtaButton.subheadingFontWeight}
                            onChange={value => handleCustomCTAbutton(value, "subheadingFontWeight")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Subheading Text Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={customCtaButton.color}
                                onChange={e => handleCustomCTAbutton(e.target.value, "color")}
                            />
                            <Text>{customCtaButton.color}</Text>
                        </div>
                    </div>
                </>
            ),
            icon: <Icon source={ButtonPressIcon} tone="base" />,
        },
        {
            title: "Quiz",
            content: (
                <>
                    <div style={{ margin: "5px 0px", fontWeight: "500" }}>Quiz Layout Style</div>
                    <Card>
                        <label className="renge_main padding-top-bottom-12 reelplaylist-popupLayout">
                            <RadioButton
                                label="1234"
                                name="1234"
                                checked={quize.quizOption === "1234"}
                                onChange={e => handleQuiz("1234", "quizOption")}
                            />
                            <div style={{ width: "125px" }}>
                                <img src={quiz1234} alt="Image" />
                            </div>
                        </label>
                        <label className="renge_main padding-top-bottom-12 reelplaylist-popupLayout">
                            <RadioButton
                                label="ABCD"
                                name="ABCD"
                                checked={quize.quizOption === "abcd"}
                                onChange={e => handleQuiz("abcd", "quizOption")}
                            />
                            <div style={{ width: "125px" }}>
                                <img src={quizAbcd} alt="Image" />
                            </div>
                        </label>
                        <label className="renge_main padding-top-bottom-12 reelplaylist-popupLayout">
                            <RadioButton
                                label="Roman"
                                name="Roman"
                                checked={quize.quizOption === "roman"}
                                onChange={e => handleQuiz("roman", "quizOption")}
                            />
                            <div style={{ width: "125px" }}>
                                <img src={roman} alt="Image" />
                            </div>
                        </label>
                        <label className="renge_main padding-top-bottom-12 reelplaylist-popupLayout">
                            <RadioButton
                                label="None"
                                name="None"
                                checked={quize.quizOption === "none"}
                                onChange={e => handleQuiz("none", "quizOption")}
                            />
                            <div style={{ width: "125px" }}>
                                <img src={none} alt="Image" />
                            </div>
                        </label>
                    </Card>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Quiz Heading Font Size"
                            min={1}
                            max={40}
                            value={quize.headingFontSize}
                            onChange={value => handleQuiz(value, "headingFontSize")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Quiz Heading Font Weight"
                            min={100}
                            max={700}
                            step={100}
                            value={quize.headingFontWeight}
                            onChange={value => handleQuiz(value, "headingFontWeight")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Quiz Heading Text Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={quize.headingColor}
                                onChange={e => handleQuiz(e.target.value, "headingColor")}
                            />
                            <Text>{quize.headingColor}</Text>
                        </div>
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Quiz Subheading Font Size"
                            min={1}
                            max={40}
                            value={quize.subHeadingFontSize}
                            onChange={value => handleQuiz(value, "subHeadingFontSize")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Quiz Subheading Font Weight"
                            min={100}
                            max={700}
                            step={100}
                            value={quize.subheadingFontWeight}
                            onChange={value => handleQuiz(value, "subheadingFontWeight")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Heading Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={quize.color}
                                onChange={e => handleQuiz(e.target.value, "color")}
                            />
                            <Text>{quize.color}</Text>
                        </div>
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Answer Highlight Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="answereStyle"
                                value={quize.answereStyle}
                                onChange={e => handleQuiz(e.target.value, "answereStyle")}
                            />
                            <Text>{quize.answereStyle}</Text>
                        </div>
                    </div>
                </>
            ),
            icon: <Icon source={AppsIcon} tone="base" />,
        },
        // {
        //     title: "Variates",
        //     content: (
        //         <>
        //             <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
        //                 <div style={{ marginBottom: "5px" }}>
        //                     <Text variant="headingSm" as="h6">
        //                         Pops Position
        //                     </Text>
        //                 </div>
        //                 <ButtonGroup fullWidth variant="segmented">
        //                     <Button
        //                         pressed={variates.popsPosition === "pills"}
        //                         onClick={() => handleVariates("pills", "popsPosition")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Pills
        //                         </div>
        //                     </Button>
        //                     <Button
        //                         pressed={variates.popsPosition === "squareBoxes"}
        //                         onClick={() => handleVariates("squareBoxes", "popsPosition")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Square Boxes
        //                         </div>
        //                     </Button>
        //                     <Button
        //                         pressed={variates.popsPosition === "dropdown"}
        //                         onClick={() => handleVariates("dropdown", "popsPosition")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Dropdown
        //                         </div>
        //                     </Button>
        //                 </ButtonGroup>
        //             </div>
        //         </>
        //     ),
        //     icon: <Icon source={VariantIcon} tone="base" />,
        // },
        // {
        //     title: "Quantity Selector",
        //     content: (
        //         <>
        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <Checkbox
        //                     label="Show Quantity Selector"
        //                     checked={quantitySelector.quantitySelector}
        //                     onChange={(value) => handleQuantity(value, "quantitySelector")}
        //                 />
        //             </div>

        //             {quantitySelector.quantitySelector &&
        //                 <div className="renge_main padding-top-bottom-12 flex-direction">
        //                     <Checkbox
        //                         label="Show Quantity Label"
        //                         checked={quantitySelector.quantityLabel}
        //                         onChange={(value) => handleQuantity(value, "quantityLabel")}
        //                     />
        //                 </div>
        //             }
        //         </>
        //     ),
        //     icon: <Icon source={PlusCircleIcon} tone="base" />,
        // },
        {
            title: "Add to Cart Button",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12">
                        <TextField
                            value={addToCart.text}
                            onChange={value => handleAddtoCart(value, "text")}
                            placeholder="Add to cart"
                            label="Button Text"
                            type="text"
                            autoComplete="off"
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Button Text Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={addToCart.textColor}
                                onChange={e => handleAddtoCart(e.target.value, "textColor")}
                            />
                            <Text>{addToCart.textColor}</Text>
                        </div>
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Button Background Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={addToCart.backgroundColor}
                                onChange={e => handleAddtoCart(e.target.value, "backgroundColor")}
                            />
                            <Text>{addToCart.backgroundColor}</Text>
                        </div>
                    </div>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Button Border Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={addToCart.borderColor}
                                onChange={e => handleAddtoCart(e.target.value, "borderColor")}
                            />
                            <Text>{addToCart.borderColor}</Text>
                        </div>
                    </div>
                    {/* <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        <div style={{ marginBottom: "5px" }}>
                            <Text variant="headingSm" as="h6">
                                Action
                            </Text>
                        </div>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={addToCart.action === "addItemCart"}
                                onClick={() => handleAddtoCart("addItemCart", "action")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    Add Item to cart
                                </div>
                            </Button>
                            <Button
                                pressed={addToCart.action === "directCheckout"}
                                onClick={() => handleAddtoCart("directCheckout", "action")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    Direct Checkout
                                </div>
                            </Button>
                        </ButtonGroup>
                    </div> */}
                </>
            ),
            icon: <Icon source={CartDownIcon} tone="base" />,
        },
        // {
        //     title: "Shop Now Button",
        //     content: (
        //         <>
        //             <div className="renge_main padding-top-bottom-12">
        //                 <TextField
        //                     value={shopNow.text}
        //                     onChange={(value) => handleShopNow(value, "text")}
        //                     placeholder='Add to cart'
        //                     label="Text"
        //                     type="text"
        //                     autoComplete="off"
        //                 />
        //             </div>
        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <label htmlFor="heading_color">
        //                     <Text variant="headingSm" as="h6">
        //                         Text Color
        //                     </Text>
        //                 </label>
        //                 <div className="heading_color_warp padding-6">
        //                     <input
        //                         className="heading_color_select margin-right-6"
        //                         type="color"
        //                         name="heading_color"
        //                         value={shopNow.textColor}
        //                         onChange={(e) => handleShopNow(e.target.value, "textColor")}
        //                     />
        //                     <Text>{shopNow.textColor}</Text>
        //                 </div>
        //             </div>
        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <label htmlFor="heading_color">
        //                     <Text variant="headingSm" as="h6">
        //                         Background Color
        //                     </Text>
        //                 </label>
        //                 <div className="heading_color_warp padding-6">
        //                     <input
        //                         className="heading_color_select margin-right-6"
        //                         type="color"
        //                         name="heading_color"
        //                         value={shopNow.backgroundColor}
        //                         onChange={(e) => handleShopNow(e.target.value, "backgroundColor")}
        //                     />
        //                     <Text>{shopNow.backgroundColor}</Text>
        //                 </div>
        //             </div>
        //         </>
        //     ),
        //     icon: <Icon source={CursorIcon} tone="base" />,
        // },
        // {
        //     title: "Product Info Button",
        //     content: (
        //         <>
        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <Checkbox
        //                     label="Show Product Info Button"
        //                     checked={productInfo.productInfo}
        //                     onChange={(value) => handleProductInfo(value, "productInfo")}
        //                 />
        //             </div>
        //             {productInfo?.productInfo &&
        //                 <>
        //                     <div className="renge_main padding-top-bottom-12">
        //                         <div>
        //                             <TextField
        //                                 value={productInfo.text}
        //                                 onChange={(value) => handleProductInfo(value, "text")}
        //                                 placeholder='More Info'
        //                                 label="Text"
        //                                 type="text"
        //                                 autoComplete="off"
        //                             />
        //                             <Checkbox
        //                                 label="Open link in the new tab"
        //                                 checked={productInfo.openLinkNewTab}
        //                                 onChange={(value) => handleProductInfo(value, "openLinkNewTab")}
        //                             />
        //                         </div>
        //                     </div>
        //                     <div className="renge_main padding-top-bottom-12 flex-direction">
        //                         <label htmlFor="heading_color">
        //                             <Text variant="headingSm" as="h6">
        //                                 Text Color
        //                             </Text>
        //                         </label>
        //                         <div className="heading_color_warp padding-6">
        //                             <input
        //                                 className="heading_color_select margin-right-6"
        //                                 type="color"
        //                                 name="heading_color"
        //                                 value={productInfo.textColor}
        //                                 onChange={(e) => handleProductInfo(e.target.value, "textColor")}
        //                             />
        //                             <Text>{productInfo.textColor}</Text>
        //                         </div>
        //                     </div>
        //                     <div className="renge_main padding-top-bottom-12 flex-direction">
        //                         <label htmlFor="heading_color">
        //                             <Text variant="headingSm" as="h6">
        //                                 Background Color
        //                             </Text>
        //                         </label>
        //                         <div className="heading_color_warp padding-6">
        //                             <input
        //                                 className="heading_color_select margin-right-6"
        //                                 type="color"
        //                                 name="heading_color"
        //                                 value={productInfo.backgroundColor}
        //                                 onChange={(e) => handleProductInfo(e.target.value, "backgroundColor")}
        //                             />
        //                             <Text>{productInfo.backgroundColor}</Text>
        //                         </div>
        //                     </div>
        //                     <div className="renge_main padding-top-bottom-12 flex-direction">
        //                         <label htmlFor="heading_color">
        //                             <Text variant="headingSm" as="h6">
        //                                 Border Color
        //                             </Text>
        //                         </label>
        //                         <div className="heading_color_warp padding-6">
        //                             <input
        //                                 className="heading_color_select margin-right-6"
        //                                 type="color"
        //                                 name="heading_color"
        //                                 value={productInfo.borderColor}
        //                                 onChange={(e) => handleProductInfo(e.target.value, "borderColor")}
        //                             />
        //                             <Text>{productInfo.borderColor}</Text>
        //                         </div>
        //                     </div>
        //                 </>
        //             }
        //         </>
        //     ),
        //     icon: <Icon source={InfoIcon} tone="base" />,
        // },
        // {
        //     title: "Recommended Products",
        //     content: (
        //         <>
        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <Checkbox
        //                     label="Mute Videos by Default"
        //                     checked={recommendedProduct.muteVideo}
        //                     onChange={(value) => handleRecommendedProduct(value, "muteVideo")}
        //                 />
        //             </div>
        //         </>
        //     ),
        //     icon: <Icon source={ProductAddIcon} tone="base" />,
        // },
        // {
        //     title: "Additional Settings",
        //     content: (
        //         <>
        //             {/* <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
        //                 <div style={{ marginBottom: "5px" }}>
        //                     <Text variant="headingSm" as="h6">
        //                         Cart Button Action
        //                     </Text>
        //                 </div>
        //                 <ButtonGroup fullWidth variant="segmented">
        //                     <Button
        //                         pressed={otherSettings.cartButton === "gotoMiniCart"}
        //                         onClick={() => handleOtherSettings("gotoMiniCart", "cartButton")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Go to mini cart
        //                         </div>
        //                     </Button>
        //                     <Button
        //                         pressed={otherSettings.cartButton === "openminiCart"}
        //                         onClick={() => handleOtherSettings("openminiCart", "cartButton")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Open Mini Cart
        //                         </div>
        //                     </Button>
        //                 </ButtonGroup>
        //             </div>

        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <Checkbox
        //                     label="Mute Videos by Default"
        //                     checked={otherSettings.muteVideo}
        //                     onChange={(value) => handleOtherSettings(value, "muteVideo")}
        //                 />
        //             </div>

        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <Checkbox
        //                     label="Keep Description Tab open by Default"
        //                     checked={otherSettings.keepDescription}
        //                     onChange={(value) => handleOtherSettings(value, "keepDescription")}
        //                 />
        //             </div>

        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <Checkbox
        //                     label="Keep Reviews Tab open by Default"
        //                     checked={otherSettings.keepReviews}
        //                     onChange={(value) => handleOtherSettings(value, "keepReviews")}
        //                 />
        //             </div>

        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <Checkbox
        //                     label="Show Navigators in Mobile"
        //                     checked={otherSettings.showNavigators}
        //                     onChange={(value) => {
        //                         handleOtherSettings(value, "showNavigators")
        //                         if (!value) {
        //                             handlePopupLayout("templateType", "defult")
        //                         }
        //                     }}
        //                 />
        //             </div> */}

        //             <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
        //                 <div style={{ marginBottom: "5px" }}>
        //                     <Text variant="headingSm" as="h6">
        //                         Watermark Options
        //                     </Text>
        //                 </div>
        //                 <ButtonGroup fullWidth variant="segmented">
        //                     <Button
        //                         pressed={otherSettings.waterMark === "videoVibe"}
        //                         onClick={() => handleOtherSettings("videoVibe", "waterMark")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Video Vibe
        //                         </div>
        //                     </Button>
        //                     <Button
        //                         pressed={otherSettings.waterMark === "yourLogo"}
        //                         onClick={() => handleOtherSettings("yourLogo", "waterMark")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Your Logo
        //                         </div>
        //                     </Button>
        //                     <Button
        //                         pressed={otherSettings.waterMark === "remove"}
        //                         onClick={() => handleOtherSettings("remove", "waterMark")}
        //                     >
        //                         <div
        //                             style={{
        //                                 display: "flex",
        //                                 columnGap: "6px",
        //                                 alignItems: "center",
        //                             }}
        //                         >
        //                             Remove
        //                         </div>
        //                     </Button>
        //                 </ButtonGroup>
        //             </div>

        //             {/* <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <div style={{ marginTop: "10px" }}>
        //                     <Banner title="Kindly upgrade your plan to remove watermark" sectioned tone="critical">
        //                         <Button onClick={() => console.log("Upgrade")}>
        //                             Upgrade
        //                         </Button>
        //                     </Banner>
        //                 </div>

        //             </div> */}
        //         </>
        //     ),
        //     icon: <Icon source={SettingsIcon} tone="base" />,
        // },
    ]

    const saveCustomizedDesign = async () => {
        setLoading("save")
        const formData = {
            configureData: {
                popupLayout,
                productImage,
                productTitle,
                prices,
                multipleTagged,
                customCtaButton,
                quize,
                variates,
                quantitySelector,
                addToCart,
                shopNow,
                productInfo,
                recommendedProduct,
                otherSettings,
            },
        }

        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure?shop=${shopName}&path=reelDetails`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(formData),
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData))
            }

            const data = await response.json()
            if (response.status === 201) {
                showToast(data.message)
            }
        } catch (error) {
            console.error("Error saving customized data:", error)
            showToast(error, true)
        } finally {
            getCustomizeData()
            setLoading("")
        }
    }

    const products = [
        {
            title: "lorem Ipsme title here",
            price: "$xx.xx",
            disPrice: "$xx.xx",
            Image: product1,
        },
        {
            title: "lorem Ipsme title here",
            price: "$xx.xx",
            disPrice: "$xx.xx",
            Image: product2,
        },
        {
            title: "lorem Ipsme title here",
            price: "$xx.xx",
            disPrice: "$xx.xx",
            Image: product3,
        },
        {
            title: "lorem Ipsme title here",
            price: "$xx.xx",
            disPrice: "$xx.xx",
            Image: product4,
        },
    ]

    const quizOption = quize.quizOption

    const answerLabels =
        quizOption === "1234"
            ? ["1", "2", "3", "4"]
            : quizOption === "abcd"
                ? ["A", "B", "C", "D"]
                : quizOption === "roman"
                    ? ["I", "II", "III", "IV"]
                    : ["A", "B", "C", "D"]

    const answers = answerLabels.map((label, index) => ({
        label,
        text: `Answer ${label}`,
    }))

    const getAspectRatioWidthHeight = aspectRatio => {
        const baseWidth = 142 // Fixed width for the image

        switch (aspectRatio) {
            case "1:1":
                return { width: `${baseWidth}px`, height: `${baseWidth}px` } // Square (1:1)
            case "3:4":
                return { width: `${baseWidth}px`, height: `${baseWidth * (4 / 3)}px` } // 3:4
            case "4:5":
                return { width: `${baseWidth}px`, height: `${baseWidth * (5 / 4)}px` } // 4:5
            case "4:6":
                return { width: `${baseWidth}px`, height: `${baseWidth * (6 / 4)}px` } // 4:6
            default:
                return { width: `${baseWidth}px`, height: `${baseWidth}px` } // Default to square
        }
    }

    const getMobileAspectRatioWidthHeight = aspectRatio => {
        const baseWidth = 80 // Fixed width for the image

        switch (aspectRatio) {
            case "1:1":
                return { width: `${baseWidth}px`, height: `${baseWidth}px` } // Square (1:1)
            case "3:4":
                return { width: `${baseWidth}px`, height: `${baseWidth * (4 / 3)}px` } // 3:4
            case "4:5":
                return { width: `${baseWidth}px`, height: `${baseWidth * (5 / 4)}px` } // 4:5
            case "4:6":
                return { width: `${baseWidth}px`, height: `${baseWidth * (6 / 4)}px` } // 4:6
            default:
                return { width: `${baseWidth}px`, height: `${baseWidth}px` } // Default to square
        }
    }

    const getMobileGridAspectRatioWidthHeight = aspectRatio => {
        const baseWidth = 204 // Fixed width for the image

        switch (aspectRatio) {
            case "1:1":
                return { width: `${baseWidth}px`, height: `${baseWidth}px` } // Square (1:1)
            case "3:4":
                return { width: `${baseWidth}px`, height: `${baseWidth * (4 / 3)}px` } // 3:4
            case "4:5":
                return { width: `${baseWidth}px`, height: `${baseWidth * (5 / 4)}px` } // 4:5
            case "4:6":
                return { width: `${baseWidth}px`, height: `${baseWidth * (6 / 4)}px` } // 4:6
            default:
                return { width: `${baseWidth}px`, height: `${baseWidth}px` } // Default to square
        }
    }

    return (
        <Grid>
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
                <Card padding={0}>
                    <div style={{ padding: "8px" }}>
                        {accordionData.map((item, index) => (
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
                                            columnGap: "4px"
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
                                    <div
                                        className="accordion-content"
                                        style={{ padding: "4px 10px 12px" }}
                                    >
                                        {item.content}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="reset-setting-btn padding-12">
                        <Button onClick={getCustomizeData}>
                            <Text className="padding-bottom-4">Undo </Text>
                            <Icon source={AdjustIcon} tone="base" />
                        </Button>
                    </div>
                </Card>
            </Grid.Cell>
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
                <Card padding={0}>
                    <div
                        style={{
                            padding: "8px",
                            display: device.desktop ? "block" : "flex",
                            flexDirection: "column",
                            alignItems: "center",
                        }}
                    >
                        <div>
                            <Banner
                                fullWidth
                                title="Preview uses sample content for layout demonstration. Your store's real data will appear after publishing."
                                tone="warning"
                            ></Banner>
                        </div>
                        <div style={{ marginTop: device.mobile ? "10px" : "" }}>
                            <Card padding={0}>
                                <div
                                    style={{
                                        padding: "1rem",
                                        marginTop: device.mobile ? "0px" : "10px",
                                        width: device.desktop ? "100%" : "350px",
                                        backgroundColor: "rgba(0, 0, 0, 0.1)",
                                        boxShadow: "0px 4px 10px rgba(0, 0, 0, 0.5)",
                                    }}
                                >
                                    {device.desktop && (
                                        <div
                                            style={{
                                                position: "relative",
                                            }}
                                        >
                                            {/* <div
                                                className={`padding-8 desktop-carousal-wrapper`}
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    opacity: "0.9",
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        fontSize: "24px",
                                                        color: "#DCDCDC",
                                                        fontWeight: "900",
                                                    }}
                                                >
                                                    <Text as="p" fontWeight="bold">
                                                        LOGO
                                                    </Text>
                                                </div>

                                                <SkeletonTabs count={3} />

                                                <div
                                                    style={{
                                                        display: "flex",
                                                        gap: "0.4rem",
                                                    }}
                                                >
                                                    <SkeletonThumbnail size="extraSmall" />
                                                    <SkeletonThumbnail size="extraSmall" />
                                                    <SkeletonThumbnail size="extraSmall" />
                                                </div>
                                            </div>

                                            <div
                                                style={{
                                                    marginTop: "5px",
                                                    borderRadius: "10px",
                                                    padding: "16px",
                                                    display: "flex",
                                                    justifyContent: "center",
                                                    gap: "1rem",
                                                    height: "120px",
                                                    backgroundColor: "#F3F3F3",
                                                    opacity: "0.9",
                                                }}
                                            ></div>

                                            <div
                                                style={{
                                                    marginTop: "10px",
                                                    borderRadius: "10px",
                                                    padding: "16px",
                                                    display: "flex",
                                                    justifyContent: "center",
                                                    gap: "1rem",
                                                    backgroundColor: "#F3F3F3",
                                                    opacity: "0.9",
                                                }}
                                            >
                                                {Array(4)
                                                    .fill(0)
                                                    .map((_, index) => (
                                                        <div>
                                                            <div
                                                                key={index}
                                                                style={{
                                                                    height: "140px",
                                                                    width: "120px",
                                                                    background: "#FFFFFF",
                                                                }}
                                                            ></div>
                                                            <div
                                                                style={{
                                                                    marginTop: "8px",
                                                                    background: "#FFFFFF",
                                                                    height: "10px",
                                                                    width: "100px",
                                                                    borderRadius: "5px",
                                                                }}
                                                            ></div>
                                                            <div
                                                                style={{
                                                                    marginTop: "8px",
                                                                    background: "#FFFFFF",
                                                                    height: "10px",
                                                                    width: "50px",
                                                                    borderRadius: "5px",
                                                                }}
                                                            ></div>
                                                        </div>
                                                    ))}
                                            </div> */}

                                            {/* Popup */}
                                            <div
                                                style={{
                                                    // position: "absolute",
                                                    // top: "-6px",
                                                    // left: "50%",
                                                    // transform: "translateX(-50%)",
                                                    borderRadius: "10px",
                                                    padding: "20px",
                                                    zIndex: 10,
                                                    display: "flex",
                                                }}
                                            >
                                                {activeIndex === 6 ? (
                                                    <>
                                                        <div>
                                                            <img src={ReelImg} />
                                                        </div>
                                                        <div
                                                            style={{
                                                                background: "#303030",
                                                                boxShadow:
                                                                    "0px 4px 10px rgba(0, 0, 0, 0.2)",
                                                                width: "340px",
                                                                height: "387px",
                                                                padding: "10px",
                                                                display: "flex",
                                                                alignItems: "start",
                                                                justifyContent: "start",
                                                                flexDirection: "column",
                                                            }}
                                                        >
                                                            <div style={{ margin: "15px 0px" }}>
                                                                <p
                                                                    style={{
                                                                        color: `${quize.headingColor}`,
                                                                        fontSize: `${quize.headingFontSize}px`,
                                                                        fontWeight: `${quize.headingFontWeight}`,
                                                                    }}
                                                                >
                                                                    Question 1
                                                                </p>
                                                                <p
                                                                    style={{
                                                                        color: `${quize.color}`,
                                                                        marginTop: "10px",
                                                                        fontSize: `${quize.subHeadingFontSize}px`,
                                                                        fontWeight: `${quize.subheadingFontWeight}`,
                                                                    }}
                                                                >
                                                                    Question 1
                                                                </p>
                                                            </div>
                                                            {answers.map((answer, index) => (
                                                                <div
                                                                    key={index}
                                                                    style={{
                                                                        border: `2px solid ${hovered === index ? quize.answereStyle : "white"}`,
                                                                        display: "flex",
                                                                        alignItems: "center",
                                                                        padding: "8px",
                                                                        borderRadius: "5px",
                                                                        width: "100%",
                                                                        marginBottom: "10px",
                                                                        cursor: "pointer",
                                                                    }}
                                                                    onMouseEnter={() =>
                                                                        setHovered(index)
                                                                    }
                                                                    onMouseLeave={() =>
                                                                        setHovered(null)
                                                                    }
                                                                >
                                                                    {quize.quizOption !==
                                                                        "none" && (
                                                                            <div
                                                                                style={{
                                                                                    // backgroundColor: hovered === index ? `${quize.answereStyle}` : "#D9D9D9",
                                                                                    backgroundColor:
                                                                                        "#D9D9D9",
                                                                                    fontSize:
                                                                                        "20px",
                                                                                    fontWeight:
                                                                                        "500",
                                                                                    width: "30px",
                                                                                    height: "30px",
                                                                                    borderRadius:
                                                                                        "5px",
                                                                                    display: "flex",
                                                                                    justifyContent:
                                                                                        "center",
                                                                                    alignItems:
                                                                                        "center",
                                                                                }}
                                                                            >
                                                                                {answer.label}
                                                                            </div>
                                                                        )}
                                                                    <p
                                                                        style={{
                                                                            color: "white",
                                                                            fontSize: "14px",
                                                                            marginLeft:
                                                                                quize.quizOption ===
                                                                                    "none"
                                                                                    ? "5px"
                                                                                    : "20px",
                                                                        }}
                                                                    >
                                                                        {answer.text}
                                                                    </p>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </>
                                                ) : activeIndex === 10 ? (
                                                    <>
                                                        <div
                                                            style={{
                                                                position: "relative",
                                                                bottom: 0,
                                                            }}
                                                        >
                                                            <img src={ReelImg} />
                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    bottom: 20,
                                                                    left: 9,
                                                                    backgroundColor:
                                                                        "rgba(255, 255, 255, 0.7)",
                                                                    borderRadius: "10px",
                                                                    padding: "10px",
                                                                    width: "206px",
                                                                }}
                                                            >
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        gap: "0.5rem",
                                                                    }}
                                                                >
                                                                    <img
                                                                        src={product1}
                                                                        width="40px"
                                                                        height="40px"
                                                                    />
                                                                    <div
                                                                        style={{
                                                                            lineHeight: "10px",
                                                                            marginTop: "5px",
                                                                        }}
                                                                    >
                                                                        <p
                                                                            style={{
                                                                                fontSize:
                                                                                    "12px",
                                                                                fontWeight:
                                                                                    "500",
                                                                            }}
                                                                        >
                                                                            Lorum Ipsum Title
                                                                        </p>
                                                                        <span
                                                                            style={{
                                                                                fontSize:
                                                                                    "10px",
                                                                                fontWeight:
                                                                                    "600",
                                                                            }}
                                                                        >
                                                                            $xx.xx
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                                <div
                                                                    style={{
                                                                        marginTop: "8px",
                                                                        width: "100%",
                                                                    }}
                                                                >
                                                                    <button
                                                                        style={{
                                                                            backgroundColor:
                                                                                shopNow.backgroundColor,
                                                                            border: "none",
                                                                            color: shopNow.textColor,
                                                                            fontWeight: "500",
                                                                            borderRadius:
                                                                                "12px",
                                                                            padding: "4px",
                                                                            width: "100%",
                                                                        }}
                                                                    >
                                                                        {shopNow.text}
                                                                    </button>
                                                                </div>
                                                            </div>
                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    bottom: 128,
                                                                    right: 10,
                                                                }}
                                                            >
                                                                {/* <div style={{ backgroundColor: "rgba(0, 0, 0, 0.5)", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", color: 'white' }}>
                                                                        <Icon source={ShareIcon} />
                                                                    </div> */}
                                                                <div
                                                                    style={{
                                                                        marginTop: "10px",
                                                                        backgroundColor:
                                                                            "rgba(0, 0, 0, 0.5)",
                                                                        borderRadius: "50%",
                                                                        width: "40px",
                                                                        height: "40px",
                                                                        display: "flex",
                                                                        alignItems: "center",
                                                                        justifyContent:
                                                                            "center",
                                                                        color: "white",
                                                                    }}
                                                                >
                                                                    <Icon source={SoundIcon} />
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </>
                                                ) : activeIndex === 5 ||
                                                    popupLayout.templateType === "stacked" ||
                                                    otherSettings.showNavigators === true ? (
                                                    <>
                                                        <div style={{ position: "relative" }}>
                                                            <img src={ReelImg} />
                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    bottom: 10,
                                                                    padding: "0px 10px",
                                                                }}
                                                            >
                                                                <p
                                                                    style={{
                                                                        fontSize: `${customCtaButton.headingFontSize}px`,
                                                                        color: customCtaButton.headingColor,
                                                                        fontWeight:
                                                                            customCtaButton.headingFontWeight,
                                                                    }}
                                                                >
                                                                    Here is dummy heading of
                                                                    Custom Button
                                                                </p>
                                                                <span
                                                                    style={{
                                                                        fontSize: `${customCtaButton.subHeadingFontSize}px`,
                                                                        color: customCtaButton.color,
                                                                        fontWeight:
                                                                            customCtaButton.subheadingFontWeight,
                                                                    }}
                                                                >
                                                                    Here is dummy heading of
                                                                    Custom Button
                                                                </span>
                                                                <div
                                                                    className="addReelPopup-button-wrapper flex-direction"
                                                                    style={{
                                                                        marginTop: "5px",
                                                                        display: "flex",
                                                                    }}
                                                                >
                                                                    <Button
                                                                        variant="primary"
                                                                        onClick={
                                                                            openBootomPopup
                                                                        }
                                                                    >
                                                                        Buy it now
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    bottom: 100,
                                                                    right: 10,
                                                                }}
                                                            >
                                                                {/* <div style={{ backgroundColor: "rgba(0, 0, 0, 0.5)", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", color: 'white' }}>
                                                                        <Icon source={ShareIcon} />
                                                                    </div> */}
                                                                <div
                                                                    style={{
                                                                        marginTop: "10px",
                                                                        backgroundColor:
                                                                            "rgba(0, 0, 0, 0.5)",
                                                                        borderRadius: "50%",
                                                                        width: "40px",
                                                                        height: "40px",
                                                                        display: "flex",
                                                                        alignItems: "center",
                                                                        justifyContent:
                                                                            "center",
                                                                        color: "white",
                                                                    }}
                                                                >
                                                                    <Icon source={SoundIcon} />
                                                                </div>
                                                            </div>

                                                            {openBotomPopup && (
                                                                <div
                                                                    style={{
                                                                        position: "absolute",
                                                                        bottom: 5,
                                                                        left: 0,
                                                                        width: "100%",
                                                                        backgroundColor: "#fff",
                                                                        boxShadow:
                                                                            "0px -2px 10px rgba(0, 0, 0, 0.2)",
                                                                        borderTopLeftRadius:
                                                                            "10px",
                                                                        borderTopRightRadius:
                                                                            "10px",
                                                                        padding: "10px",
                                                                        zIndex: 1000,
                                                                        height: openBotomPopup
                                                                            ? "300px"
                                                                            : "100px",
                                                                        transition:
                                                                            "height 0.7s ease-in-out",
                                                                        overflowY: "auto",
                                                                        scrollbarWidth: "none",
                                                                        transform:
                                                                            openBotomPopup
                                                                                ? "translateY(0)"
                                                                                : "translateY(100%)",
                                                                    }}
                                                                >
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            justifyContent:
                                                                                "end",
                                                                            alignItems:
                                                                                "center",
                                                                            cursor: "pointer",
                                                                        }}
                                                                        onClick={() =>
                                                                            setOpenBotomPopup(
                                                                                false
                                                                            )
                                                                        }
                                                                    >
                                                                        <Icon
                                                                            source={XCircleIcon}
                                                                        />
                                                                    </div>
                                                                    {multipleTagged.popsPosition ===
                                                                        "slider" ? (
                                                                        <div
                                                                            style={{
                                                                                width: "100%",
                                                                                overflow:
                                                                                    "auto",
                                                                                scrollbarWidth:
                                                                                    "thin",
                                                                                display: "flex",
                                                                            }}
                                                                        >
                                                                            {products.map(
                                                                                (
                                                                                    value,
                                                                                    index
                                                                                ) => (
                                                                                    <div
                                                                                        key={
                                                                                            index
                                                                                        }
                                                                                    >
                                                                                        <div
                                                                                            style={{
                                                                                                marginRight:
                                                                                                    "10px",
                                                                                            }}
                                                                                            className="desktop-carousal-wrapper-inner"
                                                                                        >
                                                                                            <div
                                                                                                style={{
                                                                                                    width: "80px",
                                                                                                }}
                                                                                            >
                                                                                                <img
                                                                                                    style={{
                                                                                                        width: "100%",
                                                                                                        height: "100%",
                                                                                                        objectFit:
                                                                                                            "cover",
                                                                                                        borderRadius:
                                                                                                            "6px",
                                                                                                    }}
                                                                                                    src={
                                                                                                        value.Image
                                                                                                    }
                                                                                                />
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                )
                                                                            )}
                                                                        </div>
                                                                    ) : multipleTagged.popsPosition ===
                                                                        "grid" ? (
                                                                        <>
                                                                            <p
                                                                                style={{
                                                                                    margin: "0px 0px 8px 0px",
                                                                                    fontWeight:
                                                                                        "500",
                                                                                    fontSize:
                                                                                        "15px",
                                                                                }}
                                                                            >
                                                                                {
                                                                                    multipleTagged.heading
                                                                                }
                                                                            </p>
                                                                            <div
                                                                                style={{
                                                                                    width: "100%",
                                                                                    display:
                                                                                        "flex",
                                                                                    justifyContent:
                                                                                        "space-between",
                                                                                    flexWrap:
                                                                                        "wrap",
                                                                                }}
                                                                            >
                                                                                {products.map(
                                                                                    (
                                                                                        value,
                                                                                        index
                                                                                    ) => (
                                                                                        <div
                                                                                            key={
                                                                                                index
                                                                                            }
                                                                                            style={{
                                                                                                width: "100%",
                                                                                            }}
                                                                                        >
                                                                                            <div className="desktop-carousal-wrapper-inner">
                                                                                                <div
                                                                                                    style={{
                                                                                                        width: "100%",
                                                                                                    }}
                                                                                                >
                                                                                                    <img
                                                                                                        style={{
                                                                                                            width: "100%",
                                                                                                            height: "100%",
                                                                                                            objectFit:
                                                                                                                "cover",
                                                                                                            borderRadius:
                                                                                                                "6px",
                                                                                                        }}
                                                                                                        src={
                                                                                                            value.Image
                                                                                                        }
                                                                                                    />
                                                                                                </div>
                                                                                                <p>
                                                                                                    {
                                                                                                        value.title
                                                                                                    }
                                                                                                </p>
                                                                                                <span
                                                                                                    style={{
                                                                                                        color: "#303030",
                                                                                                    }}
                                                                                                >
                                                                                                    {
                                                                                                        value.price
                                                                                                    }
                                                                                                </span>
                                                                                                <span
                                                                                                    style={{
                                                                                                        color: "#303030",
                                                                                                        textDecoration:
                                                                                                            "line-through",
                                                                                                        marginLeft:
                                                                                                            "10px",
                                                                                                    }}
                                                                                                >
                                                                                                    {
                                                                                                        value.disPrice
                                                                                                    }
                                                                                                </span>
                                                                                                <div
                                                                                                    className="addReelPopup-button-wrapper flex-direction"
                                                                                                    style={{
                                                                                                        marginTop:
                                                                                                            "10px",
                                                                                                        display:
                                                                                                            "flex",
                                                                                                    }}
                                                                                                >
                                                                                                    <Button variant="primary">
                                                                                                        Buy
                                                                                                        it
                                                                                                        now
                                                                                                    </Button>
                                                                                                </div>
                                                                                            </div>
                                                                                        </div>
                                                                                    )
                                                                                )}
                                                                            </div>
                                                                        </>
                                                                    ) : null}
                                                                    <div
                                                                        style={{
                                                                            marginTop: "10px",
                                                                        }}
                                                                    >
                                                                        <p
                                                                            style={{
                                                                                fontSize: `${productTitle.fontSize}px`,
                                                                                fontWeight:
                                                                                    productTitle.fontWeight,
                                                                                color: productTitle.color,
                                                                                marginBottom:
                                                                                    "8px",
                                                                            }}
                                                                        >
                                                                            Bolvy dummy product
                                                                        </p>
                                                                        <span
                                                                            style={{
                                                                                color: prices.salePriceColor,
                                                                            }}
                                                                        >
                                                                            $129.00 CAD
                                                                        </span>
                                                                        <span
                                                                            style={{
                                                                                color: prices.regularPriceColor,
                                                                                textDecoration:
                                                                                    "line-through",
                                                                                marginLeft:
                                                                                    "10px",
                                                                            }}
                                                                        >
                                                                            $135.00 CAD
                                                                        </span>
                                                                        {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>}

                                                                        {variates.popsPosition ===
                                                                            "dropdown" ? (
                                                                            <div
                                                                                style={{
                                                                                    display:
                                                                                        "flex",
                                                                                    marginTop:
                                                                                        "10px",
                                                                                    gap: "1rem",
                                                                                    width: "100%",
                                                                                }}
                                                                            >
                                                                                <div
                                                                                    style={{
                                                                                        width: "100%",
                                                                                    }}
                                                                                >
                                                                                    <Select
                                                                                        label="Color"
                                                                                        options={[
                                                                                            "Emerald",
                                                                                            "Black",
                                                                                            "Cognac",
                                                                                            "Denim",
                                                                                            "Brown",
                                                                                            "Violet",
                                                                                        ]}
                                                                                    />
                                                                                </div>
                                                                                <div
                                                                                    style={{
                                                                                        width: "100%",
                                                                                    }}
                                                                                >
                                                                                    <Select
                                                                                        label="Size"
                                                                                        options={[
                                                                                            "SM",
                                                                                            "M",
                                                                                            "L",
                                                                                            "Xl",
                                                                                            "XXL",
                                                                                            "XXXL",
                                                                                        ]}
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                        ) : (
                                                                            <>
                                                                                <div
                                                                                    style={{
                                                                                        marginTop:
                                                                                            "10px",
                                                                                    }}
                                                                                >
                                                                                    <Text>
                                                                                        Color
                                                                                    </Text>
                                                                                    <div
                                                                                        style={{
                                                                                            display:
                                                                                                "flex",
                                                                                            gap: "10px",
                                                                                            flexWrap:
                                                                                                "wrap",
                                                                                            marginTop:
                                                                                                "5px",
                                                                                        }}
                                                                                    >
                                                                                        {[
                                                                                            "Emerald",
                                                                                            "Black",
                                                                                            "Cognac",
                                                                                            "Denim",
                                                                                            "Brown",
                                                                                            "Violet",
                                                                                        ].map(
                                                                                            (
                                                                                                color,
                                                                                                index
                                                                                            ) => (
                                                                                                <div
                                                                                                    key={
                                                                                                        index
                                                                                                    }
                                                                                                    style={{
                                                                                                        backgroundColor:
                                                                                                            "#E3E3E3",
                                                                                                        padding:
                                                                                                            "3px 10px",
                                                                                                        borderRadius:
                                                                                                            variates.popsPosition ===
                                                                                                                "squareBoxes"
                                                                                                                ? "0px"
                                                                                                                : "20px",
                                                                                                    }}
                                                                                                >
                                                                                                    {
                                                                                                        color
                                                                                                    }
                                                                                                </div>
                                                                                            )
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                                <div
                                                                                    style={{
                                                                                        marginTop:
                                                                                            "10px",
                                                                                    }}
                                                                                >
                                                                                    <Text>
                                                                                        Size
                                                                                    </Text>
                                                                                    <div
                                                                                        style={{
                                                                                            display:
                                                                                                "flex",
                                                                                            gap: "10px",
                                                                                            flexWrap:
                                                                                                "wrap",
                                                                                            marginTop:
                                                                                                "5px",
                                                                                        }}
                                                                                    >
                                                                                        {[
                                                                                            "SM",
                                                                                            "M",
                                                                                            "L",
                                                                                            "Xl",
                                                                                            "XXL",
                                                                                            "XXXL",
                                                                                        ].map(
                                                                                            (
                                                                                                size,
                                                                                                index
                                                                                            ) => (
                                                                                                <div
                                                                                                    key={
                                                                                                        index
                                                                                                    }
                                                                                                    style={{
                                                                                                        backgroundColor:
                                                                                                            "#E3E3E3",
                                                                                                        padding:
                                                                                                            "3px 10px",
                                                                                                        borderRadius:
                                                                                                            variates.popsPosition ===
                                                                                                                "squareBoxes"
                                                                                                                ? "0px"
                                                                                                                : "20px",
                                                                                                    }}
                                                                                                >
                                                                                                    {
                                                                                                        size
                                                                                                    }
                                                                                                </div>
                                                                                            )
                                                                                        )}
                                                                                    </div>
                                                                                </div>
                                                                            </>
                                                                        )}
                                                                        {quantitySelector.quantitySelector && (
                                                                            <div
                                                                                style={{
                                                                                    marginTop:
                                                                                        "10px",
                                                                                }}
                                                                            >
                                                                                {quantitySelector.quantityLabel && (
                                                                                    <Text>
                                                                                        Quantity
                                                                                    </Text>
                                                                                )}
                                                                                <div
                                                                                    style={{
                                                                                        marginTop:
                                                                                            "5px",
                                                                                        backgroundColor:
                                                                                            "#E3E3E3",
                                                                                        height: "25px",
                                                                                        display:
                                                                                            "flex",
                                                                                        justifyContent:
                                                                                            "space-between",
                                                                                        padding:
                                                                                            "0px 10px",
                                                                                        borderRadius:
                                                                                            "5px",
                                                                                        alignItems:
                                                                                            "center",
                                                                                    }}
                                                                                >
                                                                                    <Icon
                                                                                        source={
                                                                                            MinusCircleIcon
                                                                                        }
                                                                                    />
                                                                                    <p
                                                                                        style={{
                                                                                            fontWeight:
                                                                                                "500",
                                                                                        }}
                                                                                    >
                                                                                        1
                                                                                    </p>
                                                                                    <Icon
                                                                                        source={
                                                                                            PlusCircleIcon
                                                                                        }
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                        <div
                                                                            style={{
                                                                                marginTop:
                                                                                    "15px",
                                                                                display: "flex",
                                                                                gap: "10px",
                                                                                cursor: "pointer",
                                                                            }}
                                                                        >
                                                                            {productInfo.productInfo && (
                                                                                <button
                                                                                    style={{
                                                                                        border: `2px solid ${productInfo.borderColor}`,
                                                                                        backgroundColor:
                                                                                            productInfo.backgroundColor,
                                                                                        color: productInfo.textColor,
                                                                                        fontWeight:
                                                                                            "500",
                                                                                        borderRadius:
                                                                                            "10px",
                                                                                        padding:
                                                                                            "8px",
                                                                                        width: "100%",
                                                                                        display:
                                                                                            "flex",
                                                                                        justifyContent:
                                                                                            "center",
                                                                                        alignItems:
                                                                                            "center",
                                                                                        gap: "5px",
                                                                                    }}
                                                                                >
                                                                                    <Icon
                                                                                        source={
                                                                                            AlertCircleIcon
                                                                                        }
                                                                                    />{" "}
                                                                                    {
                                                                                        productInfo.text
                                                                                    }
                                                                                </button>
                                                                            )}
                                                                            <button
                                                                                style={{
                                                                                    border: `2px solid ${addToCart.borderColor}`,
                                                                                    backgroundColor:
                                                                                        addToCart.backgroundColor,
                                                                                    color: addToCart.textColor,
                                                                                    fontWeight:
                                                                                        "500",
                                                                                    borderRadius:
                                                                                        "10px",
                                                                                    padding:
                                                                                        "8px",
                                                                                    width: "100%",
                                                                                }}
                                                                            >
                                                                                {addToCart.text}
                                                                            </button>
                                                                            <button
                                                                                style={{
                                                                                    border: `2px solid black`,
                                                                                    backgroundColor:
                                                                                        "white",
                                                                                    color: "black",
                                                                                    fontWeight:
                                                                                        "500",
                                                                                    borderRadius:
                                                                                        "10px",
                                                                                    padding:
                                                                                        "8px",
                                                                                    width: "45px",
                                                                                }}
                                                                            >
                                                                                <Icon
                                                                                    source={
                                                                                        CartIcon
                                                                                    }
                                                                                />
                                                                            </button>
                                                                        </div>
                                                                        <div
                                                                            style={{
                                                                                marginTop:
                                                                                    "10px",
                                                                            }}
                                                                        >
                                                                            {otherSettings.keepDescription && (
                                                                                <Card
                                                                                    padding={0}
                                                                                >
                                                                                    <div
                                                                                        style={{
                                                                                            padding:
                                                                                                "10px",
                                                                                            marginTop:
                                                                                                "5px",
                                                                                        }}
                                                                                    >
                                                                                        <div
                                                                                            style={{
                                                                                                display:
                                                                                                    "flex",
                                                                                                justifyContent:
                                                                                                    "space-between",
                                                                                            }}
                                                                                        >
                                                                                            Discription
                                                                                            <div>
                                                                                                <Icon
                                                                                                    source={
                                                                                                        CircleChevronDownIcon
                                                                                                    }
                                                                                                />
                                                                                            </div>
                                                                                        </div>

                                                                                        <div
                                                                                            style={{
                                                                                                marginTop:
                                                                                                    "10px",
                                                                                            }}
                                                                                        >
                                                                                            <p>
                                                                                                Bran
                                                                                                Name:{" "}
                                                                                                <strong>
                                                                                                    Abc
                                                                                                </strong>
                                                                                            </p>
                                                                                            <p>
                                                                                                Shap:{" "}
                                                                                                <strong>
                                                                                                    Circle
                                                                                                </strong>
                                                                                            </p>
                                                                                            <p>
                                                                                                Type:{" "}
                                                                                                <strong>
                                                                                                    New
                                                                                                </strong>
                                                                                            </p>
                                                                                            <p>
                                                                                                Origin:{" "}
                                                                                                <strong>
                                                                                                    India
                                                                                                </strong>
                                                                                            </p>
                                                                                            <p>
                                                                                                Main
                                                                                                Material:{" "}
                                                                                                <strong>
                                                                                                    Wooden
                                                                                                </strong>
                                                                                            </p>
                                                                                            <p>
                                                                                                Closure
                                                                                                Type:{" "}
                                                                                                <strong>
                                                                                                    Summer
                                                                                                </strong>
                                                                                            </p>
                                                                                            <p>
                                                                                                Hardness:{" "}
                                                                                                <strong>
                                                                                                    Soft
                                                                                                </strong>
                                                                                            </p>
                                                                                            <p>
                                                                                                Exterior:{" "}
                                                                                                <strong>
                                                                                                    Clean
                                                                                                </strong>
                                                                                            </p>
                                                                                        </div>
                                                                                    </div>
                                                                                </Card>
                                                                            )}
                                                                            {/* {["Material", "Shipping & Return", "Dimensions", "Care Instruction"].map((_, index) => (
                                                                                    <Card padding={0}>
                                                                                        <div
                                                                                            key={index}
                                                                                            style={{
                                                                                                display: "flex", justifyContent: "space-between", padding: '10px', marginTop: "5px"
                                                                                            }}
                                                                                        >
                                                                                            {_}
                                                                                            <div>
                                                                                                <Icon source={CircleChevronDownIcon} />
                                                                                            </div>
                                                                                        </div>
                                                                                    </Card>
                                                                                ))} */}
                                                                        </div>
                                                                        {otherSettings.keepReviews && (
                                                                            <>
                                                                                <div
                                                                                    style={{
                                                                                        marginTop:
                                                                                            "10px",
                                                                                        marginBottom:
                                                                                            "5px",
                                                                                        display:
                                                                                            "flex",
                                                                                        flexDirection:
                                                                                            "column",
                                                                                        gap: "5px",
                                                                                    }}
                                                                                >
                                                                                    <p
                                                                                        style={{
                                                                                            fontWeight:
                                                                                                "700",
                                                                                        }}
                                                                                    >
                                                                                        Best product in this site
                                                                                    </p>
                                                                                    <div
                                                                                        style={{
                                                                                            display:
                                                                                                "flex",
                                                                                        }}
                                                                                    >
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                    </div>
                                                                                    <span>
                                                                                        Simply dummy text of the printing and typesetting industry.
                                                                                        Lorem Ipsum has been the industry's standard dummy text ever since the 1500s,
                                                                                    </span>
                                                                                </div>
                                                                                <Divider />
                                                                                <div
                                                                                    style={{
                                                                                        marginTop:
                                                                                            "5px",
                                                                                        isplay: "flex",
                                                                                        flexDirection:
                                                                                            "column",
                                                                                        gap: "5px",
                                                                                    }}
                                                                                >
                                                                                    <p
                                                                                        style={{
                                                                                            fontWeight:
                                                                                                "700",
                                                                                        }}
                                                                                    >
                                                                                        Best product in this site
                                                                                    </p>
                                                                                    <div
                                                                                        style={{
                                                                                            display:
                                                                                                "flex",
                                                                                        }}
                                                                                    >
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                        <Icon
                                                                                            source={
                                                                                                StarFilledIcon
                                                                                            }
                                                                                        />
                                                                                    </div>
                                                                                    <span>
                                                                                        Simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since the 1500s,
                                                                                    </span>
                                                                                </div>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </>
                                                ) : popupLayout.templateType === "defult" ||
                                                    popupLayout.templateType === "fullPage" ? (
                                                    <div style={{ display: "flex", width: "100%" }}>
                                                        <div
                                                            style={{
                                                                position: "relative",
                                                                width: "45%",
                                                                height: "100%",
                                                                margin:
                                                                    popupLayout.templateType ===
                                                                        "fullPage"
                                                                        ? "0px 42px"
                                                                        : "",
                                                            }}
                                                        >
                                                            <video
                                                                key={`carousal-desktop`}
                                                                autoPlay={true}
                                                                loop={true}
                                                                muted={true}
                                                                preload="metadata"
                                                                style={{
                                                                    width: "100%",
                                                                    height: "100%",
                                                                    objectFit: "cover",
                                                                    borderRadius: "6px",
                                                                }}
                                                            >
                                                                <source
                                                                    src="https://customize-video.s3.ap-south-1.amazonaws.com/video1.mp4"
                                                                    type="video/mp4"
                                                                />
                                                            </video>
                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    top: 0,
                                                                    right: 10,
                                                                }}
                                                            >
                                                                {/* <div style={{ backgroundColor: "rgba(0, 0, 0, 0.5)", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", color: 'white' }}>
                                                                        <Icon source={ShareIcon} />
                                                                    </div> */}
                                                                <div
                                                                    style={{
                                                                        marginTop: "5px",
                                                                        backgroundColor: "rgba(0, 0, 0, 0.5)",
                                                                        borderRadius: "50%",
                                                                        width: "30px",
                                                                        height: "30px",
                                                                        display: "flex",
                                                                        alignItems: "center",
                                                                        justifyContent: "center",
                                                                        color: "white"
                                                                    }}
                                                                >
                                                                    {recommendedProduct.muteVideo ||
                                                                        otherSettings.muteVideo ? (
                                                                        <img
                                                                            src={muteIcon}
                                                                            width="20px"
                                                                        />
                                                                    ) : (
                                                                        <Icon source={SoundIcon} />
                                                                    )}
                                                                </div>
                                                                <div
                                                                    style={{
                                                                        marginTop: "5px",
                                                                        backgroundColor: "rgba(0, 0, 0, 0.5)",
                                                                        borderRadius: "50%",
                                                                        width: "30px",
                                                                        height: "30px",
                                                                        display: "flex",
                                                                        alignItems: "center",
                                                                        justifyContent: "center",
                                                                        color: "white"
                                                                    }}
                                                                >
                                                                    <Icon
                                                                        source={PlayIcon}
                                                                    />
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div
                                                            style={{
                                                                    background: "#FFFFFF",
                                                                    boxShadow:
                                                                        "0px 4px 10px rgba(0, 0, 0, 0.2)",
                                                                    width: "55%",
                                                                    // minWidth:
                                                                    //     popupLayout.templateType ===
                                                                    //         "fullPage"
                                                                    //         ? "300px"
                                                                    //         : "300px",
                                                                    padding: "8px"
                                                                }}
                                                            >
                                                            <div 
                                                                style={{
                                                                    height: "400px",
                                                                    overflowY: "scroll",
                                                                    scrollbarWidth: "thin"
                                                                }}
                                                            >
                                                            {multipleTagged.popsPosition ===
                                                                "slider" ? (
                                                                <div>
                                                                    <Swiper slidesPerView="2">
                                                                        {products?.map(
                                                                            (value, index) => (
                                                                                <SwiperSlide
                                                                                    key={index}
                                                                                    style={{cursor: "pointer"}}
                                                                                >
                                                                                    <div
                                                                                        style={{ marginRight: "10px" }}
                                                                                        className="desktop-carousal-wrapper-inner"
                                                                                    >
                                                                                        <div
                                                                                            style={{
                                                                                                width: getAspectRatioWidthHeight(productImage.imageRatio).width,
                                                                                                height: getAspectRatioWidthHeight(productImage.imageRatio).height,
                                                                                            }}
                                                                                        >
                                                                                            <img
                                                                                                style={{
                                                                                                    width: "100%",
                                                                                                    height: "100%",
                                                                                                    objectFit: "cover",
                                                                                                    borderRadius: "6px",
                                                                                                }}
                                                                                                src={value.Image}
                                                                                            />
                                                                                        </div>
                                                                                    </div>
                                                                                </SwiperSlide>
                                                                            )
                                                                        )}
                                                                    </Swiper>
                                                                    <div class="custom-pagination-bars">
                                                                        <div class="custom-bar"></div>
                                                                        <div class="custom-bar active"></div>
                                                                        <div class="custom-bar"></div>
                                                                    </div>
                                                                </div>
                                                            ) : multipleTagged.popsPosition ===
                                                                "grid" ? (
                                                                <>
                                                                    <p
                                                                        style={{
                                                                            margin: "0px 0px 8px 0px",
                                                                            fontWeight: "500",
                                                                            fontSize: "15px",
                                                                        }}
                                                                    >
                                                                        {multipleTagged.heading}
                                                                    </p>
                                                                    <div
                                                                        style={{
                                                                            width: "100%",
                                                                            display: "flex",
                                                                            justifyContent:
                                                                                "space-between",
                                                                            flexWrap: "wrap",
                                                                        }}
                                                                    >
                                                                        {products.map(
                                                                            (value, index) => (
                                                                                <div
                                                                                    key={index}
                                                                                >
                                                                                    <div
                                                                                        style={{
                                                                                            marginRight:
                                                                                                "10px",
                                                                                        }}
                                                                                        className="desktop-carousal-wrapper-inner"
                                                                                    >
                                                                                        <div
                                                                                            style={{
                                                                                                width: getAspectRatioWidthHeight(
                                                                                                    productImage.imageRatio
                                                                                                )
                                                                                                    .width,
                                                                                                height: getAspectRatioWidthHeight(
                                                                                                    productImage.imageRatio
                                                                                                )
                                                                                                    .height,
                                                                                            }}
                                                                                        >
                                                                                            <img
                                                                                                style={{
                                                                                                    width: "100%",
                                                                                                    height: "100%",
                                                                                                    objectFit:
                                                                                                        "cover",
                                                                                                    borderRadius:
                                                                                                        "6px",
                                                                                                }}
                                                                                                src={
                                                                                                    value.Image
                                                                                                }
                                                                                            />
                                                                                        </div>
                                                                                        <p>
                                                                                            {
                                                                                                value.title
                                                                                            }
                                                                                        </p>
                                                                                        <span
                                                                                            style={{
                                                                                                color: "#303030",
                                                                                            }}
                                                                                        >
                                                                                            {
                                                                                                value.price
                                                                                            }
                                                                                        </span>
                                                                                        <span
                                                                                            style={{
                                                                                                color: "#303030",
                                                                                                textDecoration:
                                                                                                    "line-through",
                                                                                                marginLeft:
                                                                                                    "10px",
                                                                                            }}
                                                                                        >
                                                                                            {
                                                                                                value.disPrice
                                                                                            }
                                                                                        </span>
                                                                                        <div
                                                                                            className="addReelPopup-button-wrapper flex-direction"
                                                                                            style={{
                                                                                                marginTop:
                                                                                                    "10px",
                                                                                                display:
                                                                                                    "flex",
                                                                                            }}
                                                                                        >
                                                                                            <Button variant="primary">
                                                                                                Buy
                                                                                                it
                                                                                                now
                                                                                            </Button>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            )
                                                                        )}
                                                                    </div>
                                                                </>
                                                            ) : null}
                                                            <div style={{ marginTop: "10px" }}>
                                                                <p
                                                                    style={{
                                                                        fontSize: `${productTitle.fontSize}px`,
                                                                        fontWeight:
                                                                            productTitle.fontWeight,
                                                                        color: productTitle.color,
                                                                        marginBottom: "8px",
                                                                    }}
                                                                >
                                                                    Bolvy dummy product
                                                                </p>
                                                                <span
                                                                    style={{
                                                                        color: prices.salePriceColor,
                                                                    }}
                                                                >
                                                                    $129.00 CAD
                                                                </span>
                                                                <span
                                                                    style={{
                                                                        color: prices.regularPriceColor,
                                                                        textDecoration:
                                                                            "line-through",
                                                                        marginLeft: "10px",
                                                                    }}
                                                                >
                                                                    $135.00 CAD
                                                                </span>
                                                                {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>}
                                                                {variates.popsPosition ===
                                                                    "dropdown" ? (
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            marginTop: "10px",
                                                                            gap: "1rem",
                                                                            width: "100%",
                                                                        }}
                                                                    >
                                                                        <div
                                                                            style={{
                                                                                width: "100%",
                                                                            }}
                                                                        >
                                                                            <Select
                                                                                label="Color"
                                                                                options={[
                                                                                    "Emerald",
                                                                                    "Black",
                                                                                    "Cognac",
                                                                                    "Denim",
                                                                                    "Brown",
                                                                                    "Violet",
                                                                                ]}
                                                                            />
                                                                        </div>
                                                                        <div
                                                                            style={{
                                                                                width: "100%",
                                                                            }}
                                                                        >
                                                                            <Select
                                                                                label="Size"
                                                                                options={[
                                                                                    "SM",
                                                                                    "M",
                                                                                    "L",
                                                                                    "Xl",
                                                                                    "XXL",
                                                                                    "XXXL",
                                                                                ]}
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <>
                                                                        <div style={{ marginTop: "10px" }}>
                                                                            <Text>Color</Text>
                                                                            <div
                                                                                style={{
                                                                                    display: "flex",
                                                                                    gap: "10px",
                                                                                    flexWrap: "wrap",
                                                                                    marginTop: "5px"
                                                                                }}
                                                                            >
                                                                                {[
                                                                                    "Emerald",
                                                                                    "Black",
                                                                                    "Cognac",
                                                                                    "Denim",
                                                                                    "Brown",
                                                                                    "Violet",
                                                                                ].map(
                                                                                    (
                                                                                        color,
                                                                                        index
                                                                                    ) => (
                                                                                        <div
                                                                                            key={index}
                                                                                            style={{
                                                                                                backgroundColor: color === "Emerald" ? "#000000ff" : "#E3E3E3",
                                                                                                color: color === "Emerald" ? "#ffffffff" : "#020202ff",
                                                                                                padding: "3px 10px",
                                                                                                borderRadius: variates.popsPosition === "squareBoxes" ? "0px" : "20px"
                                                                                            }}
                                                                                        >
                                                                                            {color}
                                                                                        </div>
                                                                                    )
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                        <div style={{ margin: "10px 0" }}>
                                                                            <Text>Size</Text>
                                                                            <div
                                                                                style={{
                                                                                    display: "flex",
                                                                                    gap: "10px",
                                                                                    flexWrap: "wrap",
                                                                                    marginTop: "5px"
                                                                                }}
                                                                            >
                                                                                {[
                                                                                    "SM",
                                                                                    "M",
                                                                                    "L",
                                                                                    "Xl",
                                                                                    "XXL",
                                                                                    "XXXL",
                                                                                ].map(
                                                                                    (
                                                                                        size,
                                                                                        index
                                                                                    ) => (
                                                                                        <div
                                                                                            key={index}
                                                                                            style={{
                                                                                                backgroundColor: size === "M" ? "#000000ff" : "#E3E3E3",
                                                                                                color: size === "M" ? "#ffffffff" : "#020202ff",
                                                                                                padding: "3px 10px",
                                                                                                borderRadius: variates.popsPosition === "squareBoxes" ? "0px" : "20px"
                                                                                            }}
                                                                                        >
                                                                                            {size}
                                                                                        </div>
                                                                                    )
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </>
                                                                )}
                                                                {quantitySelector.quantitySelector && (
                                                                    <div
                                                                        style={{
                                                                            marginTop: "10px",
                                                                        }}
                                                                    >
                                                                        {quantitySelector.quantityLabel && (
                                                                            <Text>
                                                                                Quantity
                                                                            </Text>
                                                                        )}
                                                                        <div
                                                                            style={{
                                                                                marginTop:
                                                                                    "5px",
                                                                                backgroundColor:
                                                                                    "#E3E3E3",
                                                                                height: "25px",
                                                                                display: "flex",
                                                                                justifyContent:
                                                                                    "space-between",
                                                                                padding:
                                                                                    "0px 10px",
                                                                                borderRadius:
                                                                                    "5px",
                                                                                alignItems:
                                                                                    "center",
                                                                            }}
                                                                        >
                                                                            <Icon
                                                                                source={
                                                                                    MinusCircleIcon
                                                                                }
                                                                            />
                                                                            <p
                                                                                style={{
                                                                                    fontWeight:
                                                                                        "500",
                                                                                }}
                                                                            >
                                                                                1
                                                                            </p>
                                                                            <Icon
                                                                                source={
                                                                                    PlusCircleIcon
                                                                                }
                                                                            />
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                <BlockStack>
                                                                    <Text>
                                                                        Other Products
                                                                    </Text>
                                                                    <div class="other-product-content">
                                                                        {productDetails?.map((product, index) =>
                                                                            <div class={`other-product-img-box ${index == selectedImage ? 'selected' : ''}`} onClick={() => setSelectedImage(index)}>
                                                                                <img src={product} />
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </BlockStack>
                                                                <div
                                                                    style={{
                                                                        marginTop: "10px",
                                                                    }}
                                                                >
                                                                    {otherSettings.keepDescription && (
                                                                        <Card padding={0}>
                                                                            <div
                                                                                style={{
                                                                                    padding:
                                                                                        "10px",
                                                                                    marginTop:
                                                                                        "5px",
                                                                                }}
                                                                            >
                                                                                <div
                                                                                    style={{
                                                                                        display:
                                                                                            "flex",
                                                                                        justifyContent:
                                                                                            "space-between",
                                                                                    }}
                                                                                >
                                                                                    Discription
                                                                                    <div>
                                                                                        <Icon
                                                                                            source={
                                                                                                CircleChevronDownIcon
                                                                                            }
                                                                                        />
                                                                                    </div>
                                                                                </div>

                                                                                <div
                                                                                    style={{
                                                                                        marginTop:
                                                                                            "10px",
                                                                                    }}
                                                                                >
                                                                                    <p>
                                                                                        Bran
                                                                                        Name:{" "}
                                                                                        <strong>
                                                                                            Abc
                                                                                        </strong>
                                                                                    </p>
                                                                                    <p>
                                                                                        Shap:{" "}
                                                                                        <strong>
                                                                                            Circle
                                                                                        </strong>
                                                                                    </p>
                                                                                    <p>
                                                                                        Type:{" "}
                                                                                        <strong>
                                                                                            New
                                                                                        </strong>
                                                                                    </p>
                                                                                    <p>
                                                                                        Origin:{" "}
                                                                                        <strong>
                                                                                            India
                                                                                        </strong>
                                                                                    </p>
                                                                                    <p>
                                                                                        Main
                                                                                        Material:{" "}
                                                                                        <strong>
                                                                                            Wooden
                                                                                        </strong>
                                                                                    </p>
                                                                                    <p>
                                                                                        Closure
                                                                                        Type:{" "}
                                                                                        <strong>
                                                                                            Summer
                                                                                        </strong>
                                                                                    </p>
                                                                                    <p>
                                                                                        Hardness:{" "}
                                                                                        <strong>
                                                                                            Soft
                                                                                        </strong>
                                                                                    </p>
                                                                                    <p>
                                                                                        Exterior:{" "}
                                                                                        <strong>
                                                                                            Clean
                                                                                        </strong>
                                                                                    </p>
                                                                                </div>
                                                                            </div>
                                                                        </Card>
                                                                    )}
                                                                    {/* {[
                                                                        "Material",
                                                                        "Shipping & Return",
                                                                        "Dimensions",
                                                                        "Care Instruction",
                                                                    ].map((_, index) => (
                                                                        <Card padding={0}>
                                                                            <div
                                                                                key={index}
                                                                                style={{
                                                                                    display:
                                                                                        "flex",
                                                                                    justifyContent:
                                                                                        "space-between",
                                                                                    padding:
                                                                                        "10px",
                                                                                    marginTop:
                                                                                        "5px",
                                                                                }}
                                                                            >
                                                                                {_}
                                                                                <div>
                                                                                    <Icon
                                                                                        source={
                                                                                            CircleChevronDownIcon
                                                                                        }
                                                                                    />
                                                                                </div>
                                                                            </div>
                                                                        </Card>
                                                                    ))} */}
                                                                </div>
                                                                {otherSettings.keepReviews && (
                                                                    <>
                                                                        <div
                                                                            style={{
                                                                                marginTop:
                                                                                    "10px",
                                                                                marginBottom:
                                                                                    "5px",
                                                                                display: "flex",
                                                                                flexDirection:
                                                                                    "column",
                                                                                gap: "5px",
                                                                            }}
                                                                        >
                                                                            <p
                                                                                style={{
                                                                                    fontWeight:
                                                                                        "700",
                                                                                }}
                                                                            >
                                                                                Best product in
                                                                                this site
                                                                            </p>
                                                                            <div
                                                                                style={{
                                                                                    display:
                                                                                        "flex",
                                                                                }}
                                                                            >
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                            </div>
                                                                            <span>
                                                                                Simply dummy
                                                                                text of the
                                                                                printing and
                                                                                typesetting
                                                                                industry. Lorem
                                                                                Ipsum has been
                                                                                the industry's
                                                                                standard dummy
                                                                                text ever since
                                                                                the 1500s,
                                                                            </span>
                                                                        </div>
                                                                        <Divider />
                                                                        <div
                                                                            style={{
                                                                                marginTop:
                                                                                    "5px",
                                                                                isplay: "flex",
                                                                                flexDirection:
                                                                                    "column",
                                                                                gap: "5px",
                                                                            }}
                                                                        >
                                                                            <p
                                                                                style={{
                                                                                    fontWeight:
                                                                                        "700",
                                                                                }}
                                                                            >
                                                                                Best product in
                                                                                this site
                                                                            </p>
                                                                            <div
                                                                                style={{
                                                                                    display:
                                                                                        "flex",
                                                                                }}
                                                                            >
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                                <Icon
                                                                                    source={
                                                                                        StarFilledIcon
                                                                                    }
                                                                                />
                                                                            </div>
                                                                            <span>
                                                                                Simply dummy
                                                                                text of the
                                                                                printing and
                                                                                typesetting
                                                                                industry. Lorem
                                                                                Ipsum has been
                                                                                the industry's
                                                                                standard dummy
                                                                                text ever since
                                                                                the 1500s,
                                                                            </span>
                                                                        </div>
                                                                    </>
                                                                )}
                                                            </div>
                                                            </div>
                                                            <div
                                                                style={{
                                                                    marginTop: "15px",
                                                                    display: "flex",
                                                                    gap: "10px",
                                                                    cursor: "pointer",
                                                                }}
                                                            >
                                                                {productInfo.productInfo && (
                                                                    <button
                                                                        style={{
                                                                            border: `2px solid ${productInfo.borderColor}`,
                                                                            backgroundColor:
                                                                                productInfo.backgroundColor,
                                                                            color: productInfo.textColor,
                                                                            fontWeight:
                                                                                "500",
                                                                            borderRadius:
                                                                                "10px",
                                                                            padding: "8px",
                                                                            width: "100%",
                                                                            display: "flex",
                                                                            justifyContent:
                                                                                "center",
                                                                            alignItems:
                                                                                "center",
                                                                            gap: "5px",
                                                                        }}
                                                                    >
                                                                        <Icon
                                                                            source={
                                                                                AlertCircleIcon
                                                                            }
                                                                        />{" "}
                                                                        {productInfo.text}
                                                                    </button>
                                                                )}
                                                                <button
                                                                    style={{
                                                                        border: `2px solid ${addToCart.borderColor}`,
                                                                        backgroundColor:
                                                                            addToCart.backgroundColor,
                                                                        color: addToCart.textColor,
                                                                        fontWeight: "500",
                                                                        borderRadius:
                                                                            "10px",
                                                                        padding: "8px",
                                                                        width: "100%",
                                                                    }}
                                                                >
                                                                    {addToCart.text}
                                                                </button>
                                                                <button
                                                                    style={{
                                                                        border: `2px solid black`,
                                                                        backgroundColor:
                                                                            "white",
                                                                        color: "black",
                                                                        fontWeight: "500",
                                                                        borderRadius:
                                                                            "10px",
                                                                        padding: "8px",
                                                                        width: "45px",
                                                                    }}
                                                                >
                                                                    <Icon
                                                                        source={CartIcon}
                                                                    />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : null}
                                            </div>
                                        </div>
                                    )}

                                    {device.mobile && (
                                        <div
                                            style={{
                                                position: "relative",
                                                marginBottom: "5px",
                                            }}
                                        >
                                            <div
                                                className={`padding-8 desktop-carousal-wrapper`}
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                }}
                                            >
                                                <div
                                                    style={{
                                                        fontSize: "24px",
                                                        color: "#DCDCDC",
                                                        fontWeight: "900",
                                                    }}
                                                >
                                                    <Text as="p" fontWeight="bold">
                                                        LOGO
                                                    </Text>
                                                </div>

                                                <div
                                                    style={{
                                                        display: "flex",
                                                        gap: "0.4rem",
                                                    }}
                                                >
                                                    <SkeletonThumbnail size="extraSmall" />
                                                    <SkeletonThumbnail size="extraSmall" />
                                                    <SkeletonThumbnail size="extraSmall" />
                                                </div>
                                            </div>

                                            <div
                                                style={{
                                                    marginTop: "5px",
                                                    borderRadius: "10px",
                                                    padding: "16px",
                                                    display: "flex",
                                                    justifyContent: "center",
                                                    gap: "1rem",
                                                    height: "140px",
                                                    backgroundColor: "#F3F3F3",
                                                }}
                                            ></div>

                                            <div
                                                style={{
                                                    marginTop: "15px",
                                                    borderRadius: "10px",
                                                    padding: "16px",
                                                    display: "flex",
                                                    justifyContent: "center",
                                                    gap: "1rem",
                                                    backgroundColor: "#F3F3F3",
                                                }}
                                            >
                                                {Array(2)
                                                    .fill(0)
                                                    .map((_, index) => (
                                                        <div>
                                                            <div
                                                                key={index}
                                                                style={{
                                                                    height: "140px",
                                                                    width: "120px",
                                                                    background: "#FFFFFF",
                                                                }}
                                                            ></div>
                                                            <div
                                                                style={{
                                                                    marginTop: "8px",
                                                                    background: "#FFFFFF",
                                                                    height: "10px",
                                                                    width: "100px",
                                                                    borderRadius: "5px",
                                                                }}
                                                            ></div>
                                                            <div
                                                                style={{
                                                                    marginTop: "8px",
                                                                    background: "#FFFFFF",
                                                                    height: "10px",
                                                                    width: "50px",
                                                                    borderRadius: "5px",
                                                                }}
                                                            ></div>
                                                        </div>
                                                    ))}
                                            </div>

                                            <div
                                                style={{
                                                    position: "absolute",
                                                    top: "-6px",
                                                    left: "50%",
                                                    transform: "translateX(-50%)",
                                                    borderRadius: "10px",
                                                    padding: "20px",
                                                    zIndex: 10,
                                                    display: "flex",
                                                }}
                                            >
                                                <>
                                                    <div style={{ position: "relative" }}>
                                                        <video
                                                            key={`carousal-desktop`}
                                                            autoPlay={true}
                                                            loop={true}
                                                            muted={true}
                                                            preload="metadata"
                                                            style={{
                                                                width: "224px",
                                                                height: "387px",
                                                                objectFit: "cover",
                                                                borderRadius: "6px",
                                                            }}
                                                        >
                                                            <source
                                                                src="https://customize-video.s3.ap-south-1.amazonaws.com/video1.mp4"
                                                                type="video/mp4"
                                                            />
                                                        </video>
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                bottom: 10,
                                                                padding: "5px 10px",
                                                                width: "100%",
                                                                backgroundColor: "hsla(0, 0%, 100%, 0.2705882353)",
                                                                backdropFilter: "blur(10px) saturate(1.5)"
                                                            }}
                                                        >
                                                            <p
                                                                style={{
                                                                    fontSize: `${customCtaButton.headingFontSize}px`,
                                                                    color: customCtaButton.headingColor,
                                                                    fontWeight:
                                                                        customCtaButton.headingFontWeight,
                                                                }}
                                                            >
                                                                Hurry up
                                                            </p>
                                                            <span
                                                                style={{
                                                                    fontSize: `${customCtaButton.subHeadingFontSize}px`,
                                                                    color: customCtaButton.color,
                                                                    fontWeight:
                                                                        customCtaButton.subheadingFontWeight,
                                                                }}
                                                            >
                                                                few time remaining
                                                            </span>
                                                            <div
                                                                className="addReelPopup-button-wrapper flex-direction"
                                                                style={{
                                                                    marginTop: "5px",
                                                                    display: "flex",
                                                                    width: "100%"
                                                                }}
                                                            >
                                                                <Button
                                                                    variant="primary"
                                                                    onClick={openBootomPopup}
                                                                    fullWidth
                                                                >
                                                                    Add To Cart
                                                                </Button>
                                                            </div>
                                                        </div>
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                top: 0,
                                                                right: 10,
                                                            }}
                                                        >
                                                            {/* <div style={{ backgroundColor: "rgba(0, 0, 0, 0.5)", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center", color: 'white' }}>
                                                                    <Icon source={ShareIcon} />
                                                                </div> */}
                                                            <div
                                                                style={{
                                                                    marginTop: "10px",
                                                                    backgroundColor: "rgba(0, 0, 0, 0.5)",
                                                                    borderRadius: "50%",
                                                                    width: "30px",
                                                                    height: "30px",
                                                                    display: "flex",
                                                                    alignItems: "center",
                                                                    justifyContent: "center",
                                                                    color: "white",
                                                                }}
                                                            >
                                                                <Icon source={SoundIcon} />
                                                            </div>
                                                            <div
                                                                style={{
                                                                    marginTop: "5px",
                                                                    backgroundColor: "rgba(0, 0, 0, 0.5)",
                                                                    borderRadius: "50%",
                                                                    width: "30px",
                                                                    height: "30px",
                                                                    display: "flex",
                                                                    alignItems: "center",
                                                                    justifyContent: "center",
                                                                    color: "white"
                                                                }}
                                                            >
                                                                <Icon source={PlayIcon} />
                                                            </div>
                                                        </div>

                                                        {openBotomPopup && (
                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    bottom: 5,
                                                                    left: 0,
                                                                    width: "100%",
                                                                    backgroundColor: "#fff",
                                                                    boxShadow:
                                                                        "0px -2px 10px rgba(0, 0, 0, 0.2)",
                                                                    borderTopLeftRadius: "10px",
                                                                    borderTopRightRadius:
                                                                        "10px",
                                                                    padding: "10px",
                                                                    zIndex: 1000
                                                                }}
                                                            >
                                                                <div 
                                                                    style={{
                                                                        height: openBotomPopup ? "300px" : "100px",
                                                                        transition: "height 0.7s ease-in-out",
                                                                        overflowY: "auto",
                                                                        scrollbarWidth: "none",
                                                                        transform: openBotomPopup ? "translateY(0)" : "translateY(100%)",
                                                                    }}
                                                                >
                                                                <div
                                                                    style={{
                                                                        display: "flex",
                                                                        justifyContent: "end",
                                                                        alignItems: "center",
                                                                        cursor: "pointer",
                                                                    }}
                                                                    onClick={() =>
                                                                        setOpenBotomPopup(false)
                                                                    }
                                                                >
                                                                    <Icon
                                                                        source={XCircleIcon}
                                                                    />
                                                                </div>
                                                                {multipleTagged.popsPosition ===
                                                                    "slider" ? (
                                                                        <div>
                                                                            <Swiper slidesPerView="2">
                                                                                {products?.map(
                                                                                    (value, index) => (
                                                                                        <SwiperSlide
                                                                                            key={index}
                                                                                            style={{cursor: "pointer"}}
                                                                                        >
                                                                                            <div
                                                                                                style={{ marginRight: "10px" }}
                                                                                                className="desktop-carousal-wrapper-inner"
                                                                                            >
                                                                                                <div
                                                                                                    style={{
                                                                                                        width: getAspectRatioWidthHeight(productImage.imageRatio).width,
                                                                                                        height: getAspectRatioWidthHeight(productImage.imageRatio).height,
                                                                                                    }}
                                                                                                >
                                                                                                    <img
                                                                                                        style={{
                                                                                                            width: "100%",
                                                                                                            height: "100%",
                                                                                                            objectFit: "cover",
                                                                                                            borderRadius: "6px",
                                                                                                        }}
                                                                                                        src={value.Image}
                                                                                                    />
                                                                                                </div>
                                                                                            </div>
                                                                                        </SwiperSlide>
                                                                                    )
                                                                                )}
                                                                            </Swiper>
                                                                            <div class="custom-pagination-bars">
                                                                                <div class="custom-bar"></div>
                                                                                <div class="custom-bar active"></div>
                                                                                <div class="custom-bar"></div>
                                                                            </div>
                                                                        </div>
                                                                ) : multipleTagged.popsPosition ===
                                                                    "grid" ? (
                                                                    <>
                                                                        <p
                                                                            style={{
                                                                                margin: "0px 0px 8px 0px",
                                                                                fontWeight:
                                                                                    "500",
                                                                                fontSize:
                                                                                    "15px",
                                                                            }}
                                                                        >
                                                                            {
                                                                                multipleTagged.heading
                                                                            }
                                                                        </p>
                                                                        <div
                                                                            style={{
                                                                                width: "100%",
                                                                                display: "flex",
                                                                                justifyContent:
                                                                                    "space-between",
                                                                                flexWrap:
                                                                                    "wrap",
                                                                            }}
                                                                        >
                                                                            {products.map(
                                                                                (
                                                                                    value,
                                                                                    index
                                                                                ) => (
                                                                                    <div
                                                                                        key={
                                                                                            index
                                                                                        }
                                                                                        style={{
                                                                                            width: "100%",
                                                                                        }}
                                                                                    >
                                                                                        <div className="desktop-carousal-wrapper-inner">
                                                                                            <div
                                                                                                style={{
                                                                                                    width: getMobileGridAspectRatioWidthHeight(
                                                                                                        productImage.imageRatio
                                                                                                    )
                                                                                                        .width,
                                                                                                    height: getMobileGridAspectRatioWidthHeight(
                                                                                                        productImage.imageRatio
                                                                                                    )
                                                                                                        .height,
                                                                                                }}
                                                                                            >
                                                                                                <img
                                                                                                    style={{
                                                                                                        width: "100%",
                                                                                                        height: "100%",
                                                                                                        objectFit:
                                                                                                            "cover",
                                                                                                        borderRadius:
                                                                                                            "6px",
                                                                                                    }}
                                                                                                    src={
                                                                                                        value.Image
                                                                                                    }
                                                                                                />
                                                                                            </div>
                                                                                            <p>
                                                                                                {
                                                                                                    value.title
                                                                                                }
                                                                                            </p>
                                                                                            <span
                                                                                                style={{
                                                                                                    color: "#303030",
                                                                                                }}
                                                                                            >
                                                                                                {
                                                                                                    value.price
                                                                                                }
                                                                                            </span>
                                                                                            <span
                                                                                                style={{
                                                                                                    color: "#303030",
                                                                                                    textDecoration:
                                                                                                        "line-through",
                                                                                                    marginLeft:
                                                                                                        "10px",
                                                                                                }}
                                                                                            >
                                                                                                {
                                                                                                    value.disPrice
                                                                                                }
                                                                                            </span>
                                                                                            <div
                                                                                                className="addReelPopup-button-wrapper flex-direction"
                                                                                                style={{
                                                                                                    marginTop:
                                                                                                        "10px",
                                                                                                    display:
                                                                                                        "flex",
                                                                                                }}
                                                                                            >
                                                                                                <Button variant="primary">
                                                                                                    Buy
                                                                                                    it
                                                                                                    now
                                                                                                </Button>
                                                                                            </div>
                                                                                        </div>
                                                                                    </div>
                                                                                )
                                                                            )}
                                                                        </div>
                                                                    </>
                                                                ) : null}
                                                                <div
                                                                    style={{
                                                                        marginTop: "10px",
                                                                    }}
                                                                >
                                                                    <p
                                                                        style={{
                                                                            fontSize: `${productTitle.fontSize}px`,
                                                                            fontWeight:
                                                                                productTitle.fontWeight,
                                                                            color: productTitle.color,
                                                                            marginBottom: "8px",
                                                                        }}
                                                                    >
                                                                        Bolvy dummy product
                                                                    </p>
                                                                    <span
                                                                        style={{
                                                                            color: prices.salePriceColor,
                                                                        }}
                                                                    >
                                                                        $129.00 CAD
                                                                    </span>
                                                                    <span
                                                                        style={{
                                                                            color: prices.regularPriceColor,
                                                                            textDecoration:
                                                                                "line-through",
                                                                            marginLeft: "10px",
                                                                        }}
                                                                    >
                                                                        $135.00 CAD
                                                                    </span>
                                                                    {prices?.priceBadge && <div className="discount-price-percentage">15% off</div>}
                                                                    {variates.popsPosition ===
                                                                        "dropdown" ? (
                                                                        <div
                                                                            style={{
                                                                                display: "flex",
                                                                                marginTop:
                                                                                    "10px",
                                                                                gap: "1rem",
                                                                                width: "100%",
                                                                            }}
                                                                        >
                                                                            <div
                                                                                style={{
                                                                                    width: "100%",
                                                                                }}
                                                                            >
                                                                                <Select
                                                                                    label="Color"
                                                                                    options={[
                                                                                        "Emerald",
                                                                                        "Black",
                                                                                        "Cognac",
                                                                                        "Denim",
                                                                                        "Brown",
                                                                                        "Violet",
                                                                                    ]}
                                                                                />
                                                                            </div>
                                                                            <div
                                                                                style={{
                                                                                    width: "100%",
                                                                                }}
                                                                            >
                                                                                <Select
                                                                                    label="Size"
                                                                                    options={[
                                                                                        "SM",
                                                                                        "M",
                                                                                        "L",
                                                                                        "Xl",
                                                                                        "XXL",
                                                                                        "XXXL",
                                                                                    ]}
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                    ) : (
                                                                        <>
                                                                            <div
                                                                                style={{
                                                                                    marginTop:
                                                                                        "10px",
                                                                                }}
                                                                            >
                                                                                <Text>
                                                                                    Color
                                                                                </Text>
                                                                                <div
                                                                                    style={{
                                                                                        display:
                                                                                            "flex",
                                                                                        gap: "10px",
                                                                                        flexWrap:
                                                                                            "wrap",
                                                                                        marginTop:
                                                                                            "5px",
                                                                                    }}
                                                                                >
                                                                                    {[
                                                                                        "Emerald",
                                                                                        "Black",
                                                                                        "Cognac"
                                                                                    ].map(
                                                                                        (
                                                                                            color,
                                                                                            index
                                                                                        ) => (
                                                                                            <div
                                                                                                key={
                                                                                                    index
                                                                                                }
                                                                                                style={{
                                                                                                    backgroundColor: color === "Emerald" ? "#000000ff" : "#E3E3E3",
                                                                                                    color: color === "Emerald" ? "#ffffffff" : "#020202ff",
                                                                                                    padding: "3px 10px",
                                                                                                    borderRadius: variates.popsPosition === "squareBoxes" ? "0px" : "20px"
                                                                                                }}
                                                                                            >
                                                                                                {color}
                                                                                            </div>
                                                                                        )
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                            <div
                                                                                style={{
                                                                                    marginTop:
                                                                                        "10px",
                                                                                }}
                                                                            >
                                                                                <Text>
                                                                                    Size
                                                                                </Text>
                                                                                <div
                                                                                    style={{
                                                                                        display: "flex",
                                                                                        gap: "10px",
                                                                                        flexWrap: "wrap",
                                                                                        marginTop: "5px"
                                                                                    }}
                                                                                >
                                                                                    {[
                                                                                        "SM",
                                                                                        "M",
                                                                                        "L"
                                                                                    ].map(
                                                                                        (
                                                                                            size,
                                                                                            index
                                                                                        ) => (
                                                                                            <div
                                                                                                key={index}
                                                                                                style={{
                                                                                                     backgroundColor: size === "M" ? "#000000ff" : "#E3E3E3",
                                                                                                    color: size === "M" ? "#ffffffff" : "#020202ff",
                                                                                                    padding:
                                                                                                        "3px 10px",
                                                                                                    borderRadius:
                                                                                                        variates.popsPosition ===
                                                                                                            "squareBoxes"
                                                                                                            ? "0px"
                                                                                                            : "20px",
                                                                                                }}
                                                                                            >
                                                                                                {
                                                                                                    size
                                                                                                }
                                                                                            </div>
                                                                                        )
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                        </>
                                                                    )}
                                                                    {quantitySelector.quantitySelector && (
                                                                        <div
                                                                            style={{
                                                                                marginTop:
                                                                                    "10px",
                                                                            }}
                                                                        >
                                                                            {quantitySelector.quantityLabel && (
                                                                                <Text>
                                                                                    Quantity
                                                                                </Text>
                                                                            )}
                                                                            <div
                                                                                style={{
                                                                                    marginTop:
                                                                                        "5px",
                                                                                    backgroundColor:
                                                                                        "#E3E3E3",
                                                                                    height: "25px",
                                                                                    display:
                                                                                        "flex",
                                                                                    justifyContent:
                                                                                        "space-between",
                                                                                    padding:
                                                                                        "0px 10px",
                                                                                    borderRadius:
                                                                                        "5px",
                                                                                    alignItems:
                                                                                        "center",
                                                                                }}
                                                                            >
                                                                                <Icon
                                                                                    source={
                                                                                        MinusCircleIcon
                                                                                    }
                                                                                />
                                                                                <p
                                                                                    style={{
                                                                                        fontWeight:
                                                                                            "500",
                                                                                    }}
                                                                                >
                                                                                    1
                                                                                </p>
                                                                                <Icon
                                                                                    source={
                                                                                        PlusCircleIcon
                                                                                    }
                                                                                />
                                                                            </div>
                                                                        </div>
                                                                    )}
                                                                    <BlockStack>
                                                                        <Text>
                                                                            Other Products
                                                                        </Text>
                                                                        <div class="other-product-content">
                                                                            {productDetails?.map((product, index) =>
                                                                                <div class={`other-product-img-box ${index == selectedImage ? 'selected' : ''}`} onClick={() => setSelectedImage(index)}>
                                                                                    <img src={product} />
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </BlockStack>
                                                                    <div
                                                                        style={{
                                                                            marginTop: "10px",
                                                                        }}
                                                                    >
                                                                        {otherSettings.keepDescription && (
                                                                            <Card padding={0}>
                                                                                <div
                                                                                    style={{
                                                                                        padding:
                                                                                            "10px",
                                                                                        marginTop:
                                                                                            "5px",
                                                                                    }}
                                                                                >
                                                                                    <div
                                                                                        style={{
                                                                                            display:
                                                                                                "flex",
                                                                                            justifyContent:
                                                                                                "space-between",
                                                                                        }}
                                                                                    >
                                                                                        Discription
                                                                                        <div>
                                                                                            <Icon
                                                                                                source={
                                                                                                    CircleChevronDownIcon
                                                                                                }
                                                                                            />
                                                                                        </div>
                                                                                    </div>

                                                                                    <div
                                                                                        style={{
                                                                                            marginTop:
                                                                                                "10px",
                                                                                        }}
                                                                                    >
                                                                                        <p>
                                                                                            Bran
                                                                                            Name:{" "}
                                                                                            <strong>
                                                                                                Abc
                                                                                            </strong>
                                                                                        </p>
                                                                                        <p>
                                                                                            Shap:{" "}
                                                                                            <strong>
                                                                                                Circle
                                                                                            </strong>
                                                                                        </p>
                                                                                        <p>
                                                                                            Type:{" "}
                                                                                            <strong>
                                                                                                New
                                                                                            </strong>
                                                                                        </p>
                                                                                        <p>
                                                                                            Origin:{" "}
                                                                                            <strong>
                                                                                                India
                                                                                            </strong>
                                                                                        </p>
                                                                                        <p>
                                                                                            Main
                                                                                            Material:{" "}
                                                                                            <strong>
                                                                                                Wooden
                                                                                            </strong>
                                                                                        </p>
                                                                                        <p>
                                                                                            Closure
                                                                                            Type:{" "}
                                                                                            <strong>
                                                                                                Summer
                                                                                            </strong>
                                                                                        </p>
                                                                                        <p>
                                                                                            Hardness:{" "}
                                                                                            <strong>
                                                                                                Soft
                                                                                            </strong>
                                                                                        </p>
                                                                                        <p>
                                                                                            Exterior:{" "}
                                                                                            <strong>
                                                                                                Clean
                                                                                            </strong>
                                                                                        </p>
                                                                                    </div>
                                                                                </div>
                                                                            </Card>
                                                                        )}
                                                                        {/* {["Material", "Shipping & Return", "Dimensions", "Care Instruction"].map((_, index) => (
                                                                                <Card padding={0}>
                                                                                    <div
                                                                                        key={index}
                                                                                        style={{
                                                                                            display: "flex", justifyContent: "space-between", padding: '10px', marginTop: "5px"
                                                                                        }}
                                                                                    >
                                                                                        {_}
                                                                                        <div>
                                                                                            <Icon source={CircleChevronDownIcon} />
                                                                                        </div>
                                                                                    </div>
                                                                                </Card>
                                                                            ))} */}
                                                                    </div>
                                                                    {otherSettings.keepReviews && (
                                                                        <>
                                                                            <div
                                                                                style={{
                                                                                    marginTop:
                                                                                        "10px",
                                                                                    marginBottom:
                                                                                        "5px",
                                                                                    display:
                                                                                        "flex",
                                                                                    flexDirection:
                                                                                        "column",
                                                                                    gap: "5px",
                                                                                }}
                                                                            >
                                                                                <p
                                                                                    style={{
                                                                                        fontWeight:
                                                                                            "700",
                                                                                    }}
                                                                                >
                                                                                    Best product
                                                                                    in this site
                                                                                </p>
                                                                                <div
                                                                                    style={{
                                                                                        display:
                                                                                            "flex",
                                                                                    }}
                                                                                >
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                </div>
                                                                                <span>
                                                                                    Simply dummy
                                                                                    text of the
                                                                                    printing and
                                                                                    typesetting
                                                                                    industry.
                                                                                    Lorem Ipsum
                                                                                    has been the
                                                                                    industry's
                                                                                    standard
                                                                                    dummy text
                                                                                    ever since
                                                                                    the 1500s,
                                                                                </span>
                                                                            </div>
                                                                            <Divider />
                                                                            <div
                                                                                style={{
                                                                                    marginTop:
                                                                                        "5px",
                                                                                    isplay: "flex",
                                                                                    flexDirection:
                                                                                        "column",
                                                                                    gap: "5px",
                                                                                }}
                                                                            >
                                                                                <p
                                                                                    style={{
                                                                                        fontWeight:
                                                                                            "700",
                                                                                    }}
                                                                                >
                                                                                    Best product
                                                                                    in this site
                                                                                </p>
                                                                                <div
                                                                                    style={{
                                                                                        display:
                                                                                            "flex",
                                                                                    }}
                                                                                >
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                    <Icon
                                                                                        source={
                                                                                            StarFilledIcon
                                                                                        }
                                                                                    />
                                                                                </div>
                                                                                <span>
                                                                                    Simply dummy
                                                                                    text of the
                                                                                    printing and
                                                                                    typesetting
                                                                                    industry.
                                                                                    Lorem Ipsum
                                                                                    has been the
                                                                                    industry's
                                                                                    standard
                                                                                    dummy text
                                                                                    ever since
                                                                                    the 1500s,
                                                                                </span>
                                                                            </div>
                                                                        </>
                                                                    )} 
                                                                </div>
                                                                </div>
                                                                <div
                                                                    style={{
                                                                        marginTop: "15px",
                                                                        display: "flex",
                                                                        gap: "10px",
                                                                        cursor: "pointer",
                                                                    }}
                                                                >
                                                                    {productInfo.productInfo && (
                                                                        <button
                                                                            style={{
                                                                                border: `2px solid ${productInfo.borderColor}`,
                                                                                backgroundColor:
                                                                                    productInfo.backgroundColor,
                                                                                color: productInfo.textColor,
                                                                                fontWeight:
                                                                                    "500",
                                                                                borderRadius:
                                                                                    "10px",
                                                                                padding:
                                                                                    "8px",
                                                                                width: "100%",
                                                                                display:
                                                                                    "flex",
                                                                                justifyContent:
                                                                                    "center",
                                                                                alignItems:
                                                                                    "center",
                                                                                gap: "5px",
                                                                            }}
                                                                        >
                                                                            <Icon
                                                                                source={
                                                                                    AlertCircleIcon
                                                                                }
                                                                            />{" "}
                                                                            {
                                                                                productInfo.text
                                                                            }
                                                                        </button>
                                                                    )}
                                                                    <button
                                                                        style={{
                                                                            border: `2px solid ${addToCart.borderColor}`,
                                                                            backgroundColor:
                                                                                addToCart.backgroundColor,
                                                                            color: addToCart.textColor,
                                                                            fontWeight:
                                                                                "500",
                                                                            borderRadius:
                                                                                "10px",
                                                                            padding: "8px",
                                                                            width: "100%",
                                                                        }}
                                                                    >
                                                                        {addToCart.text}
                                                                    </button>
                                                                    <button
                                                                        style={{
                                                                            border: `2px solid black`,
                                                                            backgroundColor:
                                                                                "white",
                                                                            color: "black",
                                                                            fontWeight:
                                                                                "500",
                                                                            borderRadius:
                                                                                "10px",
                                                                            padding: "8px",
                                                                            width: "45px",
                                                                        }}
                                                                    >
                                                                        <Icon
                                                                            source={
                                                                                CartIcon
                                                                            }
                                                                        />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </Card>
                        </div>
                    </div>

                    <div
                        style={{
                            display: "flex",
                            justifyContent: "end",
                            padding: "16px",
                            backgroundColor: "#F7F7F7",
                            marginTop: "5px",
                            width: "100%",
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

export default CustomizeReelDetailpage
