// React Imports
import React, { useState, useCallback, useEffect, useRef } from "react"

// Third Party Imports
import { useNavigate } from "react-router-dom"

// Shopify Imports
import {
    IndexTable,
    IndexFilters,
    useSetIndexFiltersMode,
    useIndexResourceState,
    Card,
    Text,
    Badge,
    useBreakpoints,
    Icon,
    Button,
    Popover,
    ActionList,
    ButtonGroup,
    Page,
    Tooltip,
    TextField,
    Spinner,
    Banner,
    BlockStack,
    Layout,
    Grid,
    Box,
    InlineStack,
} from "@shopify/polaris"
import {
    MenuVerticalIcon,
    DuplicateIcon,
    ViewIcon,
    EditIcon,
    PlusIcon,
    XIcon,
    DeleteIcon,
    ReceiptDollarIcon,
    SearchIcon,
    XCircleIcon,
} from "@shopify/polaris-icons"

// Custom Component
import AddReelPopup from "./UploadReelPopup"
import { getCurrencySymbols } from "../../services/helper"
import { useToastHandler } from "../../services/ApiMesaageHandling"
import { useShop } from "../../services/ShopContext"
import useApi from "../../CustComponent/Api"

// Images
import EmptyStateImage from "../../assets/Empty_state.png"
import { useAppData } from "../../services/AppDataProvider"
import { usePlan } from "../../services/PlanContext"
import { ReelViewer } from "../../CustComponent/ReelViewer"
// import "../App.css"

const ReelsLibrary = () => {
    useEffect(() => {
        // Initialize Tawk.to
        window.Tawk_API = window.Tawk_API || {}
        window.Tawk_LoadStart = new Date()

        const s1 = document.createElement("script")
        s1.async = true
        s1.src = "https://embed.tawk.to/6830083f9804ee190879f2a0/1irtq0e69"
        s1.charset = "UTF-8"
        s1.setAttribute("crossorigin", "*")
        document.body.appendChild(s1)

        return () => {
            s1.remove()
        }
    }, [])

    // Hooks
    const showToast = useToastHandler()
    const navigate = useNavigate()
    const shopName = useShop()
    const { Apicall } = useApi()
    const { contextValue, setContextValue } = useAppData();
    const { selectedPlans, getSelectedPlan } = usePlan()

    // State
    const [paginations, setPaginations] = useState({})
    const [reels, setReels] = useState([])
    const [isDeletePopupOpen, setIsDeletePopupOpen] = useState(false)
    const [isCheckboxDeletePopupOpen, setIsCheckboxDeletePopupOpen] = useState(false)
    const [playlistIdToDelete, setPlaylistIdToDelete] = useState(null)
    const [deleteloading, setDeleteLoading] = useState(false)
    const [duplicateloading, setDuplicateLoading] = useState(false)
    const [statusFilterText, setStatusFilterText] = useState(contextValue?.reelLibrary?.status)
    const [sortByFilterText, setSortByFilterText] = useState(contextValue?.reelLibrary?.sort_by)
    const [page, setPage] = useState(contextValue?.reelLibrary?.currentPage || 1)
    const [filter, setFilter] = useState(contextValue?.reelLibrary?.filter)
    const [queryValue, setQueryValue] = useState(contextValue?.reelLibrary?.search)
    const timeoutRef = useRef(null);
    const [loading, setLoading] = useState("");
    const [openPreviewButton, setOpenPreviewButton] = useState({open: false, index: null});
    const [openPreviewModal, setOpenPreviewModal] = useState({isOpen: false, data: null});

    const handleClick = id => {
        navigate(`/reels_library/editReels/shortVideo/${id}`)
    }

    const [isAddReelPopupOpen, setIsAddReelPopupOpen] = useState(false)
    const showAddReelPopup = () => setIsAddReelPopupOpen(true)
    const handleSetAnAction = id => {
        navigate(`/reels_library/setAnAction/${id}`)
    }

    // Status Filter code start
    const [popoverActive, setPopoverActive] = useState(false)

    const togglePopoverActive = () => setPopoverActive(popoverActive => !popoverActive)

    const handlePopoverAction = value => {
        setContextValue((pre) => ({ ...pre, reelLibrary: { ...pre.reelLibrary, status: value } }))
        setStatusFilterText(value)
        setPage(1)
        togglePopoverActive()
    }

    const activator = (
        <Button onClick={togglePopoverActive} fullWidth textAlign="start" disclosure>
            <Text as="p"> {statusFilterText} </Text>
        </Button>
    )

    const [sortByPopup, setSortByPopup] = useState(false)

    const togglesortByPopup = () => setSortByPopup(popoverActive => !popoverActive)

    const handleSortByAction = value => {
        setContextValue((pre) => ({ ...pre, reelLibrary: { ...pre.reelLibrary, sort_by: value } }))
        setSortByFilterText(value)
        setPage(1)
        togglesortByPopup()
    }

    const sortByActivator = (
        <Button onClick={togglesortByPopup} fullWidth textAlign="start" disclosure>
            <Text as="p"> {sortByFilterText} </Text>
        </Button>
    )

    const limit = 10

    const getReels = async () => {
        setLoading('getReels')
        try {
            const { data, status } = await Apicall(
                `reels-library/reels/${filter}?shop=${shopName}&status=${statusFilterText}&page=${page}&limit=${limit}&sortBy=${sortByFilterText}&search=${queryValue}`,
                "GET"
            )
            if (status) {
                setReels(data.data)
                setPaginations(data.pagination)
                if (data.data.length === 0 && page > 1) {
                    setPage(page - 1)
                }
            }
        } catch (error) {
            showToast(error, true)
        } finally {
            setLoading("")
        }
    }

    useEffect(() => {
        if (queryValue) {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }

            timeoutRef.current = setTimeout(() => {
                getReels();
            }, 1000);
        } else {
            getReels();
        }
    }, [filter, page, statusFilterText, sortByFilterText, queryValue])

    const handleFiltersQueryChange = (value) => {
        setPage(1)
        setQueryValue(value);
        setContextValue((pre) => ({ ...pre, reelLibrary: { ...pre.reelLibrary, search: value } }))
    };

    const hideModal = () => {
        setIsDeletePopupOpen(false)
        setIsCheckboxDeletePopupOpen(false)
        setPlaylistIdToDelete(null)
    }

    const handleDeletePopup = id => {
        setPlaylistIdToDelete(id)
        setIsDeletePopupOpen(true)
        toggleActive(id)
    }

    const handleDuplicateReel = async ids => {
        setDuplicateLoading(true)
        try {
            const payload = { ids: Array.isArray(ids) ? ids : [ids] }
            const { status, error } = await Apicall(
                `reels-library/duplicate-reels?shop=${shopName}`,
                "POST",
                payload
            )

            if (status) {
            } else {
                showToast(error, true)
            }
        } catch (error) {
            console.error("Error duplicate reels:", error)
        } finally {
            setDuplicateLoading(false)
            setSelectedIds([])
            toggleActive()
            getReels()
            clearSelection()
        }
    }

    const handleDeleteSingleReel = async ids => {
        setDeleteLoading(true)
        try {
            const payload = { ids: Array.isArray(ids) ? ids : [ids] }
            await Apicall(`reels-library/delete?shop=${shopName}`, "DELETE", payload)
        } catch (error) {
            console.error("Error deleting reel:", error.response?.data || error.message)
        } finally {
            setDeleteLoading(false)
            setSelectedIds([])
            getReels()
            hideModal()
            clearSelection()
        }
    }

    const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

    const [itemStrings, setItemStrings] = useState([
        "All Reels",
        "Instagram Uploads",
        "Device Uploads",
        "Shopify Uploads",
        "TikTok Uploads",
    ])

    const tabs = itemStrings.map((item, index) => ({
        content: item,
        index,
        onAction: () => {
            let newFilter = ""
            if (item === "All Reels") {
                newFilter = "all"
            } else if (item === "Instagram Uploads") {
                newFilter = "instagram"
            } else if (item === "Device Uploads") {
                newFilter = "device"
            } else if (item === "Shopify Uploads") {
                newFilter = "shopify"
            } else if (item === "TikTok Uploads") {
                newFilter = "tiktok"
            }
            setQueryValue("")
            setContextValue((pre) => ({ ...pre, reelLibrary: { ...pre.reelLibrary, currentPage: 1, search: "", status: "All", sort_by: "All", filter: newFilter } }))
            setStatusFilterText("All")
            setSortByFilterText("All")
            setFilter(newFilter)
            setPage(1)
        },
        id: `${item}-${index}`,
        isLocked: index === 0,
    }))

    const [selected, setSelected] = useState(0)

    const onCreateNewView = async value => {
        await sleep(500)
        setItemStrings([...itemStrings, value])
        setSelected(itemStrings.length)
        return true
    }

    const [sortSelected, setSortSelected] = useState(["order asc"])
    const { mode, setMode } = useSetIndexFiltersMode()
    const onHandleCancel = () => { }

    const [accountStatus, setAccountStatus] = useState(undefined)
    const [moneySpent, setMoneySpent] = useState(undefined)

    const [taggedWith, setTaggedWith] = useState("")

    // const handleFiltersQueryChange = useCallback(value => setQueryValue(value), [])
    const handleAccountStatusRemove = useCallback(() => setAccountStatus(undefined), [])
    const handleMoneySpentRemove = useCallback(() => setMoneySpent(undefined), [])
    const handleTaggedWithRemove = useCallback(() => setTaggedWith(""), [])
    const handleQueryValueRemove = useCallback(() => setQueryValue(""), [])
    const handleFiltersClearAll = useCallback(() => {
        handleAccountStatusRemove()
        handleMoneySpentRemove()
        handleTaggedWithRemove()
        handleQueryValueRemove()
        setContextValue((pre) => ({ ...pre, reelLibrary: { ...pre.reelLibrary, search: "" } }))
    }, [
        handleAccountStatusRemove,
        handleMoneySpentRemove,
        handleQueryValueRemove,
        handleTaggedWithRemove,
    ])

    const appliedFilters = []

    if (accountStatus && !isEmpty(accountStatus)) {
        const key = "accountStatus"
        appliedFilters.push({
            key,
            label: disambiguateLabel(key, accountStatus),
            onRemove: handleAccountStatusRemove,
        })
    }
    if (moneySpent) {
        const key = "moneySpent"
        appliedFilters.push({
            key,
            label: disambiguateLabel(key, moneySpent),
            onRemove: handleMoneySpentRemove,
        })
    }
    if (!isEmpty(taggedWith)) {
        const key = "taggedWith"
        appliedFilters.push({
            key,
            label: disambiguateLabel(key, taggedWith),
            onRemove: handleTaggedWithRemove,
        })
    }

    const [activePopoverId, setActivePopoverId] = useState(null)

    const toggleActive = useCallback(id => {
        setActivePopoverId(prevId => (prevId === id ? null : id))
    }, [])

    const resourceName = { singular: "reels", plural: "reelss" }

    const [selectedIds, setSelectedIds] = useState([])

    const checkboxDelete = () => {
        setIsCheckboxDeletePopupOpen(true)
    }

    const checkboxDuplicate = () => {
        handleDuplicateReel(selectedIds)
        toggleActive()
    }

    const CheckboxDeletePopup = () => {
        return (
            <div
                className="modal-overlay"
                style={{ pointerEvents: deleteloading ? "none" : "auto" }}
            >
                <div className="modal">
                    <div
                        className="title-bar"
                        style={{ color: "#fff", backgroundColor: "#E51C00" }}
                    >
                        <Text variant="headingMd" as="h6">
                            {" "}
                            Delete Reel
                        </Text>
                        <div className="close-btn" onClick={hideModal}>
                            <Icon source={XIcon} />
                        </div>
                    </div>
                    <div className="modal-body d-flex flex-direction" style={{ rowGap: "16px" }}>
                        <Text variant="headingMd" as="h6">
                            Are you sure you want to delete this Reel ?
                        </Text>
                        <ButtonGroup>
                            <Button
                                variant="primary"
                                onClick={() => handleDeleteSingleReel(selectedIds)}
                                loading={deleteloading}
                            >
                                Yes
                            </Button>
                            <Button onClick={hideModal}>No</Button>
                        </ButtonGroup>
                    </div>
                </div>
            </div>
        )
    }

    const DeletePopup = () => {
        if (!playlistIdToDelete) return null
        return (
            <div className="modal-overlay">
                <div className="modal">
                    <div
                        className="title-bar"
                        style={{ color: "#fff", backgroundColor: "#E51C00" }}
                    >
                        <Text variant="headingMd" as="h6">
                            Delete Reel
                        </Text>
                        <div className="close-btn" onClick={hideModal}>
                            <Icon source={XIcon} />
                        </div>
                    </div>
                    <div className="modal-body d-flex flex-direction" style={{ rowGap: "16px" }}>
                        <Text variant="headingMd" as="h6">
                            Are you sure you want to delete this Reel ?
                        </Text>
                        <ButtonGroup>
                            <Button
                                variant="primary"
                                onClick={() => handleDeleteSingleReel(playlistIdToDelete)}
                            >
                                Yes
                            </Button>
                            <Button onClick={hideModal}>No</Button>
                        </ButtonGroup>
                    </div>
                </div>
            </div>
        )
    }

    const EmptyState = () => {
        return (
            <div
                style={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    height: "65vh",
                }}
            >
                <div style={{ width: "306px", textAlign: "center" }}>
                    <div
                        style={{
                            width: "200px",
                            maxWidth: "200px",
                            margin: "0 auto",
                            height: "200px",
                        }}
                    >
                        <img
                            alt=""
                            width="100%"
                            height="100%"
                            style={{
                                objectFit: "cover",
                                objectPosition: "center",
                            }}
                            src={EmptyStateImage}
                        />
                    </div>
                    <Text variant="headingLg" as="p" tone="subdued">
                        No Reels Yet! 🎬
                    </Text>
                    <Text as="p" tone="subdued">
                        Upload your first video to start showcasing products, boosting engagement,
                        and driving conversions.
                    </Text>
                    <div
                        style={{
                            maxWidth: "max-content",
                            margin: "10px auto 0",
                        }}
                    >
                        <Button
                            variant="primary"
                            key="top"
                            icon={PlusIcon}
                            onClick={showAddReelPopup}
                        >
                            Upload Your First Reel
                        </Button>
                    </div>
                </div>
            </div>
        )
    }

    const resourceIDResolver = reels => {
        return reels._id
    }

    const {
        selectedResources,
        allResourcesSelected,
        handleSelectionChange: originalHandleSelectionChange,
        clearSelection,
    } = useIndexResourceState(reels, {
        resourceIDResolver,
    })

    const handleSelectionChange = (selectionType, isSelecting, selection, _position) => {
        setActivePopoverId(null)
        originalHandleSelectionChange(selectionType, isSelecting, selection, _position)
    }

    useEffect(() => {
        if (selectedResources?.length > 0) {
            setSelectedIds(selectedResources)
        } else {
            setSelectedIds([])
        }
    }, [selectedResources])

    const rowMarkup = reels?.map(
        (
            {
                _id,
                reelTitle,
                interaction,
                productIds,
                trimmedVideoUploadLink,
                reelUploadLink,
                currencyCode,
                reelStatus,
                importFrom,
                addedTime,
                totalViews,
                totalRevenue,
                thumbnailUrl,
            },
            index
        ) => (
            <IndexTable.Row
                id={_id}
                key={_id}
                selected={selectedResources.includes(_id)}
                position={index}
                onClick={() => handleClick(_id)}
            >
                <IndexTable.Cell>
                    <div
                        // className="polaris-ct-selector"
                        style={{
                            display: "flex",
                            alignItems: "center",
                            columnGap: "7px",
                        }}
                    >
                        <div
                            style={{ width: "50px", height: "50px", position: "relative" }}
                            onMouseEnter={e => {
                                const video = e.currentTarget.querySelector("video")
                                const image = e.currentTarget.querySelector("img")
                                if (video && image) {
                                    video.play().catch(error => {
                                        console.warn("Video playback failed:", error.message)
                                    })
                                    if (thumbnailUrl === undefined) {
                                        video.style.display = "block"
                                        image.style.display = "none"
                                    } else {
                                        video.style.display = "block"
                                        image.style.display = "none"
                                    }
                                }
								setOpenPreviewButton({open: true, index: index});
                            }}
                            onMouseLeave={e => {
                                const video = e.currentTarget.querySelector("video")
                                const image = e.currentTarget.querySelector("img")
                                if (video && image) {
                                    video.pause()
                                    video.currentTime = 0
                                    if (thumbnailUrl === undefined) {
                                        video.style.display = "block"
                                        image.style.display = "none"
                                    } else {
                                        video.style.display = "none"
                                        image.style.display = "block"
                                    }
                                }
							    setOpenPreviewButton({open: false, index: null});
                            }}
                        >
                            {(openPreviewButton?.open && (openPreviewButton?.index == index)) &&
                                <div
                                    style={{
                                        position: 'absolute',
                                        zIndex: 5,
                                        top: 0,
                                        left: 0,
                                        right: 0,
                                        bottom: 0,
                                        margin: "auto",
                                        width: "15px",
                                        height: "15px",
                                    }}
                                >
                                    <Button size=""
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setOpenPreviewModal({ isOpen: true, data: reelUploadLink })}
                                        }
                                    >
                                        <InlineStack gap={100} blockAlign="center">
                                            <Icon source={ViewIcon} />
                                        </InlineStack>
                                    </Button>
                                </div>
                            }
                            <img
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    borderRadius: "6px",
                                    display: "none",
                                    opacity: openPreviewButton?.index == index ? "0.3" : "1"
                                }}
                                src={thumbnailUrl}
                                alt="Thumbnail"
                            />
                            <video
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    borderRadius: "6px",
                                    opacity: openPreviewButton?.index == index ? "0.3" : "1"
                                }}
                                poster={thumbnailUrl}
                                muted
                            >
                                <source src={trimmedVideoUploadLink} type="video/mp4" />
                            </video>
                        </div>
                        <div
                            style={{
                                display: "flex",
                                flexDirection: "column",
                                rowGap: "4px",
                            }}
                        >
                            {/* Truncated reelTitle with tooltip */}
                            <Tooltip
                                content={reelTitle}
                                dismissOnMouseOut
                                preferredPosition="above"
                            >
                                <div
                                    style={{
                                        whiteSpace: "nowrap",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        maxWidth: "200px",
                                    }}
                                >
                                    {reelTitle}
                                </div>
                            </Tooltip>
                            <div style={{ display: "flex", columnGap: "6px" }}>
                                <Tooltip
                                    content="Total views this reel has received."
                                    dismissOnMouseOut
                                    preferredPosition="above"
                                >
                                    <Badge>
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                columnGap: "4px",
                                            }}
                                        >
                                            <Icon source={ViewIcon} tone="base" />
                                            {totalViews}
                                        </div>
                                    </Badge>
                                </Tooltip>
                                <Tooltip
                                    content="Revenue generated through this specific video."
                                    dismissOnMouseOut
                                    preferredPosition="above"
                                >
                                    <Badge>
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                columnGap: "4px",
                                            }}
                                        >
                                            <Icon source={ReceiptDollarIcon} tone="base" />
                                            {getCurrencySymbols(currencyCode)}
                                            {totalRevenue}
                                        </div>
                                    </Badge>
                                </Tooltip>
                            </div>
                        </div>
                    </div>
                </IndexTable.Cell>
                <IndexTable.Cell>
                    <div className="polaris-ct-selector">
                        {reelStatus === "Draft" ? (
                            <Badge tone="info">{reelStatus}</Badge>
                        ) : reelStatus === "Active" ? (
                            <Badge tone="success">{reelStatus}</Badge>
                        ) : (
                            { reelStatus }
                        )}
                    </div>
                </IndexTable.Cell>
                <IndexTable.Cell>
                    <div className="polaris-ct-selector">
                        {importFrom?.charAt(0)?.toUpperCase() + importFrom?.slice(1)}
                    </div>
                </IndexTable.Cell>
                <IndexTable.Cell>
                    <div className="polaris-ct-selector">
                        {interaction === "tagProduct" ? (
                            <p
                                style={{
                                    textDecoration: "underline",
                                    textUnderlineOffset: "4px",
                                }}
                            >
                                Tagged with {productIds?.length} Products
                            </p>
                        ) : interaction === "buttonLink" ? (
                            <Badge tone="info">Button/Link</Badge>
                        ) : interaction === "quiz" ? (
                            <Badge tone="attention">Quiz</Badge>
                        ) : (
                            <div
                                style={{
                                    display: "flex",
                                    gap: "10px",
                                    alignItems: "center",
                                }}
                            >
                                {/* <button style={{ display: "flex", alignItems: "center", justifyContent: "center", border: "1px dotted black", backgroundColor: "transparent", borderRadius: "8px", cursor: "pointer", width: "30px", height: "30px", fontSize: "20px", }}
								onClick={e => { e.stopPropagation()
									handleSetAnAction(_id)
								}}
							>
								<PlusIcon width="30px" />
							</button> */}
                                <p
                                    style={{
                                        textDecoration: "underline",
                                        textUnderlineOffset: "4px",
                                        color: "blue",
                                    }}
                                    onClick={e => {
                                        e.stopPropagation()
                                        handleSetAnAction(_id)
                                    }}
                                >
                                    Set an Action
                                </p>
                            </div>
                        )}
                    </div>
                </IndexTable.Cell>
                <IndexTable.Cell>
                    {" "}
                    <div className="polaris-ct-selector">
                        {addedTime}
                    </div>
                </IndexTable.Cell>
                {/* <IndexTable.Cell>
                    <div style={{ cursor: "pointer" }}>
                        <Popover
                            active={activePopoverId === _id}
                            activator={
                                <div
                                    onClick={e => {
                                        e.stopPropagation()
                                        if (selectedIds && selectedIds?.length > 0) {
                                        } else {
                                            toggleActive(_id)
                                        }
                                    }}
                                >
                                    <Icon source={MenuVerticalIcon} tone="base" />
                                </div>
                            }
                            autofocusTarget="first-node"
                            onClose={() => setActivePopoverId(null)}
                        >
                            <ActionList
                                actionRole="menuitem"
                                items={[
                                    {
                                        content: "Edit",
                                        icon: EditIcon,
                                        onAction: () => handleClick(_id),
                                    },
                                    {
                                        content: "Duplicate",
                                        icon: DuplicateIcon,
                                        onAction: () => handleDuplicateReel(_id),
                                    },
                                    {
                                        content: "Delete",
                                        icon: DeleteIcon,
                                        onAction: () => handleDeletePopup(_id),
                                    },
                                ]}
                            />
                        </Popover>
                    </div>
                </IndexTable.Cell> */}
            </IndexTable.Row>
        )
    )

    return (
        <Page
            title="Reels Library"
            primaryAction={selectedPlans.reel_reached ?
                <Tooltip content="Plan limit reached. Upgrade your plan to create more reels.">
                    <Button variant="primary"
                        disabled={selectedPlans.reel_reached ? true : false}
                        icon={PlusIcon}
                    >
                        Upload New Reel
                    </Button>
                </Tooltip> :
                <Button
                    variant="primary"
                    icon={PlusIcon}
                    onClick={showAddReelPopup}
                >
                    Upload New Reel
                </Button>
            }
        >
            <BlockStack gap={200}>
                {selectedPlans?.reel_reached && (
                    <Banner
                        title="Limit Reached"
                        tone="warning"
                        action={{ content: 'Upgrade plan', onAction: () => navigate("/pricing"), variant: 'primary' }}
                    >
                        <p>You are allowed to import/upload only {selectedPlans?.videoLimit} reels according to your current plan. Please upgrade your plan to add more reels.</p>
                    </Banner>
                )}
                <Card padding={0}>
                    <IndexFilters
                        sortSelected={sortSelected}
                        queryValue={queryValue}
                        queryPlaceholder="Searching in all"
                        onQueryChange={handleFiltersQueryChange}
                        onQueryClear={() => setQueryValue("")}
                        onSort={setSortSelected}
                        cancelAction={{
                            onAction: onHandleCancel,
                            disabled: false,
                            loading: false,
                        }}
                        tabs={tabs}
                        selected={selected}
                        onSelect={setSelected}
                        canCreateNewView
                        onCreateNewView={onCreateNewView}
                        appliedFilters={appliedFilters}
                        onClearAll={handleFiltersClearAll}
                        mode={mode}
                        setMode={setMode}
                    />
                    <div style={{ padding: '8px 16px', borderBottom: '1px solid #E0E0E0' }}>
                        <Layout>
                            <Layout.Section>
                                <Grid>
                                    <Grid.Cell columnSpan={{ xs: 6, sm: 2, md: 3, lg: 6, xl: 6 }}>
                                        <TextField
                                            label="Search reels"
                                            labelHidden
                                            type="search"
                                            placeholder="Filter by reel title"
                                            value={queryValue}
                                            onChange={handleFiltersQueryChange}
                                            prefix={<Icon source={SearchIcon} />}
                                            clearButton
                                            onClearButtonClick={() => {
                                                setQueryValue("");
                                                setPage(1)
                                                setContextValue((pre) => ({ ...pre, reelLibrary: { ...pre.reelLibrary, search: "" } }))
                                            }}
                                            autoComplete="off"
                                        />
                                    </Grid.Cell>

                                    <Grid.Cell columnSpan={{ xs: 6, sm: 4, md: 3, lg: 6, xl: 6 }}>
                                        <InlineStack gap={300} align="end">
                                            <InlineStack gap={200} align="center" blockAlign="center">
                                                <Text as="span" variant="bodyMd" fontWeight="medium">Status:</Text>
                                                <Box minWidth="80px" maxWidth="120px">
                                                    <Popover
                                                        active={popoverActive}
                                                        activator={activator}
                                                        autofocusTarget="first-node"
                                                        onClose={togglePopoverActive}
                                                    >
                                                        <ActionList
                                                            actionRole="menuitem"
                                                            items={[
                                                                {
                                                                    content: "All",
                                                                    onAction: () => handlePopoverAction("All"),
                                                                },
                                                                {
                                                                    content: "Active",
                                                                    onAction: () => handlePopoverAction("Active"),
                                                                },
                                                                {
                                                                    content: "Draft",
                                                                    onAction: () => handlePopoverAction("Draft"),
                                                                },
                                                            ]}
                                                        />
                                                    </Popover>
                                                </Box>
                                            </InlineStack>

                                            <InlineStack gap={200} align="center" blockAlign="center">
                                                <Text as="span" variant="bodyMd" fontWeight="medium">Sort by:</Text>
                                                <Box minWidth="80px" maxWidth="120px">
                                                    <Popover
                                                        active={sortByPopup}
                                                        activator={sortByActivator}
                                                        autofocusTarget="first-node"
                                                        onClose={togglesortByPopup}
                                                    >
                                                        <ActionList
                                                            actionRole="menuitem"
                                                            items={[
                                                                {
                                                                    content: "All",
                                                                    onAction: () => handleSortByAction("All"),
                                                                },
                                                                {
                                                                    content: "Most Viewed",
                                                                    onAction: () => handleSortByAction("Most Viewed"),
                                                                },
                                                                {
                                                                    content: "Least Viewed",
                                                                    onAction: () => handleSortByAction("Least Viewed"),
                                                                },
                                                                {
                                                                    content: "Oldest First",
                                                                    onAction: () => handleSortByAction("Oldest First"),
                                                                },
                                                                {
                                                                    content: "Newest First",
                                                                    onAction: () => handleSortByAction("Newest First"),
                                                                },
                                                            ]}
                                                        />
                                                    </Popover>
                                                </Box>
                                            </InlineStack>
                                        </InlineStack>
                                    </Grid.Cell>
                                </Grid>
                            </Layout.Section>
                        </Layout>
                    </div>
                    <IndexTable
                        // condensed={useBreakpoints().smDown}
                        resourceName={resourceName}
                        itemCount={reels?.length}
                        selectedItemsCount={
                            allResourcesSelected ? "All" : selectedResources?.length
                        }
                        onSelectionChange={handleSelectionChange}
                        headings={[
                            { title: "Reels" },
                            { title: "Status" },
                            { title: "Uploaded Source" },
                            { title: "Interaction" },
                            { title: "Upload Date & Time" },
                            // { title: "" },
                        ]}
                        pagination={
                            paginations.totalRecords > 10
                                ? {
                                    hasNext: paginations.currentPage < paginations.totalPages,
                                    hasPrevious: page > 1,
                                    onNext: () => {
                                        setPage(page + 1)
                                        setContextValue((pre) => ({ ...pre, reelLibrary: { ...pre.reelLibrary, currentPage: page + 1 } }))
                                    },
                                    onPrevious: () => {
                                        setPage(page - 1)
                                        setContextValue((pre) => ({ ...pre, reelLibrary: { ...pre.reelLibrary, currentPage: page - 1 } }))
                                    },
                                }
                                : null
                        }
                        emptyState={<EmptyState />}
                        loading={loading === "getReels" && <Spinner />}
                        promotedBulkActions={[
                            {
                                content: `Delete ${selectedIds.length} Reel${selectedIds.length > 1 ? "s" : ""}`,
                                onAction: checkboxDelete,
                                destructive: true,
                                loading: deleteloading,
                            },
                            {
                                content: `Duplicate ${selectedIds.length} Reel${selectedIds.length > 1 ? "s" : ""}`,
                                onAction: checkboxDuplicate,
                                loading: duplicateloading,
                            },
                        ]}
                    >
                        {rowMarkup}
                    </IndexTable>
                </Card>
            </BlockStack>

            <AddReelPopup
                isAddReelPopupOpen={isAddReelPopupOpen}
                setIsAddReelPopupOpen={setIsAddReelPopupOpen}
                getReels={getReels}
            />

            {isDeletePopupOpen && <DeletePopup />}
            {isCheckboxDeletePopupOpen && <CheckboxDeletePopup />}
            <ReelViewer
                openPreviewModal={openPreviewModal}
                setOpenPreviewModal={setOpenPreviewModal}
            />
        </Page>
    )

    function disambiguateLabel(key, value) {
        switch (key) {
            case "moneySpent":
                return `Money spent is between $${value[0]} and $${value[1]}`
            case "taggedWith":
                return `Tagged with ${value}`
            case "accountStatus":
                return value.map(val => `Customer ${val}`).join(", ")
            default:
                return value
        }
    }

    function isEmpty(value) {
        if (Array.isArray(value)) {
            return value.length === 0
        } else {
            return value === "" || value == null
        }
    }
}

export default ReelsLibrary
