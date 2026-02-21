// React Imports
import React, { useState, useEffect } from "react"

// Third Party Imports
import { useNavigate } from "react-router-dom"

// Shopify Polaris Imports
import {
    SettingsIcon,
    LayoutColumns2Icon,
    AdjustIcon,
    LayoutLogoBlockIcon,
} from "@shopify/polaris-icons"
import {
    Icon,
    Text,
    ButtonGroup,
    Button,
    Card,
    Checkbox,
    Grid,
    Banner,
    RangeSlider,
    SkeletonTabs,
    SkeletonThumbnail,
    Tooltip,
} from "@shopify/polaris"

// Image
import Uparrow from "../../assets/accordionSvg/Uparrow.svg"
import Downarrow from "../../assets/accordionSvg/Downarrow.svg"
import product1 from "../../assets/product1.png"
import product2 from "../../assets/product2.png"
import product3 from "../../assets/product3.png"
import product4 from "../../assets/product4.png"
import logoVideoVibe from "../../assets/accordionSvg/logoVideoVibe.svg"

// Custom Component
import { useShop } from "../../services/ShopContext"
import {
    handleErrorResponse3, useToastHandler
} from "../../services/ApiMesaageHandling"
import { usePlan } from "../../services/PlanContext"

const CustomizeStories = ({ device }) => {

    // Hooks
    const navigate = useNavigate()
    const backendBaseUrl = process.env.REACT_APP_API_URL
    const shopName = useShop()
    const { selectedPlans } = usePlan()
    const showToast = useToastHandler();

    // State
    const [configureData, setConfigureData] = useState({
        highlightColor: "",
        cardWidthDesktop: 70,
        cardWidthMobile: "",
        gapBetweenStories: 10,
    })
    const [borderData, setBorderData] = useState({
        borderStyle: "solid",
        size: 2,
        gap: 10,
        dash: 10,
    })
    const [otherSettings, setOtherSettings] = useState({
        device: "",
        showStoryTitle: "",
        removeWatermark: "",
        moveWatchedStoriesToTheEnd: ""
    })
    const [loading, setLoading] = useState("")

    const images = [product1, product2, product3, product4];

    const getCustomizeData = async () => {
        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure-list?shop=${shopName}&path=stories`,
                {
                    method: 'GET',
                    headers: {
                        "Content-Type": "application/json",
                    },
                }
            );

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(JSON.stringify(errorData));
            }

            const data = await response.json();
            setConfigureData(data.data.storyCards);
            setBorderData(data.data.borderData);
            setOtherSettings(data.data.otherSettings);
        } catch (error) {
            console.error("Error fetching data:", error);
            showToast(error, true);
        }
    }

    useEffect(() => {
        getCustomizeData()
    }, [])

    const handleStoryCards = (e, key) => {
        setConfigureData({ ...configureData, [key]: e })
    }

    const handleBorder = (e, key) => {
        setBorderData({ ...borderData, [key]: e })
    }

    const handleOtherSettings = (value, key) => {
        setOtherSettings({ ...otherSettings, [key]: value })
    }

    const saveCustomizedDesign = async () => {
        setLoading("save")
        const formData = {
            configureData: {
                storyCards: configureData,
                borderData: borderData,
                otherSettings: otherSettings,
            }
        };

        try {
            const response = await fetch(
                `${backendBaseUrl}/customize-design/configure?shop=${shopName}&path=stories`,
                {
                    method: 'PUT',
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(formData), // Convert formData to JSON
                }
            );
    
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(JSON.stringify(errorData)); // If not ok, throw error
            }

            const data = await response.json();
            if (response.status === 201) {
                showToast(data.message);
            }
        } catch (error) {
            console.error("Error saving customized data:", error);
            showToast(error, true);
        } finally {
            getCustomizeData(); // Fetch data again after saving
            setLoading("")
        }
    };

    const [activeIndex, setActiveIndex] = useState(null)

    const handleToggle = index => {
        setActiveIndex(activeIndex === index ? null : index)
    }

    const accordionData = [
        {
            title: "Story Card Settings",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <label htmlFor="heading_color">
                            <Text variant="headingSm" as="h6">
                                Highlight Ring Color
                            </Text>
                        </label>
                        <div className="heading_color_warp padding-6">
                            <input
                                className="heading_color_select margin-right-6"
                                type="color"
                                name="heading_color"
                                value={configureData.highlightColor}
                                onChange={e =>
                                    handleStoryCards(e.target.value, "highlightColor")
                                }
                            />
                            <Text>{configureData.highlightColor}</Text>
                        </div>
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Card Width (Desktop)"
                            min={50}
                            max={200}
                            value={configureData.cardWidthDesktop}
                            onChange={e =>
                                handleStoryCards(e, "cardWidthDesktop")
                            }
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Card Width (Mobile)"
                            min={50}
                            max={200}
                            value={configureData.cardWidthMobile}
                            onChange={e =>
                                handleStoryCards(e, "cardWidthMobile")
                            }
                            output
                        />
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Spacing Between Stories"
                            min={0}
                            max={50}
                            value={configureData.gapBetweenStories}
                            onChange={e =>
                                handleStoryCards(e, "gapBetweenStories")
                            }
                            output
                        />
                    </div>
                </>
            ),
            icon: <Icon source={LayoutColumns2Icon} tone="base" />,
        },
        {
            title: "Story Border Settings",
            content: (
                <>
                    <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        <Text variant="headingSm" as="h6">
                            Border Style
                        </Text>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={
                                    borderData.borderStyle === "solid"
                                }
                                onClick={() =>
                                    handleBorder(
                                        "solid",
                                        "borderStyle"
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
                                    Solid
                                </div>
                            </Button>
                            <Button
                                pressed={
                                    borderData.borderStyle === "dashed"
                                }
                                onClick={() =>
                                    handleBorder(
                                        "dashed",
                                        "borderStyle"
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
                                    Dash
                                </div>
                            </Button>
                        </ButtonGroup>
                    </div>
                    <div className="renge_main padding-top-bottom-12">
                        <RangeSlider
                            label="Border Thickness"
                            min={0}
                            max={30}
                            value={borderData.size}
                            onChange={e =>
                                handleBorder(e, "size")
                            }
                            output
                        />
                    </div>
                    {/* {borderData.borderStyle === "dashed" &&
                        <>
                            <div className="renge_main padding-top-bottom-12">
                                <RangeSlider
                                    label="Gap"
                                    min={0}
                                    max={50}
                                    value={borderData.gap}
                                    onChange={e =>
                                        handleBorder(e, "gap")
                                    }
                                    output
                                />
                            </div>
                            <div className="renge_main padding-top-bottom-12">
                                <RangeSlider
                                    label="Dash"
                                    min={0}
                                    max={50}
                                    value={borderData.dash}
                                    onChange={e =>
                                        handleBorder(e, "dash")
                                    }
                                    output
                                />
                            </div>
                        </>
                    } */}
                </>
            ),
            icon: <Icon source={LayoutLogoBlockIcon} tone="base" />,
        },
        {
            title: "Other Settings",
            content: (
                <>
                    <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox
                            label="Show Story Titles"
                            checked={otherSettings.showStoryTitle}
                            onChange={value =>
                                handleOtherSettings(value, "showStoryTitle")
                            }
                        />
                    </div>
                    {/* <div className="renge_main padding-top-bottom-12 flex-direction">
                        <Checkbox
                            label="Move watched stories to the end"
                            checked={otherSettings.moveWatchedStoriesToTheEnd}
                            onChange={value =>
                                handleOtherSettings(value, "moveWatchedStoriesToTheEnd")
                            }
                        />
                    </div> */}

                    {/* <div className="addReelPopup-button-wrapper renge_main padding-top-bottom-12 flex-direction">
                        <Text variant="headingSm" as="h6">
                            On which device would you like to display stories?
                        </Text>
                        <ButtonGroup fullWidth variant="segmented">
                            <Button
                                pressed={
                                    otherSettings.device === "mobile"
                                }
                                onClick={() =>
                                    handleOtherSettings(
                                        "mobile",
                                        "device"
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
                                    Mobile
                                </div>
                            </Button>
                            <Button
                                pressed={
                                    otherSettings.device === "desktop"
                                }
                                onClick={() =>
                                    handleOtherSettings(
                                        "desktop",
                                        "device"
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
                                    Desktop
                                </div>
                            </Button>
                            <Button
                                pressed={
                                    otherSettings.device === "both"
                                }
                                onClick={() =>
                                    handleOtherSettings(
                                        "both",
                                        "device"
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
                                    Both
                                </div>
                            </Button>
                        </ButtonGroup>
                    </div> */}

                    {/* <div className="renge_main padding-top-bottom-12 flex-direction"> */}
                    {/* <Checkbox
                            label="Remove Watermark"
                            checked={otherSettings.removeWatermark}
                            onChange={value =>
                                handleOtherSettings(value, "removeWatermark")
                            }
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
                                            <Text
                                                variant="headingMd"
                                                as="h6"
                                            >
                                                {item.title}
                                            </Text>
                                        </div>
                                        <div>
                                            {activeIndex === index ? (
                                                <img
                                                    src={Uparrow}
                                                    alt="Image"
                                                />
                                            ) : (
                                                <img
                                                    src={Downarrow}
                                                    alt="Image"
                                                />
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
                    {/* 
                        <div className="margin-right-16 margin-left-16 margin-bottom-16">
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
                    <div style={{ padding: "8px", display: device.desktop ? "block" : "flex", flexDirection: "column", alignItems: "center" }}>
                        <div style={{ marginBottom: "8px" }}>
                            <Banner
                                fullWidth
                                title="Preview uses sample content for layout demonstration. Your store's real data will appear after publishing."
                                tone="warning"
                            ></Banner>
                        </div>
                        <Card padding={0}>
                            <div style={{ padding: "1rem", width: device.desktop ? "100%" : "350px", }}>
                                {device.desktop && (
                                    <div>
                                        <div
                                            className={`padding-8 desktop-carousal-wrapper`}
                                            style={{ display: "flex", alignItems: "center" }}
                                        >
                                            <div style={{ fontSize: "24px", color: "#DCDCDC", fontWeight: "900" }}>
                                                <Text as="p" fontWeight="bold">LOGO</Text>
                                            </div>

                                            <SkeletonTabs count={3} />

                                            <div
                                                style={{
                                                    display: "flex",
                                                    gap: "0.4rem"
                                                }}
                                            >
                                                <SkeletonThumbnail size="extraSmall" />
                                                <SkeletonThumbnail size="extraSmall" />
                                                <SkeletonThumbnail size="extraSmall" />
                                            </div>
                                        </div>
                                        <div
                                            style={{
                                                borderRadius: '10px',
                                                padding: '16px',
                                                backgroundColor: "#E0F7FA",
                                                overflow: "hidden"
                                            }}
                                        >
                                            <div
                                                style={{
                                                    overflowX: "auto",
                                                    display: "flex",
                                                    justifyContent: configureData.cardWidthDesktop >= 144 ? "start" : "center",
                                                    gap: configureData.gapBetweenStories,
                                                    scrollbarWidth: "thin"
                                                }}
                                            >
                                                {["Found", "Secrets", "Heartache", "Years"].map((item, index) => (
                                                    <div
                                                        key={index}
                                                        style={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            flexDirection: "column",
                                                            gap: "5px",
                                                            overflow: "hidden",
                                                            minWidth: configureData.cardWidthDesktop
                                                        }}
                                                    >
                                                        <div
                                                            style={{
                                                                width: configureData.cardWidthDesktop,
                                                                height: configureData.cardWidthDesktop,
                                                                borderRadius: "50%",
                                                                display: "flex",
                                                                justifyContent: "center",
                                                                alignItems: "center",
                                                                overflow: "hidden",
                                                                border: `${borderData.size}px ${borderData.borderStyle} ${configureData.highlightColor}`,
                                                            }}
                                                        >
                                                            <img
                                                                src={images[index]}
                                                                style={{
                                                                    width: "100%",
                                                                    height: "100%",
                                                                    objectFit: "cover",
                                                                    borderRadius: "50%",
                                                                }}
                                                            />
                                                        </div>

                                                        <div style={{ display: otherSettings.showStoryTitle === true ? "block" : "none" }}>
                                                            <Text as="p">{item}</Text>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "center",
                                                    alignItems: "center",
                                                    marginTop: "10px",
                                                    display: otherSettings.removeWatermark === true ? "none" : "flex",
                                                    textAlign: "center",
                                                    gap: "6px",
                                                    opacity: "0.7"
                                                }}
                                            >
                                                {/* <span>Power by</span>
                                                    <img src={logoVideoVibe} alt="Video Vibe Logo" style={{ height: "20px" }} />
                                                    <span>VideoVibe Shoppable UGC Video</span> */}
                                            </div>
                                        </div>
                                        <div
                                            style={{
                                                marginTop: "5px",
                                                borderRadius: '10px',
                                                padding: '16px',
                                                display: "flex",
                                                justifyContent: "center",
                                                gap: "1rem",
                                                backgroundColor: "#F3F3F3"
                                            }}
                                        >

                                            {Array(4).fill(0).map((_, index) => (
                                                <div>
                                                    <div
                                                        key={index}
                                                        style={{
                                                            height: "140px",
                                                            width: "120px",
                                                            background: "#FFFFFF",
                                                        }}
                                                    ></div>
                                                    <div style={{ marginTop: "8px", background: "#FFFFFF", height: "10px", width: "100px", borderRadius: "5px" }}></div>
                                                    <div style={{ marginTop: "8px", background: "#FFFFFF", height: "10px", width: "50px", borderRadius: "5px" }}></div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {device.mobile && (
                                    <div>
                                        <div
                                            className={`padding-8 desktop-carousal-wrapper`}
                                            style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                                        >
                                            <div style={{ fontSize: "24px", color: "#DCDCDC", fontWeight: "900" }}>
                                                <Text as="p" fontWeight="bold">LOGO</Text>
                                            </div>

                                            <div
                                                style={{
                                                    display: "flex",
                                                    gap: "0.4rem"
                                                }}
                                            >
                                                <SkeletonThumbnail size="extraSmall" />
                                                <SkeletonThumbnail size="extraSmall" />
                                                <SkeletonThumbnail size="extraSmall" />
                                            </div>
                                        </div>
                                        <div
                                            style={{
                                                borderRadius: '10px',
                                                padding: '16px',
                                                backgroundColor: "#E0F7FA",
                                                overflow: "hidden"
                                            }}
                                        >
                                            <div
                                                style={{
                                                    overflowX: "auto",
                                                    display: "flex",
                                                    justifyContent: configureData.cardWidthMobile >= 144 ? "start" : "center",
                                                    gap: configureData.gapBetweenStories,
                                                    scrollbarWidth: "thin"
                                                }}
                                            >
                                                {["Found", "Secrets", "Heartache", "Years"].map((item, index) => (
                                                    <div
                                                        key={index}
                                                        style={{
                                                            display: "flex",
                                                            alignItems: "center",
                                                            flexDirection: "column",
                                                            gap: "5px",
                                                            overflow: "hidden",
                                                            minWidth: configureData.cardWidthMobile
                                                        }}
                                                    >
                                                        <div
                                                            style={{
                                                                width: configureData.cardWidthMobile,
                                                                height: configureData.cardWidthMobile,
                                                                borderRadius: "50%",
                                                                border: `${borderData.size}px ${borderData.borderStyle} ${configureData.highlightColor}`,
                                                                display: "flex",
                                                                justifyContent: "center",
                                                                alignItems: "center",
                                                                overflow: "hidden",
                                                            }}
                                                        >
                                                            <img
                                                                src={images[index]}
                                                                alt="Tiger"
                                                                style={{
                                                                    width: "100%",
                                                                    height: "100%",
                                                                    objectFit: "cover",
                                                                }}
                                                            />
                                                        </div>

                                                        <div style={{ display: otherSettings.showStoryTitle === true ? "block" : "none" }}>
                                                            <Text as="p">{item}</Text>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "center",
                                                    alignItems: "center",
                                                    marginTop: "10px",
                                                    display: otherSettings.removeWatermark === true ? "none" : "flex",
                                                    textAlign: "center",
                                                    gap: "6px",
                                                    opacity: "0.7"
                                                }}
                                            >
                                                {/* <span>Power by</span>
                                                    <img src={logoVideoVibe} alt="Video Vibe Logo" style={{ height: "20px" }} />
                                                    <span>VideoVibe Shoppable UGC Video</span> */}
                                            </div>
                                        </div>
                                        <div
                                            style={{
                                                marginTop: "5px",
                                                borderRadius: '10px',
                                                padding: '16px',
                                                display: "flex",
                                                justifyContent: "center",
                                                gap: "1rem",
                                                backgroundColor: "#F3F3F3"
                                            }}
                                        >

                                            {Array(2).fill(0).map((_, index) => (
                                                <div>
                                                    <div
                                                        key={index}
                                                        style={{
                                                            height: "140px",
                                                            width: "120px",
                                                            background: "#FFFFFF",
                                                        }}
                                                    ></div>
                                                    <div style={{ marginTop: "8px", background: "#FFFFFF", height: "10px", width: "100px", borderRadius: "5px" }}></div>
                                                    <div style={{ marginTop: "8px", background: "#FFFFFF", height: "10px", width: "50px", borderRadius: "5px" }}></div>
                                                </div>
                                            ))}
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
                                width: "100%"
                            }}
                        >
                            <ButtonGroup>
                                <Button onClick={() => navigate("/widgets")}>
                                    Cancel
                                </Button>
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

export default CustomizeStories
