// React Imports
import React, { useState, useCallback, useEffect, useRef } from "react"

// Shopify Imports
import {
    ArrowLeftIcon,
    LayoutColumns3Icon,
    TransferInternalIcon,
    NoteIcon,
    MobileIcon,
    ButtonPressIcon,
    DuplicateIcon,
    DeleteIcon,
    PersonIcon,
    XIcon,
} from "@shopify/polaris-icons"
import {
    Icon,
    Text,
    ButtonGroup,
    Button,
    Card,
    TextField,
    DropZone,
    RangeSlider,
    Banner,
    Thumbnail,
    RadioButton,
    Divider,
    Tooltip,
    Page,
    BlockStack,
    Grid,
    Box,
    Label,
    InlineStack,
    InlineError
} from "@shopify/polaris"
import Switch from "react-switch";

// Custom Component
import ThumbnailImg from "../../assets/Thumbnail.png"
import { handleErrorResponse, useToastHandler } from "../../services/ApiMesaageHandling"
import { useShop } from "../../services/ShopContext"
import useApi from "../../CustComponent/Api"

// Third Party Imports
import { useNavigate, useParams } from "react-router-dom"
import ReactPlayer from "react-player"
import { usePlan } from "../../services/PlanContext"

const EditReels = () => {
    useEffect(() => {
        // Initialize Tawk.to
        window.Tawk_API = window.Tawk_API || {};
        window.Tawk_LoadStart = new Date();

        const s1 = document.createElement("script");
        s1.async = true;
        s1.src = "https://embed.tawk.to/6830083f9804ee190879f2a0/1irtq0e69";
        s1.charset = "UTF-8";
        s1.setAttribute("crossorigin", "*");
        document.body.appendChild(s1);

        return () => {
            s1.remove();
        };
    }, []);

    // Hooks
    const navigate = useNavigate()
    const { pagename, id } = useParams()
    const shopName = useShop()
    const backendBaseUrl = process.env.REACT_APP_API_URL
    const showToast = useToastHandler()
    const { Apicall } = useApi()
    const { selectedPlans } = usePlan()

    // State
    const [loading, setLoading] = useState(false)
    const [reel, setReel] = useState({ reelTitle: "", reelStatus: "Active" })
    const [activeButtonIndex, setActiveButtonIndex] = useState(0)
    const [copied, setCopied] = useState(false)
    const [thumbnail, setThumbnail] = useState("")
    const [file, setFile] = useState("")
    const [isRemoveThumbnail, setIsRemoveThumbnail] = useState(false)
    const [isPlaying, setIsPlaying] = useState(false)
    const [duration, setDuration] = useState(0)
    const [startTime, setStartTime] = useState(0)
    const [endTime, setEndTime] = useState(startTime + 4)
    const videoRef = useRef(null)
    const [showMainPlayer, setShowMainPlayer] = useState(true)
    const [isTrimmedPlaying, setIsTrimmedPlaying] = useState(false)
    const [selectedProducts, setSelectedProducts] = useState([])
    const [interaction, setInteraction] = useState("noAction")
    const [creatorThumbnail, setCreatorThumbnail] = useState("")
    const [creatorFile, setCreatorFile] = useState("")
    const [isRemoveCreatorThumbnail, setIsRemoveCreatorThumbnail] = useState(false)
    const [errors, setErrors] = useState({
        creatorName: "",
        creatorProfileLink: "",
        creatorThumbnail: "",
    });

    // Map page names to indices for consistency
    const pageMap = {
        shortVideo: 0,
        fullVideo: 1,
        thumbnail: 2,
        interaction: 3,
        creator_details: 4
    }

    useEffect(() => {
        if (pagename && pageMap[pagename] !== undefined) {
            setActiveButtonIndex(pageMap[pagename])
        } else {
            navigate("/reels_library/editReels/shortVideo")
        }
    }, [pagename, navigate])

    const handleRangeSliderChange = value => {
        setStartTime(value)
        setEndTime(Math.min(duration, value + 4))
    }

    const handlePlayTrimmedVideo = () => {
        setIsTrimmedPlaying(false)
        if (videoRef.current) {
            videoRef.current.seekTo(startTime, "seconds")
        }
        setShowMainPlayer(false)
        setIsTrimmedPlaying(true)
    }

    const handleTrimmedProgress = state => {
        if (state.playedSeconds >= endTime - 0.1) {
            setIsTrimmedPlaying(false)
            setShowMainPlayer(true)
        }
    }

    const handleTrimmedVideoReady = () => {
        if (videoRef.current) {
            videoRef.current.seekTo(startTime, "seconds")
        }
    }

    const handleProgress = state => {
        if (state.playedSeconds > endTime - 0.1) {
            setIsPlaying(false)
        }
    }

    const handleVideoReady = () => {
        if (videoRef.current) {
            videoRef.current.seekTo(startTime, "seconds")
            setIsPlaying(false)
        }
    }

    useEffect(() => {
        if (videoRef.current) {
            videoRef.current.seekTo(startTime, "seconds")
        }
    }, [startTime])

    const handleFormChange = (value, field) => {
        setReel({ ...reel, [field]: value });
        if (errors[field]) {
            setErrors({ ...errors, [field]: "" });
        }
    }

    // Validation function for creator fields
    const validateCreatorFields = () => {
        let isValid = true;
        const newErrors = { creatorName: "", creatorProfileLink: "", creatorThumbnail: "" };

        if (reel?.creatorStatus === true || reel?.creatorStatus === "true") {
        // Validate Creator's name
        if (!reel?.creatorName || reel.creatorName.trim() === "") {
            newErrors.creatorName = "Creator's name is required";
            isValid = false;
        } else if (reel.creatorName.length > 30) {
            newErrors.creatorName = "Creator's name must not exceed 30 characters";
            isValid = false;
        }

        // Validate Creator's profile link
        if (!reel?.creatorProfileLink || reel.creatorProfileLink.trim() === "") {
            newErrors.creatorProfileLink = "Creator's profile link is required";
            isValid = false;
        } else {
            const urlPattern = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-./?%&=]*)?$/i;
            if (!urlPattern.test(reel.creatorProfileLink)) {
                newErrors.creatorProfileLink = "Please enter a valid URL";
                isValid = false;
            }
        }

        // Validate Creator's profile image
        if (!creatorFile && !creatorThumbnail) {
            newErrors.creatorThumbnail = "Creator's profile image is required";
            isValid = false;
        }
        }

        setErrors(newErrors);
        return isValid;
    };

    const getReel = async () => {
        try {
            const { data, status } = await Apicall(`reels-library/reel/${id}`, "GET")

            if (status) {
                setReel(data.data)
                if (data.data.productDetails.length > 0) {
                    setSelectedProducts(data.data.productDetails)
                }
                if (data.data.thumbnailUrl) {
                    setThumbnail(data.data.thumbnailUrl)
                }
                if (data.data.creatorThumbnailUrl) {
                    setCreatorThumbnail(data.data.creatorThumbnailUrl)
                }                
                setStartTime(data.data.startTime)
                setEndTime(data.data.endTime)
                setInteraction(data.data?.interaction)
            }
        } catch (error) {
            handleErrorResponse(error)
        }
    }

    useEffect(() => {
        getReel()
    }, [id])

    const handleEditedReel = async () => {
        if (!validateCreatorFields()) {
            return;
        }
        const ids = selectedProducts.map(p => p.id)

        const formData = new FormData()
        formData.append("reelTitle", reel.reelTitle)
        formData.append("reelStatus", reel.reelStatus)
        formData.append("interaction", interaction)
        formData.append("startTime", startTime)
        formData.append("endTime", endTime)
        formData.append("creatorStatus", reel?.creatorStatus)
        formData.append("creatorName", reel?.creatorName || "")
        formData.append("creatorProfileLink", reel?.creatorProfileLink || "")
        if (creatorFile) {
            formData.append("creator_thumbnail", creatorFile)
        }

        // Append product IDs as JSON string
        formData.append("productIds", JSON.stringify(ids))

        // Append thumbnail file only if it's selected
        if (file) {
            formData.append("thumbnail", file)
        }
        formData.append("removeThumbnail", isRemoveThumbnail)
        formData.append("removeCreatorThumbnail", isRemoveCreatorThumbnail)

        setLoading(true)
        try {
            const response = await fetch(
                `${backendBaseUrl}/reels-library/edit-reel/${id}?shop=${shopName}`,
                {
                    method: "PUT",
                    body: formData,
                    headers: {
                        // ❌ Don't set 'Content-Type', browser will set it automatically
                        // "Content-Type": "multipart/form-data", (REMOVE THIS)
                    },
                }
            )

            if (!response.ok) {
                const error = await response.json()
                throw error
            }

            const data = await response.json() // ✅ Parse JSON response

            if (data) {
                setReel(data.data)
                navigate("/reels_library")
                setReel({ reelTitle: "" })
            }
        } catch (error) {
            console.log(error.message);
            showToast(error.message, true)
        } finally {
            setLoading(false)
        }
    }

    const handleButtonClick = useCallback(
        (index, pageName) => {
            if (activeButtonIndex === index) return
            setActiveButtonIndex(index)
            navigate(`/reels_library/editReels/${pageName}/${id}`)
        },
        [activeButtonIndex]
    )

    const handleCopy = () => {
        navigator.clipboard
            .writeText(reel.reelUploadLink)
            .then(() => {
                setCopied(true)
                setTimeout(() => setCopied(false), 2000)
            })
            .catch(error => {
                console.error("Error copying to clipboard:", error)
            })
    }

    const handleInteraction = (value) => {
        setInteraction(value)
    }

    const handleDropZoneDrop = useCallback((_dropFiles, acceptedFiles, _rejectedFiles) => {
        if (acceptedFiles.length > 0) {
            const file = acceptedFiles[0]
            setFile(file)

            const imageUrl = URL.createObjectURL(file)
            setThumbnail(imageUrl)
        }
    }, [])

    const removeThumbnail = () => {
        setFile()
        setThumbnail()
        setIsRemoveThumbnail(true)
    }

    const validImageTypes = ["image/gif", "image/jpeg", "image/png"]

    const fileUpload = !file && (
        <DropZone.FileUpload
            actionTitle="Upload"
            actionHint="Change your Thumbnail here to upload."
        />
    )

    const uploadedFile = file && (
        <div
            className="padding-8 d-flex"
            style={{
                columnGap: "10px",
                justifyContent: "center",
                alignItems: "center",
            }}
        >
            <div style={{ width: "100px" }}>
                <Thumbnail
                    size="small"
                    alt={file.name}
                    source={
                        validImageTypes.includes(file.type)
                            ? window.URL.createObjectURL(file)
                            : NoteIcon
                    }
                />
            </div>
            <div>
                {file.name}{" "}
                <Text variant="bodySm" as="p">
                    {file.size < 1024
                        ? `${file.size} bytes`
                        : file.size < 1024 ** 2
                            ? `${(file.size / 1024).toFixed(2)} KB`
                            : `${(file.size / 1024 ** 2).toFixed(2)} MB`}
                </Text>
            </div>
        </div>
    )

    const handleCreatorDropZone = useCallback((_dropFiles, acceptedFiles, _rejectedFiles) => {
        if (acceptedFiles.length > 0) {
            const file = acceptedFiles[0]
            setCreatorFile(file)

            const imageUrl = URL.createObjectURL(file)
            setCreatorThumbnail(imageUrl)
            setErrors({ ...errors, creatorThumbnail: "" });
        }
    }, [])

    const removeCreatorThumbnail = () => {
        setCreatorFile("")
        setCreatorThumbnail("")
        setIsRemoveCreatorThumbnail(true)
    }

    const creatorFileUpload = !creatorFile && (
        <DropZone.FileUpload
            actionTitle="Upload"
            actionHint="Files size must not exceed 2 MB."
        />
    )

    return (
        <Page
            title="Edit Reels"
            backAction={{ onAction: () => navigate("/reels_library") }}
        >
            <BlockStack gap={200}>
                {selectedPlans.planType === "Free Plan" && (
                    <Banner
                        title="Warning"
                        tone="warning"
                        action={{ content: 'Upgrade plan', onAction: () => navigate("/pricing"), variant: 'primary' }}
                    >
                        <p>In Free Plan you can only tag product with reels</p>
                    </Banner>
                )}
                <Card padding={0}>
                    <div className="reels_section">
                        <Grid>
                            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 2, lg: 4, xl: 4 }}>
                                <div
                                    style={{
                                        height: "100%",
                                        borderRight: "1px solid #F3F3F3",
                                    }}
                                >
                                    <div
                                        style={{
                                            width: "100%",
                                            padding: "16px",
                                            borderBottom: "1px solid #EBEBEB",
                                        }}
                                    >
                                        <TextField
                                            label="Title"
                                            value={reel.reelTitle}
                                            onChange={value => handleFormChange(value, "reelTitle")}
                                            autoComplete="off"
                                            maxLength={80}
                                            showCharacterCount
                                        />
                                    </div>

                                    <div
                                        className="addReelPopup-button-wrapper"
                                        style={{
                                            padding: "10px",
                                            borderBottom: "1px solid #EBEBEB",
                                            display: "flex",
                                            flexDirection: "column",
                                            gap: "0.5rem",
                                        }}
                                    >
                                        <Text>Status</Text>
                                        <ButtonGroup variant="segmented" fullWidth>
                                            <Button
                                                pressed={reel.reelStatus === "Active"}
                                                onClick={() => handleFormChange("Active", "reelStatus")}
                                            >
                                                Active
                                            </Button>
                                            <Button
                                                pressed={reel.reelStatus === "Draft"}
                                                onClick={() => handleFormChange("Draft", "reelStatus")}
                                            >
                                                Draft
                                            </Button>
                                        </ButtonGroup>
                                    </div>

                                    <div
                                        style={{
                                            width: "100%",
                                            padding: "16px",
                                            borderBottom: "1px solid #EBEBEB",
                                        }}
                                    >
                                        <TextField
                                            label="Shareable Link"
                                            value={reel.reelUploadLink}
                                            autoComplete="off"
                                            disabled="disabled"
                                        />
                                        <div
                                            className="margin-top-16 close-btn d-flex"
                                            style={{ columnGap: "10px" }}
                                            onClick={handleCopy}
                                        >
                                            <Icon source={DuplicateIcon} />
                                            <div style={{ width: "100%" }}>
                                                Click to copy the link for Preview
                                            </div>
                                        </div>
                                        {copied && (
                                            <div
                                                style={{ marginTop: "10px", color: "#008000" }}
                                                className="copied-message"
                                            >
                                                Link copied to clipboard!
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </Grid.Cell>

                            <Grid.Cell columnSpan={{ xs: 6, sm: 6, md: 4, lg: 8, xl: 8 }}>
                                <div
                                    style={{ width: "100%", padding: "16px" }}
                                    className="addReelPopup-button-wrapper status-btn-warpper"
                                >
                                    <ButtonGroup variant="segmented">
                                        <Button
                                            pressed={activeButtonIndex === 0}
                                            onClick={() => handleButtonClick(0, "shortVideo")}
                                            icon={TransferInternalIcon}
                                        >
                                            <span className="btn-text">Short Video</span>
                                        </Button>
                                        <Button
                                            pressed={activeButtonIndex === 1}
                                            onClick={() => handleButtonClick(1, "fullVideo")}
                                            icon={MobileIcon}
                                        >
                                            <span className="btn-text">Full Video</span>
                                        </Button>
                                        <Button
                                            pressed={activeButtonIndex === 2}
                                            onClick={() => handleButtonClick(2, "thumbnail")}
                                            icon={LayoutColumns3Icon}
                                        >
                                            <span className="btn-text">Thumbnail</span>
                                        </Button>
                                        <Button
                                            pressed={activeButtonIndex === 3}
                                            onClick={() => handleButtonClick(3, "interaction")}
                                            icon={ButtonPressIcon}
                                        >
                                            <span className="btn-text">Interaction</span>
                                        </Button>
                                        <Button
                                            pressed={activeButtonIndex === 4}
                                            onClick={() => handleButtonClick(4, "creator_details")}
                                            icon={PersonIcon}
                                        >
                                            <span className="btn-text">Creator</span>
                                        </Button>
                                    </ButtonGroup>
                                </div>

                                {activeButtonIndex === 0 && (
                                    <>
                                        <div
                                            style={{ width: "200px", height: "auto", margin: "0 auto 10px" }}
                                            className="video-thumb"
                                        >
                                            {reel?.reelUploadLink ? 
                                                showMainPlayer ? (
                                                    <div className="video-thumb">
                                                        <div
                                                            style={{
                                                                width: "200px",
                                                                height: "auto",
                                                                margin: "0 auto",
                                                            }}
                                                        >
                                                            <ReactPlayer
                                                                ref={videoRef}
                                                                url={reel.reelUploadLink}
                                                                width="100%"
                                                                height="auto"
                                                                playing={isPlaying}
                                                                onReady={handleVideoReady}
                                                                onDuration={setDuration}
                                                                onProgress={handleProgress}
                                                            />
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="video-thumb">
                                                        <div
                                                            style={{
                                                                width: "200px",
                                                                height: "auto",
                                                                margin: "0 auto",
                                                            }}
                                                        >
                                                            <ReactPlayer
                                                                url={reel.reelUploadLink}
                                                                width="100%"
                                                                height="auto"
                                                                playing={isTrimmedPlaying}
                                                                onReady={handleTrimmedVideoReady}
                                                                onProgress={handleTrimmedProgress}
                                                                controls={false}
                                                            />
                                                        </div>
                                                    </div>
                                                )
                                                :
                                                <div style={{height: "200px", width: "300px", backgroundColor: "grey"}}></div>
                                            }
                                        </div>
                                        <div
                                            style={{ padding: "16px", borderTop: "1px solid #e3e3e3" }}
                                            className="trim-video-action"
                                        >
                                            <div
                                                style={{
                                                    display: "flex",
                                                    justifyContent: "space-between",
                                                    alignItems: "center",
                                                }}
                                            >
                                                <div style={{ textAlign: "center" }}>
                                                    <Text variant="headingMd" as="h6">
                                                        Start Time: {startTime.toFixed(1)}s | End Time:{" "}
                                                        {endTime.toFixed(1)}s
                                                    </Text>
                                                </div>
                                                <div className="trim-btn">
                                                    <div
                                                        onClick={handlePlayTrimmedVideo}
                                                        style={{ color: "#005BD3", cursor: "pointer" }}
                                                    >
                                                        Play Trimmed Segment
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="padding-top-bottom-32 trim-action-box">
                                                <RangeSlider
                                                    value={startTime}
                                                    max={duration - 4}
                                                    step={0.1}
                                                    onChange={handleRangeSliderChange}
                                                    output
                                                />
                                            </div>
                                            <div>
                                                <Banner>
                                                    <p>
                                                        This trimmed video will be used as short video on
                                                        which ever page app is integrated
                                                    </p>
                                                </Banner>
                                            </div>
                                        </div>
                                    </>
                                )}

                                {activeButtonIndex === 1 && (
                                    <div className="full-video-warp" id="full_video">
                                        <div
                                            style={{ width: "200px", height: "auto", margin: "0 auto" }}
                                            className="video-thumb padding-left-right-16"
                                        >
                                            <video
                                                style={{
                                                    width: "100%",
                                                    height: "100%",
                                                    objectFit: "cover",
                                                    borderRadius: "6px",
                                                }}
                                                controls
                                            >
                                                <source src={reel.reelUploadLink} type="video/mp4" />
                                            </video>
                                        </div>
                                    </div>
                                )}

                                {activeButtonIndex === 2 && (
                                    <div className="thumbnail-warp padding-16" id="video_thumb">
                                        <div className="thumbnail-warp-inner">
                                            <img alt="" width="100%" height="100%" src={thumbnail || ThumbnailImg} />
                                            {thumbnail ? <div className="remove-icon" onClick={removeThumbnail}>
                                                    <Icon source={DeleteIcon} tone="critical" />
                                                </div> : ""
                                            }
                                        </div>
                                        <Banner>
                                            <ul style={{ margin: 0, paddingLeft: '16px' }}>
                                                <li>Files size must not exceed 2 MB.</li>
                                                <li>For the best viewing experience, please use a 9:16 aspect ratio.</li>
                                            </ul>
                                        </Banner>
                                        <div className="thumb-action">
                                            <DropZone
                                                accept="image/*"
                                                type="image"
                                                allowMultiple={false}
                                                onDrop={handleDropZoneDrop}
                                            >
                                                {uploadedFile}
                                                {fileUpload}
                                            </DropZone>
                                        </div>
                                    </div>
                                )}

                                {activeButtonIndex === 3 && (
                                    <div className="tag-product-warp" id="tag_product">
                                        <div id="table-container">
                                            <div style={{ margin: "5px 20px 20px 20px" }}>
                                                <Card padding={0}>
                                                    <div style={{ marginTop: "5px", padding: "10px" }}>
                                                        <RadioButton
                                                            label="Tag Product"
                                                            checked={
                                                                interaction === "tagProduct"
                                                            }
                                                            onChange={() => {
                                                                navigate(`/reels_library/tag_product/${id}`)
                                                                handleInteraction(
                                                                    "tagProduct",
                                                                    "interaction"
                                                                )
                                                            }}
                                                        />
                                                        {interaction === "tagProduct" && (
                                                            <>
                                                                {selectedProducts.length > 0 && (
                                                                    <>
                                                                        <Divider borderWidth="025" />
                                                                        <div style={{ marginTop: "10px" }}>
                                                                            <div
                                                                                style={{
                                                                                    display: "flex",
                                                                                    gap: "1rem",
                                                                                    alignItems: "center",
                                                                                }}
                                                                            >
                                                                                <p
                                                                                    style={{
                                                                                        fontSize: "1rem",
                                                                                        fontWeight: "500",
                                                                                    }}
                                                                                >
                                                                                    Tagged Products
                                                                                </p>
                                                                                <Button
                                                                                    onClick={() =>
                                                                                        navigate(
                                                                                            `/reels_library/tag_product/${id}`
                                                                                        )
                                                                                    }
                                                                                >
                                                                                    Edit Product
                                                                                </Button>
                                                                            </div>
                                                                            <div
                                                                                style={{
                                                                                    display: "flex",
                                                                                    flexDirection: "column",
                                                                                    gap: "0.5rem",
                                                                                    marginTop: "10px",
                                                                                    maxHeight: "125px",
                                                                                    overflow: "auto",
                                                                                    scrollbarWidth: "thin",
                                                                                }}
                                                                            >
                                                                                {selectedProducts.map(
                                                                                    ({ id,
                                                                                        title,
                                                                                        imageUrl,
                                                                                    }) => (
                                                                                        <div
                                                                                            style={{
                                                                                                display:
                                                                                                    "flex",
                                                                                                gap: "0.5rem",
                                                                                            }}
                                                                                        >
                                                                                            <div
                                                                                                style={{
                                                                                                    width: "25px",
                                                                                                    height: "25px",
                                                                                                }}
                                                                                            >
                                                                                                <Thumbnail
                                                                                                    source={
                                                                                                        imageUrl
                                                                                                    }
                                                                                                    alt={
                                                                                                        title
                                                                                                    }
                                                                                                />
                                                                                            </div>
                                                                                            <p>
                                                                                                {title}{" "}
                                                                                                <span
                                                                                                    style={{
                                                                                                        textDecoration:
                                                                                                            "underline",
                                                                                                        color: "blue",
                                                                                                        cursor: "pointer",
                                                                                                    }}
                                                                                                    onClick={() => window.open(`https://admin.shopify.com/store/${shopName.replace(".myshopify.com", "")}/products/${id}`)}
                                                                                                >
                                                                                                    Preview
                                                                                                </span>
                                                                                            </p>
                                                                                        </div>
                                                                                    )
                                                                                )}
                                                                            </div>
                                                                        </div>
                                                                    </>
                                                                )}
                                                            </>
                                                        )}
                                                    </div>
                                                </Card>
                                                <Card padding={0}>
                                                    <div style={{ marginTop: "5px", padding: "10px" }}>
                                                        {selectedPlans.planType === "Free Plan" ?
                                                            <Tooltip content="Upgrade plan to use this feature.">
                                                                <RadioButton
                                                                    label="Button / Link"
                                                                    disabled={selectedPlans.planType === "Free Plan"}
                                                                    checked={interaction === "buttonLink"}
                                                                    onChange={() => {
                                                                        navigate(`/reels_library/button_link/${id}`)
                                                                        handleInteraction(
                                                                            "buttonLink",
                                                                            "interaction"
                                                                        )
                                                                    }}
                                                                />
                                                            </Tooltip> :
                                                            <RadioButton
                                                                label="Button / Link"
                                                                disabled={selectedPlans.planType === "Free Plan"}
                                                                checked={interaction === "buttonLink"}
                                                                onChange={() => {
                                                                    navigate(`/reels_library/button_link/${id}`)
                                                                    handleInteraction(
                                                                        "buttonLink",
                                                                        "interaction"
                                                                    )
                                                                }}
                                                            />
                                                        }
                                                        {interaction === "buttonLink" && (
                                                            <>
                                                                <Divider borderWidth="025" />
                                                                <div style={{ marginTop: "10px" }}>
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            gap: "1rem",
                                                                            alignItems: "center",
                                                                        }}
                                                                    >
                                                                        <p
                                                                            style={{
                                                                                fontSize: "1rem",
                                                                                fontWeight: "500",
                                                                            }}
                                                                        >
                                                                            Custom Cta Button
                                                                        </p>
                                                                        <Button
                                                                            onClick={() =>
                                                                                navigate(
                                                                                    `/reels_library/button_link/${id}`
                                                                                )
                                                                            }
                                                                        >
                                                                            Edit Button
                                                                        </Button>
                                                                    </div>
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            flexDirection: "column",
                                                                            gap: "0.5rem",
                                                                            marginTop: "10px",
                                                                        }}
                                                                    >
                                                                        <TextField
                                                                            value={
                                                                                reel.buttonLinkDetails
                                                                                    .buttonText
                                                                            }
                                                                            placeholder="Button Text"
                                                                            label="Button Text"
                                                                            type="text"
                                                                            disabled
                                                                        />
                                                                        <TextField
                                                                            value={
                                                                                reel.buttonLinkDetails
                                                                                    .buttonLink
                                                                            }
                                                                            placeholder="Button Link"
                                                                            label="Button Link"
                                                                            type="text"
                                                                            disabled
                                                                        />
                                                                    </div>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </Card>
                                                <Card padding={0}>
                                                    <div style={{ marginTop: "5px", padding: "10px" }}>
                                                        {selectedPlans.planType === "Free Plan" ?
                                                            <Tooltip content="Upgrade plan to use this feature.">
                                                                <RadioButton
                                                                    label="Quiz"
                                                                    disabled={selectedPlans.planType === "Free Plan"}
                                                                    checked={interaction === "quiz"}
                                                                    onChange={() => {
                                                                        navigate(`/reels_library/quiz/${id}`)
                                                                        handleInteraction("quiz", "interaction")
                                                                    }}
                                                                />
                                                            </Tooltip> :
                                                            <RadioButton
                                                                label="Quiz"
                                                                disabled={selectedPlans.planType === "Free Plan"}
                                                                checked={interaction === "quiz"}
                                                                onChange={() => {
                                                                    navigate(`/reels_library/quiz/${id}`)
                                                                    handleInteraction("quiz", "interaction")
                                                                }}
                                                            />
                                                        }
                                                        {interaction === "quiz" && (
                                                            <>
                                                                <Divider borderWidth="025" />
                                                                <div style={{ marginTop: "10px" }}>
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            gap: "1rem",
                                                                            alignItems: "center",
                                                                        }}
                                                                    >
                                                                        <p
                                                                            style={{
                                                                                fontSize: "1rem",
                                                                                fontWeight: "500",
                                                                            }}
                                                                        >
                                                                            Quiz
                                                                        </p>
                                                                        <Button
                                                                            onClick={() =>
                                                                                navigate(`/reels_library/quiz/${id}`)
                                                                            }
                                                                        >
                                                                            Modify Quiz
                                                                        </Button>
                                                                    </div>
                                                                    <div
                                                                        style={{
                                                                            display: "flex",
                                                                            flexDirection: "column",
                                                                            gap: "0.5rem",
                                                                            marginTop: "10px",
                                                                        }}
                                                                    >
                                                                        <TextField
                                                                            value={reel.quizDetails.title}
                                                                            placeholder="Enter Question"
                                                                            label="Question"
                                                                            type="text"
                                                                            autoComplete="off"
                                                                            disabled
                                                                        />
                                                                        <p>Answer</p>
                                                                        {reel.quizDetails.answers.map(
                                                                            (item, index) => (
                                                                                <div
                                                                                    key={item._id}
                                                                                    style={{
                                                                                        display: "flex",
                                                                                        gap: "0.5rem",
                                                                                    }}
                                                                                >
                                                                                    {![
                                                                                        "N1",
                                                                                        "N2",
                                                                                        "N3",
                                                                                        "N4",
                                                                                    ].includes(item.id) && (
                                                                                            <div
                                                                                                style={{
                                                                                                    display:
                                                                                                        "flex",
                                                                                                    justifyContent:
                                                                                                        "center",
                                                                                                    alignItems:
                                                                                                        "center",
                                                                                                    backgroundColor:
                                                                                                        index ===
                                                                                                            0
                                                                                                            ? "rgba(202, 230, 255, 1)"
                                                                                                            : index ===
                                                                                                                1
                                                                                                                ? "rgba(242, 228, 161, 1)"
                                                                                                                : index ===
                                                                                                                    2
                                                                                                                    ? "rgba(223, 217, 255, 1)"
                                                                                                                    : index ===
                                                                                                                        3
                                                                                                                        ? "rgba(255, 228, 198, 1)"
                                                                                                                        : "#95A5A6",
                                                                                                    color: "white",
                                                                                                    fontWeight:
                                                                                                        "500",
                                                                                                    width: "32px",
                                                                                                    height: "32px",
                                                                                                    borderRadius:
                                                                                                        "8px",
                                                                                                }}
                                                                                            >
                                                                                                {item.id}
                                                                                            </div>
                                                                                        )}
                                                                                    <div
                                                                                        div
                                                                                        style={{
                                                                                            width: "100%",
                                                                                        }}
                                                                                    >
                                                                                        <TextField
                                                                                            placeholder={`Answer ${item.id}`}
                                                                                            value={
                                                                                                item.value
                                                                                            }
                                                                                            disabled
                                                                                            type="text"
                                                                                            autoComplete="off"
                                                                                        />
                                                                                    </div>
                                                                                </div>
                                                                            )
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </>
                                                        )}
                                                    </div>
                                                </Card>
                                                <Card padding={0}>
                                                    <div style={{ marginTop: "5px", padding: "10px" }}>
                                                        <RadioButton
                                                            label="No Action"
                                                            checked={interaction === "noAction"}
                                                            onChange={() =>
                                                                handleInteraction("noAction", "interaction")
                                                            }
                                                        />
                                                    </div>
                                                </Card>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {activeButtonIndex === 4 && (
                                    <Box padding={500}>
                                        <BlockStack gap={500}>
                                            <InlineStack align="end" gap={200}>
                                                <Label>Status</Label>
                                                <Switch
                                                    checked={reel?.creatorStatus === true || reel?.creatorStatus === "true"}
                                                    onChange={value => handleFormChange(value, "creatorStatus")}
                                                    uncheckedIcon={false}
                                                    checkedIcon={false}
                                                    height={22}
                                                    width={45}
                                                />
                                            </InlineStack>
                                            <TextField
                                                label="Creator's name"
                                                placeholder="John deo"
                                                value={reel?.creatorName}
                                                onChange={value => handleFormChange(value, "creatorName")}
                                                autoComplete="off"
                                                maxLength={30}
                                                error={errors?.creatorName}
                                            />
                                            <TextField
                                                label="Creator's profile link"
                                                placeholder="URL"
                                                value={reel?.creatorProfileLink}
                                                onChange={value => handleFormChange(value, "creatorProfileLink")}
                                                autoComplete="off"
                                                error={errors?.creatorProfileLink}
                                            />
                                            <BlockStack gap={300}>
                                                <Label>Creator's profile image</Label>
                                                <BlockStack>
                                                    <div style={{width: "150px", height: "150px"}}>
                                                        {(creatorFile || creatorThumbnail) ?
                                                            <div style={{position: "relative"}}>
                                                                <div 
                                                                    style={{position: "absolute", top: "-10px", right: "-10px", backgroundColor: "black", padding: "2px", borderRadius: "50%", cursor: "pointer"}} 
                                                                    onClick={removeCreatorThumbnail}
                                                                >
                                                                    <Icon source={XIcon} tone="critical" />
                                                                </div>
                                                                <img
                                                                    src={creatorThumbnail}
                                                                    style={{width: "150px", height: "100px", objectFit: "fill", borderRadius: "10px"}}
                                                                />
                                                            </div>
                                                            :
                                                            <DropZone
                                                                accept="image/*"
                                                                type="image"
                                                                allowMultiple={false}
                                                                onDrop={handleCreatorDropZone}
                                                            >
                                                                {creatorFileUpload}
                                                            </DropZone>
                                                        }
                                                    </div>
                                                    {errors?.creatorThumbnail &&
                                                        <InlineError message={errors?.creatorThumbnail} fieldID="myFieldID" />
                                                    }
                                                </BlockStack>
                                            </BlockStack>
                                        </BlockStack>
                                    </Box>
                                )}
                            </Grid.Cell>
                        </Grid>
                        <div
                            style={{
                                display: "flex",
                                columnGap: "8px",
                                justifyContent: "end",
                                padding: "10px",
                                backgroundColor: "#F3F3F3",
                                borderTop: "1px solid #e3e3e3",
                            }}
                        >
                            <Button size="large" onClick={() => navigate("/reels_library")}>
                                Cancel
                            </Button>
                            <Button variant="primary" onClick={handleEditedReel} loading={loading}>
                                Save
                            </Button>
                        </div>
                    </div>
                </Card>
            </BlockStack>
        </Page>
    )
}

export default EditReels
