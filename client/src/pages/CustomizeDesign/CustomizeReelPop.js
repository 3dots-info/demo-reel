// React Imports
import React, { useState, useEffect } from "react"

// Shopify Icon
import {
    LayoutColumns3Icon,
    SettingsIcon,
    AdjustIcon,
    TextGrammarIcon,
    DockFloatingIcon,
    ContentFilledIcon,
    VariantIcon,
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
    RangeSlider,
    Select,
    Banner,
    SkeletonThumbnail,
    SkeletonTabs,
    Tooltip,
} from "@shopify/polaris"

// Third Party Imports
import { useNavigate } from "react-router-dom"
import "swiper/css"

// Image
import Uparrow from "../../assets/accordionSvg/Uparrow.svg"
import Downarrow from "../../assets/accordionSvg/Downarrow.svg"
import roundTemplate from "../../assets/accordionSvg/roundTemplate.svg"
import cardTemplate from "../../assets/accordionSvg/cardTemplate.svg"

// Custom Component
import { useShop } from "../../services/ShopContext"
import { handleErrorResponse3, useToastHandler } from "../../services/ApiMesaageHandling"
import { usePlan } from "../../services/PlanContext"

const CustomizeReelPop = ({ device }) => {
    // Hooks
    const navigate = useNavigate()
    const shopName = useShop()
    const { selectedPlans } = usePlan()
    const showToast = useToastHandler()
    const backendBaseUrl = process.env.REACT_APP_API_URL

    // State
    const [template, setTemplate] = useState({ templateType: "card" })
    const [integratePops, setIntegratePops] = useState({ ReelPops: true })
    const [titles, setTitles] = useState({
        displayPopHeading: false,
        fontSize: 12,
        fontWeight: 500,
        color: "#000000",
    })
    const [positions, setPositions] = useState({
        position: "left",
    })
    const [spacing, setSpacing] = useState({
        marginBottom: "5",
        marginRight: "14",
        marginLeft: "14",
    })
    const [overplayIcon, setOverplayIcon] = useState({
        overplay: "videoVibe",
        iconLink: "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon1.png",
    })
    const [otherSettings, setOtherSettings] = useState({
        isAutoPlay: true,
        videoLength: "shortvideo",
        popwidthDesktop: "100",
        popwidthMobile: "100",
        displayPop: "onpageScroll",
        initialDelay: "2",
        delayBetween: "2",
        displayTime: "2",
        scrollDesktop: "3",
        scrollMobile: "3",
        displayPopsLoop: false,
    })
    const [loading, setLoading] = useState("")

    const getCustomizeData = async () => {
        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure-list?shop=${shopName}&path=reelPops`,
                {
                    method: "GET",
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData)) // If response is not ok, throw error with the JSON data
            }

            const data = await response.json()
            setTemplate(data.data.template)
            setTitles(data.data.titles)
            setPositions(data.data.positions)
            setSpacing(data.data.spacing)
            setIntegratePops(data.data.integratePops)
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

    const handleTemplate = (e, key) => {
        setTemplate({ ...template, [e]: key })
    }

    const handleIntegratePops = (value, key) => {
        setIntegratePops({ ReelPops: value })
    }

    const handleTitles = (value, key) => {
        setTitles(prev => ({ ...prev, [key]: value }))
    }

    const handlePosition = (value, key) => {
        setPositions({ ...positions, [key]: value })
    }

    const handleSpacing = (value, key) => {
        setSpacing({ ...spacing, [key]: value })
    }

    const handleOverplayIcon = (overplayKey, overplayValue, iconKey, iconValue) => {
        setOverplayIcon(prevState => ({
            ...prevState,
            [overplayKey]: overplayValue,
            [iconKey]: iconValue,
        }))
    }

    const handleOtherSettings = (value, key) => {
        setOtherSettings({ ...otherSettings, [key]: value })
    }

    const saveCustomizedDesign = async () => {
        setLoading("save")
        const formData = {
            configureData: {
                template,
                integratePops,
                titles,
                positions,
                spacing,
                overplay_icon: overplayIcon,
                otherSettings,
            },
        }

        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure?shop=${shopName}&path=reelpops`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(formData), // Send the formData as JSON
                }
            )

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(JSON.stringify(errorData)) // If the response is not ok, throw an error with the JSON error data
            }

            const data = await response.json()
            if (response.status === 201) {
                showToast(data.message)
            }
        } catch (error) {
            console.error("Error saving customized data:", error)
            showToast(error, true)
        } finally {
            getCustomizeData() // Fetch the data again after saving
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
        // { name: "Full view icon", type: "fullview", image: "https://customize-video.s3.ap-south-1.amazonaws.com/FullViewIcon.png", iconUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon6.png" },
        // { name: "Mute Icon", type: "mute", image: "https://customize-video.s3.ap-south-1.amazonaws.com/MuteIcon.png", iconUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon7.png" },
        // { name: "icon with text", type: "icontext", image: "https://customize-video.s3.ap-south-1.amazonaws.com/IconWithText.png", iconUrl: "https://customize-video.s3.ap-south-1.amazonaws.com/playIcon8.png" },
        {
            name: "No Icon",
            type: "noIcon",
            image: "https://customize-video.s3.ap-south-1.amazonaws.com/NoIcon.png",
            iconUrl: null,
        },
    ]

    const accordionData = [
        {
            title: "Select Pop-up Style",
            content: (
                <>
                    <label className="renge_main padding-top-bottom-12 reelplaylist-template">
                        <RadioButton
                            label="Card Style"
                            name="template"
                            checked={template.templateType === "card"}
                            onChange={e => handleTemplate("templateType", "card")}
                        />
                        <img src={cardTemplate} alt="Image" />
                    </label>
                    <label className="renge_main padding-top-bottom-12 reelplaylist-template">
                        <RadioButton
                            label="Rounded Style"
                            name="template"
                            checked={template.templateType === "round"}
                            onChange={e => handleTemplate("templateType", "round")}
                        />
                        <img src={roundTemplate} alt="Image" />
                    </label>
                </>
            ),
            icon: <Icon source={LayoutColumns3Icon} tone="base" />,
        },
        {
            title: "Integrate Pops",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox
                            label="Integrate Product Page Reels with Reel Pops"
                            checked={integratePops.ReelPops}
                            onChange={value => handleIntegratePops(value, "ReelPops")}
                        />
                        <span style={{ color: "#616161" }}>
                            This integration will display product page reels as pops on its
                            respective product pages
                        </span>
                        <div style={{ marginTop: "10px" }}>
                            <Banner
                                title={`To modify the design of these pops, visit the " Reel Pops" design customization section`}
                                sectioned
                                tone="warning"
                            ></Banner>
                        </div>
                    </div>
                </>
            ),
            icon: <Icon source={VariantIcon} tone="base" />,
        },
        {
            title: "Title",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox
                            label="Show Pop-up Title "
                            checked={titles.displayPopHeading}
                            onChange={value => handleTitles(value, "displayPopHeading")}
                        />
                    </div>

                    {titles.displayPopHeading == true && (
                        <>
                            <div className="renge_main padding-top-bottom-12">
                                <RangeSlider
                                    label="Font Size"
                                    min={10}
                                    max={30}
                                    value={titles.fontSize}
                                    onChange={value => handleTitles(value, "fontSize")}
                                    output
                                />
                            </div>

                            <div className="renge_main padding-top-bottom-12">
                                <RangeSlider
                                    label="Font Weight"
                                    step={100}
                                    min={100}
                                    max={700}
                                    value={titles.fontWeight}
                                    onChange={value => handleTitles(value, "fontWeight")}
                                    output
                                />
                            </div>

                            <div className="renge_main padding-top-bottom-12 flex-direction">
                                <label htmlFor="heading_color">
                                    <Text variant="headingSm" as="h6">
                                        Color
                                    </Text>
                                </label>
                                <div className="heading_color_warp padding-6">
                                    <input
                                        className="heading_color_select margin-right-6"
                                        type="color"
                                        name="heading_color"
                                        value={titles.color}
                                        onChange={e => handleTitles(e.target.value, "color")}
                                    />
                                    <Text>{titles.color}</Text>
                                </div>
                            </div>
                        </>
                    )}
                </>
            ),
            icon: <Icon source={TextGrammarIcon} tone="base" />,
        },
        {
            title: "Position",
            content: (
                <>
                    <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        <div style={{ marginBottom: "5px" }}>
                            <Text variant="headingSm" as="h6">
                                Pop-up Position
                            </Text>
                        </div>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={positions.position === "left"}
                                onClick={() => handlePosition("left", "position")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    Left
                                </div>
                            </Button>
                            <Button
                                pressed={positions.position === "right"}
                                onClick={() => handlePosition("right", "position")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    Right
                                </div>
                            </Button>
                        </ButtonGroup>
                    </div>
                </>
            ),
            icon: <Icon source={DockFloatingIcon} tone="base" />,
        },
        {
            title: "Spacing",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Bottom Margin (Spacing)"
                            min={1}
                            max={40}
                            value={spacing.marginBottom}
                            onChange={value => handleSpacing(value, "marginBottom")}
                            output
                        />
                    </div>
                    {positions.position === "right" && (
                        <div className="renge_main padding-top-bottom-12">
                            <RangeSlider
                                label="Right Margin (Spacing)"
                                min={1}
                                max={40}
                                value={spacing.marginRight}
                                onChange={value => handleSpacing(value, "marginRight")}
                                output
                            />
                        </div>
                    )}
                    {positions.position === "left" && (
                        <div className="renge_main padding-top-bottom-12">
                            <RangeSlider
                                label="Margin Left"
                                min={1}
                                max={40}
                                value={spacing.marginLeft}
                                onChange={value => handleSpacing(value, "marginLeft")}
                                output
                            />
                        </div>
                    )}
                </>
            ),
            icon: <Icon source={DockFloatingIcon} tone="base" />,
        },
        {
            title: "Play Button Overlay Icon",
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
            icon: <Icon source={ContentFilledIcon} tone="base" />,
        },
        {
            title: "Other Settings",
            content: (
                <>
                    <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        <Text variant="headingSm" as="h6">
                            Video Playback Mode
                        </Text>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={otherSettings.isAutoPlay}
                                onClick={() => handleOtherSettings(true, "isAutoPlay")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    AutoPlay
                                </div>
                            </Button>
                            <Button
                                pressed={!otherSettings.isAutoPlay}
                                onClick={() => handleOtherSettings(false, "isAutoPlay")}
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

                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Pop-up Width (Desktop)"
                            min={70}
                            max={150}
                            value={otherSettings.popwidthDesktop}
                            onChange={value => handleOtherSettings(value, "popwidthDesktop")}
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Pop-up Width (Mobile)"
                            min={70}
                            max={150}
                            value={otherSettings.popwidthMobile}
                            onChange={value => handleOtherSettings(value, "popwidthMobile")}
                            output
                        />
                    </div>

                    <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        <Text variant="headingSm" as="h6">
                            Pop-up Trigger Timing
                        </Text>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={otherSettings.displayPop === "onpageLoad"}
                                onClick={() => handleOtherSettings("onpageLoad", "displayPop")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    On page load
                                </div>
                            </Button>
                            <Button
                                pressed={otherSettings.displayPop === "onpageScroll"}
                                onClick={() => handleOtherSettings("onpageScroll", "displayPop")}
                            >
                                <div
                                    style={{
                                        display: "flex",
                                        columnGap: "6px",
                                        alignItems: "center",
                                    }}
                                >
                                    On page scroll
                                </div>
                            </Button>
                        </ButtonGroup>
                    </div>

                    {otherSettings.displayPop === "onpageLoad" && (
                        <div className="renge_main padding-top-bottom-12 flex-direction">
                            <Select
                                label="Initial Display Delay"
                                options={[
                                    { label: "1 Sec", value: "1" },
                                    { label: "2 Sec", value: "2" },
                                    { label: "3 Sec", value: "3" },
                                    { label: "4 Sec", value: "4" },
                                    { label: "5 Sec", value: "5" },
                                ]}
                                onChange={value => handleOtherSettings(value, "initialDelay")}
                                value={otherSettings.initialDelay}
                            />
                        </div>
                    )}

                    {otherSettings.displayPop === "onpageScroll" && (
                        <>
                            <div className="renge_main padding-top-bottom-12 flex-direction">
                                <Select
                                    label="Scroll Position (Desktop)"
                                    options={[
                                        { label: "1 px", value: "1" },
                                        { label: "2 px", value: "2" },
                                        { label: "3 px", value: "3" },
                                        { label: "4 px", value: "4" },
                                        { label: "5 px", value: "5" },
                                    ]}
                                    onChange={value => handleOtherSettings(value, "scrollDesktop")}
                                    value={otherSettings.scrollDesktop}
                                />
                            </div>

                            <div className="renge_main padding-top-bottom-12 flex-direction">
                                <Select
                                    label="Scroll Position (Mobile)"
                                    options={[
                                        { label: "1 px", value: "1" },
                                        { label: "2 px", value: "2" },
                                        { label: "3 px", value: "3" },
                                        { label: "4 px", value: "4" },
                                        { label: "5 px", value: "5" },
                                    ]}
                                    onChange={value => handleOtherSettings(value, "scrollMobile")}
                                    value={otherSettings.scrollMobile}
                                />
                            </div>
                        </>
                    )}

                    {/* <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Select
                            label="Delay Between Pops"
                            options={
                                [
                                    { label: '1 Sec', value: '1' },
                                    { label: '2 Sec', value: '2' },
                                    { label: '3 Sec', value: '3' },
                                    { label: '4 Sec', value: '4' },
                                    { label: '5 Sec', value: '5' },
                                ]
                            }
                            onChange={value =>
                                handleOtherSettings(value, "delayBetween")
                            }
                            value={otherSettings.delayBetween}
                        />
                    </div> */}

                    {/* <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Select
                            label="Each Pop Display Time"
                            options={
                                [
                                    { label: '1 Sec', value: '1' },
                                    { label: '2 Sec', value: '2' },
                                    { label: '3 Sec', value: '3' },
                                    { label: '4 Sec', value: '4' },
                                    { label: '5 Sec', value: '5' },
                                ]
                            }
                            onChange={value =>
                                handleOtherSettings(value, "displayTime")
                            }
                            value={otherSettings.displayTime}
                        />
                    </div> */}

                    {/* <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox
                            label="Display Pops in Loop"
                            checked={otherSettings.displayPopsLoop}
                            onChange={value =>
                                handleOtherSettings(value, "displayPopsLoop")
                            }
                        />
                    </div> */}
                </>
            ),
            icon: <Icon source={SettingsIcon} tone="base" />,
        },
    ]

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

    return (
        <Grid>
            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
                <Card padding={0}>
                    <div style={{ padding: "8px" }}>
                        {accordionData?.map((item, index) => {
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
                                        <div className="accordion-content">{item.content}</div>
                                    )}
                                </div>
                            )
                        })}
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
                                    }}
                                >
                                    {device.desktop && (
                                        <div style={{ position: "relative" }}>
                                            <div
                                                className={`padding-8 desktop-carousal-wrapper`}
                                                style={{
                                                    display: "flex",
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
                                                }}
                                            >
                                                {Array(4)
                                                    .fill(0)
                                                    .map((_, index) => (
                                                        <div key={index}>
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

                                            {integratePops?.ReelPops && (
                                                <>
                                                    {template?.templateType === "card" && (
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                width: `${otherSettings.popwidthDesktop}px`,
                                                                right: `${spacing.marginRight}px`,
                                                                left: positions.position === "left" ? `${spacing.marginLeft}px` : "",
                                                                bottom: `${spacing.marginBottom}px`,
                                                            }}
                                                        >
                                                            <div style={{ position: "relative" }}>
                                                                <button
                                                                    style={{
                                                                        position: "absolute",
                                                                        top: "-8px",
                                                                        right: "-8px",
                                                                        backgroundColor: "white",
                                                                        color: "black",
                                                                        width: "25px",
                                                                        height: "25px",
                                                                        fontWeight: 900,
                                                                        boxShadow: "0 0 10px #00000045",
                                                                        justifyContent: "center",
                                                                        display: "flex",
                                                                        border: "none",
                                                                        borderRadius: "50%",
                                                                        alignItems: "center",
                                                                        cursor: "pointer",
                                                                        zIndex: 1,
                                                                    }}
                                                                >
                                                                    ✕
                                                                </button>
                                                                <video
                                                                    key={`video-desktop-${otherSettings.isAutoPlay}-${template.templateType}`}
                                                                    autoPlay={otherSettings.isAutoPlay}
                                                                    loop={true}
                                                                    muted={true}
                                                                    onMouseEnter={e => {
                                                                        if (!otherSettings.isAutoPlay && e.target.paused) {
                                                                            e.target.play()
                                                                        }
                                                                    }}
                                                                    onMouseLeave={e => {
                                                                        if (!otherSettings.isAutoPlay && !e.target.paused) {
                                                                            e.target.pause()
                                                                        }
                                                                    }}
                                                                    style={{
                                                                        width: "100%",
                                                                        height: "100%",
                                                                        objectFit: "cover",
                                                                        borderRadius: "6px",
                                                                        opacity: 0.9,
                                                                    }}
                                                                >
                                                                    <source
                                                                        src="https://customize-video.s3.ap-south-1.amazonaws.com/video6.mp4"
                                                                        type="video/mp4"
                                                                    />
                                                                </video>
                                                                {titles.displayPopHeading && (
                                                                    <div
                                                                        style={{
                                                                            position: "absolute",
                                                                            bottom: "10px",
                                                                            left: "50%",
                                                                            transform: "translate(-50%, 0%)",
                                                                            width: "100px",
                                                                        }}
                                                                    >
                                                                        <p
                                                                            style={{
                                                                                color: titles.color,
                                                                                fontSize: titles.fontSize,
                                                                                fontWeight: titles.fontWeight,
                                                                                textAlign: "center"
                                                                            }}
                                                                        >
                                                                            Title here
                                                                        </p>
                                                                    </div>
                                                                )}
                                                                {(!otherSettings.isAutoPlay && overplayIcon?.overplay !== "noIcon") && (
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
                                                                            cursor: "pointer"
                                                                        }}
                                                                    >
                                                                        <img
                                                                            src={PlayIcons(overplayIcon?.overplay)}
                                                                            alt="Play Icon"
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {template.templateType === "round" && (
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                width: `${otherSettings.popwidthDesktop}px`,
                                                                right: `${spacing.marginRight}px`,
                                                                left: positions.position === "left" ? `${spacing.marginLeft}px` : "",
                                                                bottom: `${spacing.marginBottom}px`
                                                            }}
                                                        >
                                                            <div style={{ position: "relative" }}>
                                                                <button
                                                                    style={{
                                                                        position: "absolute",
                                                                        top: "10px",
                                                                        right: "8px",
                                                                        border: "none",
                                                                        borderRadius: "50%",
                                                                        display: "flex",
                                                                        justifyContent: "center",
                                                                        alignItems: "center",
                                                                        cursor: "pointer",
                                                                        zIndex: 1,
                                                                        backgroundColor: "white",
                                                                        color: "black",
                                                                        width: "25px",
                                                                        height: "25px",
                                                                        fontWeight: 900,
                                                                        boxShadow: "0 0 10px #00000045"
                                                                    }}
                                                                >
                                                                    ✕
                                                                </button>
                                                                <video
                                                                    key={`video-desktop-${otherSettings.isAutoPlay}-${template.templateType}`}
                                                                    autoPlay={otherSettings.isAutoPlay}
                                                                    loop={true}
                                                                    muted={true}
                                                                    onMouseEnter={e => {
                                                                        if (!otherSettings.isAutoPlay && e.target.paused) {
                                                                            e.target.play();
                                                                        }
                                                                    }}
                                                                    onMouseLeave={e => {
                                                                        if (!otherSettings.isAutoPlay && !e.target.paused) {
                                                                            e.target.pause();
                                                                        }
                                                                    }}
                                                                    style={{
                                                                        width: `${otherSettings.popwidthDesktop}px`,
                                                                        height: `${otherSettings.popwidthDesktop}px`,
                                                                        objectFit: "cover",
                                                                        borderRadius: "50%",
                                                                        opacity: 0.9
                                                                    }}
                                                                >
                                                                    <source
                                                                        src="https://customize-video.s3.ap-south-1.amazonaws.com/video6.mp4"
                                                                        type="video/mp4"
                                                                    />
                                                                </video>
                                                                {titles.displayPopHeading && (
                                                                    <div
                                                                        style={{
                                                                            position: "absolute",
                                                                            bottom: "23px",
                                                                            left: "50%",
                                                                            transform: "translate(-50%, 0%)",
                                                                            textAlign: "center",
                                                                            width: "80%",
                                                                            zIndex: 1
                                                                        }}
                                                                    >
                                                                        <p
                                                                            style={{
                                                                                color: titles.color,
                                                                                fontSize: titles.fontSize,
                                                                                fontWeight: titles.fontWeight,
                                                                                textAlign: "center"
                                                                            }}
                                                                        >
                                                                            Title here
                                                                        </p>
                                                                    </div>
                                                                )}
                                                                {(!otherSettings.isAutoPlay && overplayIcon?.overplay !== "noIcon") && (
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
                                                                            cursor: "pointer"
                                                                        }}
                                                                    >
                                                                        <img
                                                                            src={PlayIcons(overplayIcon?.overplay)}
                                                                            alt="Play Icon"
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    )}

                                    {device.mobile && (
                                        <div style={{ position: "relative" }}>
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
                                                    height: "120px",
                                                    backgroundColor: "#F3F3F3",
                                                }}
                                            ></div>

                                            <div
                                                style={{
                                                    marginTop: "5px",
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
                                                        <div key={index}>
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

                                            {integratePops.ReelPops && (
                                                <>
                                                    {template.templateType === "card" && (
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                width: `${otherSettings.popwidthMobile}px`,
                                                                right: `${spacing.marginRight}px`,
                                                                left: positions.position === "left" ? `${spacing.marginLeft}px` : "",
                                                                bottom: `${spacing.marginBottom}px`
                                                            }}
                                                        >
                                                            <div style={{ position: "relative" }}>
                                                                <button
                                                                    style={{
                                                                        position: "absolute",
                                                                        top: "-8px",
                                                                        right: "-8px",
                                                                        border: "none",
                                                                        borderRadius: "50%",
                                                                        display: "flex",
                                                                        justifyContent: "center",
                                                                        alignItems: "center",
                                                                        cursor: "pointer",
                                                                        zIndex: 1,
                                                                        backgroundColor: "white",
                                                                        color: "black",
                                                                        width: "25px",
                                                                        height: "25px",
                                                                        fontWeight: 900,
                                                                        boxShadow: "0 0 10px #00000045"
                                                                    }}
                                                                    onClick={() => {
                                                                        // setIntegratePops({ ReelPops: false });
                                                                    }}
                                                                >
                                                                    ✕
                                                                </button>
                                                                <video
                                                                    key={`video-mobile-${otherSettings.isAutoPlay}-${template.templateType}`}
                                                                    autoPlay={otherSettings.isAutoPlay}
                                                                    loop={true}
                                                                    muted={true}
                                                                    onMouseEnter={e => {
                                                                        if (!otherSettings.isAutoPlay && e.target.paused) {
                                                                            e.target.play()
                                                                        }
                                                                    }}
                                                                    onMouseLeave={e => {
                                                                        if (!otherSettings.isAutoPlay && !e.target.paused) {
                                                                            e.target.pause()
                                                                        }
                                                                    }}
                                                                    style={{
                                                                        width: "100%",
                                                                        height: "100%",
                                                                        objectFit: "cover",
                                                                        borderRadius: "6px",
                                                                        opacity: 0.9,
                                                                    }}
                                                                >
                                                                    <source
                                                                        src="https://customize-video.s3.ap-south-1.amazonaws.com/video6.mp4"
                                                                        type="video/mp4"
                                                                    />
                                                                </video>
                                                                {titles.displayPopHeading && (
                                                                    <div
                                                                        style={{
                                                                            position: "absolute",
                                                                            bottom: "10px",
                                                                            left: "50%",
                                                                            transform: "translate(-50%, 0%)",
                                                                            width: "100px",
                                                                        }}
                                                                    >
                                                                        <p
                                                                            style={{
                                                                                color: titles.color,
                                                                                fontSize: titles.fontSize,
                                                                                fontWeight: titles.fontWeight,
                                                                                textAlign: "center"
                                                                            }}
                                                                        >
                                                                            Title here
                                                                        </p>
                                                                    </div>
                                                                )}
                                                                {(!otherSettings.isAutoPlay && overplayIcon.overplay !== "noIcon") && (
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
                                                                            cursor: "pointer"
                                                                        }}
                                                                    >
                                                                        <img
                                                                            src={PlayIcons(overplayIcon.overplay)}
                                                                            alt="Play Icon"
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {template.templateType === "round" && (
                                                        <div
                                                            style={{
                                                                position: "absolute",
                                                                width: `${otherSettings.popwidthMobile}px`,
                                                                right: `${spacing.marginRight}px`,
                                                                left: positions.position === "left" ? `${spacing.marginLeft}px` : "",
                                                                bottom: `${spacing.marginBottom}px`
                                                            }}
                                                        >
                                                            <div style={{ position: "relative" }}>
                                                                <button
                                                                    style={{
                                                                        position: "absolute",
                                                                        top: "5px",
                                                                        right: "-8px",
                                                                        border: "none",
                                                                        borderRadius: "50%",
                                                                        display: "flex",
                                                                        justifyContent: "center",
                                                                        alignItems: "center",
                                                                        cursor: "pointer",
                                                                        zIndex: 1,
                                                                        backgroundColor: "white",
                                                                        color: "black",
                                                                        width: "25px",
                                                                        height: "25px",
                                                                        fontWeight: 900,
                                                                        boxShadow: "0 0 10px #00000045"
                                                                    }}
                                                                >
                                                                    ✕
                                                                </button>
                                                                <video
                                                                    key={`video-desktop-${otherSettings.isAutoPlay}-${template.templateType}`}
                                                                    autoPlay={otherSettings.isAutoPlay}
                                                                    loop={true}
                                                                    muted={true}
                                                                    onMouseEnter={e => {
                                                                        if (!otherSettings.isAutoPlay && e.target.paused) {
                                                                            e.target.play()
                                                                        }
                                                                    }}
                                                                    onMouseLeave={e => {
                                                                        if (!otherSettings.isAutoPlay && !e.target.paused) {
                                                                            e.target.pause()
                                                                        }
                                                                    }}
                                                                    style={{
                                                                        width: `${otherSettings.popwidthMobile}px`,
                                                                        height: `${otherSettings.popwidthMobile}px`,
                                                                        objectFit: "cover",
                                                                        borderRadius: "50%",
                                                                        opacity: 0.9,
                                                                    }}
                                                                >
                                                                    <source
                                                                        src="https://customize-video.s3.ap-south-1.amazonaws.com/video6.mp4"
                                                                        type="video/mp4"
                                                                    />
                                                                </video>
                                                                {titles.displayPopHeading && (
                                                                    <div
                                                                        style={{
                                                                            position: "absolute",
                                                                            bottom: "23px",
                                                                            left: "50%",
                                                                            transform: "translate(-50%, 0%)",
                                                                            textAlign: "center",
                                                                            width: "80%",
                                                                            zIndex: 1
                                                                        }}
                                                                    >
                                                                        <p
                                                                            style={{
                                                                                color: titles.color,
                                                                                fontSize: titles.fontSize,
                                                                                fontWeight: titles.fontWeight,
                                                                                textAlign: "center"
                                                                            }}
                                                                        >
                                                                            Title here
                                                                        </p>
                                                                    </div>
                                                                )}
                                                                {(!otherSettings.isAutoPlay && overplayIcon.overplay !== "noIcon") && (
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
                                                                            cursor: "pointer"
                                                                        }}
                                                                    >
                                                                        <img
                                                                            src={PlayIcons(overplayIcon.overplay)}
                                                                            alt="Play Icon"
                                                                        />
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </Card>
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
                    </div>
                </Card>
            </Grid.Cell>
        </Grid>
    )
}

export default CustomizeReelPop
 