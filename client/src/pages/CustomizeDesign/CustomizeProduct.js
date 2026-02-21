// React Imports
import React, { useEffect, useMemo, useRef, useState } from "react"

// Shopify Imports
import {
    Banner,
    BlockStack,
    Button,
    ButtonGroup,
    Card,
    Checkbox,
    Grid,
    Icon,
    InlineStack,
    RadioButton,
    RangeSlider,
    SkeletonBodyText,
    Text,
    TextField,
    Tooltip,
} from "@shopify/polaris"
import {
    AdjustIcon,
    AlertCircleIcon,
    ContentFilledIcon,
    SettingsIcon,
    TextFontIcon,
    TextGrammarIcon,
    ViewIcon,
} from "@shopify/polaris-icons"

// Third Party Imports
import { useNavigate } from "react-router-dom"

// Custom Component
import { useShop } from "../../services/ShopContext"
import { handleErrorResponse3, useToastHandler } from "../../services/ApiMesaageHandling"

// Icons
import Uparrow from "../../assets/accordionSvg/Uparrow.svg"
import Downarrow from "../../assets/accordionSvg/Downarrow.svg"
import productfullimg from "../../assets/productfullimg.png"
import product1 from "../../assets/product1.png"
import product2 from "../../assets/product2.png"
import product3 from "../../assets/product3.png"
import product4 from "../../assets/product4.png"
import logoVideoVibe from "../../assets/accordionSvg/logoVideoVibe.svg"
import { usePlan } from "../../services/PlanContext"

function CustomizeProduct({ device }) {
    // Hooks
    const backendBaseUrl = process.env.REACT_APP_API_URL
    const shopName = useShop()
    const { selectedPlans } = usePlan()
    const showToast = useToastHandler()
    const videoRef = useRef(null)
    const navigate = useNavigate()

    //State
    const [activeIndex, setActiveIndex] = useState(null)
    const [heading, setHeading] = useState({
        displayHeading: false,
        text: "",
        fontSize: 16,
        fontWeight: 400,
        color: "#000000",
    })
    const [overplayIcon, setOverplayIcon] = useState({
        overplay: "videoVibe",
        iconLink: "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon1.png",
    })
    // const [titles, setTitles] = useState({
    //     displayPlaylistHeading: false,
    //     fontSize: 12,
    //     fontWeight: 500,
    //     color: "#000000",
    // })
    const [otherSettings, setOtherSettings] = useState({
        cardWidthDesktop: 100,
        cardWidthMobile: 100,
        gapBetweenReels: 10,
        PlayVideoDesktop: "autoPlay",
        PlayVideoMobile: "autoPlay",
        isFullVideoVisible: true,
        displayReelViews: false,
        smartReelsPositioning: false,
        smartReelsOption: "",
        removeWatermark: false,
    })
    const [loading, setLoading] = useState("")

    const getCustomizeData = async () => {
        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure-list?shop=${shopName}&path=productPage`,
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
            setHeading(data.data.heading)
            setOverplayIcon(data.data.overplay_icon)
            // setTitles(data.data.title)
            setOtherSettings(data.data.otherSettings)
        } catch (error) {
            console.log("error", error)
            showToast(error, true)
        }
    }

    useEffect(() => {
        getCustomizeData()
    }, [])

    const handleHeading = (value, key) => {
        setHeading(prev => ({ ...prev, [key]: value }))
    }

    const handleOverplayIcon = (overplayKey, overplayValue, iconKey, iconValue) => {
        setOverplayIcon(prevState => ({
            ...prevState,
            [overplayKey]: overplayValue,
            [iconKey]: iconValue,
        }))
    }

    const handleTitles = (value, key) => {
        // setTitles(prev => ({ ...prev, [key]: value }))
    }

    const handleOtherSettings = (value, key) => {
        setOtherSettings({ ...otherSettings, [key]: value })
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
        // {
        //     title: "Story Cards",
        //     content: (
        //         <>
        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <Checkbox
        //                     label="Display Heading"
        //                     checked={heading.displayHeading}
        //                     onChange={(value) => handleHeading(value, "displayHeading")}
        //                 />
        //             </div>

        //             {heading.displayHeading === true &&
        //                 <>
        //                     <div className="renge_main padding-top-bottom-12">
        //                         <TextField
        //                             value={heading.text}
        //                             onChange={(value) => handleHeading(value, "text")}
        //                             placeholder='Tagged with Reels'
        //                             label="Text"
        //                             type="text"
        //                             autoComplete="off"
        //                         />
        //                     </div>

        //                     <div className="renge_main padding-top-bottom-12">
        //                         <RangeSlider
        //                             label="Font Size"
        //                             min={10}
        //                             max={30}
        //                             value={heading.fontSize}
        //                             onChange={(value) => handleHeading(value, "fontSize")}
        //                             output
        //                         />
        //                     </div>

        //                     <div className="renge_main padding-top-bottom-12">
        //                         <RangeSlider
        //                             label="Font Weight"
        //                             min={100}
        //                             max={700}
        //                             value={heading.fontWeight}
        //                             onChange={(value) => handleHeading(value, "fontWeight")}
        //                             output
        //                         />
        //                     </div>

        //                     <div className="renge_main padding-top-bottom-12 flex-direction">
        //                         <label htmlFor="heading_color">
        //                             <Text variant="headingSm" as="h6">
        //                                 Color
        //                             </Text>
        //                         </label>
        //                         <div className="heading_color_warp padding-6">
        //                             <input
        //                                 className="heading_color_select margin-right-6"
        //                                 type="color"
        //                                 name="heading_color"
        //                                 value={heading.color}
        //                                 onChange={(e) => handleHeading(e.target.value, "color")}
        //                             />
        //                             <Text>{heading.color}</Text>
        //                         </div>
        //                     </div>
        //                 </>
        //             }
        //         </>
        //     ),
        //     icon: <Icon source={TextFontIcon} tone="base" />,
        // },
        {
            title: "Play Button Overlay",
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
                                checked={overplayIcon.overplay === v.type}
                                onChange={() =>
                                    handleOverplayIcon("overplay", v.type, "iconLink", v.iconUrl)
                                }
                            />
                            <img src={v.image} alt={`${v.name} Icon`} width="78px" height="60px" />
                        </label>
                    ))}
                </>
            ),
            icon: <Icon source={ContentFilledIcon} tone="base" />,
        },
        // {
        //     title: "Title",
        //     content: (
        //         <>
        //             <div className="renge_main padding-top-bottom-12 flex-direction">
        //                 <Checkbox
        //                     label="Show Playlist Heading"
        //                     checked={titles.displayPlaylistHeading}
        //                     onChange={value => handleTitles(value, "displayPlaylistHeading")}
        //                 />
        //             </div>

        //             {titles.displayPlaylistHeading === true && (
        //                 <>
        //                     <div className="renge_main padding-top-bottom-12">
        //                         <RangeSlider
        //                             label="Font Size"
        //                             min={10}
        //                             max={30}
        //                             value={titles.fontSize}
        //                             onChange={value => handleTitles(value, "fontSize")}
        //                             output
        //                         />
        //                     </div>

        //                     <div className="renge_main padding-top-bottom-12">
        //                         <RangeSlider
        //                             label="Font Weight"
        //                             min={100}
        //                             max={700}
        //                             value={titles.fontWeight}
        //                             onChange={value => handleTitles(value, "fontWeight")}
        //                             output
        //                         />
        //                     </div>

        //                     <div className="renge_main padding-top-bottom-12 flex-direction">
        //                         <label htmlFor="heading_color">
        //                             <Text variant="headingSm" as="h6">
        //                                 Color
        //                             </Text>
        //                         </label>
        //                         <div className="heading_color_warp padding-6">
        //                             <input
        //                                 className="heading_color_select margin-right-6"
        //                                 type="color"
        //                                 name="heading_color"
        //                                 value={titles.color}
        //                                 onChange={e => handleTitles(e.target.value, "color")}
        //                             />
        //                             <Text>{titles.color}</Text>
        //                         </div>
        //                     </div>
        //                 </>
        //             )}
        //         </>
        //     ),
        //     icon: <Icon source={TextGrammarIcon} tone="base" />,
        // },
        {
            title: "Other Settings",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Card Width (Desktop)"
                            min={100}
                            max={300}
                            value={otherSettings.cardWidthDesktop}
                            onChange={e => handleOtherSettings(e, "cardWidthDesktop")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Card Width (Mobile)"
                            min={100}
                            max={300}
                            value={otherSettings.cardWidthMobile}
                            onChange={e => handleOtherSettings(e, "cardWidthMobile")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Spacing Between Reels"
                            min={10}
                            max={40}
                            value={otherSettings.gapBetweenReels}
                            onChange={e => handleOtherSettings(e, "gapBetweenReels")}
                            output
                        />
                    </div>

                    <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        <Text variant="headingSm" as="h6">
                            Video Playback Mode
                            {/* Play Video (Desktop) */}
                        </Text>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={otherSettings.PlayVideoDesktop === "autoPlay"}
                                onClick={() => handleOtherSettings("autoPlay", "PlayVideoDesktop")}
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
                                pressed={otherSettings.PlayVideoDesktop === "playhover"}
                                onClick={() => handleOtherSettings("playhover", "PlayVideoDesktop")}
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
                        <BlockStack gap={200}>
                            <InlineStack gap={100}>
                                <Text as="p">Choose a display option for your playlist</Text>
                                <Tooltip width="wide"
                                    content={
                                        <ul>
                                            <li>
                                                <strong>Full:</strong> The full-length videos will be displayed, offering a complete viewing experience.
                                            </li>
                                            <li>
                                                <strong>Short:</strong> A condensed version of the videos will be shown, allowing for faster loading and a quicker user experience.
                                            </li>
                                        </ul>
                                    }
                                >
                                    <Icon source={AlertCircleIcon} tone="base" />
                                </Tooltip>
                            </InlineStack>
                            <ButtonGroup variant="segmented" fullWidth>
                                <Button
                                    variant={otherSettings?.isFullVideoVisible === true ? "primary" : "secondary"}
                                    onClick={() => handleOtherSettings(true, "isFullVideoVisible")}
                                >
                                    Full
                                </Button>
                                <Button
                                    variant={otherSettings?.isFullVideoVisible === false ? "primary" : "secondary"}
                                    onClick={() => handleOtherSettings(false, "isFullVideoVisible")}
                                >
                                    Short
                                </Button>
                            </ButtonGroup>
                        </BlockStack>
                    </div>

                    {/* <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        <Text variant="headingSm" as="h6">
                            Play Video (Mobile)
                        </Text>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={
                                    otherSettings.PlayVideoMobile === "autoPlay"
                                }
                                onClick={() =>
                                    handleOtherSettings(
                                        "autoPlay",
                                        "PlayVideoMobile"
                                    )
                                }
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
                                pressed={
                                    otherSettings.PlayVideoMobile === "playhover"
                                }
                                onClick={() =>
                                    handleOtherSettings(
                                        "playhover",
                                        "PlayVideoMobile"
                                    )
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
                    </div> */}

                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox
                            label="Show Reel View Count"
                            checked={otherSettings.displayReelViews}
                            onChange={value => handleOtherSettings(value, "displayReelViews")}
                        />
                    </div>
                    {/* <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox
                            label="Smart Reels Positioning"
                            checked={otherSettings.smartReelsPositioning}
                            onChange={(value) => handleOtherSettings(value, "smartReelsPositioning")}
                        />

                        {otherSettings.smartReelsPositioning === true &&
                            <>
                                <RadioButton
                                    label="Sort as Per Video Views"
                                    name="Video"
                                    checked={otherSettings.smartReelsOption === "videoViews"}
                                    onChange={() => handleOtherSettings("videoViews", "smartReelsOption")}

                                />
                                <div style={{ marginTop: "5px" }}>
                                    <RadioButton
                                        label="Sort as Per Video Sales"
                                        name="Video"
                                        checked={otherSettings.smartReelsOption === "videoSales"}
                                        onChange={() => handleOtherSettings("videoSales", "smartReelsOption",)}
                                    />
                                </div>
                            </>
                        }
                        <span style={{ marginTop: "10px", color: "#616161" }}>This setting will automatically prioritize and place the high-performing videos at the top within the widget.</span>
                    </div> */}
                    {/* <div className="renge_main padding-top-bottom-12 flex-direction"> */}
                    {/* <Checkbox
                            label="Remove Watermark"
                            checked={otherSettings.removeWatermark}
                            onChange={(value) => handleOtherSettings(value, "removeWatermark")}
                        /> */}
                    {/* <div style={{ marginTop: "10px" }}>
                            <Banner title="Kindly upgrade your plan to remove watermark" sectioned tone="critical">
                                <Button onClick={() => console.log("hhh")}>
                                    Upgrade
                                </Button>
                            </Banner>
                        </div> */}
                    {/* </div> */}
                </>
            ),
            icon: <Icon source={SettingsIcon} tone="base" />,
        },
    ]

    const handleToggle = index => {
        setActiveIndex(activeIndex === index ? null : index)
    }

    const videos = useMemo(
        () => [
            {
                badgeText: "Sale",
                views: 60,
                videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video1.mp4",
                productThumbnailUrl: Image,
            },
            {
                badgeText: "Sale",
                views: 10,
                videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video2.mp4",
                productThumbnailUrl: Image,
            },
            {
                badgeText: "Sale",
                views: 40,
                videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video3.mp4",
                productThumbnailUrl: Image,
            },
            {
                badgeText: "Sale",
                views: 15,
                videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video4.mp4",
                productThumbnailUrl: Image,
            },
            {
                badgeText: "Sale",
                views: 35,
                videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video5.mp4",
                productThumbnailUrl: Image,
            },
            {
                badgeText: "Sale",
                views: 60,
                videoUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/video6.mp4",
                productThumbnailUrl: Image,
            },
        ],
        []
    )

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
            case "noIcon":
                return ""
            default:
                return null
        }
    }

    const saveCustomizedDesign = async () => {
        setLoading("save")
        const formData = {
            configureData: {
                heading,
                // title: titles,
                overplay_icon: overplayIcon,
                otherSettings,
            },
        }

        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure?shop=${shopName}&path=productpage`,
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

    return (
        <Grid>
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
                <Card padding={0}>
                    <div style={{ padding: "8px" }}>
                        {accordionData.map((item, index) => {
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
                                                <img src={Uparrow} alt="Uparrow" />
                                            ) : (
                                                <img src={Downarrow} alt="Downarrow" />
                                            )}
                                        </div>
                                    </div>
                                    {activeIndex === index && (
                                        <div className="accordion-content">{item.content}</div>
                                    )}
                                </div>
                            )
                        })}
                    </div>

                    {/* <div className="margin-right-16 margin-left-16 margin-bottom-16">
                            <Banner title="Update Widget Position" sectioned>
                                <p className="margin-bottom-8">
                                    You can place this widget anywhere in the store from theme customization.
                                </p>
                                <Button onClick={() => console.log("hhh")}>
                                    Learn more
                                </Button>
                            </Banner>
                        </div> */}

                    <div className="reset-setting-btn padding-12">
                        <Button onClick={getCustomizeData}>
                            <Text className="padding-bottom-4">Reset to Defult </Text>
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
                        <Card padding={0}>
                            <div
                                style={{
                                    padding: "1rem",
                                    marginTop: "10px",
                                    width: device.desktop ? "100%" : "350px",
                                }}
                            >
                                {device.desktop && (
                                    <div style={{ display: "flex" }}>
                                        <div style={{ marginRight: "10px" }}>
                                            <img src={productfullimg} />
                                            <div style={{ display: "flex", gap: "10px" }}>
                                                <img src={product1} alt="Product Thumbnail 1" />
                                                <img src={product2} alt="Product Thumbnail 2" />
                                                <img src={product3} alt="Product Thumbnail 3" />
                                                <img src={product4} alt="Product Thumbnail 4" />
                                            </div>
                                        </div>
                                        <div style={{ width: "100%", position: "relative" }}>
                                            <>
                                                <div
                                                    style={{
                                                        marginTop: "8px",
                                                        background: "rgba(227, 227, 227, 1)",
                                                        height: "18px",
                                                        width: "100%",
                                                        borderRadius: "15px",
                                                        marginBottom: "10px",
                                                    }}
                                                ></div>
                                                <div
                                                    style={{
                                                        marginTop: "8px",
                                                        background: "rgba(227, 227, 227, 1)",
                                                        height: "18px",
                                                        width: "100px",
                                                        borderRadius: "15px",
                                                        marginBottom: "1rem",
                                                    }}
                                                ></div>
                                                <SkeletonBodyText lines={3} />
                                                <div
                                                    style={{
                                                        marginTop: "1rem",
                                                        background: "rgba(227, 227, 227, 1)",
                                                        height: "50px",
                                                        width: "100%",
                                                        borderRadius: "8px",
                                                        marginBottom: "10px",
                                                    }}
                                                ></div>
                                            </>
                                            {/* {heading.displayHeading == true &&
                                                    <div style={{ marginTop: '10px', marginBottom: '5px' }}>
                                                        <p style={{ fontSize: heading.fontSize, fontWeight: heading.fontWeight, color: heading.color }}>{heading.text}</p>
                                                    </div>
                                                } */}
                                            <div
                                                style={{
                                                    display: "flex",
                                                    gap: otherSettings.gapBetweenReels,
                                                    overflowY: "auto",
                                                    scrollbarWidth: "thin",
                                                    width: "320.14px",
                                                }}
                                            >
                                                {videos?.map((video, index) => (
                                                    <div
                                                        key={index}
                                                        className="desktop-carousal-wrapper-inner"
                                                    >
                                                        <div
                                                            style={{
                                                                position: "relative",
                                                                width: otherSettings.cardWidthDesktop,
                                                            }}
                                                        >
                                                            <video
                                                                ref={videoRef}
                                                                key={`video-desktop-${otherSettings.PlayVideoDesktop}`}
                                                                autoPlay={otherSettings.PlayVideoDesktop === "autoPlay"}
                                                                loop={true}
                                                                muted={true}
                                                                style={{
                                                                    width: "100%",
                                                                    height: "100%",
                                                                    objectFit: "cover",
                                                                    borderRadius: "6px",
                                                                    opacity: "0.9",
                                                                }}
                                                                onMouseEnter={e => {
                                                                    if (otherSettings.PlayVideoDesktop !== "autoPlay" && e.target.paused) {
                                                                        e.target.play()
                                                                    }
                                                                }}
                                                                onMouseLeave={e => {
                                                                    if (otherSettings.PlayVideoDesktop !== "autoPlay" && !e.target.paused) {
                                                                        e.target.pause()
                                                                    }
                                                                }}
                                                            >
                                                                <source
                                                                    src={video.videoUrl}
                                                                    type="video/mp4"
                                                                />
                                                            </video>
                                                            {(otherSettings.PlayVideoDesktop !== "autoPlay" && overplayIcon.overplay !== "noIcon") && (
                                                                <div
                                                                    style={{
                                                                        position:
                                                                            "absolute",
                                                                        top: "50%",
                                                                        left: "50%",
                                                                        transform:
                                                                            "translate(-50%, -50%)",
                                                                        borderRadius: "50%",
                                                                        width: "40px",
                                                                        height: "40px",
                                                                        display: "flex",
                                                                        justifyContent:
                                                                            "center",
                                                                        alignItems:
                                                                            "center",
                                                                        cursor: "pointer",
                                                                    }}
                                                                >
                                                                    <img
                                                                        src={PlayIcons(
                                                                            overplayIcon.overplay
                                                                        )}
                                                                        alt="Play Icon"
                                                                    />
                                                                </div>
                                                            )}
                                                            {otherSettings.displayReelViews && (
                                                                <div
                                                                    style={{
                                                                        position: "absolute",
                                                                        top: "10px",
                                                                        right: "10px",
                                                                        borderRadius: "10px",
                                                                        padding: "0px 5px",
                                                                        backgroundColor:
                                                                            "rgb(6, 8, 26)",
                                                                        display: "flex",
                                                                        justifyContent:
                                                                            "center",
                                                                        alignItems: "center",
                                                                        color: "white"
                                                                    }}
                                                                >
                                                                    <Icon
                                                                        source={ViewIcon}
                                                                        tone="inherit"
                                                                    />
                                                                    7K
                                                                </div>
                                                            )}
                                                            {/* {titles.displayPlaylistHeading && (
                                                                    <p
                                                                        style={{
                                                                            fontSize:
                                                                                titles.fontSize,
                                                                            color: titles.color,
                                                                            fontWeight:
                                                                                titles.fontWeight,
                                                                        }}
                                                                    >
                                                                        Reels Title Here
                                                                    </p>
                                                                )} */}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            {!otherSettings.removeWatermark && (
                                                <div
                                                    style={{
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
                                    </div>
                                )}

                                {device.mobile && (
                                    <div
                                        style={{
                                            display: "flex",
                                            justifyContent: "center",
                                            flexDirection: "column",
                                            position: "relative",
                                        }}
                                    >
                                        <>
                                            <div
                                                style={{
                                                    marginTop: "8px",
                                                    background: "rgba(227, 227, 227, 1)",
                                                    height: "18px",
                                                    width: "100px",
                                                    borderRadius: "15px",
                                                }}
                                            ></div>
                                            <div
                                                style={{
                                                    marginTop: "1rem",
                                                    background: "rgba(227, 227, 227, 1)",
                                                    height: "50px",
                                                    width: "100%",
                                                    borderRadius: "8px",
                                                    marginBottom: "10px",
                                                }}
                                            ></div>
                                        </>
                                        {/* {heading.displayHeading == true &&
                                                <div style={{ marginTop: '10px', marginBottom: '10px', display: "flex", justifyContent: "center" }}>
                                                    <p style={{ fontSize: heading.fontSize, fontWeight: heading.fontWeight, color: heading.color }}>{heading.text}</p>
                                                </div>
                                            } */}
                                        <div
                                            style={{
                                                display: "flex",
                                                gap: otherSettings.gapBetweenReels,
                                                overflowY: "auto",
                                                scrollbarWidth: "thin",
                                                width: "320.14px",
                                            }}
                                        >
                                            {videos.map((video, index) => (
                                                <div
                                                    key={index}
                                                    className="desktop-carousal-wrapper-inner"
                                                >
                                                    <div
                                                        style={{
                                                            position: "relative",
                                                            width: otherSettings.cardWidthMobile,
                                                        }}
                                                    >
                                                        <video
                                                            ref={videoRef}
                                                            key={`video-mobile-${otherSettings.PlayVideoDesktop}`}
                                                            autoPlay={otherSettings.PlayVideoDesktop === "autoPlay"}
                                                            loop={true}
                                                            muted={true}
                                                            style={{
                                                                width: "100%",
                                                                height: "100%",
                                                                objectFit: "cover",
                                                                borderRadius: "6px",
                                                                opacity: "0.9",
                                                            }}
                                                            onMouseEnter={e => {
                                                                if (otherSettings.PlayVideoDesktop !== "autoPlay" && e.target.paused) {
                                                                    e.target.play()
                                                                }
                                                            }}
                                                            onMouseLeave={e => {
                                                                if (otherSettings.PlayVideoDesktop !== "autoPlay" && !e.target.paused) {
                                                                    e.target.pause()
                                                                }
                                                            }}
                                                        >
                                                            <source
                                                                src={video.videoUrl}
                                                                type="video/mp4"
                                                            />
                                                        </video>
                                                        {(otherSettings.PlayVideoDesktop !== "autoPlay" && overplayIcon.overplay !== "noIcon") && (
                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    top: "50%",
                                                                    left: "50%",
                                                                    transform: "translate(-50%, -50%)",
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
                                                                        overplayIcon.overplay
                                                                    )}
                                                                    alt="Play Icon"
                                                                />
                                                            </div>
                                                        )}
                                                        {otherSettings.displayReelViews && (
                                                            <div
                                                                style={{
                                                                    position: "absolute",
                                                                    top: "10px",
                                                                    right: "10px",
                                                                    borderRadius: "10px",
                                                                    padding: "0px 5px",
                                                                    backgroundColor:
                                                                        "rgb(6, 8, 26)",
                                                                    display: "flex",
                                                                    justifyContent:
                                                                        "center",
                                                                    alignItems: "center",
                                                                    color: "white"
                                                                }}
                                                            >
                                                                <Icon
                                                                    source={ViewIcon}
                                                                    tone="inherit"
                                                                />
                                                                7K
                                                            </div>
                                                        )}
                                                        {/* {titles.displayPlaylistHeading && (
                                                                <p
                                                                    style={{
                                                                        fontSize: titles.fontSize,
                                                                        color: titles.color,
                                                                        fontWeight:
                                                                            titles.fontWeight,
                                                                    }}
                                                                >
                                                                    Reels Title Here
                                                                </p>
                                                            )} */}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        {!otherSettings.removeWatermark && (
                                            <div
                                                style={{
                                                    marginTop: "10px",
                                                    gap: "6px",
                                                    opacity: "0.7",
                                                    display: "flex",
                                                    justifyContent: "center",
                                                }}
                                            >
                                                {/* <span>Power by</span>
                                                    <img src={logoVideoVibe} alt="Video Vibe Logo" style={{ height: "20px" }} />
                                                    <span>VideoVibe Shoppable UGC Video</span> */}
                                            </div>
                                        )}
                                        <div style={{ marginTop: "10px" }}>
                                            <SkeletonBodyText lines={2} />
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Card>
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
                    </div>
                </Card>
            </Grid.Cell>
        </Grid>
    )
}

export default CustomizeProduct
