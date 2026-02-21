// React Imports
import React, { useEffect, useState, useCallback } from "react"

// Shopify Imports
import {
    XIcon,
    LogoInstagramIcon,
    DesktopIcon,
    NoteIcon,
    SearchIcon,
    LogoTiktokIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
} from "@shopify/polaris-icons"
import {
    Icon,
    Text,
    ButtonGroup,
    Button,
    Card,
    TextField,
    DropZone,
    Scrollable,
    ResourceItem,
    LegacyCard,
    InlineError,
    ResourceList,
    Combobox,
    Checkbox,
    Divider,
    Spinner,
} from "@shopify/polaris"
import { debounce } from "lodash";

// Custom Component
import { useToastHandler } from "../../services/ApiMesaageHandling"
import ShopifyIcon from "../../assets/accordionSvg/shopifyIcon.svg"
import { useShop } from "../../services/ShopContext"

const UploadReelPopup = ({ isAddReelPopupOpen, setIsAddReelPopupOpen, getReels }) => {
    const [isSpinning, setIsSpinning] = useState(false)
    const backendBaseUrl = process.env.REACT_APP_API_URL
    const shopName = useShop()
    const showToast = useToastHandler();
    const [textFieldValue, setTextFieldValue] = useState({
        importFrom: "instagram",
        reelLink: "",
    })
    const [textFieldTiktok, setTextFieldTiktok] = useState({
        importFrom: "tiktok",
        reelLink: "",
    })

    const [uploadProgress, setUploadProgress] = useState(0)

    const [activeButtonIndex, setActiveButtonIndex] = useState(0)
    const [shopifyData, setShopifyData] = useState([])
    const [files, setFiles] = useState([])
    const [searchValue, setSearchValue] = useState("")
    const [filteredItems, setFilteredItems] = useState([])
    const [selectedIds, setSelectedIds] = useState([])
    const [deviceError, setDeviceError] = useState(false)
    const [instaError, setInstaError] = useState(false)
    const [shopifyError, setShopifyError] = useState("")
    const [tiktokError, setTiktokError] = useState(false)
    const [tiktok, setTiktok] = useState({ tiktokType: "url" })

    const [loading, setLoading] = useState(false);
    const [cursorStack, setCursorStack] = useState([]);
    const [currentCursor, setCurrentCursor] = useState(null);
    const [hasNextPage, setHasNextPage] = useState(false);

    const shopifyDataLoad = async (cursor = null, isNext = true) => {
        try {
            setLoading(true); // Start loading
            const queryCursor = !cursor || cursor === "null" ? "" : cursor;
            const response = await fetch(
                `${backendBaseUrl}/reels-library/content-files?shop=${shopName}&title=${searchValue}&cursor=${queryCursor}`,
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
            setShopifyData(data?.data);

            setHasNextPage(data.pageInfo?.hasNextPage || false);
      
            // Cursor handling
            if (isNext) {
                if(cursor) setCursorStack((prev) => [...prev, cursor]);
            } else {
                // Move back by popping one (not two!)
                setCursorStack((prev) => prev.slice(0, -1));
            }

            setCurrentCursor(data.pageInfo?.endCursor || null);
        } catch (error) {
            showToast(error, true);
        } finally {
            setLoading(false);
        }
    };

    const resetPagination = () => {
        setCursorStack([]);
        setCurrentCursor(null);
    };

    const debouncedSearch = useCallback(debounce(() => {
        resetPagination ();
        shopifyDataLoad("", true);
    }, 1000), [searchValue]);

    useEffect(() => {
        setCurrentCursor(null);
        debouncedSearch();
        return () => debouncedSearch.cancel();
    }, [searchValue]);

    useEffect(() => {
        if (activeButtonIndex === 2) {
            shopifyDataLoad("", true)
        }
    }, [activeButtonIndex === 2])

    const saveReelsfromDevice = async () => {
        if (files.length <= 0) {
            setDeviceError("Please upload a video file.");
            return;
        }
        setIsSpinning(true);
        setUploadProgress(0);
    
        try {
            const formData = new FormData();
            files.forEach(file => {
                formData.append("videos", file);
            });
            formData.append("importFrom", "device");
    
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => (prev < 96 ? prev + 2 : prev));
            }, 500); // Increase progress every 500ms
    
            const response = await fetch(
                `${backendBaseUrl}/reels-library/reel?shop=${shopName}`,
                {
                    method: 'POST',
                    headers: {
                        // No "Content-Type" header, as it will be automatically set by FormData
                    },
                    body: formData,
                }
            );
    
            clearInterval(progressInterval);
            setUploadProgress(100); // Set progress to 100%
    
            if (response.ok) {
                await getReels();
                setTimeout(() => {
                    setIsAddReelPopupOpen(false); // Close the popup after the animation is done
                }, 500);
            } else {
                const errorData = await response.json();
                throw new Error(errorData?.message || "Unknown error"); // Error is thrown with JSON stringified error data
            }
        } catch (error) {
            console.error("Error saving reels:", error);
            showToast(error.message, true);
        } finally {
            setTimeout(() => {
                setIsSpinning(false);
                setUploadProgress(0); // Reset progress after completion
            }, 1000);
            await getReels();
            setTextFieldValue({ importFrom: "", reelLink: "" });
            setFiles([]);
            setDeviceError(false);
        }
    };

    const saveReelsFromInsta = async () => {
        if (textFieldValue.reelLink.trim() === "") {
            setInstaError(true);
            return;
        }
        setIsSpinning(true);
        setUploadProgress(0);
        textFieldValue.importFrom = "instagram";
    
        try {
            // Dummy Progress Update
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => (prev < 96 ? prev + 2 : prev));
            }, 500); // Increase progress every 500ms
    
            const formData = new FormData();
            for (let key in textFieldValue) {
                formData.append(key, textFieldValue[key]);
            }
    
            const response = await fetch(
                `${backendBaseUrl}/reels-library/reel?shop=${shopName}`,
                {
                    method: 'POST',
                    body: formData,
                }
            );
    
            // Stop progress interval when upload completes
            clearInterval(progressInterval);
            setUploadProgress(100);
    
            if (response.ok) {
                await getReels();
                setTimeout(() => {
                    setIsAddReelPopupOpen(false); // Close the popup after the animation is done
                }, 500);
            } else {
                const errorData = await response.json();
                throw new Error(errorData?.message || "Unknown error"); // Error is thrown with JSON stringified error data
            }
        } catch (error) {
            console.error("Error saving reels:", error);
            showToast(error.message, true);
        } finally {
            setTimeout(() => {
                setIsSpinning(false);
                setUploadProgress(0); // Reset progress after completion
            }, 1000);
            await getReels();
            setTextFieldValue({ importFrom: "", reelLink: "" });
            setFiles([]);
            setInstaError(false);
        }
    };
    
    const saveReelsFromShopify = async () => {
        if (selectedIds.length <= 0) {
            setShopifyError(true);
            return;
        }
        setIsSpinning(true);
        setUploadProgress(0);
    
        const pass = selectedIds.map(({ id, url }) => ({ id, url }));
        const passData = {
            contentFiles: [...pass],
            importFrom: "shopify",
        };
    
        try {
            // Dummy Progress Update
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => (prev < 96 ? prev + 2 : prev));
            }, 500); // Increase progress every 500ms
    
            const formData = new FormData();
            for (let key in passData) {
                formData.append(key, JSON.stringify(passData[key]));
            }
    
            const response = await fetch(
                `${backendBaseUrl}/reels-library/reel?shop=${shopName}`,
                {
                    method: 'POST',
                    body: formData,
                }
            );
    
            // Stop progress interval when upload completes
            clearInterval(progressInterval);
            setUploadProgress(100);
    
            if (response.ok) {
                await getReels();
                setTimeout(() => {
                    setIsAddReelPopupOpen(false); // Close the popup after the animation is done
                }, 500);
            } else {
                const errorData = await response.json();
                throw new Error(errorData?.message || "Unknown error");
            }
        } catch (error) {
            console.error("Error saving reels:", error.message);
            showToast(error.message, true);
        } finally {
            setTimeout(() => {
                setIsSpinning(false);
                setUploadProgress(0); // Reset progress after completion
            }, 1000);
            setSelectedIds([]);
            await getReels();
            setShopifyError(false);
        }
    };
    

    const saveReelsFromTiktok = async () => {
        if (textFieldTiktok.reelLink.trim() === "") {
            setTiktokError(true);
            return;
        }
        setIsSpinning(true);
        setUploadProgress(0);
        textFieldTiktok.importFrom = "tiktok";
    
        try {
            // Dummy Progress Update
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => (prev < 96 ? prev + 2 : prev));
            }, 500); // Increase progress every 500ms
    
            const formData = new FormData();
            for (let key in textFieldTiktok) {
                formData.append(key, textFieldTiktok[key]);
            }
    
            const response = await fetch(
                `${backendBaseUrl}/reels-library/reel?shop=${shopName}`,
                {
                    method: 'POST',
                    body: formData,
                }
            );
    
            // Stop progress interval when upload completes
            setUploadProgress(100);
            clearInterval(progressInterval);
    
            if (response.ok) {
                await getReels();
                setTimeout(() => {
                    setIsAddReelPopupOpen(false); // Close the popup after the animation is done
                }, 500);
            } else {
                const errorData = await response.json();
                throw new Error(errorData?.message || "Unknown error"); // Error is thrown with JSON stringified error data
            }
        } catch (error) {
            console.error("Error saving reels:", error);
            showToast(error.message, true);
        } finally {
            setTimeout(() => {
                setIsSpinning(false);
                setUploadProgress(0); // Reset progress after completion
            }, 1000);
            setTextFieldTiktok({ importFrom: "", reelLink: "" });
            setFiles([]);
            await getReels();
            setTiktokError(false);
        }
    };
    

    const handleButtonClick = useCallback(
        index => {
            if (activeButtonIndex === index) return
            setActiveButtonIndex(index)
        },
        [activeButtonIndex]
    )

    const hideModal = () => {
        setIsAddReelPopupOpen(false)
        setTextFieldValue({ importFrom: "", reelLink: "" })
        setFiles([])
        setActiveButtonIndex(0)
    }

    const handleTextFieldChange = useCallback((importFrom, reelLink) => {
        setInstaError(false)
        setTextFieldValue({ importFrom, reelLink })
    }, [])

    const handleTextFieldTiktokChange = useCallback((importFrom, reelLink) => {
        setTiktokError(false)
        setTextFieldTiktok({ importFrom, reelLink })
    }, [])

    const handleDropZoneDrop = useCallback((_dropFiles, acceptedFiles, _rejectedFiles) => {
         const file = acceptedFiles[0];

    if (!file) {
        setDeviceError("Please upload a video file.");
        return;
    }

    if (file.size > 20 * 1024 * 1024) {
        setDeviceError("File size must be under 20MB.");
        setFiles([]);
        return;
    }

        setDeviceError(""); // Clear error
    setFiles([file]);
    }, [])

    const validVideoTypes = ["video/mp4", "video/mob", "video/webm"]

    const fileUpload = !files.length && (
        <DropZone.FileUpload
            actionTitle="Upload Video"
            actionHint="Drag and drop or click to upload video (Max 20MB). Formats: .mp4, .mov, .wmv, .avi."
        />
    )

    const handleSearchChange = value => {
        setSearchValue(value)
        // setFilteredItems(
        //     shopifyData.filter(item => item.title.toLowerCase().includes(value.toLowerCase()))
        // )
    }

    const uploadedFiles = files.length > 0 && (
        <div>
            <Scrollable shadow style={{ height: files.length > 4 ? "300px" : "auto" }} focusable>
                {files.map((file, index) => (
                    <div key={index} className="padding-12">
                        <div key={index} style={{ display: "flex", columnGap: "16px" }}>
                            <div
                                style={{
                                    width: "50px",
                                    minWidth: "50px",
                                    height: "50px",
                                }}
                            >
                                <video
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "cover",
                                        borderRadius: "6px",
                                    }}
                                    src={
                                        validVideoTypes.includes(file.type)
                                            ? window.URL.createObjectURL(file)
                                            : NoteIcon
                                    }
                                />
                            </div>
                            <div>
                                {file.name.length > 60
                                    ? `${file.name.substring(0, 60)}...`
                                    : file.name}
                                <Text variant="bodySm" as="p">
                                    {file.size < 1024
                                        ? `${file.size} bytes`
                                        : file.size < 1024 ** 2
                                          ? `${(file.size / 1024).toFixed(2)} KB`
                                          : `${(file.size / 1024 ** 2).toFixed(2)} MB`}
                                </Text>
                            </div>
                        </div>
                    </div>
                ))}
            </Scrollable>
        </div>
    )

    const renderTabContent = () => {
        switch (activeButtonIndex) {
            case 0:
                return (
                    <Card className="uploaded-video">
                        <DropZone
                            accept="video/*"
                            type="video"
                            allowMultiple={false}
                            onDrop={handleDropZoneDrop}
                            variableHeight
                        >
                            {uploadedFiles}
                            {fileUpload}
                        </DropZone>
                        <p style={{ textAlign: "center", marginTop: "16px" }}>
                            Maintain the aspect ratio of the video you upload to 9:16 for a better user experience.
                        </p>
                        {deviceError && (
                            <InlineError
                                message={deviceError}
                            />
                        )}
                    </Card>
                )
            case 1:
                return (
                    <Card>
                        <Text variant="headingXs" as="h6">
                            {" "}
                            By URL{" "}
                        </Text>
                        <div style={{ margin: "6px 0" }}>
                            <TextField
                                placeholder="Paste your Instagram Reel video URL here..."
                                value={
                                    textFieldValue.importFrom === "instagram"
                                        ? textFieldValue.reelLink
                                        : ""
                                }
                                onChange={value => handleTextFieldChange("instagram", value)}
                                autoComplete="off"
                            />
                        </div>
                        {instaError && (
                            <InlineError message="Please enter an Instagram video URL" />
                        )}
                    </Card>
                )
            case 2:
                return (
                    <Card>
                        <div className="custom-combobox" style={{ marginBottom: "10px" }}>
                            <Combobox
                                activator={
                                    <Combobox.TextField
                                        prefix={<Icon source={SearchIcon} />}
                                        label="Search tags"
                                        labelHidden
                                        value={searchValue}
                                        placeholder="Filter by video title"
                                        autoComplete="off"
                                        onChange={handleSearchChange}
                                    />
                                }
                            ></Combobox>
                        </div>
                        <LegacyCard>
                            <div style={{ padding: "1rem 1rem" }}>
                                <Text as="h4" variant="headingSm">
                                    Showing{" "}
                                    {shopifyData.length} videos
                                </Text>
                            </div>
                            <Divider borderColor="border" />
                            {loading ? (
                                <div style={{
                                    height: "300px",
                                    display: "flex",
                                    justifyContent: "center",
                                    alignItems: "center"
                                }}>
                                    <Spinner size="large" />
                                </div>
                            ) : (
                            <div
                                style={{
                                    maxHeight: "300px",
                                    overflowY: "auto",
                                    scrollbarWidth: "none",
                                }}
                            >
                                <ResourceList
                                    resourceName={{
                                        singular: "customer",
                                        plural: "customers",
                                    }}
                                    items={shopifyData}
                                    renderItem={item => {
                                        const { id, url, title, createdAt } = item

                                        return (
                                            <ResourceItem
                                                id={id}
                                                accessibilityLabel={`View details for ${title}`}
                                            >
                                                <div
                                                    style={{
                                                        display: "flex",
                                                        justifyContent: "space-between",
                                                    }}
                                                >
                                                    <div
                                                        style={{
                                                            display: "flex",
                                                            gap: "10px",
                                                        }}
                                                    >
                                                        <div
                                                            style={{
                                                                display: "flex",
                                                            }}
                                                        >
                                                            {/* <Checkbox
																checked={selectedIds.includes(id)}
																onChange={() =>
																	setSelectedIds((prevSelected) =>
																		prevSelected.includes(id)
																			? prevSelected.filter((itemId) => itemId !== id)
																			: [...prevSelected, id]
																	)
																}
															/> */}
                                                            <Checkbox
                                                                checked={selectedIds.some(
                                                                    item => item.id === id
                                                                )}
                                                                onChange={() => {
                                                                    setShopifyError(false)
                                                                    setSelectedIds(prevSelected =>
                                                                        prevSelected.some(
                                                                            item => item.id === id
                                                                        )
                                                                            ? prevSelected.filter(
                                                                                  selectedItem =>
                                                                                      selectedItem.id !==
                                                                                      id
                                                                              )
                                                                            : [
                                                                                  ...prevSelected,
                                                                                  {
                                                                                      id,
                                                                                      url,
                                                                                  },
                                                                              ]
                                                                    )
                                                                }}
                                                            />

                                                            <video
                                                                style={{
                                                                    width: "50px",
                                                                    height: "50px",
                                                                    objectFit: "cover",
                                                                    borderRadius: "6px",
                                                                }}
                                                                muted
                                                            >
                                                                <source
                                                                    src={url}
                                                                    type="video/mp4"
                                                                />
                                                            </video>
                                                        </div>
                                                        <div>
                                                            <Text
                                                                variant="bodyMd"
                                                                fontWeight="bold"
                                                                as="h3"
                                                            >
                                                                {title}
                                                            </Text>
                                                            <div>{createdAt}</div>
                                                        </div>
                                                    </div>
                                                    {/* <div style={{ display: "flex", flexDirection: "column", alignItems: "end" }}>
													<span
														style={{
															color: "rgba(181, 181, 181, 1)",
															display: "inline-flex",
														}}
													>
														<Icon source={PlayIcon} />
													</span>
													<Text tone="text-inverse-secondary" as="span">
														10 MB
													</Text>
												</div> */}
                                                </div>
                                            </ResourceItem>
                                        )
                                    }}
                                />
                            </div>
                            )}
                        </LegacyCard>
                        <div
                            style={{
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            width: "100%",
                            color: "red",
                            marginTop: 10,
                            gap: "10px",
                            }}
                        >
                            <Button
                                style={{ marginRight: 10 }}
                                icon={<Icon source={ChevronLeftIcon} />}
                                onClick={() => {
                                    const previousCursor =
                                    cursorStack[cursorStack.length - 2] || null;
                                    shopifyDataLoad(previousCursor, false);
                                }}
                                disabled={cursorStack.length < 1}
                            ></Button>
                            <Button
                                icon={<Icon source={ChevronRightIcon} />}
                                onClick={() => shopifyDataLoad(currentCursor, true)}
                                disabled={!hasNextPage}
                            ></Button>
                        </div>
                        {shopifyError && <InlineError message="Please select at least one video" />}
                    </Card>
                )
            case 3:
                return (
                    <Card>
                        {/* <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
							<RadioButton
								label="By username"
								name="Byusername"
								checked={tiktok.tiktokType === "username"}
								onChange={e =>
									setTiktok({ tiktokType: "username" })
								}
							/>
							<RadioButton
								label="By URL"
								name="ByURL"
								checked={tiktok.tiktokType === "url"}
								onChange={e =>
									setTiktok({ tiktokType: "url" })
								}
							/>
						</div> */}
                        <Text variant="headingXs" as="h6">
                            {" "}
                            By URL{" "}
                        </Text>
                        <div style={{ margin: "6px 0" }}>
                            <TextField
                                placeholder="Paste your Tiktok video URL here..."
                                value={
                                    textFieldTiktok.importFrom === "tiktok"
                                        ? textFieldTiktok.reelLink
                                        : ""
                                }
                                onChange={value => handleTextFieldTiktokChange("tiktok", value)}
                                autoComplete="off"
                            />
                            {/* {tiktok.tiktokType === "username" ?
								<TextField
									placeholder="User name"
									value={
										textFieldTiktok.importFrom === "tiktok"
											? textFieldTiktok.reelLink
											: ""
									}
									prefix={<Icon source={PersonFilledIcon} />}
									onChange={value =>
										handleTextFieldTiktokChange("tiktok", value)
									}
									autoComplete="off"
								/>
								:
								<TextField
									placeholder="URL"
									value={
										textFieldTiktok.importFrom === "tiktok"
											? textFieldTiktok.reelLink
											: ""
									}
									prefix={<Icon source={LinkIcon} />}
									onChange={value =>
										handleTextFieldTiktokChange("tiktok", value)
									}
									autoComplete="off"
								/>
							} */}
                        </div>
                        {tiktokError && <InlineError message="Please enter an Tiktok video URL" />}
                    </Card>
                )
        }
    }

    const renderTabButton = () => {
        switch (activeButtonIndex) {
            case 0:
                return (
                    <ButtonGroup>
                        <Button onClick={hideModal}>Cancel</Button>
                        <Button variant="primary" onClick={saveReelsfromDevice}>
                            Save & Upload
                        </Button>
                    </ButtonGroup>
                )
            case 1:
                return (
                    <ButtonGroup>
                        <Button onClick={hideModal}>Cancel</Button>
                        <Button variant="primary" onClick={saveReelsFromInsta}>
                            Save & Upload
                        </Button>
                    </ButtonGroup>
                )
            case 2:
                return (
                    <ButtonGroup>
                        <Button onClick={hideModal}>Cancel</Button>
                        <Button variant="primary" onClick={saveReelsFromShopify}>
                            Save & Upload
                        </Button>
                    </ButtonGroup>
                )
            case 3:
                return (
                    <ButtonGroup>
                        <Button onClick={hideModal}>Cancel</Button>
                        <Button variant="primary" onClick={saveReelsFromTiktok}>
                            Save & Upload
                        </Button>
                    </ButtonGroup>
                )
        }
    }

    return (
        <>
            {isAddReelPopupOpen && (
                <div className="modal-overlay">
                    <div className="modal">
                        {isSpinning && (
                            <div
                                className="spinner-overlay"
                                style={{
                                    display: "flex",
                                    justifyContent: "center",
                                    marginTop: "20px",
                                }}
                            >
                                <div
                                    style={{
                                        width: "50px",
                                        height: "50px",
                                        position: "relative",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        backgroundColor: "#fff",
                                        borderRadius: "50%",
                                    }}
                                >
                                    {/* Background Circle */}
                                    <svg width="50" height="50">
                                        <circle
                                            cx="25"
                                            cy="25"
                                            r="22"
                                            stroke="#ddd"
                                            strokeWidth="6" // Adjusted stroke width to match the smaller size
                                            fill="none"
                                        />
                                        {/* Progress Circle */}
                                        <circle
                                            cx="25"
                                            cy="25"
                                            r="22"
                                            stroke="#303030"
                                            strokeWidth="6" // Adjusted stroke width to match the smaller size
                                            fill="none"
                                            strokeDasharray="138" // Adjusted circumference based on new radius (2π * 22)
                                            strokeDashoffset={`${138 - (uploadProgress / 100) * 138}`} // Adjusted for new circumference
                                            strokeLinecap="round"
                                            transform="rotate(-90 25 25)" // Adjusted for new center point
                                            style={{
                                                transition: "stroke-dashoffset 0.5s ease-in-out",
                                            }}
                                        />
                                    </svg>

                                    {/* Percentage Text */}
                                    <div
                                        style={{
                                            position: "absolute",
                                            fontSize: "12px", // Adjusted font size to fit within the smaller circle
                                            fontWeight: "bold",
                                            color: "#333",
                                        }}
                                    >
                                        {uploadProgress}%
                                    </div>
                                </div>
                            </div>
                        )}

                        <div
                            className="modal-content"
                            style={{
                                opacity: isSpinning ? "0.5" : "1",
                                pointerEvents: isSpinning ? "none" : "auto",
                            }}
                        >
                            <div className="title-bar">
                                <Text variant="headingMd" as="h6">
                                    {" "}
                                    Upload a New Reel Instantly
                                </Text>
                                <div className="close-btn" onClick={hideModal}>
                                    <Icon source={XIcon} tone="base" />
                                </div>
                            </div>
                            <div className="modal-body">
                                <Text as="p">
                                    Keep your store fresh with new video content. Upload reels easily to drive engagement, showcase products, and boost sales!
                                </Text>
                                <div
                                    className="addReelPopup-button-wrapper renge_main"
                                    style={{ margin: "10px 0px" }}
                                >
                                    <ButtonGroup fullWidth variant="segmented">
                                        <Button
                                            pressed={activeButtonIndex === 0}
                                            onClick={() => handleButtonClick(0)}
                                            icon={DesktopIcon}
                                        >
                                            <span className="btn-text">Device</span>
                                        </Button>
                                        <Button
                                            pressed={activeButtonIndex === 1}
                                            onClick={() => handleButtonClick(1)}
                                            icon={LogoInstagramIcon}
                                        >
                                            <span className="btn-text">Instagram</span>
                                        </Button>
                                        <Button
                                            pressed={activeButtonIndex === 2}
                                            onClick={() => handleButtonClick(2)}
                                            style={{ padding: "8px" }}
                                        >
                                            <div
                                                className="tab-button-inner"
                                                style={{ display: "flex", alignItems: "center" }}
                                            >
                                                <img src={ShopifyIcon} width="15px" />
                                                <span className="btn-text">Default Shopify</span>
                                            </div>
                                        </Button>
                                        <Button
                                            pressed={activeButtonIndex === 3}
                                            onClick={() => handleButtonClick(3)}
                                            icon={LogoTiktokIcon}
                                        >
                                            <span className="btn-text">Tiktok</span>
                                        </Button>
                                    </ButtonGroup>
                                </div>
                                <div>{renderTabContent()}</div>
                            </div>
                            <div className="modal-bottom-btn">{renderTabButton()}</div>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

export default UploadReelPopup
