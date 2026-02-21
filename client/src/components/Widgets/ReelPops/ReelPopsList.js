// React Imports
import React, { useCallback, useEffect, useRef, useState } from "react"

// Shopify Imports
import {
    ActionList,
    Button,
    ButtonGroup,
    Card,
    Combobox,
    Divider,
    EmptyState,
    Icon,
    IndexTable,
    Popover,
    Text,
    useBreakpoints,
    useIndexResourceState,
    Tooltip,
    Badge,
    Banner,
    Toast,
    InlineStack,
    Box,
    Spinner,
    BlockStack,
    Page,
    Grid,
    TextField
} from "@shopify/polaris"

// Shopify Icons
import {
    ArrowLeftIcon,
    DeleteIcon,
    DuplicateIcon,
    EditIcon,
    MenuVerticalIcon,
    PlusIcon,
    SearchIcon,
    XIcon,
} from "@shopify/polaris-icons"
import TechLifeMedia from "../../../assets/TechLifeMedia.png"

// Third Party Imports
import { useNavigate } from "react-router-dom"

// Custom Component
import { handleErrorResponse, useToastHandler } from "../../../services/ApiMesaageHandling"
import { useShop } from "../../../services/ShopContext"
import useApi from "../../../CustComponent/Api"
import { usePlan } from "../../../services/PlanContext"
import { useAppData } from "../../../services/AppDataProvider"

const ReelPopsList = () => {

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
    const { contextValue, setContextValue } = useAppData();
    const navigate = useNavigate()
    const { selectedPlans, getSelectedPlan } = usePlan()
    const shopName = useShop()
    const showToast = useToastHandler();
    const { Apicall } = useApi()

    // State
    const [searchValue, setSearchValue] = useState(contextValue?.widget?.reelPop?.search)
    const [popoverActive, setPopoverActive] = useState(false)
    const [popoverReelPop, setPopoverReelPop] = useState(false)
    const [page, setPage] = useState(contextValue?.widget?.reelPop?.currentPage)
    const [displayonFilterText, setDisplayonFilterText] = useState(contextValue?.widget?.reelPop?.display_on)
    const [reelPopFilterText, setReelPopFilterText] = useState(contextValue?.widget?.reelPop?.status)
    const [reelPop, setReelPop] = useState([])
    const [paginations, setPaginations] = useState({})
    const [activePopoverId, setActivePopoverId] = useState(null)
    const [isCheckboxDeletePopupOpen, setIsCheckboxDeletePopupOpen] = useState(false)
    const [isDeletePopupOpen, setIsDeletePopupOpen] = useState(false)
    const [selectedIds, setSelectedIds] = useState([])
    const [reelPopToDelete, setReelPopToDelete] = useState(null)
    const [loading, setLoading] = useState(false)
    const [isPublish, setIsPublish] = useState(false)
    const [isStatusPopupOpen, setIsStatusPopupOpen] = useState(false)
    const [playlistIdToChangeStatus, setPlaylistIdToChangeStatus] = useState(null)
    const [loader, setLoader] = useState("")
    const timeoutRef = useRef(null);

    const togglePopoverDisplay = useCallback(
        () => setPopoverActive(popoverActive => !popoverActive),
        []
    )
    const togglePopoverReelPop = useCallback(
        () => setPopoverReelPop(popoverReelPop => !popoverReelPop),
        []
    )

    const handleDisplayonPopover = value => {
        setDisplayonFilterText(value)
        setPage(1)
        togglePopoverDisplay()
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, reelPop: {...pre?.widget?.reelPop, display_on: value}}}))
    }

    const handleReelPopover = value => {
        setReelPopFilterText(value)
        setPage(1)
        togglePopoverReelPop()
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, reelPop: {...pre?.widget?.reelPop, status: value}}}))
    }

    const fetchReelPoplist = async () => {
        setLoader("getReelPop")
        try {
            const { data, status, error } = await Apicall(
                `reel-pops/get-reelpops/${shopName}?page=${page}&limit=${10}&visibility=${displayonFilterText}&status=${reelPopFilterText}&search=${searchValue}`,
                "GET"
            )

            if (status) {
                setReelPop(data.data)
                setPaginations(data.pagination)
                if (data.data.length === 0 && page > 1) {
                    setPage(page - 1)
                }
            } else {
                showToast(error, true)
            }
        } catch (error) {
            console.error("Error fetching reelPop:", error.response?.data || error.message)
        } finally {
            setLoader("")
        }
    }

    useEffect(() => {
        fetchReelPoplist()
    }, [page, displayonFilterText, reelPopFilterText])

    useEffect(() => {
        getSelectedPlan()
    }, [])

    const handleSearchChange = value => {
        setSearchValue(value)
        setContextValue((pre) => ({...pre, widget: {...pre?.widget, reelPop: {...pre?.widget?.reelPop, search: value}}}))
    }

    useEffect(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
        }
		
        timeoutRef.current = setTimeout(() => {
            fetchReelPoplist();
        }, 1000);
    }, [searchValue])

    const toggleActive = useCallback(id => {
        setActivePopoverId(prevId => (prevId === id ? null : id))
    }, [])

    const hideModal = () => {
        setIsDeletePopupOpen(false)
        setIsCheckboxDeletePopupOpen(false)
        setReelPopToDelete(null)
    }

    const handleStatusPopup = (status, id) => {
        setPlaylistIdToChangeStatus(id)
        setIsStatusPopupOpen(true)
        setIsPublish(status)
    }

    const hideStatusPopup = () => {
        setIsStatusPopupOpen(false)
    }

    const handelStatusUpdate = async id => {
        try {
            const { data, status, error } = await Apicall(`reel-pops/status-update/${id}`, "PUT", {
                isPublish: isPublish,
            })
            if (status) {
                showToast(data.message)
                fetchReelPoplist()
            } else {
                showToast(error, true)
            }
        } catch (error) {
            showToast(error, true)
        } finally {
            setIsStatusPopupOpen(false)
        }
    }

    const StatusPopup = () => {
        return (
            <div className="modal-overlay">
                <div className="modal">
                    <div className="title-bar" style={{ backgroundColor: "#ffcc00" }}>
                        <Text variant="headingMd" as="h6">
                            Change ReelPop Status
                        </Text>
                        <div className="close-btn" onClick={hideStatusPopup}>
                            <Icon source={XIcon} />
                        </div>
                    </div>
                    <div className="modal-body d-flex flex-direction" style={{ rowGap: "16px" }}>
                        <Text variant="headingMd" as="h6">
                            Are you sure you want to change status of ReelPop ?
                        </Text>
                        <ButtonGroup>
                            <Button
                                variant="primary"
                                onClick={() => handelStatusUpdate(playlistIdToChangeStatus)}
                            >
                                Yes
                            </Button>
                            <Button onClick={hideStatusPopup}>No</Button>
                        </ButtonGroup>
                    </div>
                </div>
            </div>
        )
    }

    const handleDeletePopup = id => {
        setReelPopToDelete(id)
        setIsDeletePopupOpen(true)
        toggleActive(id)
    }

    const resourceIDResolver = reelPop => {
        return reelPop._id
    }

    const {
        selectedResources,
        allResourcesSelected,
        handleSelectionChange: originalHandleSelectionChange,
        clearSelection,
    } = useIndexResourceState(reelPop, {
        resourceIDResolver,
    })

    const handleSelectionChange = (selectionType, isSelecting, selection, _position) => {
        setActivePopoverId(null)
        originalHandleSelectionChange(selectionType, isSelecting, selection, _position)
    }

    useEffect(() => {
        if (selectedResources.length > 0) {
            setSelectedIds(selectedResources)
        } else {
            setSelectedIds([])
        }
    }, [selectedResources])

    const handleDuplicateReelpop = async ids => {
        setLoading(true)
        try {
            const payload = { ids: Array.isArray(ids) ? ids : [ids] }
            const { data, status, error } = await Apicall(
                `reel-pops/duplicate-reelpops?shop=${shopName}`,
                "POST",
                payload
            )

            if (status) {
                showToast(data.message)
                setLoading(false)
                fetchReelPoplist()
                setSelectedIds([])
                handleSelectionChange([])
                clearSelection()
            } else {
                showToast(error, true)
            }
        } catch (error) {
            showToast(error, true)
        } finally {
            setLoading(false)
        }
    }

    const handleDeleteSingleReelpop = async ids => {
        setLoading(true)
        try {
            const payload = { ids: Array.isArray(ids) ? ids : [ids] }
            const { data, status, error } = await Apicall(`reel-pops/delete`, "DELETE", payload)

            if (status) {
                showToast(data.message)
                setLoading(false)
                hideModal()
                toggleActive(ids)
                fetchReelPoplist()
                setSelectedIds([])
                clearSelection()
            } else {
                showToast(error, true)
            }
        } catch (error) {
            showToast(error, true)
        } finally {
            setLoading(false)
        }
    }

    const handleEditReelpop = id => {
        navigate(`/widgets/reelpops/edit_reelpops/${id}`)
    }

    const checkboxDuplicate = () => {
        handleDuplicateReelpop(selectedIds)
        setSelectedIds([])
    }

    const checkboxDelete = () => {
        setIsCheckboxDeletePopupOpen(true)
    }

    const handleCopy = popsWidgetId => {
        navigator.clipboard
            .writeText(popsWidgetId)
            .then(() => {
                const textElement = document.getElementById(`reelPops-${popsWidgetId}`)
                if (textElement) {
                    const range = document.createRange()
                    range.selectNodeContents(textElement)
                    const selection = window.getSelection()
                    selection.removeAllRanges()
                    selection.addRange(range)
                }
            })
            .catch(error => console.error("Error copying to clipboard:", error))
    }

    const reelPopData = reelPop?.map((item, index) => (
        <IndexTable.Row
            id={item._id}
            key={item._id}
            position={index}
            selected={selectedResources.includes(item._id)}
            onClick={() => handleEditReelpop(item._id)}
        >
            <IndexTable.Cell>{item.title}</IndexTable.Cell>
            <IndexTable.Cell>
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        textDecoration: "underline",
                        textUnderlineOffset: "4px",
                    }}
                >
                    Contains {item.selectedReels.length} Reels
                </div>
            </IndexTable.Cell>
            <IndexTable.Cell>
                {item.displayOn.length === 1 && item.otherPage.length === 0 ? (
                    <>{item.displayOn[0]}</>
                ) : item.otherPage.length === 1 && item.displayOn.length === 0 ? (
                    <>{item.otherPage[0]}</>
                ) : (
                    <Tooltip content={item.displayOn.concat(item.otherPage).join(", ")}>
                        <Text as="span">Multiple Pages</Text>
                    </Tooltip>
                )}
            </IndexTable.Cell>
            <IndexTable.Cell>
                <Text as="span">{item?.isFullVideoVisible ? "Full" : "Short"}</Text>
            </IndexTable.Cell>
            {/* <IndexTable.Cell>
                <div
                    style={{
                        display: "flex",
                    }}
                >
                    <div id={`reelPops-${item.popsWidgetId}`} style={{ width: "60px" }}>
                        {item.popsWidgetId}
                    </div>
                    <div
                        style={{ cursor: "pointer" }}
                        onClick={e => {
                            e.stopPropagation()
                            handleCopy(item.popsWidgetId)
                        }}
                    >
                        <Icon source={DuplicateIcon} />
                    </div>
                </div>
            </IndexTable.Cell> */}
            <IndexTable.Cell>
                <div
                    className="status-btn-wrapper"
                    style={{ display: "flex", justifyContent: "start" }}
                >
                    <ButtonGroup variant="segmented">
                        <Button
                            pressed={item.isPublish === true}
                            onClick={e => {
                                e.stopPropagation()
                                if (!item.isPublish) handleStatusPopup(true, item._id)
                            }}
                        >
                            {item.isPublish ? "Published" : "Publish"}
                        </Button>
                        <Button
                            className="draft-btn"
                            pressed={item.isPublish === false}
                            onClick={e => {
                                e.stopPropagation()
                                if (item.isPublish) handleStatusPopup(false, item._id)
                            }}
                        >
                            Draft
                        </Button>
                    </ButtonGroup>
                </div>
            </IndexTable.Cell>
            {/* <IndexTable.Cell>
                <div style={{ cursor: "pointer" }}>
                    <Popover
                        active={activePopoverId === item._id}
                        activator={
                            <div
                                onClick={e => {
                                    e.stopPropagation()
                                    if (selectedIds && selectedIds.length > 0) {
                                    } else {
                                        toggleActive(item._id)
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
                                    onAction: () => handleEditReelpop(item._id),
                                },
                                {
                                    content: "Duplicate",
                                    icon: DuplicateIcon,
                                    onAction: () => handleDuplicateReelpop(item._id),
                                },
                                {
                                    content: "Delete",
                                    icon: DeleteIcon,
                                    onAction: () => handleDeletePopup(item._id),
                                },
                            ]}
                        />
                    </Popover>
                </div>
            </IndexTable.Cell> */}
        </IndexTable.Row>
    ))

    const DeletePopup = () => {
        if (!reelPopToDelete) return null
        return (
            <div className="modal-overlay">
                <div className="modal">
                    <div
                        className="title-bar"
                        style={{ color: "#fff", backgroundColor: "#E51C00" }}
                    >
                        <Text variant="headingMd" as="h6">
                            Delete ReelPop
                        </Text>
                        <div className="close-btn" onClick={hideModal}>
                            <Icon source={XIcon} />
                        </div>
                    </div>
                    <div className="modal-body d-flex flex-direction" style={{ rowGap: "16px" }}>
                        <Text variant="headingMd" as="h6">
                            Are you sure you want to delete this ReelPop ?
                        </Text>
                        <ButtonGroup>
                            <Button variant="primary" onClick={() => handleDeleteSingleReelpop(reelPopToDelete)}>
                                Yes
                            </Button>
                            <Button onClick={hideModal}>
                                No
                            </Button>
                        </ButtonGroup>
                    </div>
                </div>
            </div>
        )
    }

    const CheckboxDeletePopup = () => {
        return (
            <div className="modal-overlay" style={{ pointerEvents: loading ? "none" : "auto" }}>
                <div className="modal">
                    <div
                        className="title-bar"
                        style={{ color: "#fff", backgroundColor: "#E51C00" }}
                    >
                        <Text variant="headingMd" as="h6">
                            {" "}
                            Delete ReelPop
                        </Text>
                        <div className="close-btn" onClick={hideModal}>
                            <Icon source={XIcon} />
                        </div>
                    </div>
                    <div className="modal-body d-flex flex-direction" style={{ rowGap: "16px" }}>
                        <Text variant="headingMd" as="h6">
                            {" "}
                            Are you sure you want to delete ReelPop ?{" "}
                        </Text>
                        <ButtonGroup>
                            <Button
                                variant="primary"
                                onClick={() => handleDeleteSingleReelpop(selectedIds)}
                                loading={loading}
                            >
                                {" "}
                                Yes{" "}
                            </Button>
                            <Button onClick={hideModal}> No </Button>
                        </ButtonGroup>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <Page title="Reel Pops" 
            backAction={{onAction : () => navigate("/widgets")}} 
            titleMetadata={<Badge>{reelPop.length} Reel Pops</Badge>}
            primaryAction={selectedPlans.rp_reached ?
                <Tooltip content="Plan limit reached. Upgrade your plan to create more pops.">
                    <Button variant="primary" 
                        disabled={selectedPlans.rp_reached ? true : false} 
                        icon={PlusIcon}
                    >
                        Create Pop
                    </Button>
                </Tooltip> :
                <Button variant="primary" 
                    disabled={selectedPlans.rp_reached ? true : false} 
                    onClick={() => navigate("/widgets/reelpops/add_reelpops")} 
                    icon={PlusIcon}
                >
                    Create Pop
                </Button>
            }
        >

            <BlockStack gap={200}>
                {selectedPlans.rp_reached && (
                    <Banner
                        title="Limit Reached"
                        tone="warning"
                        action={{content: 'Upgrade plan', onAction : () => navigate("/pricing"), variant: 'primary'}}
                    >
                        <p>Your current plan allows you to create only 1 Reel pop. Upgrade your plan to add more Reel pop</p>
                    </Banner>
                )}
                <Card padding={0}>
                    <div
                        style={{
                            // display: "flex",
                            // columnGap: "10px",
                            // alignItems: "center",
                            padding: "8px 16px",
                            borderBottom: "1px solid #E0E0E0",
                        }}
                    >
                        <Grid>
                            <Grid.Cell columnSpan={{ xs: 6, sm: 2, md: 3, lg: 6, xl: 6 }}>
                                <TextField
                                    label="Search :"
                                    type="search"
                                    placeholder="Filter by pop title"
                                    value={searchValue}
                                    onChange={handleSearchChange}
                                    prefix={<Icon source={SearchIcon} />}
                                    autoComplete="off"
                                />
                            </Grid.Cell>
                            <Grid.Cell columnSpan={{ xs: 6, sm: 4, md: 3, lg: 6, xl: 6 }}>
                                <InlineStack gap={300} align="end">
                                    <BlockStack gap={200}>
                                        <Text as="span" variant="bodyMd" fontWeight="medium">Display on:</Text>
                                        <Box width="120px">
                                            <Popover
                                                fullWidth={false}
                                                active={popoverActive}
                                                activator={
                                                    <Button
                                                        fullWidth
                                                        textAlign="start"
                                                        onClick={togglePopoverDisplay}
                                                        disclosure
                                                    >
                                                        {displayonFilterText}
                                                    </Button>
                                                }
                                                autofocusTarget="first-node"
                                                onClose={togglePopoverDisplay}
                                            >
                                                <ActionList
                                                    actionRole="menuitem"
                                                    items={[
                                                        {
                                                            content: "All",
                                                            onAction: () => handleDisplayonPopover("All"),
                                                        },
                                                        {
                                                            content: "Home Page",
                                                            onAction: () => handleDisplayonPopover("Home Page"),
                                                        },
                                                        {
                                                            content: "Product Page",
                                                            onAction: () =>
                                                                handleDisplayonPopover("Product Page"),
                                                        },
                                                        {
                                                            content: "Collection Page",
                                                            onAction: () =>
                                                                handleDisplayonPopover("Collection Page"),
                                                        },
                                                        // {
                                                        // 	content: "Cart Page",
                                                        // 	onAction: () =>
                                                        // 		handleDisplayonPopover(
                                                        // 			"Cart Page"
                                                        // 		),
                                                        // },
                                                        // {
                                                        // 	content: "Blog Page",
                                                        // 	onAction: () =>
                                                        // 		handleDisplayonPopover(
                                                        // 			"Blog Page"
                                                        // 		),
                                                        // },
                                                        // {
                                                        // 	content: "Specific Page",
                                                        // 	onAction: () =>
                                                        // 		handleDisplayonPopover(
                                                        // 			"Specific Page"
                                                        // 		),
                                                        // },
                                                    ]}
                                                />
                                            </Popover>
                                        </Box>
                                    </BlockStack>
                                        
                                    <BlockStack gap={200} align="center" blockAlign="end">
                                        <Text as="span" variant="bodyMd" fontWeight="medium">Status:</Text>
                                        <Box width="120px">
                                            <Popover
                                                fullWidth
                                                active={popoverReelPop}
                                                activator={
                                                    <Button
                                                        fullWidth
                                                        textAlign="start"
                                                        onClick={togglePopoverReelPop}
                                                        disclosure
                                                    >
                                                        {reelPopFilterText}
                                                    </Button>
                                                }
                                                autofocusTarget="first-node"
                                                onClose={togglePopoverReelPop}
                                            >
                                                <ActionList
                                                    actionRole="menuitem"
                                                    items={[
                                                        {
                                                            content: "All",
                                                            onAction: () => handleReelPopover("All"),
                                                        },
                                                        {
                                                            content: "Published",
                                                            onAction: () => handleReelPopover("Published"),
                                                        },
                                                        {
                                                            content: "Draft",
                                                            onAction: () => handleReelPopover("Draft"),
                                                        },
                                                    ]}
                                                />
                                            </Popover>
                                        </Box>
                                    </BlockStack>
                                </InlineStack>
                            </Grid.Cell>
                        </Grid>


                        {/* <div
                            style={{
                                width: "100%",
                                alignItems: "center",
                                columnGap: "16px"
                            }}
                        >
                            <Text as="p">Search: </Text>
                            <Combobox
                                activator={
                                    <Combobox.TextField
                                        prefix={<Icon source={SearchIcon} />}
                                        label="Search tags"
                                        labelHidden
                                        value={searchValue}
                                        placeholder="Filter by pop title"
                                        autoComplete="off"
                                        onChange={handleSearchChange}
                                    />
                                }
                            ></Combobox>
                        </div>
                        <div
                            style={{
                                // display: "flex",
                                alignItems: "center",
                                columnGap: "16px",
                            }}
                        >
                            <Text as="p"> Display on: </Text>
                            <div style={{ width: "135px" }}>
                                <Popover
                                    fullWidth={false}
                                    active={popoverActive}
                                    activator={
                                        <Button
                                            fullWidth
                                            textAlign="start"
                                            onClick={togglePopoverDisplay}
                                            disclosure
                                        >
                                            {displayonFilterText}
                                        </Button>
                                    }
                                    autofocusTarget="first-node"
                                    onClose={togglePopoverDisplay}
                                >
                                    <ActionList
                                        actionRole="menuitem"
                                        items={[
                                            {
                                                content: "All",
                                                onAction: () => handleDisplayonPopover("All"),
                                            },
                                            {
                                                content: "Home Page",
                                                onAction: () => handleDisplayonPopover("Home Page"),
                                            },
                                            {
                                                content: "Product Page",
                                                onAction: () =>
                                                    handleDisplayonPopover("Product Page"),
                                            },
                                            {
                                                content: "Collection Page",
                                                onAction: () =>
                                                    handleDisplayonPopover("Collection Page"),
                                            },
                                            // {
                                            // 	content: "Cart Page",
                                            // 	onAction: () =>
                                            // 		handleDisplayonPopover(
                                            // 			"Cart Page"
                                            // 		),
                                            // },
                                            // {
                                            // 	content: "Blog Page",
                                            // 	onAction: () =>
                                            // 		handleDisplayonPopover(
                                            // 			"Blog Page"
                                            // 		),
                                            // },
                                            // {
                                            // 	content: "Specific Page",
                                            // 	onAction: () =>
                                            // 		handleDisplayonPopover(
                                            // 			"Specific Page"
                                            // 		),
                                            // },
                                        ]}
                                    />
                                </Popover>
                            </div>
                        </div>
                        <div
                            style={{
                                // display: "flex",
                                alignItems: "center",
                                columnGap: "16px",
                            }}
                        >
                            <Text as="p"> Status: </Text>
                            <div style={{ width: "100px" }}>
                                <Popover
                                    fullWidth
                                    active={popoverReelPop}
                                    activator={
                                        <Button
                                            fullWidth
                                            textAlign="start"
                                            onClick={togglePopoverReelPop}
                                            disclosure
                                        >
                                            {reelPopFilterText}
                                        </Button>
                                    }
                                    autofocusTarget="first-node"
                                    onClose={togglePopoverReelPop}
                                >
                                    <ActionList
                                        actionRole="menuitem"
                                        items={[
                                            {
                                                content: "All",
                                                onAction: () => handleReelPopover("All"),
                                            },
                                            {
                                                content: "Published",
                                                onAction: () => handleReelPopover("Published"),
                                            },
                                            {
                                                content: "Draft",
                                                onAction: () => handleReelPopover("Draft"),
                                            },
                                        ]}
                                    />
                                </Popover>
                            </div>
                        </div> */}
                    </div>
                    <Divider />
                    <IndexTable
                        // condensed={useBreakpoints().smDown}
                        itemCount={reelPop.length}
                        selectedItemsCount={allResourcesSelected ? "All" : selectedResources.length}
                        headings={[
                            { title: "Title" },
                            { title: "Reels" },
                            { title: "Visibility" },
                            { title: "Display video option" },
                            { title: "Status" },
                        ]}
                        onSelectionChange={handleSelectionChange}
                        pagination={
                            paginations.totalItems > 10
                                ? {
                                    hasNext: paginations.currentPage < paginations.totalPages,
                                    hasPrevious: page > 1,
                                    onNext: () => {
                                        setPage(page + 1)
                                        setContextValue((pre) => ({...pre, widget: {...pre?.widget, reelPop: {...pre?.widget?.reelPop, currentPage: page + 1}}}))
                                    },
                                    onPrevious: () => {
                                        setPage(page - 1)
                                        setContextValue((pre) => ({...pre, widget: {...pre?.widget, reelPop: {...pre?.widget?.reelPop, currentPage: page - 1}}}))
                                    },
                                }
                                : null
                        }
                        emptyState={
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    height: "100%",
                                }}
                            >
                                <EmptyState
                                    heading="Attach reels to this Reel Pop"
                                    image={TechLifeMedia}
                                ></EmptyState>
                            </div>
                        }
                        loading={(loader === "getReelPop") && <Spinner />}
                        promotedBulkActions={[
                            {
                                content: `Delete ${selectedIds.length} Pop${selectedIds.length > 1 ? "s" : ""}`,
                                onAction: checkboxDelete,
                                destructive: true
                            },
                            // {
                            //     content: `Duplicate ${selectedIds.length} Pop${selectedIds.length > 1 ? "s" : ""}`,
                            //     onAction: checkboxDuplicate,
                            //     loading: loading
                            // },
                        ]}
                    >
                        {reelPopData}
                    </IndexTable>
                </Card>
            </BlockStack>
            {isDeletePopupOpen && <DeletePopup />}
            {isCheckboxDeletePopupOpen && <CheckboxDeletePopup />}
            {isStatusPopupOpen && <StatusPopup />}
        </Page>
    )
}

export default ReelPopsList
